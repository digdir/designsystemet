import { defineConfig } from 'tsdown';

// An extension is installed without its dependencies, so everything but VS Code itself is bundled.
// The server is its own file, as it runs in its own process.
export default defineConfig({
  entry: { extension: './src/extension.ts', server: './src/server.ts' },
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  external: ['vscode'],
  noExternal: [/^(?!vscode$)/],
  dts: false,
  sourcemap: false,
  fixedExtension: false,
  clean: true,
  // The manifest and the variables to use where a project has none
  copy: [
    'node_modules/@digdir/designsystemet-css/dist/manifest.json',
    'node_modules/@digdir/designsystemet-css/dist/theme/designsystemet.css',
    'node_modules/@digdir/designsystemet-css/dist/src/index.css',
  ],
});
