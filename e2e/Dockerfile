# The daemon and the CLI, on a system that has no pg_dump.
# The two libraries are on any usual Debian or Ubuntu; pg_dump needs them.
# sqlite3 only checks the restores: the daemon does not use it.
FROM node:26.15.1-trixie-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    ca-certificates libgssapi-krb5-2 libldap2 sqlite3 \
  && rm -rf /var/lib/apt/lists/* \
  && npm install -g pnpm@12.30.1 \
  && install -d -o node -g node /app /data /backups

# To test the restores, in containers of the host.
COPY --from=docker:29-cli /usr/local/bin/docker /usr/local/bin/docker

USER node
WORKDIR /app
ENV ELECTRON_SKIP_BINARY_DOWNLOAD=1

COPY --chown=node . .
RUN pnpm install --frozen-lockfile \
  && pnpm --filter @backup-manager/daemon --filter @backup-manager/cli build

ENV DB_PATH=/data/backup-manager.sqlite \
  SECRET_KEY_PATH=/data/secret.key \
  TOOLS_DIR=/data/tools \
  BACKUPS_DIR=/backups

WORKDIR /app/daemon
CMD ["sh", "-c", "pnpm migration:run && exec node dist/main"]
