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
        // Figma rejects code with `import(` anywhere, also in comments, e.g. colorjs.io's JSDoc types, which the
        // unminified development build keeps. License comments are kept, in the release build too.
        comments: { legal: true, annotation: false, jsdoc: false },
        codeSplitting: false,
        entryFileNames: '[name].js',
      },
    },
  },
}));
