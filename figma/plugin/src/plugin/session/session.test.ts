import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFigma, type FakeFigma } from '../../test/fake-figma';
import type { FigmaMessages } from '../../types';
import { handleApply, handlePlan } from './session';

// A UI kit update whose components change while the import runs: applying it finds the change.
const changedDuringImport = vi.hoisted(() => ({ on: false }));
vi.mock('../migrate/rebind', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../migrate/rebind')>();
  const { StaleError } = await import('../engine/stale');
  return {
    ...actual,
    applyPreparedRebind: async (
      ...args: Parameters<typeof actual.applyPreparedRebind>
    ) => {
      if (changedDuringImport.on) throw new StaleError();
      return actual.applyPreparedRebind(...args);
    },
  };
});

const config = (fontFamily?: string) =>
  JSON.stringify({
    themes: {
      test: {
        colors: { accent: '#0062BA', neutral: '#24272B' },
        ...(fontFamily ? { typography: { fontFamily } } : {}),
      },
    },
  });

let fake: FakeFigma;
let sent: FigmaMessages[];
let saveVersionHistoryAsync: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fake = createFakeFigma();
  sent = [];
  saveVersionHistoryAsync = vi.fn(async () => ({ id: 'v1' }));
  vi.stubGlobal('figma', {
    ...fake.api,
    ui: { postMessage: (msg: FigmaMessages) => sent.push(msg) },
    saveVersionHistoryAsync,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  changedDuringImport.on = false;
});

// The session keeps the latest request ID across tests, so each test uses higher IDs than the ones before.
const last = <Type extends FigmaMessages['type']>(type: Type) =>
  sent.filter((msg) => msg.type === type).at(-1) as
    | Extract<FigmaMessages, { type: Type }>
    | undefined;

