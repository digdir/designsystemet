import { describe, expect, it } from 'vitest';
import type { MigrationSummary } from '../types';
import { resultSummary } from './views/migrations';

const summary = (extra: Partial<MigrationSummary> = {}): MigrationSummary => ({
  id: 'muted-colors',
  title: 'Muted colors',
  description: '',
  pages: [],
  total: 0,
  warnings: [],
  ...extra,
});

describe('resultSummary', () => {
  it('counts the changes the updates made', () => {
    expect(
      resultSummary([
        summary({
          total: 3,
          pages: [
            {
              name: 'Button',
              components: [{ name: 'Button', changes: [] }],
            },
          ],
        }),
      ]),
    ).toBe('3 changes to 1 component on 1 page');
  });

  it('says when an update couldn’t run, not only that nothing changed', () => {
    expect(resultSummary([summary({ error: 'A page is missing.' })])).toBe(
      'Nothing was changed, 1 couldn’t run',
    );
  });
});
