#!/usr/bin/env bash
# Makes the .deb. Not while `pnpm daemon` runs: it replaces daemon/dist.
set -euo pipefail
cd "$(dirname "$0")/.."
export VERSION=${1:-0.0.0}
build=$PWD/packaging/build
server=$build/server
rm -rf "$build" packaging/dist
mkdir -p "$server/cli"

for app in daemon cli desktop; do
  pnpm --filter "@backup-manager/$app" build
done

pnpm --filter @backup-manager/daemon --prod --legacy deploy "$server/daemon"
# Its sources, and its builds for other systems.
sqlite=$(realpath "$server/daemon/node_modules/better-sqlite3")
rm -rf "$sqlite"/{deps,src}
find "$sqlite/prebuilds" -type f ! -name linux-x64.node -delete
mkdir "$server/daemon/dist"
cp daemon/dist/main.js "$server/daemon/dist/"
# Where the daemon looks for them.
pnpm esbuild daemon/src/database/migrations/*.ts --format=cjs --platform=node \
  --outdir="$server/daemon/database/migrations" --log-level=warning
cp cli/dist/main.js "$server/cli/main.js"
cp "$(node -p process.execPath)" "$server/node"
cp packaging/backup-manager-daemon "$server/"

# electron-builder's own script, then ours.
builder=$(cd desktop && node -p "require('node:module').createRequire(require.resolve('electron-builder')).resolve('app-builder-lib/package.json')")
cat "$(dirname "$builder")/templates/linux/after-install.tpl" packaging/after-install.sh \
  >"$build/after-install.sh"

cd desktop
pnpm electron-builder --linux deb --x64 --publish never \
  --config ../packaging/electron-builder.yml -c.extraMetadata.version="$VERSION"
