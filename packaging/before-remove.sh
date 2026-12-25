#!/bin/sh
# An upgrade restarts it instead.
[ "$1" = remove ] || exit 0
if [ -d /run/systemd/system ]; then
  deb-systemd-invoke --user stop backini.service || true
fi
systemctl --global disable backini.service || true
