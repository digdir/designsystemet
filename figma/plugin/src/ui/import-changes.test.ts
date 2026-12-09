import { describe, expect, it } from 'vitest';
import type { ImportChange } from '../types';
import {
  countImportChanges,
  deletedSummary,
  formatImportChange,
  formatImportLog,
  groupImportChanges,
  previewChanges,
  shortenNames,
} from './import-changes';

const variable = (
  action: ImportChange['action'],
  collection: string,
  name: string,
  extra: Partial<ImportChange> = {},
): ImportChange => ({ action, kind: 'variable', collection, name, ...extra });

describe('shortenNames', () => {
  it('writes runs of three or more numbers as a range, in order', () => {
    expect(shortenNames(['19', '1', '2', '3', '17', '18', '5', '7', '8'])).toBe(
      '1–3, 5, 7, 8, 17–19',
    );
  });

  it('keeps other names as they are, in their order', () => {
    expect(shortenNames(['base-hover', 'base-default', '2'])).toBe(
      'base-hover, base-default, 2',
    );
  });
});

describe('groupImportChanges', () => {
  it('groups by collection, then styles, in the order created, updated, deleted, with a row per path', () => {
    const groups = groupImportChanges([
      { action: 'created', kind: 'text-style', name: 'heading/md' },
      variable('created', 'Theme', 'color/forbruker/1'),
      variable('created', 'Theme', 'color/forbruker/2'),
      variable('created', 'Theme', 'color/forbruker/3'),
      variable('created', 'Theme', 'color/naering/1'),
      variable('created', 'Theme', 'gap'),
      {
        action: 'deleted',
        kind: 'mode',
        collection: 'Color',
        name: 'default-forbruker',
      },
      variable('deleted', 'Theme', 'color/gammel/1'),
      variable('updated', 'Theme', 'border-radius/md', {
        values: [{ field: 'Light', from: { text: '4' }, to: { text: '8' } }],
      }),
      variable('updated', 'Theme', 'border-radius/lg', {
        values: [{ field: 'Light', from: { text: '8' }, to: { text: '12' } }],
      }),
    ]);

    expect(groups.map((g) => g.title)).toEqual([
      'Theme',
      'Color',
      'Text styles',
    ]);
    expect(groups[0].counts).toEqual({
      created: 5,
      updated: 2,
      deleted: 1,
      renamed: 0,
      moved: 0,
    });
    expect(groups[0].sections).toEqual([
      {
        action: 'created',
        rows: [
          { label: undefined, names: 'gap' },
          { label: 'color/forbruker', names: '1–3' },
          { label: 'color/naering', names: '1' },
        ],
      },
      {
        action: 'updated',
        rows: [
          {
            label: 'border-radius',
            names: 'md, lg',
            items: [
              {
                name: 'md',
                values: [
                  {
                    field: 'Light',
                    from: { text: '4' },
                    to: { text: '8' },
                  },
                ],
              },
              {
                name: 'lg',
                values: [
                  {
                    field: 'Light',
                    from: { text: '8' },
                    to: { text: '12' },
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        action: 'deleted',
        rows: [{ label: 'color/gammel', names: '1' }],
      },
    ]);
    expect(groups[1].sections).toEqual([
      {
        action: 'deleted',
        rows: [{ label: 'Modes', names: 'default-forbruker' }],
      },
    ]);
  });
});

describe('groupImportChanges with values', () => {
  it('puts names with different changes in one row', () => {
    const [group] = groupImportChanges([
      variable('updated', 'Theme', 'color/accent/1', {
        values: [
          {
            field: 'Light',
            from: { text: '#000000' },
            to: { text: '#111111' },
          },
        ],
      }),
      variable('updated', 'Theme', 'color/accent/2', {
        values: [
          {
            field: 'Dark',
            from: { text: '#222222' },
            to: { text: '#333333' },
          },
        ],
      }),
    ]);
    const [row] = group.sections[0].rows;
    expect(row.items?.map((item) => item.name)).toEqual(['1', '2']);
  });

  it('only has items when every name has values, e.g. not for a log from an older plugin', () => {
    const [group] = groupImportChanges([
      variable('created', 'Theme', 'gap/1', {
        values: [{ field: 'Light', to: { text: '4' } }],
      }),
      variable('created', 'Theme', 'gap/2'),
    ]);
    expect(group.sections[0].rows[0].items).toBeUndefined();
  });
});

describe('countImportChanges', () => {
  it('counts each kind by action, in a fixed order of kinds', () => {
    const counts = countImportChanges([
      { action: 'created', kind: 'text-style', name: 'heading/md' },
      variable('created', 'Theme', 'a'),
      variable('deleted', 'Theme', 'b'),
    ]);
    expect([...counts.keys()]).toEqual(['variable', 'text-style']);
    expect(counts.get('variable')).toEqual({
      created: 1,
      deleted: 1,
      updated: 0,
      renamed: 0,
      moved: 0,
    });
  });
});

describe('formatImportChange', () => {
  it('writes a change as one line, with its collection', () => {
    expect(
      formatImportChange(variable('created', 'Theme', 'color/forbruker/17')),
    ).toBe('Created variable Theme/color/forbruker/17');
    expect(formatImportChange(variable('deleted', 'Size', 'gap'))).toBe(
      'Deleted variable Size/gap',
    );
    expect(
      formatImportChange({
        action: 'renamed',
        kind: 'mode',
        collection: 'Color',
        name: 'Mode 1',
        to: 'light',
      }),
    ).toBe('Renamed mode Mode 1 -> light in Color');
    expect(
      formatImportChange({
        action: 'updated',
        kind: 'text-style',
        name: 'heading/md',
        values: [
          { field: 'Font size', from: { text: '18' }, to: { text: '20' } },
          { field: 'Font', from: { text: 'Inter Medium' } },
        ],
      }),
    ).toBe(
      'Updated text style heading/md: Font size 18 -> 20; Font Inter Medium -> none',
    );
    expect(
      formatImportChange(
        variable('created', 'Color', 'color/accent/1', {
          values: [
            {
              field: 'Light',
              to: { text: '#F1F5FA', color: 'rgb(241 245 250 / 1)' },
            },
            {
              field: 'Dark',
              to: { text: '#1E2B3C', color: 'rgb(30 43 60 / 1)' },
            },
          ],
        }),
      ),
    ).toBe(
      'Created variable Color/color/accent/1: Light #F1F5FA; Dark #1E2B3C',
    );
  });
});

describe('formatImportLog', () => {
  it('writes the warnings with their lines, then one line per change, without the timings', () => {
    expect(
      formatImportLog(
        [
          {
            kind: 'warning',
            text: '1 warning:',
            details: ['Missing alias target Color/x for Semantic/y'],
          },
          {
            kind: 'info',
            text: 'Timings, for debugging',
            details: ['a: 1 ms'],
          },
        ],
        [variable('deleted', 'Size', 'gap')],
      ),
    ).toBe(
      [
        '1 warning:',
        '- Missing alias target Color/x for Semantic/y',
        '',
        'Changes:',
        'Deleted variable Size/gap',
      ].join('\n'),
    );
  });

  it('says so when nothing changed', () => {
    expect(formatImportLog([], [])).toBe('Changes:\nnone');
  });
});

describe('deletedSummary', () => {
  const deleted = (
    kind: ImportChange['kind'],
    name: string,
    collection?: string,
  ): ImportChange => ({ action: 'deleted', kind, name, collection });

  it('lists deleted modes by name and counts variables and styles, per collection', () => {
    expect(
      deletedSummary([
        deleted('variable', 'color/old/a', 'Semantic'),
        deleted('mode', 'brand1', 'Color'),
        deleted('mode', 'brand2', 'Color'),
        {
          action: 'created',
          kind: 'mode',
          name: 'forbruker',
          collection: 'Color',
        },
        deleted('variable', 'color/old/b', 'Semantic'),
        deleted('text-style', 'typography/old'),
        deleted('mode', 'altinn', 'Theme'),
      ]),
    ).toEqual([
      'Modes in Color: brand1, brand2',
      'Mode in Theme: altinn',
      '2 variables in Semantic',
      '1 text style',
    ]);
  });

  it('counts the rest of a long list of modes', () => {
    expect(
      deletedSummary(
        ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((name) =>
          deleted('mode', name, 'Theme'),
        ),
      ),
    ).toEqual(['Modes in Theme: a, b, c, d, e and 2 more']);
  });

  it('is empty when nothing is deleted', () => {
    expect(
      deletedSummary([
        { action: 'moved', kind: 'mode', name: 'neutral', collection: 'Color' },
      ]),
    ).toEqual([]);
  });
});

describe('previewChanges', () => {
  it('leaves out modes moved to put the config’s first color first', () => {
    const created: ImportChange = {
      action: 'created',
      kind: 'mode',
      collection: 'Color',
      name: 'brand1',
    };
    expect(
      previewChanges([
        created,
        { action: 'moved', kind: 'mode', collection: 'Color', name: 'neutral' },
      ]),
    ).toEqual([created]);
  });
});
