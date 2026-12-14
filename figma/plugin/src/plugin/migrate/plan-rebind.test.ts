import { afterEach, describe, expect, it, vi } from 'vitest';
import { StaleError } from '../engine/stale';
import type { LayerSnap, PaintSnap, VariableData } from './layers';
import { paintState, planRebind, REMOVED } from './plan-rebind';
import {
  type LayerContext,
  type RebindRules,
  rebindComponents,
} from './rebind';
import type { MigrationLog } from './types';

const context = (path = ''): LayerContext => ({
  page: 'Card',
  component: 'Card',
  variant: '',
  path,
});

const solid = (variableId?: string, hex = '#000000'): PaintSnap => ({
  type: 'SOLID',
  ...(variableId && { variableId }),
  hex,
  color: { r: 0, g: 0, b: 0 },
});

const layer = (
  props: Partial<LayerSnap> & Pick<LayerSnap, 'id'>,
): LayerSnap => ({
  name: props.id,
  type: 'RECTANGLE',
  context: context(),
  inInstance: false,
  overridden: { fill: false, stroke: false },
  modes: [],
  ...props,
});

const variables: VariableData = {
  refs: new Map([
    [
      'n-border',
      { collection: 'Semantic', name: 'color/neutral/border-subtle' },
    ],
    ['n-text', { collection: 'Semantic', name: 'color/neutral/text-default' }],
  ]),
  local: new Map([
    ['Color/border-muted', 'border-muted'],
    ['Color/text-default', 'text-default'],
  ]),
};

// Neutral to the same step in Color, except border-subtle, which becomes border-muted.
const rules: RebindRules = {
  paint: ({ variable }) => {
    const step = variable.name.match(/^color\/neutral\/(.+)$/)?.[1];
    if (!step) return null;
    return {
      collection: 'Color',
      name: step === 'border-subtle' ? 'border-muted' : step,
    };
  },
};

const neutralMode = {
  collectionId: 'color',
  collection: 'Color',
  modeId: 'm-neutral',
  mode: 'neutral',
};

const clearNeutral: RebindRules = {
  ...rules,
  clearMode: ({ collection, mode }) =>
    collection === 'Color' && mode === 'neutral',
};

describe('paintState', () => {
  it('changes with a text range or a paint’s opacity, not only with its variable', () => {
    const text = (end: number, opacity = 1) => ({
      fills: 'mixed' as const,
      text: {
        empty: false,
        fonts: [],
        segments: [
          {
            start: 0,
            end,
            paints: [
              { ...solid('n-text'), raw: { type: 'SOLID', opacity } as Paint },
            ],
          },
        ],
      },
    });

    expect(paintState(text(5), 'fill')).toBe(paintState(text(5), 'fill'));
    expect(paintState(text(4), 'fill')).not.toBe(paintState(text(5), 'fill'));
    expect(paintState(text(5, 0.5), 'fill')).not.toBe(
      paintState(text(5), 'fill'),
    );
  });
});

