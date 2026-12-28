#!/usr/bin/env bash
# Backs up and restores real MySQL and MariaDB servers.
# shellcheck source=common.sh
source "$(dirname "$0")/common.sh"

SERVERS=${*:-mysql-5.7 mysql-8.4 mysql-9 mariadb-10.6 mariadb-11}
# Of the user "backup": the images can't be given such a one for root.
PASSWORD='a"#1 é'

# Runs SQL on a database of a server.
sql() {
  local client=mysql
  [[ $1 == mariadb-* ]] && client=mariadb
  compose exec -T -e MYSQL_PWD=secret "$1" $client -h127.0.0.1 -uroot -N "$2"
}

seed() {
  sql "$1" shop <seed-mysql.sql &&
    sql "$1" shop <<<"CREATE USER backup@'%' IDENTIFIED BY '$PASSWORD'; GRANT ALL ON *.* TO backup@'%'"
}

fingerprint() { sql "$1" "$2" <fingerprint-mysql.sql; }

# As the README says to.
restore() {
  local server=$1 file=$2 database=$3
  sql "$server" mysql <<<"CREATE DATABASE $database"
  if [[ $file == *.sql ]]; then
    compose exec -T "$server" cat "$file" | sql "$server" "$database"
  else
    compose exec -T "$server" gunzip -c "$file" | sql "$server" "$database"
  fi
}

check_server() {
  local server=$1 engine=${1%%-*} id backup files file database expected found
  seed "$server" >/dev/null || fail "$server seed"
  id=$(cli databases add --name "$server" --engine "$engine" --host "$server" \
    --database shop --user backup --tag prod --test-restore --password <<<"$PASSWORD" |
    grep -oE "$UUID") || fail "$server add"
  backup=$(cli databases backup "$id" 2>&1) || fail "$server backup: $backup"
  [[ $(grep -c "'Restored'" <<<"$backup") == 2 ]] ||
    fail "$server restore test: $backup $(show_containers)"
  files=$(last_backups "$id" 2)
  [[ $(wc -l <<<"$files") == 2 ]] || fail "$server files: $files"
  expected=$(fingerprint "$server" shop) || fail "$server fingerprint"
  [[ $(wc -l <<<"$expected") -ge 7 ]] || fail "$server fingerprint: $expected"
  for file in $files; do
    database=restored_${file##*.}
    restore "$server" "$file" "$database" || fail "$server ${file##*.} restore"
    found=$(fingerprint "$server" "$database")
    [[ $found == "$expected" ]] ||
      fail "$server ${file##*.}: the data differs: $(diff <(echo "$expected") <(echo "$found"))"
  done
  cli databases update "$id" --no-test-restore >/dev/null
  check_schedule "$id" "$server"
  echo "OK    $server: 2 backups restored, same data, tested by the daemon"
}

# shellcheck disable=SC2086
start $SERVERS
for server in $SERVERS; do
  begin "$server" check_server "$server"
done
# shellcheck disable=SC2086
finish $SERVERS || exit 1
[[ -z $(compose exec -T daemon podman ps --all --quiet) ]] || fail 'a container is left'
echo 'OK    No container is left'
