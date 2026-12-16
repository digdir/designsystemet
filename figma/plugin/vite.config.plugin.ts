import path from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  build: {
    minify: mode === 'production',
    sourcemap: mode !== 'production' ? 'inline' : false,
    target: 'es2022',
    outDir: path.resolve('dist'),
    emptyOutDir: false,
    rolldownOptions: {
      input: path.resolve('src/plugin/code.ts'),
      output: {
        // Figma rejects code with `import(` anywhere, also in comments, e.g. colorjs.io's JSDoc types. The release
        // build is minified, but the development build isn't.
        comments: false,
        codeSplitting: false,
        entryFileNames: '[name].js',
      },
    },
  },
}));
