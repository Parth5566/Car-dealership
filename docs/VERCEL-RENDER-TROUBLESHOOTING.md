# Vercel frontend and Render API

The browser intentionally requests `/api/v1/*` from the Vercel website. `frontend/next.config.mjs` rewrites those requests to the server-only `API_URL`. The visible browser URL does not change during a rewrite. Server-rendered inventory and session checks also use `API_URL`.

## Environment settings

In the **frontend Vercel project**, configure the environment used by the deployment:

```text
API_URL=https://YOUR-API-SERVICE.onrender.com
```

Use the backend's public HTTPS origin, without a trailing slash or `/api/v1`. The code appends `/api/v1` itself. Do not use the frontend URL or a localhost address. `NEXT_PUBLIC_API_URL` is not read by this application; changing only that variable has no effect. The old frontend example used that incorrect name and has been corrected.

Redeploy after changing the value: Next.js generates external rewrite destinations during the build. A local `.env.local` file does not configure Vercel's project environment.

On **Render**, set `APP_ORIGIN` to the exact frontend origin used by customers, with no trailing slash. For the current Vercel hostname:

```text
APP_ORIGIN=https://car-dealership-dr77.vercel.app
```

Update this when switching to the final domain. A mismatch causes write requests such as login and enquiries to fail the backend Origin check. It is separate from an upstream connection failure. The API entry point already listens on `0.0.0.0` and uses `PORT`.

## Verify the connection

1. Open `https://YOUR-API-SERVICE.onrender.com/api/v1/health`. The expected JSON is `{"status":"ok","database":"connected"}`. This checks the API and its database. If it fails, inspect Render logs and database connectivity first.
2. Open `https://car-dealership-dr77.vercel.app/api/v1/health`. It should return the same JSON. If direct Render access works but this fails, check Vercel's `API_URL`, deployment environment and the latest build.
3. Open the Vercel `/api/v1/auth/me` endpoint while signed out. A JSON `401` with `AUTH_REQUIRED` is expected; a `503`, gateway page or HTML login wall is not.
4. Test sign-in and an enquiry through the website after both health checks work. Keep browser requests same-origin so the existing HttpOnly cookies and session restoration continue to work.

A `503` alone does not establish which setting is wrong. Missing `API_URL`, a bad destination, an unavailable API, startup delays or database failures need to be distinguished using these checks and provider logs. Frontend server reads have a five-second timeout, so an API that takes longer to respond may also fail despite a correct URL.

Do not replace the browser API wrapper with a direct Render URL as a quick fix: it currently uses `credentials: "same-origin"`, and authentication cookies use SameSite=Lax. Direct cross-origin requests require a deliberate authentication and CORS redesign.

## Aiven MySQL on Render

### Include migration files in the deployed service

The migration SQL lives in `database/migrations`, alongside `backend`, so Render's Root Directory must be blank (repository root). Render excludes files outside a configured root directory at build and runtime. Set Build Command to `npm --prefix backend ci` and Start Command to `npm --prefix backend run db:migrate && node backend/server.js`. This applies tracked migrations against Render's configured database before the API starts; it does not seed vehicles. A successful `SELECT 1` health check alone does not prove the application tables exist. `ER_NO_SUCH_TABLE` indicates a missing table in the selected database.

Deploy the backend database TLS configuration before using these settings. Local changes do not update a running Render service.

1. Copy **Host**, **Port** and **User** from the Aiven MySQL connection information into Render's `DB_HOST`, `DB_PORT` and `DB_USER`. The host must contain only the hostname, without `mysql://`, a port or a path.
2. Check Aiven's **Databases** list. Set `DB_NAME` to the database containing the website's tables. The connection page's `defaultdb` is a default, not proof that a separately created `car_dealership` database is absent. Do not switch databases blindly. An empty database needs the application's migrations before it can serve inventory.
3. Download the Aiven **CA certificate**. In Render's **Environment → Secret Files**, add a file named `aiven-ca.pem` containing the complete PEM certificate, including its BEGIN/END lines.
4. Add the environment values below, then save and deploy:

```text
DB_SSL=true
DB_SSL_CA_FILE=/etc/secrets/aiven-ca.pem
```

