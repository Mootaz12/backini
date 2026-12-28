#!/usr/bin/env bash
# Installs the package for real, uses it, then removes it. For CI only.
set -euo pipefail
[[ ${CI:-} ]] || { echo 'Only for CI: it changes the computer'; exit 1; }
cd "$(dirname "$0")"
deb=$(realpath dist/*.deb)
data=$HOME/.local/share/backini
fail() { echo "FAIL  $*"; journalctl --user -u backini -n 30 --no-pager || true; exit 1; }
wait_for_daemon() {
  for _ in $(seq 60); do
    curl -sk https://127.0.0.1:4310/api/docs-json >/dev/null && return
    sleep 0.5
  done
  fail 'the daemon does not answer'
}

# The user's services, without a login.
sudo loginctl enable-linger "$USER"
export XDG_RUNTIME_DIR=/run/user/$UID
for _ in $(seq 20); do [[ -S $XDG_RUNTIME_DIR/bus ]] && break; sleep 0.5; done

# apt would replace ours with a newer one of the same name.
sudo apt-get update >/dev/null
[[ -z $(apt-cache madison backini) ]] || fail 'Ubuntu has a package of this name'

sudo apt-get install -y "$deb" >/dev/null
wait_for_daemon
[[ $(systemctl --user is-active backini) == active ]] || fail 'the daemon does not run'
[[ $(curl -sk -o /dev/null -w '%{http_code}' https://127.0.0.1:4310/api/tags) == 401 ]] || fail 'answers an unknown client'
token=$(backini token CI 2>/dev/null) || fail 'token'
backini connect <<<"$token" >/dev/null || fail 'connect'
[[ $(backini clients list) == *"'CI'"*"'admin'"* ]] || fail 'the first client is not an admin'
echo 'OK    The command connected with a token'

[[ $(backini --version) == $(dpkg-deb -f "$deb" Version) ]] || fail 'wrong version'
[[ $(curl -sk https://127.0.0.1:4310/api/docs-json) == *"\"version\":\"$(backini --version)\""* ]] || fail 'wrong version in the API docs'
echo "OK    Installed $(backini --version), and the daemon started"

'/opt/backini/resources/server/node' -e \
  "new (require('node:sqlite').DatabaseSync)('/tmp/shop.db').exec('CREATE TABLE a (b)')"
id=$(backini databases add --name Shop --tag local --engine sqlite --database /tmp/shop.db |
  grep -oE '[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}') || fail 'add'
backup=$(backini databases backup "$id" 2>&1) || fail "backup: $backup"
[[ $(grep -c "'Restored'" <<<"$backup") == 2 ]] || fail "restore test: $backup"
[[ $(stat -c %a "$data") == 700 ]] || fail 'others can read the data'
echo 'OK    Backed up a database, and restored it'

# The daemon, as a user service, restores it with rootless Podman.
sudo apt-get install -y postgresql >/dev/null
sudo systemctl start postgresql
sudo -u postgres psql -qc "ALTER USER postgres PASSWORD 'secret'"
sudo -u postgres createdb shop
sudo -u postgres psql -qd shop -c 'CREATE TABLE a AS SELECT 1 AS b'
id=$(backini databases add --name Postgres --tag local --host localhost --database shop \
  --user postgres --test-restore --password <<<secret |
  grep -oE '[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}') || fail 'add PostgreSQL'
backup=$(backini databases backup "$id" 2>&1) || fail "PostgreSQL backup: $backup"
[[ $(grep -c "'Restored'" <<<"$backup") == 2 && $backup != *'Not tested'* ]] ||
  fail "PostgreSQL restore test: $backup"
[[ $(backini images) == *"'postgres:"* ]] || fail 'the test image is not listed'
[[ -z $(podman ps --all --quiet) ]] || fail 'a test container is left'
echo 'OK    Backed up PostgreSQL, and restored it with Podman without root'

# Its backup tool runs with Podman too.
sudo apt-get install -y mariadb-server >/dev/null
sudo mariadb -e "CREATE DATABASE shop; CREATE TABLE shop.a (b int);
  CREATE USER backup@'%' IDENTIFIED BY 'secret'; GRANT ALL ON shop.* TO backup@'%'"
id=$(backini databases add --name MariaDB --tag local --engine mariadb --host 127.0.0.1 \
  --database shop --user backup --test-restore --password <<<secret |
  grep -oE '[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}') || fail 'add MariaDB'
backup=$(backini databases backup "$id" 2>&1) || fail "MariaDB backup: $backup"
[[ $(grep -c "'Restored'" <<<"$backup") == 2 && $backup != *'Not tested'* ]] ||
  fail "MariaDB restore test: $backup"
[[ -z $(podman ps --all --quiet) ]] || fail 'a container is left'
echo 'OK    Backed up MariaDB with Podman, and restored it'

status=0
timeout 10 xvfb-run -a backini-desktop >/tmp/desktop.log 2>&1 || status=$?
[[ $status == 124 ]] || fail "the app stopped ($status): $(tail -5 /tmp/desktop.log)"
grep -qx 'Name=backini' /usr/share/applications/backini-desktop.desktop ||
  fail 'the menu shows another name'
echo 'OK    The desktop app runs'

pid() { systemctl --user show -p MainPID --value backini; }
before=$(pid)
sudo apt-get install -y --reinstall "$deb" >/dev/null
wait_for_daemon
[[ $(pid) != "$before" ]] || fail 'not restarted'
backini databases list | grep -q Shop || fail 'the data is lost'
echo 'OK    An upgrade restarts the daemon, and keeps its data'

sudo apt-get remove -y backini >/dev/null
if systemctl --user is-active backini >/dev/null; then fail 'still running'; fi
[[ -f $data/backini.sqlite ]] || fail 'the data was removed'
echo 'OK    Removing it stops the daemon, and keeps its data'
