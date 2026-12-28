# Shared by the tests of each kind of database.
set -uo pipefail
cd "$(dirname "$0")"

NETWORK=backini-e2e_internet
UUID='[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}'
logs=$(mktemp -d)
declare -A jobs

compose() { docker compose --progress quiet "$@"; }
cli() { compose exec -T daemon node /app/cli/dist/main.js "$@"; }
fail() { echo "FAIL  $*"; exit 1; }

cleanup() { compose down --volumes --remove-orphans; }
trap cleanup EXIT

# Starts these servers with the daemon, and connects the CLI.
start() {
  local token
  if ! compose up --build --wait daemon "$@" >"$logs/up" 2>&1; then
    tail -40 "$logs/up"
    exit 1
  fi
  token=$(cli token e2e 2>/dev/null) || fail 'token'
  cli connect <<<"$token" >/dev/null || fail 'connect'
  cli connect <<<"$token" >/dev/null 2>&1 && fail 'the token works twice'
  echo "OK    The CLI joined with a token, once"
}

# Runs a check beside the others: its name, then the command.
begin() {
  ("${@:2}") >"$logs/$1" 2>&1 &
  jobs[$1]=$!
}

# Prints how these ended, and fails if one did.
finish() {
  local job status=0
  for job in "$@"; do
    if wait "${jobs[$job]}"; then
      grep '^OK' "$logs/$job"
    else
      status=1
      cat "$logs/$job"
    fi
  done
  ((status)) && compose logs daemon | grep -E "WARN|ERROR" | tail -20
  return $status
}

# What the containers of the daemon are doing: why a restore test failed.
show_containers() {
  compose exec -T daemon sh -c 'podman ps --all; ps -eo pid,stat,etimes,label:30,args | cut -c1-180
    for id in $(podman ps --all --quiet); do podman logs "$id" 2>&1 | tail -30; done'
}

# Prints the files of the last backups (1 by default), or why they failed.
last_backups() {
  cli databases backups "$1" | grep "│ [0-$((${2:-1} - 1))] " | grep -oE "/backups/[^',]+|pg_dump [0-9]+ \(.*[^ │]"
}

# Waits for the backup of each minute, newer than the last one.
check_schedule() {
  local id=$1 name=$2 before file
  before=$(last_backups "$id")
  cli databases schedule "$id" --cron '* * * * *' >/dev/null
  for _ in $(seq 100); do
    file=$(last_backups "$id")
    [[ $file == /backups/* && $file != "$before" ]] && break
    sleep 1
  done
  [[ $file == /backups/* && $file != "$before" ]] || fail "$name: no scheduled backup"
  cli databases schedule "$id" --remove >/dev/null
  echo "OK    Schedule: ran by itself on $name"
}
