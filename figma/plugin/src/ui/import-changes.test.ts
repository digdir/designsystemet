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
        fields: ['value in Light'],
      }),
      variable('updated', 'Theme', 'border-radius/lg', {
        fields: ['value in Light'],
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
        fields: ['font size', 'line height'],
      }),
    ).toBe('Updated text style heading/md: font size, line height');
  });
});
