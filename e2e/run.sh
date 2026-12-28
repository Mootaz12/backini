#!/usr/bin/env bash
# Backs up and restores real servers, from a daemon that has no pg_dump.
set -uo pipefail
cd "$(dirname "$0")"

# Their exact images are downloaded: the oldest and a usual one.
TESTED_RESTORES=' 9.6 17 '
VERSIONS=${*:-9.6 13 14 15 16 17 18 19}
NETWORK=backup-manager-e2e_internet
logs=$(mktemp -d)

compose() { docker compose --progress quiet "$@"; }
cli() { compose exec -T daemon node /app/cli/dist/main.js "$@"; }
sql() { compose exec -T "postgres-$1" psql -qAt -v ON_ERROR_STOP=1 -U postgres "${@:2}"; }
fail() { echo "FAIL  $*"; exit 1; }

cleanup() {
  compose down --volumes --remove-orphans
  rm -rf "$logs"
}
trap cleanup EXIT

# Prints its id.
add_database() {
  cli databases add --name "$1" --host "postgres-$2" --database shop \
    --user postgres --tag prod "${@:3}" --password <<<secret |
    grep -oE '[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}'
}

# Prints the files of the last backups (1 by default), or why they failed.
last_backups() {
  cli databases backups "$1" | grep "│ [0-$((${2:-1} - 1))] " | grep -oE "/backups/[^',]+|pg_dump [0-9]+ \(.*[^ │]"
}

restore() {
  local version=$1 file=$2 database=$3
  sql "$version" -c "CREATE DATABASE $database"
  if [[ $file == *.sql ]]; then
    sql "$version" -d "$database" -f "$file" >/dev/null
  else
    compose exec -T "postgres-$version" \
      pg_restore --exit-on-error -U postgres -d "$database" "$file"
  fi
}

