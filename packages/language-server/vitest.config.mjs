import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'language-server',
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
