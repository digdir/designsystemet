import { describe, expect, it } from 'vitest';
import type { MigrationSummary } from '../../../types';
import { resultSummary } from './migrations';
import { notFoundList } from './not-found';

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

describe('notFoundList', () => {
  it('lists a line per page, sorted, once for several updates, and then what else was skipped', () => {
    expect(
      notFoundList([
        summary({
          notFound: {
            pages: ['Skeleton'],
            components: [
              { page: 'Suggestion', names: ['Multi suggestion', '.Clearable'] },
              { page: 'Modal', as: 'Dialog', names: ['Modal'] },
            ],
          },
          warnings: ['Color/border-muted is missing.'],
        }),
        summary({
          id: 'other',
          notFound: {
            pages: ['Skeleton'],
            components: [{ page: 'Suggestion', names: ['.Clearable', 'Chip'] }],
          },
        }),
        summary({
          id: 'failed',
          error: 'Can’t run.',
          notFound: { pages: ['Card'], components: [] },
        }),
      ]),
    ).toEqual({
      lines: [
        'Modal page (used as the Dialog page): Modal',
        'Skeleton page',
        'Suggestion page: Multi suggestion, .Clearable, Chip',
        'Color/border-muted is missing.',
      ],
      count: 6,
      pages: true,
    });
  });

  it('has no pages note when only components are missing', () => {
    expect(
      notFoundList([
        summary({
          notFound: {
            pages: [],
            components: [{ page: 'Dropdown', names: ['Dropdown'] }],
          },
        }),
      ]),
    ).toEqual({ lines: ['Dropdown page: Dropdown'], count: 1, pages: false });
  });
});