describe('the import session', () => {
  it('plans without changing anything, then applies the plan and saves a version first', async () => {
    await handlePlan({ type: 'plan', requestId: 1, config: config() });

    const plan = last('plan-result');
    expect(plan).toMatchObject({
      requestId: 1,
      status: 'success',
      planId: '1',
      blockers: [],
    });
    expect(fake.collections).toEqual([]);
    expect(saveVersionHistoryAsync).not.toHaveBeenCalled();

    await handleApply({ type: 'apply', requestId: 2, planId: '1' });

    const result = last('apply-result');
    expect(result).toMatchObject({
      requestId: 2,
      status: 'success',
      savedVersion: 'Before import',
    });
    expect(result?.changes?.length).toBeGreaterThan(0);
    expect(fake.collections.length).toBeGreaterThan(0);
    expect(saveVersionHistoryAsync).toHaveBeenCalledTimes(1);
    // Progress goes on from planning to applying. A step is sent again when its label gets details.
    const steps = sent.flatMap((msg) =>
      msg.type === 'progress' ? [msg.step] : [],
    );
    expect([...new Set(steps)]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
  }, 20000);

  it('is blocked by the colors from before version 1.17, and changes nothing', async () => {
    const collection =
      fake.api.variables.createVariableCollection('Main color');
    fake.api.variables.createVariable(
      'color/main/background-default',
      collection,
      'COLOR',
    );

    // With a migration too, as it needs the import. It isn't planned.
    await handlePlan({
      type: 'plan',
      requestId: 1,
      config: config(),
      migrationIds: ['muted-colors'],
    });

    expect(last('plan-result')).toMatchObject({
      status: 'success',
      blockers: [
        { message: expect.stringContaining('from before version 1.17') },
      ],
      changes: [],
    });
    expect(last('plan-result')?.migrations).toBeUndefined();

    await handleApply({ type: 'apply', requestId: 2, planId: '1' });

    expect(last('apply-result')).toMatchObject({
      status: 'error',
      message: expect.stringContaining('from before version 1.17'),
    });
    expect(fake.collections.map(({ name }) => name)).toEqual(['Main color']);
    expect(fake.variables).toHaveLength(1);
    expect(saveVersionHistoryAsync).not.toHaveBeenCalled();
  });

  it('is blocked by fonts that aren’t in Figma, and saves no version', async () => {
    await handlePlan({
      type: 'plan',
      requestId: 1,
      config: config('Comic Sans'),
    });

    expect(last('plan-result')?.blockers).toEqual([
      {
        message: expect.stringContaining(
          'Font not available in Figma: Comic Sans',
        ),
      },
    ]);

    await handleApply({ type: 'apply', requestId: 2, planId: '1' });

    expect(last('apply-result')).toMatchObject({
      status: 'error',
      message: expect.stringContaining('Font not available in Figma'),
    });
    expect(fake.collections).toEqual([]);
    expect(saveVersionHistoryAsync).not.toHaveBeenCalled();
  });

  it('changes nothing and saves no version when the file has changed since the plan', async () => {
    await handlePlan({ type: 'plan', requestId: 1, config: config() });
    // Someone adds a collection after the plan was made.
    fake.api.variables.createVariableCollection('Mine');

    await handleApply({ type: 'apply', requestId: 2, planId: '1' });

    expect(last('apply-result')).toMatchObject({
      status: 'stale',
      message: expect.stringContaining('The file has changed'),
    });
    expect(fake.collections.map((collection) => collection.name)).toEqual([
      'Mine',
    ]);
    expect(saveVersionHistoryAsync).not.toHaveBeenCalled();
  }, 20000);

  it('only applies the latest plan', async () => {
    await handlePlan({ type: 'plan', requestId: 1, config: config() });
    await handlePlan({ type: 'plan', requestId: 2, config: config() });

    await handleApply({ type: 'apply', requestId: 3, planId: '1' });

    expect(last('apply-result')).toMatchObject({
      status: 'error',
      message: 'This preview is out of date. Go back and try again.',
    });
    expect(fake.collections).toEqual([]);
  }, 20000);
});

describe('an import and a UI kit update together', () => {
  it('plans the update against the variables the import will add, and applies both with one version', async () => {
    // The file has no muted colors yet: the import adds them, so the update can run with it.
    await handlePlan({
      type: 'plan',
      requestId: 10,
      config: config(),
      migrationIds: ['muted-colors'],
    });

    const plan = last('plan-result');
    expect(plan?.status).toBe('success');
    expect(plan?.migrations?.map(({ id, error }) => ({ id, error }))).toEqual([
      { id: 'muted-colors', error: undefined },
    ]);
    expect(saveVersionHistoryAsync).not.toHaveBeenCalled();

    await handleApply({ type: 'apply', requestId: 11, planId: '10' });

    expect(last('apply-result')).toMatchObject({
      status: 'success',
      savedVersion: 'Before import and migration',
    });
    expect(saveVersionHistoryAsync).toHaveBeenCalledTimes(1);
    expect(saveVersionHistoryAsync).toHaveBeenCalledWith(
      'Before import and migration',
      expect.stringMatching(/\nThemes?: .+\nMigration: Muted colors$/),
    );
    // The update is recorded as applied, with the UI kit pages this file doesn't have.
    const record = JSON.parse(fake.api.root.getPluginData('migrations'));
    expect(record['muted-colors'].skipped.pages.length).toBeGreaterThan(0);
  }, 20000);

  it('says the update can’t run without the variables it needs when there’s no import', async () => {
    await handlePlan({
      type: 'plan',
      requestId: 20,
      migrationIds: ['muted-colors'],
    });

    expect(last('plan-result')?.migrations?.[0].error).toMatch(
      /doesn't have Color\/surface-muted/,
    );
  });
});

describe('an import and a UI kit update, when the components change while the import runs', () => {
  it('applies the import, and says the update wasn’t applied, without recording it', async () => {
    await handlePlan({
      type: 'plan',
      requestId: 30,
      config: config(),
      migrationIds: ['muted-colors'],
    });
    changedDuringImport.on = true;

    await handleApply({ type: 'apply', requestId: 31, planId: '30' });

    const result = last('apply-result');
    expect(result?.status).toBe('success');
    expect(result?.changes?.length).toBeGreaterThan(0);
    expect(result?.migrations?.[0].error).toMatch(
      /changed while the import ran/,
    );
    const record = JSON.parse(
      fake.api.root.getPluginData('migrations') || '{}',
    );
    expect(record['muted-colors']).toBeUndefined();
  }, 20000);
});

// After the others, as its request IDs are higher than theirs; see `last`.
describe('an Apply in progress', () => {
  it('remembers the Apply while it runs, and forgets it once it has finished', async () => {
    await handlePlan({ type: 'plan', requestId: 1000, config: config() });
    // Each variable collection is created after the marker is set, so it's there while the import writes.
    const marked: unknown[] = [];
    const create = fake.api.variables.createVariableCollection;
    fake.api.variables.createVariableCollection = (name: string) => {
      marked.push(...fake.storage.values());
      return create(name);
    };

    // The UI asks for the migrations, and with them the marker, as soon as it has the result.
    const markersAtResult: number[] = [];
    figma.ui.postMessage = (msg: FigmaMessages) => {
      if (msg.type === 'apply-result') markersAtResult.push(fake.storage.size);
      sent.push(msg);
    };

    await handleApply({ type: 'apply', requestId: 1001, planId: '1000' });

    expect(last('apply-result')?.status).toBe('success');
    expect(markersAtResult).toEqual([0]);
    expect(marked[0]).toEqual({
      startedAt: expect.any(String),
      savedVersion: 'Before import',
    });
    expect(fake.storage.size).toBe(0);
  }, 20000);
});
