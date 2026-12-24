
# For every user: now if logged in, else at the next login.
systemctl --global enable backup-manager.service || true
if [ -d /run/systemd/system ]; then
  deb-systemd-invoke --user daemon-reload || true
  deb-systemd-invoke --user restart backup-manager.service || true
fi
