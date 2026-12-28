
# For every user: now if logged in, else at the next login.
systemctl --global enable backini.service || true
if [ -d /run/systemd/system ]; then
  deb-systemd-invoke --user daemon-reload || true
  deb-systemd-invoke --user restart backini.service || true
fi
