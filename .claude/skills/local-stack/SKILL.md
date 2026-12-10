---
name: local-stack
description: This skill should be used when the user asks to start, restart, rebuild, stop or check the local Docker stack, e.g. "lance docker", "arrête docker", "start/stop the local stack", "run the app on www.c-koi.fr".
version: 1.0.0
---

# Local Docker stack

Runs the whole app on https://www.c-koi.fr (ports 80 and 443, this machine only) from `compose.local.yaml`. See the README, "Running with Docker on www.c-koi.fr". Run every command from the repository root.

`compose.yaml` is something else: the database of the dev servers. Leave it alone.

## Start, or rebuild after a change

```bash
./scripts/local-up.sh
```

The script needs `client/.env` and `server/.env`. They are gitignored, so a new worktree has none: copy them from the main checkout, without printing their content.

Then check that it answers:

```bash
docker compose -f compose.local.yaml ps -a
curl -sS -o /dev/null -w '%{http_code}\n' https://www.c-koi.fr/
docker compose -f compose.local.yaml logs --tail 20 server
```

`migrate` exiting with code 0 is expected. Report any `ERROR` line of the server.

The in-app browser blocks the scripts of this address (`ERR_BLOCKED_BY_CLIENT`) and shows a blank page: this is not a failure of the stack.

## Stop

```bash
docker compose -f compose.local.yaml down
```

The database volume is kept. Do not add `-v`, which erases it, unless the user asks to reset the database.
