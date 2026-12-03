#!/usr/bin/env bash
# Dumps the production database and uploads the dump to S3-compatible object
# storage (OVHcloud Object Storage). Meant to run nightly from cron, as the
# `postgres` system user so pg_dump signs in over the socket without a password.
#
# Usage: backup-db.sh [config file]
#
# The config file, or the environment, provides:
#   BACKUP_S3_ENDPOINT           e.g. https://s3.gra.io.cloud.ovh.net
#   BACKUP_S3_REGION             e.g. gra
#   BACKUP_S3_BUCKET
#   BACKUP_S3_ACCESS_KEY_ID
#   BACKUP_S3_SECRET_ACCESS_KEY
#   PGDATABASE                   optional, defaults to blindtest; any other
#                                libpq variable (PGHOST, PGUSER...) works too
#
# Retention is the bucket's job (Object Lock and a lifecycle rule): these
# credentials only need to write, never to list, read or delete.
set -euo pipefail

if [[ $# -gt 0 ]]; then
  set -a
  # shellcheck source=/dev/null
  . "$1"
  set +a
fi

: "${BACKUP_S3_ENDPOINT:?}" "${BACKUP_S3_REGION:?}" "${BACKUP_S3_BUCKET:?}"
: "${BACKUP_S3_ACCESS_KEY_ID:?}" "${BACKUP_S3_SECRET_ACCESS_KEY:?}"
export PGDATABASE="${PGDATABASE:-blindtest}"

log() {
  echo "$*"
  logger -t c-koi-backup -- "$*" 2>/dev/null || true
}
trap 'log "Backup failed at line $LINENO"' ERR

workdir=$(mktemp -d)
trap 'rm -rf "$workdir"' EXIT
name="$PGDATABASE-$(date -u +%Y%m%dT%H%M%SZ).dump"
dump="$workdir/$name"

# The custom format is compressed and restores with pg_restore, table by table
# if need be. Dumping to a file first means a failed dump never gets uploaded,
# and reading its table of contents back catches a truncated one.
pg_dump --format=custom --file="$dump"
pg_restore --list "$dump" >/dev/null

# rclone takes its remote from the environment, no config file needed. The
# flags skip every request that needs more than the right to write objects.
export RCLONE_CONFIG_BACKUP_TYPE=s3
export RCLONE_CONFIG_BACKUP_PROVIDER=Other
export RCLONE_CONFIG_BACKUP_ENDPOINT="$BACKUP_S3_ENDPOINT"
export RCLONE_CONFIG_BACKUP_REGION="$BACKUP_S3_REGION"
export RCLONE_CONFIG_BACKUP_ACCESS_KEY_ID="$BACKUP_S3_ACCESS_KEY_ID"
export RCLONE_CONFIG_BACKUP_SECRET_ACCESS_KEY="$BACKUP_S3_SECRET_ACCESS_KEY"

rclone copyto --config "" "$dump" "backup:$BACKUP_S3_BUCKET/$name" \
  --s3-no-check-bucket --s3-no-head --no-check-dest

log "Uploaded $name ($(wc -c <"$dump" | tr -d ' ') bytes) to $BACKUP_S3_BUCKET"