describe('planRebind', () => {
  it('changes the main component’s layer, and a layer in an instance that follows it gets no change of its own', async () => {
    const plan = await planRebind(
      [
        layer({ id: '2:2', strokes: [solid('n-border')] }),
        layer({ id: '3:3', type: 'INSTANCE', mainComponentId: '9:9' }),
        layer({
          id: 'I3:3;2:2',
          inInstance: true,
          strokes: [solid('n-border')],
        }),
      ],
      variables,
      rules,
    );

    expect(plan.ops).toEqual([
      {
        kind: 'rebind-paints',
        nodeId: '2:2',
        property: 'stroke',
        expect: paintState({ strokes: [solid('n-border')] }, 'stroke'),
        paints: [{ index: 0, to: 'border-muted' }],
      },
    ]);
    expect(plan.rows).toEqual([
      {
        context: context(),
        what: 'Stroke',
        from: 'neutral border-subtle',
        to: 'border-muted',
        fromColorId: 'n-border',
        toColorId: 'border-muted',
      },
    ]);
  });

  it('writes in the paints a layer gets from the one it follows, when it gets a change of its own', async () => {
    // Paragraph's border paint is removed and its text becomes text-default; in Error summary, text is danger.
    const plan = await planRebind(
      [
        layer({ id: '5:5', fills: [solid('n-border'), solid('n-text')] }),
        layer({
          id: 'I6:6;5:5',
          inInstance: true,
          context: { ...context(), component: 'Error summary' },
          fills: [solid('n-border'), solid('n-text')],
        }),
      ],
      {
        ...variables,
        local: new Map([
          ...variables.local,
          ['Semantic/color/danger/text-default', 'danger-text'],
        ]),
      },
      {
        paint: (paint) =>
          paint.variable.name === 'color/neutral/border-subtle'
            ? 'remove'
            : paint.component === 'Error summary'
              ? { collection: 'Semantic', name: 'color/danger/text-default' }
              : rules.paint(paint),
      },
    );

    expect(plan.ops[1]).toEqual(
      expect.objectContaining({
        nodeId: 'I6:6;5:5',
        paints: [
          { index: 0, to: REMOVED },
          { index: 1, to: 'danger-text' },
        ],
      }),
    );
    // Only its own change is counted.
    expect(plan.rows.map(({ context, to }) => [context.component, to])).toEqual(
      [
        ['Card', 'removed'],
        ['Card', 'text-default'],
        ['Error summary', 'danger text-default'],
      ],
    );
  });

  it('changes a layer in an instance when it’s overridden', async () => {
    const plan = await planRebind(
      [
        layer({ id: '2:2', strokes: [solid('n-border')] }),
        layer({
          id: 'I3:3;2:2',
          inInstance: true,
          strokes: [solid('n-border')],
          overridden: { fill: false, stroke: true },
        }),
      ],
      variables,
      rules,
    );

    expect(plan.ops.map((op) => op.nodeId)).toEqual(['2:2', 'I3:3;2:2']);
  });

  it('binds a paint without a variable, and removes a paint, when the rules say so', async () => {
    const plan = await planRebind(
      [
        layer({
          id: '2:2',
          fills: [solid(undefined, '#262626'), solid('n-text')],
        }),
      ],
      variables,
      {
        paint: () => 'remove',
        unboundPaint: ({ hex }) =>
          hex === '#262626'
            ? { collection: 'Color', name: 'text-default' }
            : null,
      },
    );

    expect(plan.ops).toEqual([
      expect.objectContaining({
        paints: [
          { index: 0, to: 'text-default' },
          { index: 1, to: REMOVED },
        ],
      }),
    ]);
    expect(plan.rows.map(({ from, to }) => [from, to])).toEqual([
      ['#262626 (no variable)', 'text-default'],
      ['neutral text-default', 'removed'],
    ]);
  });

  it('leaves out text in a font that can’t be loaded, with a warning', async () => {
    const text = layer({
      id: '4:4',
      type: 'TEXT',
      fills: [solid('n-text')],
      text: {
        empty: false,
        segments: [{ start: 0, end: 4, paints: [solid('n-text')] }],
        fonts: [{ family: 'Missing', style: 'Regular' }],
      },
    });

    const loads = await planRebind([text], variables, rules);
    const missing = await planRebind(
      [text],
      variables,
      rules,
      new Set(['Missing Regular']),
    );

    expect(loads.ops).toEqual([
      expect.objectContaining({
        kind: 'rebind-text',
        fonts: [{ family: 'Missing', style: 'Regular' }],
      }),
    ]);
    expect(missing.ops).toEqual([]);
    expect(missing.rows).toEqual([]);
    expect(missing.warnings).toEqual([
      "Skipped text in Card, as the font Missing Regular isn't available.",
    ]);
  });

  it('clears a mode set on a layer in an instance as an override, but not one it gets from the layer it comes from', async () => {
    const plan = await planRebind(
      [
        layer({ id: '10:1', type: 'INSTANCE', name: '_Footer' }),
        layer({
          id: 'I10:1;20:5',
          type: 'INSTANCE',
          name: 'Button',
          inInstance: true,
          modes: [neutralMode],
          sourceModes: {},
        }),
        layer({
          id: 'I10:1;20:6',
          type: 'INSTANCE',
          name: 'Button',
          inInstance: true,
          modes: [neutralMode],
          sourceModes: { color: 'm-neutral' },
        }),
      ],
      variables,
      clearNeutral,
    );

    expect(plan.ops).toEqual([
      { kind: 'clear-mode', nodeId: 'I10:1;20:5', collectionId: 'color' },
    ]);
    expect(plan.rows).toEqual([
      { context: context(), what: 'Color mode', from: 'neutral', to: 'Auto' },
    ]);
  });
});

