#!/usr/bin/env bash
# Builds and starts compose.local.yaml, creating its certificate if needed.
set -e

cd "$(dirname "${BASH_SOURCE[0]}")/.."

for env_file in client/.env server/.env; do
  if [ ! -f "$env_file" ]; then
    echo "Missing $env_file (see README, Setup)." >&2
    exit 1
  fi
done

if [ ! -f docker/certs/c-koi.pem ] || [ ! -f docker/certs/c-koi-key.pem ]; then
  if ! command -v mkcert >/dev/null 2>&1; then
    echo "mkcert is required: brew install mkcert && mkcert -install" >&2
    exit 1
  fi
  mkdir -p docker/certs
  mkcert -cert-file docker/certs/c-koi.pem -key-file docker/certs/c-koi-key.pem \
    www.c-koi.fr ws.c-koi.fr
fi

if [ ! -f docker/htpasswd ]; then
  password=$(openssl rand -hex 12)
  # Readable by the nginx workers of the container, hence no restrictive mode.
  printf 'c-koi:%s\n' "$(openssl passwd -apr1 "$password")" > docker/htpasswd
  echo "Basic Auth of the local stack, shown only once: c-koi / $password"
  echo "Delete docker/htpasswd to get a new one."
fi

docker compose -f compose.local.yaml up -d --build "$@"
