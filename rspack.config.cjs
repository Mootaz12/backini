// Nest CLI rspack builder hook (nest-cli.json -> builder.options.configPath).
// Keeps every npm dependency out of the bundle: in this pnpm workspace they
// live in each package's node_modules, not just the root one, which is
// all the CLI default looks at. The runtime image installs them.
const { join } = require('node:path');
const { DefinePlugin } = require('@rspack/core');
const nodeExternals = require('webpack-node-externals');

const workspaceModuleDirs = ['daemon', 'shared/common', 'shared/nest'].map(
  (pkg) => join(__dirname, pkg, 'node_modules'),
);

module.exports = (options) => ({
  ...options,
  plugins: [
    ...options.plugins,
    new DefinePlugin({
      'process.env.VERSION': JSON.stringify(process.env.VERSION ?? 'dev'),
    }),
  ],
  externals: [
    nodeExternals({
      additionalModuleDirs: workspaceModuleDirs,
      // Workspace packages (shared/*) are TS source: bundled, never required.
      allowlist: [/^@backup-manager\//],
    }),
  ],
  // Drops the shared packages' modules an app doesn't use (package.json
  // "sideEffects"), so an app only requires the dependencies it needs.
  optimization: { ...options.optimization, sideEffects: true },
});
