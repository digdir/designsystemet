import { defineProject } from 'vitest/config';

export default defineProject({
  css: { postcss: {} }, // The tests read the CSS themselves, so skip loading postcss.config.js
  test: {
    name: 'css',
    environment: 'node',
    include: ['scripts/**/*.test.ts'],
  },
});
