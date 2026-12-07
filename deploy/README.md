# Running the public API

nginx terminates TLS and is the only published service. The API container is on a
private network, runs as a non-root user with a read-only file system, and makes
no outside calls.

## First deployment

1. Get the data the image carries. Both files are git-ignored.

   ```bash
   python scripts/fetch_ephemeris.py   # data/de440s.bsp
   python scripts/fetch_geonames.py    # about 31 MB from download.geonames.org
   python scripts/build_places.py      # data/places.sqlite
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
   | `JYOTISH_MIN_APP_VERSION` | Oldest app version still served. Older ones get HTTP 426. |
   | `JYOTISH_WORKERS` | API worker processes. |
   | `JYOTISH_NGINX_IMAGE` | Pin this to a digest in production. |

5. Start it:

   ```bash
   docker compose -f deploy/compose.yml up -d --build
   ```

If a CDN or load balancer is ever put in front of nginx, `$remote_addr` becomes
its address and every user shares one rate limit. Configure nginx `real_ip` for
that service first.

## Reading the logs

The API writes one line per request: `route status duration`, for example
`/v1/chart 200 143ms`. It never logs request bodies or birth details.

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
logs | awk '$1 == "/v1/chart" && $3 ~ /ms$/ { sub("ms", "", $3); print $3 }' | sort -n |
  awk '{ v[NR] = $1 } END { if (NR) print v[int((NR * 95 + 99) / 100)] " ms" }'
```

A `crash` line gives the exception type and the code location, never the message.

Requests that nginx refuses or cannot forward never reach the API. Count them in
`/var/log/jyotish/api.log` (`address [time] "method path" status seconds`):

```bash
awk '$5 == 429 { limited++ } $5 >= 500 { failed++ } END { printf "429 %d, 5xx %d\n", limited, failed }' /var/log/jyotish/api.log
```