check_version() {
  local version=$1 id files file expected extension backup tested=--no-test-restore
  [[ $TESTED_RESTORES == *" $version "* ]] && tested=--test-restore
  sql "$version" -d shop -f - <seed.sql >/dev/null || fail "$version seed"
  cli databases test --host "postgres-$version" --database shop \
    --user postgres --password <<<secret || fail "$version test"
  id=$(add_database "PostgreSQL $version" "$version" "$tested") || fail "$version add"

  for format in sql compressed both; do
    cli databases update "$id" --backup-format "$format" >/dev/null
    backup=$(cli databases backup "$id" 2>&1) || fail "$version $format backup: $backup"
    [[ $tested == --no-test-restore || $backup == *"'Restored'"* && $backup != *'Not tested'* ]] ||
      fail "$version $format restore test: $backup"
    files=$(last_backups "$id" "$([[ $format == both ]] && echo 2 || echo 1)")
    for file in $files; do
      extension=${file##*.}
      restore "$version" "$file" "${format}_$extension" || fail "$version $format restore"
    done
  done

  expected=$(sql "$version" -d shop -f - <fingerprint.sql) || fail "$version fingerprint"
  [[ $(wc -l <<<"$expected") == 7 ]] || fail "$version fingerprint: $expected"
  for restored in sql_sql compressed_bak both_bak both_sql; do
    [[ $(sql "$version" -d "$restored" -f - <fingerprint.sql) == "$expected" ]] ||
      fail "$version $restored: the data differs"
  done
  echo "OK    PostgreSQL $version: .sql, .bak and both restored, same data$([[ $tested == --test-restore ]] && echo ', tested by the daemon')"
}

check_offline() {
  local version=$1 id message
  id=$(add_database Offline "$version" --no-test-restore) || fail "offline add"
  cli databases backup "$id" >/dev/null 2>&1 && fail "backup without a tool"
  message=$(last_backups "$id")
  [[ $message == 'pg_dump '*'Failed to fetch'* ]] || fail "offline message: $message"
  echo "OK    No internet: $message"
}

check_schedule() {
  local version=$1 id file
  id=$(add_database Scheduled "$version" --no-test-restore) || fail "schedule add"
  cli databases schedule "$id" --cron '* * * * *' >/dev/null
  for _ in $(seq 80); do
    file=$(last_backups "$id")
    [[ $file == /backups/* ]] && break
    sleep 1
  done
  [[ $file == /backups/* ]] || fail "no scheduled backup"
  cli databases schedule "$id" --remove >/dev/null
  echo "OK    Schedule: ran by itself on PostgreSQL $version"
}

# With the sqlite3 command, which the daemon does not use.
check_sqlite() {
  local id backup file files expected
  lite() { compose exec -T daemon sqlite3 "$@"; }
  lite /data/shop.db <seed-sqlite.sql || fail "SQLite seed"
  cli databases test --engine sqlite --database /data/shop.db || fail "SQLite test"
  cli databases test --engine sqlite --database /data/none.db >/dev/null 2>&1 && fail "SQLite missing file"
  compose exec -T daemon test ! -e /data/none.db || fail "SQLite file created"
  id=$(cli databases add --name SQLite --engine sqlite --database /data/shop.db \
    --tag prod --backup-format both | grep -oE '[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}') || fail "SQLite add"
  backup=$(cli databases backup "$id" 2>&1) || fail "SQLite backup: $backup"
  [[ $(grep -c "'Restored'" <<<"$backup") == 2 ]] || fail "SQLite restore test: $backup"
  files=$(last_backups "$id" 2)
  [[ $(wc -l <<<"$files") == 2 ]] || fail "SQLite files: $files"
  compose exec -T daemon sh -c "sqlite3 /data/sql.db <'$(grep 'sql$' <<<"$files")' &&
    gunzip <'$(grep 'bak$' <<<"$files")' >/data/bak.db" || fail "SQLite restore"
  expected=$(lite /data/shop.db .dump | sort | sha256sum)
  for file in sql bak; do
    [[ $(lite "/data/$file.db" .dump | sort | sha256sum) == "$expected" ]] || fail "SQLite $file: the data differs"
    [[ $(lite "/data/$file.db" 'PRAGMA integrity_check; PRAGMA user_version;' | xargs) == 'ok 7' ]] || fail "SQLite $file: damaged"
    [[ $(lite "/data/$file.db" "SELECT count(*) FROM search('café')") == 20000 ]] || fail "SQLite $file: search"
  done
  cli databases update "$id" --backup-folder /data/none >/dev/null 2>&1 && fail "missing backup folder"
  compose exec -T daemon mkdir /data/chosen
  cli databases update "$id" --backup-folder /data/chosen >/dev/null || fail "backup folder"
  cli databases backup "$id" >/dev/null 2>&1 || fail "backup in a chosen folder"
  [[ $(compose exec -T daemon ls /data/chosen | wc -l) == 2 ]] || fail "chosen folder: wrong files"
  echo "OK    SQLite: .sql and .bak restored, same data, tested by the daemon, also in a chosen folder"
}

read -r first _ <<<"$VERSIONS"
# shellcheck disable=SC2086
if ! compose up --build --wait daemon $(printf "postgres-%s " $VERSIONS) >"$logs/up" 2>&1; then
  tail -40 "$logs/up"
  exit 1
fi
compose exec -T daemon sh -c '! command -v pg_dump && ! ls /usr/lib/postgresql 2>/dev/null' ||
  fail 'the daemon has a pg_dump already'
status=$(compose exec -T daemon node -e "require('https').get({ host: '127.0.0.1', port: 4310, path: '/api/tags', rejectUnauthorized: false }, (r) => { console.log(r.statusCode); process.exit(); })")
[[ $status == 401 ]] || fail "an unknown client gets $status"
token=$(cli token e2e 2>/dev/null) || fail 'token'
cli connect <<<"$token" >/dev/null || fail 'connect'
cli connect <<<"$token" >/dev/null 2>&1 && fail 'the token works twice'
echo "OK    The CLI joined with a token, once"
echo "OK    The daemon has no pg_dump, and runs as $(compose exec -T daemon id -un)"
[[ $(compose exec -T daemon podman info --format '{{.Host.Security.Rootless}}') == true ]] ||
  fail 'Podman does not run without root'
compose exec -T daemon test ! -e /var/run/docker.sock || fail 'the daemon reaches Docker'
echo "OK    It tests restores with its own $(compose exec -T daemon podman --version), without root"

docker network disconnect "$NETWORK" "$(compose ps -q daemon)"
(check_offline "$first") || exit 1
docker network connect "$NETWORK" "$(compose ps -q daemon)"

declare -A jobs
(check_schedule "$first") >"$logs/schedule" 2>&1 &
jobs[schedule]=$!
(check_sqlite) >"$logs/sqlite" 2>&1 &
jobs[sqlite]=$!
for version in $VERSIONS; do
  (check_version "$version") >"$logs/$version" 2>&1 &
  jobs[$version]=$!
done

status=0
for job in $VERSIONS sqlite schedule; do
  if wait "${jobs[$job]}"; then
    grep '^OK' "$logs/$job"
  else
    status=1
    cat "$logs/$job"
  fi
done
for version in $VERSIONS; do
  [[ $TESTED_RESTORES != *" $version "* ]] || cli images | grep -q "'postgres:$version\.[0-9]*-alpine'" ||
    { echo "FAIL  $version: its image is not listed"; status=1; }
done
echo "      Downloaded: $(compose exec -T daemon ls /data/tools/postgres | sort -n | xargs)"
((status)) && compose logs daemon | grep -E "WARN|ERROR" | tail -20
exit $status