Alternatively, set `DB_SSL_CA` to the complete PEM certificate instead of setting `DB_SSL_CA_FILE`. Use only one CA option. Certificate and hostname verification remain enabled; do not bypass them to fix a connection error.

`ENOTFOUND` means a hostname lookup failed. Re-copy the host, ensure the environment changes were deployed, and inspect the new Render error. TLS failures and an unknown database are separate errors that occur after hostname resolution. A matching screenshot alone cannot verify that Render can resolve the saved hostname.

If credentials were exposed in screenshots, reset the database password in Aiven and update Render's `DB_PASSWORD`; replace the exposed `JWT_SECRET` too (existing sessions will need to sign in again). Never commit these values or include them in diagnostics.

Provider instructions: [Aiven TLS certificates](https://aiven.io/docs/platform/concepts/tls-ssl-certificates) and [Render environment variables and secret files](https://render.com/docs/configure-environment-variables).

## Persistent DNS errors and forwarding warnings

After deploying the diagnostic code, temporarily set `DEPLOYMENT_DIAGNOSTICS=true` on Render and save/deploy. Startup logs will include `database_dns_diagnostic` with the effective database host, port, database name, TLS status and DNS outcome. It does not connect to or change the database. Request the API health endpoint once to produce a `proxy_diagnostic` entry containing the immediate connection peer, whether it is trusted, and the number of forwarded entries. Credentials, cookies, certificate contents and the forwarded address list are not logged. Disable this flag when troubleshooting is complete.

If the effective hostname differs from Aiven's current Host field, correct the deployed environment. If it matches but lookup still fails, check that the Aiven service is running and investigate DNS from Render/support. Changing `DB_NAME`, disabling TLS or changing the frontend URL cannot repair DNS resolution. Once DNS succeeds, investigate any subsequent connection, TLS, authentication or missing-table error separately.

`ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` is a separate rate-limit configuration warning. The app already accepts `TRUST_PROXY` as a comma-separated list of trusted proxy IPs/CIDRs. Configure it only after identifying the actual controlled forwarding peers and checking both direct Render requests and Vercel-proxied requests. Do not set it to `true` or guess a hop count; the app deliberately rejects these settings. Trusting the immediate peer alone may still identify an upstream proxy rather than a visitor, so verify the full chain before claiming per-visitor limits work. See [Express proxy guidance](https://expressjs.com/en/guide/behind-proxies/) and [express-rate-limit's warning documentation](https://express-rate-limit.mintlify.app/reference/error-codes#err-erl-unexpected-x-forwarded-for).

The observed Render diagnostic on 10 November 2026 identified the immediate peer as `127.0.0.1`, with three forwarded entries. For that deployment, set `TRUST_PROXY=127.0.0.1/32,::1/128` and save/deploy. This trusts the observed local ingress and stops at the next untrusted address; it does not establish that all three forwarding layers are trusted or that visitor identification is complete.

If DNS still reports `ENOTFOUND`, run the following from a machine outside Render, replacing the hostname with the current Host copied from Aiven:

```sh
nslookup YOUR-AIVEN-HOST 1.1.1.1
nslookup YOUR-AIVEN-HOST 8.8.8.8
```

Check the Aiven service's current running status and public connection hostname. If both public resolvers return NXDOMAIN, investigate the hostname/service with Aiven. If the hostname resolves externally but fails in Render, investigate Render's resolver and service environment. Do not substitute a fixed IP or disable certificate verification.

## Current database: TiDB Cloud Starter (from 23 December 2026)

Aiven retired its free MySQL plan on 21 December 2026 and powered the old service off. The site now uses a free TiDB Cloud Starter instance (`ncr-wheelz`, AWS N. Virginia, the same region as Render), with a $0 spending limit.

- Render needs `DB_HOST`, `DB_PORT=4000`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=car_dealership` and `DB_SSL=true`. Do **not** set `DB_SSL_CA_FILE`: TiDB uses a public certificate that Node already trusts.
- `STORAGE_DRIVER=database` keeps uploaded photos and documents in the `nw_files` table. Render's free disk is wiped on every restart.
- `npm run db:copy-live` copies this computer's database and `backend/storage` files into an empty hosted database, using `backend/.env.live` for the target. It skips sessions, reset links and queued email, and hides sample listings.
- TiDB does not support triggers. One integration test creates a trigger, so run that suite against MySQL.
