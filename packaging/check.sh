#!/usr/bin/env bash
# Installs the package for real, uses it, then removes it. For CI only.
set -euo pipefail
[[ ${CI:-} ]] || { echo 'Only for CI: it changes the computer'; exit 1; }
cd "$(dirname "$0")"
deb=$(realpath dist/*.deb)
data=$HOME/.local/share/backup-manager
fail() { echo "FAIL  $*"; journalctl --user -u backup-manager -n 30 --no-pager || true; exit 1; }
wait_for_daemon() {
  for _ in $(seq 60); do
    backup-manager databases list >/dev/null 2>&1 && return
    sleep 0.5
  done
  fail 'the daemon does not answer'
}

# The user's services, without a login.
sudo loginctl enable-linger "$USER"
export XDG_RUNTIME_DIR=/run/user/$UID
for _ in $(seq 20); do [[ -S $XDG_RUNTIME_DIR/bus ]] && break; sleep 0.5; done

sudo apt-get install -y "$deb" >/dev/null
wait_for_daemon
[[ $(backup-manager --version) == $(dpkg-deb -f "$deb" Version) ]] || fail 'wrong version'
[[ $(curl -s http://127.0.0.1:4310/api/docs-json) == *"\"version\":\"$(backup-manager --version)\""* ]] || fail 'wrong version in the API docs'
echo "OK    Installed $(backup-manager --version), and the daemon started"

'/opt/Backup Manager/resources/server/node' -e \
  "new (require('node:sqlite').DatabaseSync)('/tmp/shop.db').exec('CREATE TABLE a (b)')"
id=$(backup-manager databases add --name Shop --tag local --engine sqlite --database /tmp/shop.db |
  grep -oE '[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}') || fail 'add'
backup=$(backup-manager databases backup "$id" 2>&1) || fail "backup: $backup"
[[ $(grep -c "'Restored'" <<<"$backup") == 2 ]] || fail "restore test: $backup"
[[ $(stat -c %a "$data") == 700 ]] || fail 'others can read the data'
echo 'OK    Backed up a database, and restored it'

status=0
timeout 10 xvfb-run -a backup-manager-desktop >/tmp/desktop.log 2>&1 || status=$?
[[ $status == 124 ]] || fail "the app stopped ($status): $(tail -5 /tmp/desktop.log)"
echo 'OK    The desktop app runs'

pid() { systemctl --user show -p MainPID --value backup-manager; }
before=$(pid)
sudo apt-get install -y --reinstall "$deb" >/dev/null
wait_for_daemon
[[ $(pid) != "$before" ]] || fail 'not restarted'
backup-manager databases list | grep -q Shop || fail 'the data is lost'
echo 'OK    An upgrade restarts the daemon, and keeps its data'

sudo apt-get remove -y backup-manager >/dev/null
if systemctl --user is-active backup-manager >/dev/null; then fail 'still running'; fi
[[ -f $data/backup-manager.sqlite ]] || fail 'the data was removed'
echo 'OK    Removing it stops the daemon, and keeps its data'