describe('rebindComponents and a mode set on a layer in an instance', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Card holds an instance of _Footer, whose Button was set to neutral in Card, as an override. */
  function stubCard() {
    const clear = vi.fn();
    const button = {
      id: 'I10:1;20:5',
      name: 'Button',
      type: 'INSTANCE',
      fills: [],
      strokes: [],
      explicitVariableModes: { color: 'm-neutral' },
      getMainComponentAsync: async () => null,
      clearExplicitVariableModeForCollection: clear,
    };
    const footer = {
      id: '10:1',
      name: '_Footer',
      type: 'INSTANCE',
      fills: [],
      strokes: [],
      explicitVariableModes: {},
      getMainComponentAsync: async () => null,
      children: [button],
    };
    const card = {
      id: '1:1',
      name: 'Card',
      type: 'COMPONENT',
      fills: [],
      strokes: [],
      explicitVariableModes: {},
      children: [footer],
      parent: { type: 'PAGE' },
      getSharedPluginData: () => '',
    };
    const page = {
      id: '0:1',
      name: '❖  Card',
      loadAsync: async () => {},
      getSharedPluginData: () => '',
      findAllWithCriteria: () => [card],
    };
    const color = {
      id: 'color',
      name: 'Color',
      modes: [{ modeId: 'm-neutral', name: 'neutral' }],
    };
    vi.stubGlobal('figma', {
      mixed: Symbol('mixed'),
      root: { children: [page] },
      // The Button in _Footer itself has no mode set.
      getNodeByIdAsync: async (id: string) =>
        id === '20:5' ? { id, explicitVariableModes: {} } : null,
      variables: {
        getLocalVariableCollectionsAsync: async () => [color],
        getLocalVariablesAsync: async () => [],
        getVariableByIdAsync: async () => null,
        getVariableCollectionByIdAsync: async (id: string) =>
          id === 'color' ? color : null,
      },
    });
    return { clear };
  }

  const newLog = (): MigrationLog => ({ changes: new Map(), warnings: [] });

  it('applies only the plan that was previewed, and saves a version only right before a change', async () => {
    const { clear } = stubCard();
    const targets = [{ page: 'Card', name: 'Card' }];
    const preview = newLog();
    await rebindComponents(targets, clearNeutral, {
      dryRun: true,
      log: preview,
      pause: async () => {},
    });
    const beforeWrite = vi.fn(async () => {});

    // A plan that differs from the preview means the file has changed: nothing is changed.
    await expect(
      rebindComponents(targets, clearNeutral, {
        dryRun: false,
        log: newLog(),
        pause: async () => {},
        expect: 'something else',
        beforeWrite,
      }),
    ).rejects.toThrow(StaleError);
    expect(clear).not.toHaveBeenCalled();
    expect(beforeWrite).not.toHaveBeenCalled();

    await rebindComponents(targets, clearNeutral, {
      dryRun: false,
      log: newLog(),
      pause: async () => {},
      expect: preview.fingerprint,
      beforeWrite,
    });
    expect(beforeWrite).toHaveBeenCalledTimes(1);
    expect(clear).toHaveBeenCalledTimes(1);

    // With nothing to change, there's nothing to save a version for.
    beforeWrite.mockClear();
    await rebindComponents(targets, rules, {
      dryRun: false,
      log: newLog(),
      pause: async () => {},
      beforeWrite,
    });
    expect(beforeWrite).not.toHaveBeenCalled();
  });

  it('shows it as cleared in the preview, and clears it when applied', async () => {
    const { clear } = stubCard();
    const preview = newLog();
    const targets = [{ page: 'Card', name: 'Card' }];

    await rebindComponents(targets, clearNeutral, {
      dryRun: true,
      log: preview,
      pause: async () => {},
    });
    expect([...preview.changes.values()]).toEqual([
      expect.objectContaining({
        what: 'Color mode',
        from: 'neutral',
        to: 'Auto',
        count: 1,
      }),
    ]);
    expect(clear).not.toHaveBeenCalled();

    await rebindComponents(targets, clearNeutral, {
      dryRun: false,
      log: newLog(),
      pause: async () => {},
    });
    expect(clear).toHaveBeenCalledTimes(1);
  });
});
