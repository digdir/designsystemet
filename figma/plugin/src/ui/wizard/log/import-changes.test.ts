import { describe, expect, it } from 'vitest';
import type { ImportChange } from '../../../types';
import {
  countImportChanges,
  deletedSummary,
  groupImportChanges,
  previewChanges,
  shortenNames,
  whatWasCreated,
} from './import-changes';

const variable = (
  action: ImportChange['action'],
  collection: string,
  name: string,
  extra: Partial<ImportChange> = {},
): ImportChange => ({ action, kind: 'variable', collection, name, ...extra });

describe('shortenNames', () => {
  it('writes runs of three or more numbers as a range, in order', () => {
    expect(
      shortenNames(['19', '1', '2', '3', '17', '18', '5', '7', '8']),
    ).toEqual(['1–3', '5', '7', '8', '17–19']);
  });

  it('keeps other names as they are, in their order', () => {
    expect(shortenNames(['base-hover', 'base-default', '2'])).toEqual([
      'base-hover',
      'base-default',
      '2',
    ]);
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
          { label: undefined, names: ['gap'] },
          { label: 'color/forbruker', names: ['1–3'] },
          { label: 'color/naering', names: ['1'] },
        ],
      },
      {
        action: 'updated',
        rows: [
          {
            label: 'border-radius',
            names: ['md', 'lg'],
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
        rows: [{ label: 'color/gammel', names: ['1'] }],
      },
    ]);
    expect(groups[1].sections).toEqual([
      {
        action: 'deleted',
        rows: [{ label: 'Modes', names: ['default-forbruker'] }],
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

describe('deletedSummary', () => {
  const deleted = (
    kind: ImportChange['kind'],
    name: string,
    collection?: string,
  ): ImportChange => ({ action: 'deleted', kind, name, collection });

  it('names deleted modes and counts variables and styles, a sentence per collection', () => {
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
      'Color modes “brand1” and “brand2” will be removed.',
      'Theme mode “altinn” will be removed.',
      '2 Semantic variables will be removed.',
      '1 text style will be removed.',
    ]);
  });

  it('counts the rest of a long list of modes', () => {
    expect(
      deletedSummary(
        ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((name) =>
          deleted('mode', name, 'Theme'),
        ),
      ),
    ).toEqual([
      'Theme modes “a”, “b”, “c”, “d”, “e” and 2 more will be removed.',
    ]);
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

describe('whatWasCreated', () => {
  it('names a few created by their full names', () => {
    expect(
      whatWasCreated([
        variable('created', 'Size', 'gap'),
        variable('created', 'Size', 'size/sm'),
        variable('updated', 'Size', 'size/md'),
      ]),
    ).toEqual({ names: ['gap', 'size/sm'] });
  });

  it('names a last name that repeats, e.g. one variable added to every color', () => {
    const colors = ['accent', 'neutral', 'brand1', 'brand2', 'brand3'];
    expect(
      whatWasCreated(
        colors.map((color) =>
          variable('created', 'Color', `${color}/surface-muted`),
        ),
      ),
    ).toEqual({ names: ['surface-muted'] });
  });

  it('names the path when a new color creates many', () => {
    expect(
      whatWasCreated(
        ['1', '2', '3', '4', '5', '6'].map((step) =>
          variable('created', 'Theme', `color/brand4/${step}`),
        ),
      ),
    ).toEqual({ paths: ['color/brand4'] });
  });

  it('names nothing when it isn’t short, or nothing was created', () => {
    expect(
      whatWasCreated(
        ['a', 'b', 'c', 'd', 'e'].flatMap((path) =>
          ['1', '2', '3', '4', '5'].map((step) =>
            variable('created', 'Theme', `${path}/${step}`),
          ),
        ),
      ),
    ).toBeUndefined();
    expect(
      whatWasCreated([variable('deleted', 'Theme', 'color/x')]),
    ).toBeUndefined();
  });
});
