# Running the public API

nginx terminates TLS and is the only published service. The API container is on a
private network, runs as a non-root user with a read-only file system, and makes
no outside calls.

## First deployment

1. Get the data the image carries. Both files are git-ignored.

   ```bash
   python scripts/fetch_ephemeris.py   # data/de440s.bsp
   python scripts/fetch_geonames.py    # about 31 MB from download.geonames.org
   python scripts/build_places.py      # data/places.sqlite, about 240 MB
   ```

2. Put `fullchain.pem` and `privkey.pem` in `deploy/certs/`, or point
   `JYOTISH_CERT_DIR` at the folder that holds them. Never commit them.
3. Create the log folder and install the rotation rule:

   ```bash
   sudo mkdir -p /var/log/jyotish
   sudo cp deploy/logrotate.conf /etc/logrotate.d/jyotish
   ```

4. Set the secrets in the shell or in an `.env` file next to `compose.yml`:

   | Variable | Meaning |
   | --- | --- |
   | `JYOTISH_TOKEN_SECRET` | Required. At least 32 random characters (`openssl rand -hex 32`). Changing it signs every install out; the app gets a new token by itself. |
   | `JYOTISH_MIN_APP_VERSION` | Oldest app version still served. Older ones get HTTP 426. Once it is set, a request without an `X-App-Version` header gets HTTP 400. Raise it whenever a release changes a response's shape. Defaults to `0.2.0` in `compose.yml`, the first build whose validators match the readings work; a build older than that rejects the whole envelope rather than one field, so serving it is worse than refusing it. Raise this and `expo.version` in `mobile/app.json` together - `tests/test_production.py` fails if the floor ever rises above the build this repo ships. |
   | `JYOTISH_WORKERS` | API worker processes. |
   | `JYOTISH_NGINX_IMAGE` | Optional. The default is nginx 1.31.10, pinned by digest. |

5. Start it:

   ```bash
   docker compose -f deploy/compose.yml up -d --build
   ```

### Check that client addresses are real

Rate limits count addresses, so nginx must see each client's own. The host needs
Docker Engine 27 or newer, not rootless. After starting, send one request over
IPv4 and one over IPv6, then look at `/var/log/jyotish/api.log`: both lines must
show the address you sent from, not one starting `172.30.`. If IPv6 cannot be
made to work, publish no AAAA record.

The API counts a whole IPv6 /64 as one caller. nginx's coarse limit counts single
addresses.

If a CDN or load balancer is ever put in front of nginx, `$remote_addr` becomes
its address and every user shares one rate limit. Configure nginx `real_ip` for
that service first.

## Renewing the certificate

nginx serves `/.well-known/acme-challenge/` on port 80 from `/var/www/acme` on the
host (set `JYOTISH_ACME_DIR` to use another folder) and redirects everything else
to HTTPS. With the proxy running, get the first certificate and let certbot renew
it, replacing `api.example.com` and the repository path:

```bash
sudo mkdir -p /var/www/acme
sudo certbot certonly --webroot -w /var/www/acme -d api.example.com \
  --deploy-hook 'cp -L /etc/letsencrypt/live/api.example.com/fullchain.pem \
    /etc/letsencrypt/live/api.example.com/privkey.pem /srv/jyotish/deploy/certs/ \
    && docker exec jyotish-proxy nginx -s reload'
```

The hook copies the files because the ones under `live/` are links into a folder
the proxy cannot see. certbot's timer runs the renewal and the hook twice a day;
`sudo certbot renew --dry-run` checks that it works.

For the very first certificate, before any exists, start the proxy with a
temporary self-signed pair in `deploy/certs/`:

```bash
openssl req -x509 -nodes -newkey rsa:2048 -days 2 -subj /CN=api.example.com \
  -keyout deploy/certs/privkey.pem -out deploy/certs/fullchain.pem
```

## Load test

Run it against staging before a release:

1. Put the test machine's address in `deploy/limit-exempt/load.conf` as
   `203.0.113.7 0;` and start with `JYOTISH_LIMIT_EXEMPT_IPS=203.0.113.7`.
2. From that machine:

   ```bash
   python scripts/load_test.py --base-url https://staging.example.com --seconds 60 --rps 10 --forecasts 2
   ```

3. Delete the file and unset the variable, then restart both services.

It exits with 1 if panchanga p95 reaches 1 s, chart p95 reaches 3 s, or any
request fails.

Measured on 7 December 2026 on a development machine: the production image behind
nginx with TLS, API limited to 2 CPUs, the full place database, 10 requests per
second with two 90-day forecasts running. Every request succeeded.

| Workers | Panchanga p95 | Chart p95 | Forecast p95 | Forecasts in 60 s | API memory |
| --- | --- | --- | --- | --- | --- |
| 1 | 35 ms | 53 ms | 218 ms | 625 | 55 MB |
| 2 | 36 ms | 49 ms | 192 ms | 1374 | 140 MB |
| 4 | 32 ms | 34 ms | 170 ms | 1862 | 245 MB |

`compose.yml` runs 2 workers: one worker makes the two forecasts wait for each
other, and four gain little for the memory on two CPUs. These are not staging
numbers.

## Reading the logs

The API writes one line per request: `route status duration`, for example
`/v1/kundli/chart 200 143ms`. It never logs request bodies or birth details.

```bash
logs() { docker compose -f deploy/compose.yml logs --no-log-prefix --since 24h api 2>&1; }
```

Error rate and 429 count:

```bash
logs | awk '$3 ~ /ms$/ { all++; if ($2 >= 500) failed++; if ($2 == 429) limited++ }
  END { printf "requests %d, 5xx %d (%.2f%%), 429 %d\n", all, failed, all ? 100 * failed / all : 0, limited }'
```

95th percentile time for one route:

```bash
logs | awk '$1 == "/v1/kundli/chart" && $3 ~ /ms$/ { sub("ms", "", $3); print $3 }' | sort -n |
  awk '{ v[NR] = $1 } END { if (NR) print v[int((NR * 95 + 99) / 100)] " ms" }'
```

A `crash` line gives the exception type and the code location, never the message.

Requests that nginx refuses or cannot forward never reach the API. Count them in
`/var/log/jyotish/api.log` (`address [time] "method path" status seconds`):

```bash
awk '$5 == 429 { limited++ } $5 >= 500 { failed++ } END { printf "429 %d, 5xx %d\n", limited, failed }' /var/log/jyotish/api.log
```
