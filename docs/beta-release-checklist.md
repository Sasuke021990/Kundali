# The beta, and what it is waiting on

Design section 9: *"Public release only after a beta."* Section 11 names the
beta as one of three mitigations for store review of astrology apps, beside a
disclaimer and privacy labels.

This file separates what the repository can carry from what only an account
holder can do. The repository side is done; nothing below it has been started.

## What the repository now carries

- **An identifier for both stores.** `app.grahaganita.mobile`, the same on
  iOS and Android. Neither platform can build without one, and neither can be
  changed after a first upload without starting a new listing — so this is the
  one value here worth disagreeing with now rather than later.
- **`mobile/eas.json`**, with three profiles: `development` (dev client,
  localhost), `beta` (internal distribution, auto-incrementing build number),
  and `production` (store distribution).
- **An answer to the export-compliance question**, as
  `ios.config.usesNonExemptEncryption: false`. Left unset, every TestFlight
  upload waits on that question before any tester can install it.
- **A refusal to ship a build that cannot reach a server.** `resolveApiUrl`
  throws when `EXPO_PUBLIC_API_URL` is unset in a release build, and when it
  is cleartext `http://`. Previously the fallback was
  `http://localhost:8000`: on a phone that is the phone, so every request
  failed with nothing on screen to explain it, and iOS blocks cleartext in a
  release build regardless.
- **The disclaimer**, on the notice every reader meets before the app sends
  anything about a person. It says the app works out traditional figures and
  names them, does not predict, and is not professional advice.

## What only you can do

### 1. The server the beta points at

**This is the blocker that makes the rest pointless if skipped.**
`eas.json` names `https://api.grahaganita.app` for both `beta` and
`production`. **I invented that host.** Nothing in this repository says where
the server runs, and `.github/workflows/` has no job that builds or pushes an
image, so as far as the repository shows there is no deployed server at all.

Before building: put the real host in both profiles, and confirm it serves
`/v1` over HTTPS with a certificate a phone will accept. A beta build pointed
at a host that does not resolve installs fine and then fails every request.

Also set `JYOTISH_MIN_APP_VERSION` on that deployment. `deploy/compose.yml`
defaults it to `0.2.0`, which matches this build, but an environment that sets
the variable directly wins over that default.

### 2. Accounts and credentials

- Apple Developer Program membership, and an App Store Connect app record
  using the bundle identifier above.
- Google Play Developer account, and an app record using the same package
  name.
- `eas init` from `mobile/`, which writes `extra.eas.projectId` into
  `app.json` — expect that file to change on your first run.
- `eas credentials` for signing. Let EAS manage them unless you have a reason
  not to.

I have not created, and will not create, any of these accounts or keys.

### 3. The privacy policy

Needed before an external TestFlight beta or any Play track, and listed in
section 9 as Stage 3 work that is still open. The text it must agree with is
already decided in the design:

- the server receives birth details and places for processing and keeps
  neither (A10);
- it keeps an install identifier, deleted after 90 days unused; rate counters
  for 24 hours; and IP addresses in proxy logs for at most 14 days (C5);
- request bodies and place text are never logged;
- saved profiles live on the phone and in the phone's own backup, and
  "Delete all data" does not remove those backups (U5).

Store privacy forms list approximate location, birth details sent for
processing, the install identifier and IP (design line 208).

### 4. Deciding how public the beta is

Section 9 line 320: backup and restore *"move earlier only if Stage 1 is
released to the public."*

An internal TestFlight or Play internal track, with testers you name, is not a
public release. **An external TestFlight link, which anyone with the URL can
install, arguably is** — and if you treat it that way, backup and restore stops
being Stage 3 work and becomes a gate on the beta itself. It is not built.

This is a decision, not an oversight; it needs making before you choose a
track, because it changes what has to ship first.

### 5. Running it

```
cd mobile
eas build --profile beta --platform all
eas submit --profile beta --platform ios
```

Then invite testers, and give them somewhere to send what they find.

## What the beta is for

Three things nothing in this repository can establish, each already documented
as owed:

- **The readings are accurate.** Around 400 rule sentences and the entire
  Ashtakoota reckoning have never been checked against a named reference
  program or published table (design line 215, finding S10, readings spec
  section 10.3). The Vashya shortcut at `compatibility.py:413-419` is flagged
  for review. A reader comparing a chart against Jagannatha Hora is the first
  real test of any of it.
- **The app is usable with a screen reader.** See
  `accessibility-device-pass.md`; the static half is done, the device half is
  not.
- **The server holds up.** Section 9 expects up to about 5,000 monthly users
  in year one, and nothing has served more than one developer.
