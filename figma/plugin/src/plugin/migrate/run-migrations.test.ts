import { afterEach, describe, expect, it, vi } from 'vitest';
import { StaleError } from '../engine/stale';
import { refName } from './describe';
import {
  listMigrations,
  MIGRATIONS,
  recordSummaries,
  runMigrations,
  saveVersionBeforeMigrations,
  startRecording,
  summarize,
} from './run-migrations';
import type { MigrationLog } from './types';

describe('MIGRATIONS', () => {
  it('have unique IDs', () => {
    const ids = MIGRATIONS.map((migration) => migration.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('have page names without `:`, as a skipped component is read from `missing-component:<page>:<name>`', () => {
    const pages = MIGRATIONS.flatMap((migration) => migration.pages);
    expect(pages.length).toBeGreaterThan(0);
    expect(pages.filter((page) => page.includes(':'))).toEqual([]);
  });
});

describe('summarize', () => {
  it('gives each component its ID in the file, so the UI can show it', () => {
    const log: MigrationLog = { changes: new Map(), warnings: [] };
    log.changes.set('Dialog|Dialog|Fill', {
      page: 'Dialog',
      component: 'Dialog',
      componentId: '1:1',
      what: 'Fill',
      from: 'a',
      to: 'b',
      count: 1,
    });

    expect(summarize(log).pages[0].components[0]).toEqual({
      name: 'Dialog',
      id: '1:1',
      changes: [{ what: 'Fill', from: 'a', to: 'b', count: 1 }],
    });
  });

  it('lists a component on two copies of a page apart, each with its own ID', () => {
    const log: MigrationLog = { changes: new Map(), warnings: [] };
    for (const componentId of ['1:1', '2:1']) {
      log.changes.set(`Dialog|Dialog|${componentId}|Fill`, {
        page: 'Dialog',
        component: 'Dialog',
        componentId,
        what: 'Fill',
        from: 'a',
        to: 'b',
        count: 1,
      });
    }

    expect(
      summarize(log).pages[0].components.map(({ id, changes }) => ({
        id,
        count: changes[0].count,
      })),
    ).toEqual([
      { id: '1:1', count: 1 },
      { id: '2:1', count: 1 },
    ]);
  });

  it('groups the changes by page and component, sorts the pages by name and totals them', () => {
    const log: MigrationLog = { changes: new Map(), warnings: [] };
    const add = (
      page: string,
      component: string,
      what: string,
      count: number,
    ) =>
      log.changes.set(`${page}|${component}|${what}`, {
        page,
        component,
        what,
        from: 'a',
        to: 'b',
        count,
      });
    add('Divider', 'Divider', 'Border', 1);
    add('Dialog', '_Header', 'Fill', 2);
    add('Dialog', 'Dialog', 'Fill', 4);
    add('Dialog', '_Header', 'Border', 3);

    expect(summarize(log)).toEqual({
      total: 10,
      pages: [
        {
          name: 'Dialog',
          components: [
            {
              name: '_Header',
              changes: [
                {
                  what: 'Fill',
                  from: 'a',
                  to: 'b',
                  count: 2,
                },
                {
                  what: 'Border',
                  from: 'a',
                  to: 'b',
                  count: 3,
                },
              ],
            },
            {
              name: 'Dialog',
              changes: [
                {
                  what: 'Fill',
                  from: 'a',
                  to: 'b',
                  count: 4,
                },
              ],
            },
          ],
        },
        {
          name: 'Divider',
          components: [
            {
              name: 'Divider',
              changes: [
                {
                  what: 'Border',
                  from: 'a',
                  to: 'b',
                  count: 1,
                },
              ],
            },
          ],
        },
      ],
    });
  });
});

describe('runMigrations', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const MUTED_VARIABLES = ['surface-muted', 'border-muted', 'text-muted'].map(
    (name) => ({ id: name, name, variableCollectionId: 'color' }),
  );

  // A file with no pages, and no variables unless given.
  function stubEmptyFile(
    variables: Array<{
      id: string;
      name: string;
      variableCollectionId: string;
    }> = [],
  ) {
    let pluginData = '';
    const commitUndo = vi.fn();
    vi.stubGlobal('figma', {
      commitUndo,
      root: {
        children: [],
        getPluginData: () => pluginData,
        setPluginData: (_key: string, value: string) => {
          pluginData = value;
        },
      },
      variables: {
        getLocalVariableCollectionsAsync: async () => [
          { id: 'color', name: 'Color', modes: [] },
        ],
        getLocalVariablesAsync: async () => variables,
      },
    });
    return { commitUndo };
  }

  it('doesn’t run a migration whose variables are missing', async () => {
    stubEmptyFile();

    const [summary] = await runMigrations(['muted-colors'], false);

    expect(summary.error).toMatch(/doesn't have Color\/surface-muted/);
    expect(summary.total).toBe(0);
    expect(listMigrations()[0].appliedAt).toBeUndefined();
  });

  it('records the migrations it applied, and groups them in one undo step', async () => {
    const { commitUndo } = stubEmptyFile(
      ['surface-muted', 'border-muted', 'text-muted'].map((name) => ({
        id: name,
        name,
        variableCollectionId: 'color',
      })),
    );

    const [summary] = await runMigrations(['muted-colors'], false);

    expect(summary.error).toBeUndefined();
    // The file has none of the UI kit's pages.
    expect(summary.notFound?.pages.length).toBeGreaterThan(0);
    expect(commitUndo).toHaveBeenCalledTimes(2);
    expect(listMigrations()[0].appliedAt).toEqual(expect.any(String));
  });

  it('records the pages it skipped, so a partial update doesn’t pass as complete', async () => {
    stubEmptyFile(
      ['surface-muted', 'border-muted', 'text-muted'].map((name) => ({
        id: name,
        name,
        variableCollectionId: 'color',
      })),
    );

    await runMigrations(['muted-colors'], false);

    const [info] = listMigrations();
    expect(info.skipped?.pages).toEqual(
      expect.arrayContaining(['Card', 'Dialog']),
    );
    // A file without the UI kit's pages isn't a copy of it.
    expect(info.inFile).toBe(false);
  });

  it('records a page the user left out as skipped, from the summary planned with the import', () => {
    stubEmptyFile();
    startRecording();

    recordSummaries([
      {
        id: 'muted-colors',
        title: 'Muted colors',
        description: '',
        pages: [],
        total: 0,
        warnings: [],
        // Left out by the user, so there's no missing-page question for it.
        questions: [],
        pagesLeftOut: ['Dialog'],
      },
    ]);

    const info = listMigrations().find(({ id }) => id === 'muted-colors');
    expect(info?.skipped?.pages).toEqual(['Dialog']);
  });

  it('records a component left out with its page, and reads the `page/name` form earlier versions wrote', () => {
    stubEmptyFile();
    startRecording();

    recordSummaries([
      {
        id: 'muted-colors',
        title: 'Muted colors',
        description: '',
        pages: [],
        total: 0,
        warnings: [],
        questions: [
          {
            id: 'missing-component:Card:_Header: wide',
            kind: 'missing-component',
            title: '',
            options: [],
            multiple: false,
            default: ['skip'],
          },
        ],
        pagesLeftOut: [],
      },
    ]);
    expect(listMigrations()[0].skipped?.components).toEqual([
      { page: 'Card', name: '_Header: wide' },
    ]);

    figma.root.setPluginData(
      'migrations',
      JSON.stringify({
        'muted-colors': {
          appliedAt: '2026-12-01T00:00:00.000Z',
          pluginVersion: '0.0.0',
          skipped: { pages: [], components: ['Card/_Header/wide'] },
        },
      }),
    );
    expect(listMigrations()[0].skipped?.components).toEqual([
      { page: 'Card', name: '_Header/wide' },
    ]);
  });

  it('keeps what other plugin versions recorded for a migration when it runs again', async () => {
    stubEmptyFile(MUTED_VARIABLES);
    figma.root.setPluginData(
      'migrations',
      JSON.stringify({
        'muted-colors': {
          appliedAt: '2026-12-01T00:00:00.000Z',
          pluginVersion: '0.0.0',
          fromNewerVersion: true,
        },
      }),
    );

    await runMigrations(['muted-colors'], false);

    const record = JSON.parse(figma.root.getPluginData('migrations'));
    expect(record['muted-colors'].fromNewerVersion).toBe(true);
    expect(record['muted-colors'].appliedAt).not.toBe(
      '2026-12-01T00:00:00.000Z',
    );
  });

  it('finds the file changed when applying a migration that couldn’t be planned in the preview', async () => {
    stubEmptyFile(MUTED_VARIABLES);

    // The preview found the variables missing, so it has no fingerprint for the migration.
    await expect(
      runMigrations(['muted-colors'], false, undefined, { expect: {} }),
    ).rejects.toThrow(StaleError);
    expect(listMigrations()[0].appliedAt).toBeUndefined();
  });

  it('says the variables are still missing, rather than finding the file changed, when they are', async () => {
    stubEmptyFile();

    const [summary] = await runMigrations(['muted-colors'], false, undefined, {
      expect: {},
    });

    expect(summary.error).toMatch(/doesn't have Color\/surface-muted/);
  });

  it('says a migration needs an import when the file lacks a variable it requires', () => {
    stubEmptyFile();
    const muted = MIGRATIONS.find(({ id }) => id === 'muted-colors');
    const names = (muted?.requires ?? []).map(refName);
    const needsImport = (variables: string[]) =>
      listMigrations(new Set(variables)).find(({ id }) => id === 'muted-colors')
        ?.needsImport;

    expect(names.length).toBeGreaterThan(0);
    expect(needsImport([])).toBe(true);
    expect(needsImport(names.slice(1))).toBe(true);
    expect(needsImport(names)).toBe(false);
  });

  // Records the order of undo steps and plugin data writes on the stubbed figma global.
  function recordCalls(): string[] {
    const calls: string[] = [];
    const stub = (globalThis as unknown as { figma: PluginAPI }).figma;
    const setPluginData = stub.root.setPluginData.bind(stub.root);
    stub.commitUndo = () => calls.push('commitUndo') && undefined;
    stub.root.setPluginData = (key, value) => {
      calls.push('setPluginData');
      setPluginData(key, value);
    };
    return calls;
  }

  it('writes the record inside the undo step, so Undo takes it back with the changes', async () => {
    stubEmptyFile(MUTED_VARIABLES);
    const calls = recordCalls();

    await runMigrations(['muted-colors'], false);

    expect(calls).toEqual(['commitUndo', 'setPluginData', 'commitUndo']);
  });

  it('closes the undo step and says how to undo when a migration fails partway', async () => {
    stubEmptyFile();
    const calls = recordCalls();
    MIGRATIONS.push({
      id: 'test-fails',
      title: 'Fails',
      description: '',
      requires: [],
      pages: [],
      run: async () => {
        throw new Error('Layer is locked');
      },
    });

    try {
      await expect(runMigrations(['test-fails'], false)).rejects.toThrow(
        'Layer is locked. Some components may already have changed. Use Undo in Figma to take the changes back.',
      );
    } finally {
      MIGRATIONS.pop();
    }
    expect(calls).toEqual(['commitUndo', 'commitUndo']);
    expect(listMigrations().find((m) => m.id === 'test-fails')).toBeUndefined();
  });

  it('only runs the chosen migrations', async () => {
    stubEmptyFile();

    expect(await runMigrations([], true)).toEqual([]);
  });

  it('doesn’t write anything in a dry run', async () => {
    const { commitUndo } = stubEmptyFile();

    await runMigrations(['muted-colors'], true);

    expect(commitUndo).not.toHaveBeenCalled();
    expect(listMigrations()[0].appliedAt).toBeUndefined();
  });
});

describe('saveVersionBeforeMigrations', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const title = MIGRATIONS.find((m) => m.id === 'muted-colors')?.title;

  it('saves a version named after the chosen migrations, and returns its name', async () => {
    const saveVersionHistoryAsync = vi.fn(async () => ({ id: '1' }));
    vi.stubGlobal('figma', { saveVersionHistoryAsync });

    const name = await saveVersionBeforeMigrations(['muted-colors']);

    expect(name).toBe('Before migration');
    expect(saveVersionHistoryAsync).toHaveBeenCalledWith(
      name,
      expect.stringContaining(`\nMigration: ${title}`),
    );
  });

  it('saves nothing when no migration is chosen', async () => {
    const saveVersionHistoryAsync = vi.fn();
    vi.stubGlobal('figma', { saveVersionHistoryAsync });

    expect(await saveVersionBeforeMigrations(['unknown'])).toBeUndefined();
    expect(saveVersionHistoryAsync).not.toHaveBeenCalled();
  });
});
