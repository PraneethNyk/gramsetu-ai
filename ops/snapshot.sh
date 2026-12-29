#!/usr/bin/env bash
# Operate on an explicitly selected PostgreSQL database. Keep all exports private.
set -euo pipefail
umask 077
: "${PGHOST:?Set PGHOST, PGUSER and PGDATABASE for the intended database.}"
: "${PGUSER:?Set PGUSER}"
: "${PGDATABASE:?Set PGDATABASE}"
case "$PGHOST" in
 localhost|127.0.0.1|::1) ;;
 *) export PGSSLMODE=verify-full; export PGSSLROOTCERT="${PGSSLROOTCERT:-/etc/ssl/certs/ca-certificates.crt}" ;;
esac
if [[ $# -ne 2 || "$2" != /* || "$2" != *.dump ]]; then
  echo 'Use export or restore, followed by an absolute .dump path on private encrypted storage.' >&2
  exit 1
fi
file=$(realpath -m "$2")
root=$(realpath "$(dirname "$0")/..")
if [[ "$file" == "$root"/* ]]; then echo 'Keep private data outside this repository.' >&2; exit 1; fi
case "$1" in
 export)
  if [[ -e "$file" ]]; then echo 'Use a new file name.' >&2; exit 1; fi
  tmp=$(mktemp "$(dirname "$file")/.snapshot.XXXXXXXX")
  trap 'rm -f "$tmp"' EXIT
  pg_dump --format=custom --no-owner --no-acl --table="public.gs_*" --exclude-table-data=public.gs_sessions --exclude-table-data=public.gs_challenges --exclude-table-data=public.gs_rooms --exclude-table-data=public.gs_limits --file="$tmp"
  pg_restore --list "$tmp" > "$tmp.list"
  trap 'rm -f "$tmp" "$tmp.list"' EXIT
  for table in accounts market settings usage clock jobs listings places events replays; do
    grep -q "TABLE DATA public gs_$table " "$tmp.list"
  done
  if grep -Eq 'TABLE DATA public gs_(sessions|challenges|rooms|limits) ' "$tmp.list"; then exit 1; fi
  ln "$tmp" "$file"
  echo 'Created a private snapshot without active sessions.'
  ;;
 restore)
  test -s "$file"
  if [[ "$(psql -XAqt -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM pg_tables WHERE schemaname = 'public'")" != 0 ]]; then
    echo 'Restore requires an empty destination.' >&2
    exit 1
  fi
  pg_restore --no-owner --no-acl --single-transaction --exit-on-error --dbname="$PGDATABASE" "$file"
  psql -XAqt -v ON_ERROR_STOP=1 -c 'SELECT rev, (SELECT count(*) FROM gs_accounts), (SELECT count(*) FROM gs_sessions) FROM gs_clock WHERE slot=1'
  ;;
 *) echo 'Expected export or restore.' >&2; exit 1 ;;
esac
