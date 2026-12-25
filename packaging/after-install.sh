
# What apt leaves when Ubuntu's backup-manager replaced our former package.
rm -f /etc/systemd/user/default.target.wants/backup-manager.service
if [ -d /run/systemd/system ]; then
  deb-systemd-invoke --user stop backup-manager.service 2>/dev/null || true
fi
# For every user: now if logged in, else at the next login.
systemctl --global enable backini.service || true
if [ -d /run/systemd/system ]; then
  deb-systemd-invoke --user daemon-reload || true
  deb-systemd-invoke --user restart backini.service || true
fi
