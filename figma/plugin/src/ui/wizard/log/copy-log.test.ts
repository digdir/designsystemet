import { describe, expect, it } from 'vitest';
import type { ImportChange, MigrationSummary } from '../../../types';
import { formatImportChange, formatLog } from './copy-log';

const variable = (
  action: ImportChange['action'],
  collection: string,
  name: string,
  extra: Partial<ImportChange> = {},
): ImportChange => ({ action, kind: 'variable', collection, name, ...extra });

const migration = (
  extra: Partial<MigrationSummary> = {},
): MigrationSummary => ({
  id: 'muted-colors',
  title: 'Muted colors',
  description: '',
  pages: [],
  total: 0,
  warnings: [],
  ...extra,
});

describe('formatImportChange', () => {
  it('writes a change as one line, with names and values as code', () => {
    expect(
      formatImportChange(variable('created', 'Theme', 'color/forbruker/17')),
    ).toBe('Created variable `color/forbruker/17`');
    expect(
      formatImportChange({
        action: 'renamed',
        kind: 'mode',
        collection: 'Color',
        name: 'Mode 1',
        to: 'light',
      }),
    ).toBe('Renamed mode `Mode 1` → `light`');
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
      [
        'Updated text style `heading/md`',
        '  - Font size `18` → `20`',
        '  - Font `Inter Medium` → none',
      ].join('\n'),
    );
    expect(
      formatImportChange(
        variable('updated', 'Color', 'color/accent/1', {
          values: [
            { field: 'Dark', from: { text: '#000' }, to: { text: '#111' } },
          ],
        }),
      ),
    ).toBe('Updated variable `color/accent/1`: Dark `#000` → `#111`');
    expect(
      formatImportChange(
        variable('created', 'Color', 'color/accent/1', {
          values: [
            { field: 'Light', to: { text: '#F1F5FA' } },
            { field: 'Dark', to: { text: '#1E2B3C' } },
          ],
        }),
      ),
    ).toBe(
      [
        'Created variable `color/accent/1`',
        '  - Light `#F1F5FA`',
        '  - Dark `#1E2B3C`',
      ].join('\n'),
    );
  });
});

describe('formatLog', () => {
  it('writes the version, error and warnings, then the import by collection with the styles last, without the timings', () => {
    expect(
      formatLog({
        version: '2.0.0',
        notifications: [
          { kind: 'error', text: 'Layer is locked.' },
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
        imported: true,
        changes: [
          { action: 'created', kind: 'text-style', name: 'heading/md' },
          variable('deleted', 'Size', 'gap'),
          variable('created', 'Theme', 'color/x'),
        ],
        migrations: [],
      }),
    ).toBe(
      [
        '# Designsystemet plugin log',
        'Plugin version 2.0.0',
        '## Error',
        'Layer is locked.',
        '## Warnings',
        '- Missing alias target Color/x for Semantic/y',
        '## Import',
        '### Size',
        '- Deleted variable `gap`',
        '### Theme',
        '- Created variable `color/x`',
        '### Text styles',
        '- Created text style `heading/md`',
      ].join('\n\n'),
    );
  });

  it('says the import changed nothing, and leaves it out when there was none', () => {
    const log = (imported: boolean) =>
      formatLog({
        version: '2.0.0',
        notifications: [],
        imported,
        changes: [],
        migrations: [],
      });
    expect(log(true)).toContain('## Import\n\nNothing was changed.');
    expect(log(false)).not.toContain('## Import');
  });

  it('lists what the import kept after the warnings, and leaves it out when nothing was', () => {
    const log = (kept: string[]) =>
      formatLog({
        version: '2.0.0',
        notifications: [],
        kept,
        imported: true,
        changes: [],
        migrations: [],
      });
    expect(log(['Kept variable `my/color`'])).toContain(
      '## Kept\n\n- Kept variable `my/color`\n\n## Import',
    );
    expect(log([])).not.toContain('## Kept');
  });

  it('writes each migration’s changes by page and component, what it didn’t find, and why one couldn’t run', () => {
    const log = formatLog({
      version: '2.0.0',
      notifications: [],
      imported: false,
      changes: [],
      migrations: [
        migration({
          total: 4,
          pages: [
            {
              name: 'Dialog',
              components: [
                {
                  name: '_Header',
                  changes: [
                    {
                      what: 'Fill',
                      from: 'neutral/a',
                      to: 'muted/a',
                      count: 3,
                    },
                    {
                      what: 'Stroke',
                      from: 'neutral/b',
                      to: 'muted/b',
                      count: 1,
                    },
                  ],
                },
              ],
            },
          ],
          warnings: [],
          notFound: {
            pages: ['Card'],
            components: [{ page: 'Dialog', names: ['Modal'] }],
          },
        }),
        migration({ title: 'Other', error: 'This file doesn’t have X.' }),
      ],
    });
    expect(log).toContain(
      [
        '## Migrations',
        '### Muted colors',
        'Made 4 changes to 1 component on 1 page.',
        '#### Dialog',
        [
          '- `_Header`',
          '  - Fill: `neutral/a` → `muted/a`, 3 layers',
          '  - Stroke: `neutral/b` → `muted/b`, 1 layer',
        ].join('\n'),
        '#### Not found',
        'These aren’t in this file, so they weren’t updated. If you renamed one, give it its old name back, and run the migration again.',
        '- Card page\n- Dialog page: Modal',
        'Symbols in front of page names, like ❖, are ignored.',
        '### Other',
        'Couldn’t run: This file doesn’t have X.',
      ].join('\n\n'),
    );
  });
});
