import autoprefixer from 'autoprefixer';
import cssnano from 'cssnano';
import postcssImport from 'postcss-import';
import postcssNesting from 'postcss-nesting';
import { postcssComposes } from './scripts/postcss-composes.mjs';

export default {
  plugins: [
    postcssImport,
    postcssComposes(),
    postcssNesting,
    cssnano({
      preset: 'default',
    }),
    autoprefixer,
  ],
};
