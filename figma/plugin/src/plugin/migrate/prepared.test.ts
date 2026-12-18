// A UI kit update planned with an import: against variables the import will add, which have planned IDs until the
// import has created them.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { StaleError } from '../engine/stale';
import type { VariableEntry, VariableState } from '../import/file/file-state';
import { plannedVariables } from './planned-variables';
import {
  applyPreparedRebind,
  type PreparedRebind,
  type RebindRules,
  rebindComponents,
  variablesBound,
} from './rebind';
import type { MigrationLog } from './types';

const bound = (id: string) => ({
  type: 'SOLID',
  color: { r: 0, g: 0, b: 0 },
  boundVariables: { color: { type: 'VARIABLE_ALIAS', id } },
});

/** A Dialog component with a neutral border, in a file with the neutral variable but not border-muted. */
function stubDialog() {
  const border = {
    id: '2:2',
    name: 'Border',
    type: 'RECTANGLE',
    fills: [] as unknown[],
    strokes: [bound('n-border')] as unknown[],
    explicitVariableModes: {},
    getMainComponentAsync: async () => null,
    removed: false,
  };
  const dialog = {
    id: '1:1',
    name: 'Dialog',
    type: 'COMPONENT',
    fills: [],
    strokes: [],
    explicitVariableModes: {},
    children: [border],
    parent: { type: 'PAGE' },
    getSharedPluginData: () => '',
    removed: false,
  };
  const page = {
    id: '0:1',
    name: '❖  Dialog',
    loadAsync: async () => {},
    getSharedPluginData: () => '',
    findAllWithCriteria: () => [dialog],
  };
  const neutral = {
    id: 'n-border',
    name: 'color/neutral/border-subtle',
    variableCollectionId: 'semantic',
  };
  vi.stubGlobal('figma', {
    mixed: Symbol('mixed'),
    root: { children: [page] },
    variables: {
      getLocalVariableCollectionsAsync: async () => [
        { id: 'semantic', name: 'Semantic', modes: [] },
      ],
      getLocalVariablesAsync: async () => [neutral],
      getVariableByIdAsync: async (id: string) =>
        id === neutral.id ? neutral : null,
      getVariableCollectionByIdAsync: async () => null,
      setBoundVariableForPaint: (
        paint: object,
        _field: string,
        variable: { id: string },
      ) => ({
        ...paint,
        boundVariables: { color: { type: 'VARIABLE_ALIAS', id: variable.id } },
      }),
    },
  });
  return { border, dialog };
}

/** The variables as an import will leave them: neutral, and border-muted, which it adds. */
const after: VariableState = {
  collections: new Map([
    [
      'semantic',
      {
        id: 'semantic',
        name: 'Semantic',
        modes: [{ modeId: 's', name: 'Semantic' }],
        defaultModeId: 's',
        managedModeIds: ['s'],
      },
    ],
    [
      'color',
      {
        id: 'color',
        name: 'Color',
        modes: [{ modeId: 'c', name: 'accent' }],
        defaultModeId: 'c',
        managedModeIds: ['c'],
      },
    ],
  ]),
  variables: new Map<string, VariableEntry>([
    [
      'n-border',
      {
        id: 'n-border',
        name: 'color/neutral/border-subtle',
        collectionId: 'semantic',
        resolvedType: 'COLOR',
        scopes: [],
        codeSyntaxWeb: null,
        managed: true,
        valuesByMode: { s: { r: 0.8, g: 0.8, b: 0.8, a: 1 } },
      },
    ],
    [
      'new:7',
      {
        id: 'new:7',
        name: 'border-muted',
        collectionId: 'color',
        resolvedType: 'COLOR',
        scopes: ['ALL_SCOPES'],
        codeSyntaxWeb: null,
        managed: true,
        valuesByMode: { c: { r: 0.5, g: 0.5, b: 0.5, a: 1 } },
      },
    ],
  ]),
};

const rules: RebindRules = {
  paint: ({ variable }) =>
    variable.name === 'color/neutral/border-subtle'
      ? { collection: 'Color', name: 'border-muted' }
      : null,
};

const newLog = (): MigrationLog => ({ changes: new Map(), warnings: [] });

async function prepare(): Promise<{
  prepared: PreparedRebind;
  log: MigrationLog;
}> {
  const preparedRebinds: PreparedRebind[] = [];
  const log = newLog();
  await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
    dryRun: true,
    log,
    pause: async () => {},
    variables: plannedVariables(after, {
      local: new Map(),
      resolve: async () => null,
      color: async () => undefined,
      colorSchemes: ['Dark', 'Light'],
    }),
    onPrepared: (prepared) => preparedRebinds.push(prepared),
  });
  return { prepared: preparedRebinds[0], log };
}

describe('a rebind planned with an import', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('binds a variable the import will add, by its planned ID, with its planned color', async () => {
    stubDialog();

    const { prepared, log } = await prepare();

    expect(variablesBound(prepared)).toEqual(['new:7']);
    expect([...log.changes.values()]).toEqual([
      expect.objectContaining({
        from: 'neutral border-subtle',
        to: 'border-muted',
        toColor: 'rgb(128 128 128 / 1)',
      }),
    ]);
  });

  it('binds the variable the import created for the planned ID when applied', async () => {
    const { border } = stubDialog();
    const { prepared } = await prepare();
    const created = { id: 'VariableID:9:9' } as Variable;

    await applyPreparedRebind(prepared, (id) =>
      id === 'new:7' ? created : undefined,
    );

    expect(border.strokes).toEqual([bound('VariableID:9:9')]);
  });

  // The import runs between planning and applying, and the user can change layers meanwhile.
  it('changes nothing when a layer it would change has changed since it was planned', async () => {
    const { border } = stubDialog();
    const { prepared } = await prepare();
    const changed = [{ ...bound('n-border'), opacity: 0.5 }];
    border.strokes = changed;

    await expect(
      applyPreparedRebind(
        prepared,
        () => ({ id: 'VariableID:9:9' }) as Variable,
      ),
    ).rejects.toThrow(StaleError);

    expect(border.strokes).toBe(changed);
  });

  it('applies when only the color of a bound paint has changed, as the import changed its variable', async () => {
    const { border } = stubDialog();
    const { prepared } = await prepare();
    border.strokes = [{ ...bound('n-border'), color: { r: 1, g: 1, b: 1 } }];

    await applyPreparedRebind(
      prepared,
      () => ({ id: 'VariableID:9:9' }) as Variable,
    );

    expect(border.strokes).toEqual([bound('VariableID:9:9')]);
  });

  // Applied with an import, the update is planned again, and compared by fingerprint with the one previewed.
  it('plans differently when a layer it would change has changed since', async () => {
    const { border } = stubDialog();
    const { log: previewed } = await prepare();

    border.strokes = [];

    expect((await prepare()).log.fingerprint).not.toBe(previewed.fingerprint);
  });

  it('plans differently when a layer using the old variable has been added since', async () => {
    const { border, dialog } = stubDialog();
    const { log: previewed } = await prepare();

    dialog.children.push({ ...border, id: '2:3', name: 'Border 2' });

    expect((await prepare()).log.fingerprint).not.toBe(previewed.fingerprint);
  });

  it('plans the same when nothing has changed', async () => {
    stubDialog();
    const { log: previewed } = await prepare();

    expect((await prepare()).log.fingerprint).toBe(previewed.fingerprint);
  });
});
