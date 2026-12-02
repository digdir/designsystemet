import { describe, expect, it } from 'vitest';
import type { ImportChange } from '../types';
import {
  countImportChanges,
  formatImportChange,
  groupImportChanges,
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
  it('groups by collection, then styles, with deletions first and a row per path', () => {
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
        values: [
          { field: 'value in Light', from: { text: '4' }, to: { text: '8' } },
        ],
      }),
      variable('updated', 'Theme', 'border-radius/lg', {
        values: [
          { field: 'value in Light', from: { text: '8' }, to: { text: '12' } },
        ],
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
    });
    expect(groups[0].sections).toEqual([
      {
        action: 'deleted',
        rows: [{ label: 'color/gammel', names: '1', count: 1 }],
      },
      {
        action: 'updated',
        rows: [
          {
            label: 'border-radius',
            names: 'md, lg',
            note: 'value in Light',
            count: 2,
            items: [
              {
                name: 'md',
                values: [
                  {
                    field: 'value in Light',
                    from: { text: '4' },
                    to: { text: '8' },
                  },
                ],
              },
              {
                name: 'lg',
                values: [
                  {
                    field: 'value in Light',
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
        action: 'created',
        rows: [
          { label: '(top level)', names: 'gap', count: 1 },
          { label: 'color/forbruker', names: '1–3', count: 3 },
          { label: 'color/naering', names: '1', count: 1 },
        ],
      },
    ]);
    expect(groups[1].sections).toEqual([
      {
        action: 'deleted',
        rows: [{ label: 'Modes', names: 'default-forbruker', count: 1 }],
      },
    ]);
  });
});

describe('groupImportChanges with values', () => {
  it('puts names with different changes in one row, naming every field that changed', () => {
    const [group] = groupImportChanges([
      variable('updated', 'Theme', 'color/accent/1', {
        values: [
          {
            field: 'value in Light',
            from: { text: '#000000' },
            to: { text: '#111111' },
          },
        ],
      }),
      variable('updated', 'Theme', 'color/accent/2', {
        values: [
          {
            field: 'value in Dark',
            from: { text: '#222222' },
            to: { text: '#333333' },
          },
        ],
      }),
    ]);
    const [row] = group.sections[0].rows;
    expect(row.note).toBe('value in Light, value in Dark');
    expect(row.items?.map((item) => item.name)).toEqual(['1', '2']);
  });

  it('only has items when every name has values, e.g. not for a log from an older plugin', () => {
    const [group] = groupImportChanges([
      variable('created', 'Theme', 'gap/1', {
        values: [{ field: 'value in Light', to: { text: '4' } }],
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
    });
  });
});

describe('formatImportChange', () => {
  it('writes a change as one line, with its collection', () => {
    expect(
      formatImportChange(variable('created', 'Theme', 'color/forbruker/17')),
    ).toBe('Created variable Theme/color/forbruker/17');
    expect(
      formatImportChange(
        variable('deleted', 'Size', 'gap', { reason: 'type changed to FLOAT' }),
      ),
    ).toBe('Deleted variable Size/gap because type changed to FLOAT');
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
          { field: 'font size', from: { text: '18' }, to: { text: '20' } },
          {
            field: 'font size variable',
            from: { text: 'font-size/4', alias: true },
          },
        ],
      }),
    ).toBe(
      'Updated text style heading/md: font size 18 -> 20; font size variable {font-size/4} -> none',
    );
    expect(
      formatImportChange(
        variable('created', 'Color scheme', 'color/accent/1', {
          values: [
            {
              field: 'value in Light',
              to: { text: '#F1F5FA', color: 'rgb(241 245 250 / 1)' },
            },
            {
              field: 'value in Dark',
              to: { text: 'color/neutral/1', alias: true },
            },
          ],
        }),
      ),
    ).toBe(
      'Created variable Color scheme/color/accent/1: value in Light #F1F5FA; value in Dark {color/neutral/1}',
    );
  });
});
