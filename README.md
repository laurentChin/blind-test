# C-KOI

A real-time, multiplayer blind-test music game. A host builds a playlist from Spotify or Apple Music, players join from their phones over a shared session code, and buzz in to answer.

- **Classic mode**: a game master plays tracks on a shared board, judges answers, and awards points manually.
- **Everybody-plays mode**: no game master — a host configures a themed playlist up front, and players self-report right/wrong answers as the game runs on autopilot, with a configurable buzz timer and cooldown between attempts.

## Project structure

```
client/   React app (Rsbuild) — session creation, board/host views, player view
server/   Node/socket.io server — game state (in-memory) + music-provider token endpoints
```

All session/game state lives in memory and is lost on restart. PostgreSQL is only used by the backstage being built ([#106](https://github.com/laurentChin/blind-test/issues/106)) and is optional to run the game.

## Prerequisites

- Node.js 24
- [Yarn](https://yarnpkg.com/) (client and root tooling) and npm (server)
- [tmux](https://github.com/tmux/tmux) for the side-by-side dev launcher (`brew install tmux`) — optional, see [Running both together](#running-both-together)
- [mkcert](https://github.com/FiloSottile/mkcert) for a locally-trusted HTTPS cert shared by the client dev server and the server's socket.io/HTTP endpoints — optional, see [Client setup](#client-setup)

## Quick start

```bash
git clone https://github.com/laurentChin/blind-test.git && cd blind-test
yarn install                       # root tooling (Husky, concurrently)
(cd server && npm install)
(cd client && yarn install)
cp server/.env.example server/.env
cp client/.env.example client/.env
```

The `.env.example` files hold everything that is not secret. Fill in the rest:

| What | Where it comes from |
| --- | --- |
| `BETTER_AUTH_SECRET` | Yours: `openssl rand -base64 32` |
| `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` (and the client's `REACT_APP_SPOTIFY_CLIENT_ID`) | Your own app on the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), with `https://127.0.0.1:3001/` as a Redirect URI |
| `REACT_APP_GIPHY_API_KEY` | Your own free key from [Giphy](https://developers.giphy.com) |
| Google, Resend | Optional, leave empty (`AUTH_LOG_MAGIC_LINKS=true` prints the sign-in links) |
| Apple (`APPLE_*`) | Optional, needs a paid Apple Developer account: leave empty, or ask the maintainer for the shared values |

Secrets are never committed, nor sent by e-mail or chat. Prefer your own development credentials; what has to be shared goes through the team's password manager.

Then set up the HTTPS certificate ([Client setup](#client-setup)), start the database if you want it ([Database](#database)) and run `yarn dev` ([Running in development](#running-in-development)).

## Setup

### Server setup

```bash
cd server
npm install
```

Create `server/.env`:

| Variable | Purpose |
| --- | --- |
| `PORT` | Port the server listens on (`5001` in local dev, matching the client's `REACT_APP_SOCKET_URI` below) |
| `CLIENT_URL` | Origin allowed by CORS for socket.io and the HTTP endpoints (the client's dev URL, e.g. `https://127.0.0.1:3001` — see the Spotify note under [Client setup](#client-setup) for why `127.0.0.1` rather than `localhost`) |
| `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` | Spotify app credentials, used to exchange auth codes/refresh tokens |
| `SPOTIFY_TOKEN_ENDPOINT` | Spotify's OAuth token endpoint |
| `APPLE_TEAM_ID` / `APPLE_KEY_ID` / `APPLE_PRIVATE_KEY` | Apple Developer credentials used to sign MusicKit developer tokens (`APPLE_PRIVATE_KEY` is the `.p8` key content, with newlines escaped as `\n`) |
| `DATABASE_URL` | Optional. PostgreSQL connection string, see [Database](#database) |
| `BETTER_AUTH_SECRET` / `BETTER_AUTH_URL` | Optional. Secret (`openssl rand -base64 32`) and public URL of `/api/auth`, see [Authentication](#authentication) |
| `BACKSTAGE_URL` | Optional. URL the backstage is opened at, defaults to `CLIENT_URL` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional. Enables sign-in with Google |
| `APPLE_SIGNIN_CLIENT_ID` / `APPLE_SIGNIN_KEY_ID` / `APPLE_SIGNIN_PRIVATE_KEY` | Optional. Enables sign-in with Apple, with `APPLE_TEAM_ID`. The Services ID and a key made for "Sign in with Apple" (not the MusicKit one); the private key is the `.p8` content, with newlines escaped as `\n` |
| `RESEND_API_KEY` / `EMAIL_FROM` | Optional. [Resend](https://resend.com/) API key and sender address, to e-mail the sign-in links |
| `AUTH_LOG_MAGIC_LINKS` | Local development only. Without Resend, `true` prints sign-in links in the server logs |

The server speaks HTTPS/WSS automatically when it finds the client's mkcert certificate at `client/.certs` (see [Client setup](#client-setup)); otherwise it falls back to plain HTTP. Since the client dev server always runs over HTTPS, a plain-HTTP server means browsers reject its socket.io connection as mixed content (Safari does this outright; other browsers may warn) — so mkcert is effectively required for local dev, not just for avoiding a client-side certificate warning.

### Database

Optional: without `DATABASE_URL` the server starts without a database. To run one locally with [Docker](https://docs.docker.com/get-docker/):

```bash
docker compose up -d
```

Add its connection string to `server/.env`:

```
DATABASE_URL=postgres://blindtest:blindtest@127.0.0.1:5433/blindtest
```

Then apply the migrations, again after pulling new ones:

```bash
cd server && npm run db:migrate
```

Migrations are SQL files in `server/src/db/migrations`, named `<timestamp in ms>_<name>.sql` and run in that order by [node-pg-migrate](https://github.com/salsita/node-pg-migrate). Each starts with an `-- Up Migration` comment.

### Authentication

Handled by [Better Auth](https://www.better-auth.com/) under `/api/auth/`, and enabled only when the database and both `BETTER_AUTH_*` variables are set. There is no password: an e-mail link creates (or recovers) an account, a passkey can then be added to it, and Google and Apple are available when configured.

For local development, add to `server/.env`:

```
BETTER_AUTH_SECRET=<output of openssl rand -base64 32>
# The client's address: its dev server proxies /api/auth to the server
BETTER_AUTH_URL=https://localhost:3001
# Passkeys don't work on an IP address such as the 127.0.0.1 of CLIENT_URL
BACKSTAGE_URL=https://localhost:3001
# Without Resend, the sign-in link is printed by the server
AUTH_LOG_MAGIC_LINKS=true
```

Run `npm run db:migrate` to create the tables. For Google, the OAuth client's redirect URI is `<BETTER_AUTH_URL>/api/auth/callback/google`; for Apple, the Services ID's return URL is `<BETTER_AUTH_URL>/api/auth/callback/apple`. Google's consent screen asks for a privacy policy URL: the client serves one at `/privacy`. Apple only accepts HTTPS URLs on a real domain, so it cannot be tried on `localhost`. The client secret it needs is a token signed with the key and valid for six months, made when the server starts: every deploy renews it.

The backstage is at `https://localhost:3001/backstage` (`localhost`, not `127.0.0.1`). Its themes API, under `/api/backstage/`, is proxied the same way and answers administrators only; its music search queries the [iTunes Search API](https://performance-partners.apple.com/search-api), which needs no key. The game's socket logs CORS errors there, since `CLIENT_URL` is the other address; the backstage doesn't use it.

A new account is `regular`. An `administrator` promotes others, and the first one is promoted from the command line:

```bash
cd server
npm run user:list
npm run user:promote -- <uuid>
```

In production, the same commands run in the container: `docker exec blind-test-server npm run user:promote -- <uuid>`.

### Client setup

```bash
cd client
yarn install
```

Create `client/.env`:

| Variable | Purpose |
| --- | --- |
| `REACT_APP_SOCKET_URI` | URL of the server's socket.io endpoint, e.g. `https://localhost:5001` (must be `https://` — see the mkcert note below) |
| `REACT_APP_URL` | Public URL of the client itself, used to build the QR-code join link, e.g. `https://127.0.0.1:3001` |
| `REACT_APP_SPOTIFY_CLIENT_ID` | Spotify app client ID |
| `REACT_APP_SPOTIFY_AUTHORIZE_ENDPOINT` / `REACT_APP_SPOTIFY_TOKEN_ENDPOINT` / `REACT_APP_SPOTIFY_API_ENDPONT` | Spotify OAuth authorize/token endpoints and Web API base URL |
| `REACT_APP_APPLE_MUSIC_DEVELOPER_TOKEN_ENDPOINT` | The server's endpoint for fetching a MusicKit developer token |
| `REACT_APP_GIPHY_API_KEY` | Giphy API key, used for result-screen GIFs |

The client's dev server ([Rsbuild](https://rsbuild.dev/)) runs over HTTPS, self-signed by default (browsers will warn). To use a locally-trusted certificate instead — this same certificate is also picked up by the server (see [Server setup](#server-setup)) so its socket.io/HTTP endpoints can run over HTTPS/WSS too:

```bash
brew install mkcert
mkcert -install
mkdir -p client/.certs
mkcert -cert-file client/.certs/localhost.pem -key-file client/.certs/localhost-key.pem localhost 127.0.0.1 ::1
```

`client/.certs` is gitignored; the client dev server and the server both pick up the certificate automatically when present (the server reads it straight out of `client/.certs`, without its own copy). The `mkcert` command above already includes `127.0.0.1` in the certificate (see the Spotify note below), so no extra step is needed there.

**Spotify login locally must go through `127.0.0.1`, not `localhost`.** Spotify no longer accepts `localhost` as a redirect URI ([migration guide](https://developer.spotify.com/documentation/web-api/tutorials/migration-insecure-redirect-uri)) — it must be the loopback IP literal. This means:
- `CLIENT_URL` (server) and `REACT_APP_URL` (client) must both be `https://127.0.0.1:3001`, and the client dev server must actually be reachable there — `rsbuild.config.mjs` sets `server.host: "0.0.0.0"` for this, since some setups otherwise bind only the IPv6 loopback (`localhost` resolves there and works, `127.0.0.1` doesn't).
- The Spotify app's **Redirect URIs** (on the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), under the app matching `SPOTIFY_CLIENT_ID`) must include `https://127.0.0.1:3001/` (trailing slash included — Spotify matches it exactly). This is a per-developer dashboard setting, not something in this repo.
- Open the app at `https://127.0.0.1:3001` in the browser, not `https://localhost:3001`, when testing the Spotify flow.

## Running in development

The client and server ports are cross-referenced in each other's `.env` (`CLIENT_URL` / `REACT_APP_SOCKET_URI` / `REACT_APP_URL`), so run them on the ports above (server `5001`, client `3001`) unless you update both sides together.

### Running both together

```bash
yarn dev
```

Starts server and client side by side in a tmux session (`blind-test-dev`), each in its own pane with its own logs and scroll. Detach without stopping anything with `Ctrl-b` then `d`; reattach later with `yarn attach`.

If tmux isn't available, run them interleaved in a single terminal instead:

```bash
yarn dev:interleaved
```

### Running one side at a time

```bash
# server, with auto-restart on change
cd server && npm run start:watch

# client
cd client && PORT=3001 yarn start
```

Server-side changes need a manual restart to take effect (`start:watch` uses nodemon; there is no hot patching of a running game). Restarting the server drops any live session, since state is in-memory only.

## Running with Docker on www.c-koi.fr

Runs the production build, the server and its own database on ports 80 (redirects to HTTPS) and 443, reachable from this machine only. Route both names to it in `/etc/hosts`:

```
127.0.0.1 www.c-koi.fr
127.0.0.1 ws.c-koi.fr
```

With `client/.env` and `server/.env` filled in and [mkcert](https://github.com/FiloSottile/mkcert) installed (`mkcert -install` once):

```bash
./scripts/local-up.sh
```

Then open https://www.c-koi.fr. The site asks for a password, as in production (see [Restricted access](#restricted-access)): the script creates one on its first run, in `docker/htpasswd`, and shows it once. `compose.local.yaml` overrides the URLs of both `.env` files that target the dev servers. Run the script again after changing the code, and stop the stack with `docker compose -f compose.local.yaml down`. To sign in with Spotify there, add `https://www.c-koi.fr/` to the app's Redirect URIs.

## Testing & linting

```bash
cd client && yarn test    # Jest + Testing Library
cd client && yarn lint    # ESLint
cd server && npx eslint . # ESLint (no npm script wired up yet)
cd server && npm test     # Node test runner
```

Server tests that need a database are skipped unless `TEST_DATABASE_URL` points to a disposable one.

Client tests also run in CI on every pull request (`.github/workflows/test-client.yaml`).

Commit messages are linted against [Conventional Commits](https://www.conventionalcommits.org/) on every pull request (`.github/workflows/commitlint.yaml`, via `commitlint.config.js` + a `commit-msg` Husky hook).

## Building for production

```bash
cd client && yarn build   # outputs client/build
```

The server runs as a plain Node process (`node index.js`) or via its Docker image (`server/Dockerfile`, `node:24-alpine`, `npm ci --omit=dev`).

## Deployment

Two independent GitHub Actions pipelines run on every push to `master`, each scoped to its own path:

- **`deploy-client.yaml`** (`client/**`): runs client tests → builds with Rsbuild on the runner → uploads the build as a workflow artifact → rsyncs it over SSH into a new timestamped release directory → flips a `current` symlink to activate it.
- **`deploy-server.yaml`** (`server/**`): builds a Docker image → pushes it to `ghcr.io/laurentchin/blind-test-server` (tagged `latest` and by commit SHA) → SSHes in, pulls the image, writes `.env` from repo/environment variables, applies the database migrations, and replaces the running container.

Both deploy over SSH to the same host, authenticated via `secrets.DEPLOY_SSH_HOST` / `DEPLOY_SSH_USER` / `DEPLOY_SSH_KEY`. The app is live at https://app.c-koi.fr.

### Restricted access

The site asks for a password (HTTP Basic Auth) and asks search engines and AI agents to stay away. [`docker/nginx.conf`](docker/nginx.conf) is the reference; production's web server runs on the host, so its configuration has to be changed there by hand.

Open without the password, on the client's address:

| Path | Why |
| --- | --- |
| `/session/…` | Players join by scanning a QR code |
| `/privacy` | Google's sign-in consent screen links to it |
| `/static/…`, icons, `manifest.json` | Loaded by the two pages above |
| `robots.txt` | A crawler refused with a 401 reads it as "everything is allowed" |
| `/api/auth/callback/…` | Return from Google and Apple sign-in |
| `/.well-known/acme-challenge/…` | Certificate renewal |

The whole game server (`ws.c-koi.fr`: socket.io, music provider tokens, public themes) is open too: the client calls it from another origin, without credentials.

This limits who stumbles on the site; it is not a lock:

- `/session/…` and `/privacy` serve the whole client, so someone who knows either address can move to any screen without the password, and the game server answers them.
- `robots.txt`, `X-Robots-Tag` and the `noindex` meta tag are requests: a robot can ignore them. A crawler that obeys `robots.txt` never reads the other two, so an address linked from elsewhere can still be listed, without its content.
- Google's [brand verification](https://support.google.com/cloud/answer/13807376) requires a home page anyone can see. To get it, open `/` or turn Basic Auth off for the time of the review.

#### On the host

1. Create the password file, outside the served directory. Use the group nginx runs as (the `user` line of `/etc/nginx/nginx.conf`):

   ```bash
   printf '%s:%s\n' <name> "$(openssl passwd -6)" | sudo tee /etc/nginx/c-koi.htpasswd > /dev/null
   sudo chown root:www-data /etc/nginx/c-koi.htpasswd
   sudo chmod 640 /etc/nginx/c-koi.htpasswd
   ```

2. In the `server` block of `www.c-koi.fr`, add the `add_header`, `auth_basic` and `location` directives of the reference, with `auth_basic_user_file /etc/nginx/c-koi.htpasswd;`. Keep its own `listen`, `ssl_*` and `root` lines, proxy to `http://127.0.0.1:<SERVER_PORT>`, and add `proxy_set_header Authorization "";` next to the other proxy headers. Set `root` in the `server` block itself. A regex location matching every path (`~* ^/`) takes over the prefix locations above: make it `location /`, and remove any other regex location it was hiding. A `location` with its own `add_header` drops the server's `X-Robots-Tag`: repeat it there.
3. In the `server` block of `ws.c-koi.fr`, add the `add_header` and `location = /robots.txt` directives.
4. `sudo nginx -t && sudo systemctl reload nginx`
5. Check: `https://www.c-koi.fr/` answers 401; `/robots.txt` and `/privacy` answer 200; all three carry `X-Robots-Tag`.

To change the password, run step 1 again; no reload is needed.

### Database and authentication

Optional, and skipped while the `DATABASE_URL` secret is not set. PostgreSQL runs on the host, outside Docker; its socket directory `/var/run/postgresql` is mounted into the container.

On the host, create the user and the database it owns:

```bash
sudo -u postgres createuser --pwprompt blindtest
sudo -u postgres createdb --owner=blindtest blindtest
```

Allow it to sign in with its password over the socket, with this line in `pg_hba.conf` **above** `local all all peer`, then reload PostgreSQL:

```
local   blindtest   blindtest   scram-sha-256
```

| GitHub setting | Value |
| --- | --- |
| secret `DATABASE_URL` | `postgres://blindtest:<password>@/blindtest?host=/var/run/postgresql` (a hexadecimal password needs no escaping) |
| secret `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
| variable `BETTER_AUTH_URL` | The client's public URL, whose web server has to proxy `/api/auth/` to this server |
| variable `GOOGLE_CLIENT_ID` / secret `GOOGLE_CLIENT_SECRET` | Optional, for Google sign-in |
| variables `APPLE_SIGNIN_CLIENT_ID` / `APPLE_SIGNIN_KEY_ID`, secret `APPLE_SIGNIN_PRIVATE_KEY` | Optional, for Apple sign-in (the secret may be the `.p8` file as is: the workflow escapes its line breaks) |
| secret `RESEND_API_KEY` | A Resend API key limited to sending |
| variable `EMAIL_FROM` | Sender on a domain verified in Resend (SPF and DKIM records), e.g. `C-KOI <no-reply@your-domain>` |

The web server in front of `/api/auth/` must pass the client's address in `X-Real-IP`, which rate limiting counts on (sign-in links: 5 per hour and per address). With nginx:

```nginx
location /api/auth/ {
    proxy_pass http://127.0.0.1:<SERVER_PORT>;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

The backstage's themes API rides on the same session cookie, so `/api/backstage/` needs the same proxying:

```nginx
location /api/backstage/ {
    proxy_pass http://127.0.0.1:<SERVER_PORT>;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Any other way to reach the server (its own domain, its published port) lets a client choose that header: block `/api/auth/` there.

A change to these settings alone triggers nothing: run the `Deploy server` workflow by hand.

### Database backups

[`scripts/backup-db.sh`](scripts/backup-db.sh) runs nightly on the host. It dumps the database with `pg_dump`, checks that the dump reads back, and uploads it to an [OVHcloud Object Storage](https://docs.ovhcloud.com/en/guides/storage-and-backup/object-storage/s3-faq) bucket. The host's credentials can only write: keeping and deleting backups is up to the bucket, so a compromised host cannot erase them.

In the OVHcloud control panel (Public Cloud project > Object Storage):

1. **Users**: create two S3 users, one to own the bucket and manage it, one for the host (`backup-writer`). Write down their keys: the secret is shown only once.
2. **Containers**: create a bucket of the Standard class, e.g. in `gra`, owned by the first user, with **Versioning** then **Object Lock** enabled. Object Lock can only be enabled at creation.
3. In the bucket's Overview tab > Security > Object Lock, apply a default retention: Governance, 30 days.
4. In its Lifecycle tab, add a rule that expires objects after 31 days and deletes noncurrent versions after 1 day.
5. Back in **Users**, import this policy on `backup-writer` (it replaces the default one). If OVHcloud does not apply it, the "Read and write" role on the bucket works too: Object Lock still prevents deletion.

```json
{
  "Statement": [
    {
      "Sid": "WriteBackups",
      "Effect": "Allow",
      "Action": ["s3:PutObject"],
      "Resource": ["arn:aws:s3:::<bucket>/*"]
    }
  ]
}
```

On the host, install the script, its configuration and the cron job. The job runs as `postgres`, which signs in to the database over the socket without a password:

```bash
sudo apt install rclone
sudo install -m 755 backup-db.sh /usr/local/bin/c-koi-backup   # copied from scripts/
sudo install -d -m 700 -o postgres /etc/c-koi
sudo install -m 600 -o postgres /dev/null /etc/c-koi/backup.env
sudoedit /etc/c-koi/backup.env
echo '15 3 * * * postgres /usr/local/bin/c-koi-backup /etc/c-koi/backup.env' | sudo tee /etc/cron.d/c-koi-backup
```

```
BACKUP_S3_ENDPOINT=https://s3.gra.io.cloud.ovh.net
BACKUP_S3_REGION=gra
BACKUP_S3_BUCKET=<bucket>
BACKUP_S3_ACCESS_KEY_ID=<backup-writer access key>
BACKUP_S3_SECRET_ACCESS_KEY=<backup-writer secret key>
```

Run it once by hand with `sudo -u postgres /usr/local/bin/c-koi-backup /etc/c-koi/backup.env`. Each run logs to syslog under `c-koi-backup` (`journalctl -t c-koi-backup`), including failures.

To restore, download a dump from the control panel (or with the managing user's keys), then load it into an empty database owned by `blindtest`, server stopped:

```bash
docker stop blind-test-server
sudo -u postgres dropdb blindtest
sudo -u postgres createdb --owner=blindtest blindtest
sudo -u postgres pg_restore --no-owner --role=blindtest -d blindtest < blindtest-<date>.dump
docker start blind-test-server
```

## License

[MIT](LICENSE) © Laurent Janet
