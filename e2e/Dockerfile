# The daemon and the CLI, on an Ubuntu 24.04 that has no pg_dump.
# The two libraries are on any usual Debian or Ubuntu; pg_dump needs them.
# sqlite3 only checks the restores: the daemon does not use it.
FROM ubuntu:24.04

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    ca-certificates libatomic1 libgssapi-krb5-2 libldap2 sqlite3 \
    podman uidmap libcap2-bin \
  && rm -rf /var/lib/apt/lists/*

# Without SYS_ADMIN, a container allows them only as capabilities.
RUN chmod u-s /usr/bin/newuidmap /usr/bin/newgidmap \
  && setcap cap_setuid+ep /usr/bin/newuidmap \
  && setcap cap_setgid+ep /usr/bin/newgidmap

COPY --from=node:26.15.1-trixie-slim /usr/local/bin/node /usr/local/bin/node
COPY --from=node:26.15.1-trixie-slim /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
  && npm install -g pnpm@12.30.1 \
  && install -d -o ubuntu -g ubuntu /app /data /backups \
    /home/ubuntu/.local /home/ubuntu/.local/share \
    /home/ubuntu/.local/share/containers

USER ubuntu
WORKDIR /app
ENV ELECTRON_SKIP_BINARY_DOWNLOAD=1

COPY --chown=ubuntu . .
RUN pnpm install --frozen-lockfile \
  && pnpm --filter @backup-manager/daemon --filter @backup-manager/cli build

ENV DB_PATH=/data/backup-manager.sqlite \
  SECRET_KEY_PATH=/data/secret.key \
  TOOLS_DIR=/data/tools \
  BACKUPS_DIR=/backups

WORKDIR /app/daemon
CMD ["sh", "-c", "pnpm migration:run && exec node dist/main"]
