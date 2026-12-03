import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  describeVariable,
  hasAnyPage,
  looseComponentName,
  matchPagesByComponents,
  normalizePageName,
  pageComponents,
  type RebindRules,
  rebindComponents,
  sourceLayerId,
} from './rebind';
import type { MigrationLog } from './types';

const noPause = async () => {};

const VARIABLES = [
  {
    id: 'n-border',
    name: 'color/neutral/border-subtle',
    variableCollectionId: 'semantic',
  },
  {
    id: 'n-text',
    name: 'color/neutral/text-default',
    variableCollectionId: 'semantic',
  },
  {
    id: 'n-text-subtle',
    name: 'color/neutral/text-subtle',
    variableCollectionId: 'semantic',
  },
  {
    id: 'danger-text',
    name: 'color/danger/text-default',
    variableCollectionId: 'semantic',
  },
  { id: 'border-muted', name: 'border-muted', variableCollectionId: 'color' },
  { id: 'text-default', name: 'text-default', variableCollectionId: 'color' },
];

const bound = (id: string) => ({
  type: 'SOLID',
  color: { r: 0, g: 0, b: 0 },
  boundVariables: { color: { type: 'VARIABLE_ALIAS', id } },
});

const boundId = (paints: Array<ReturnType<typeof bound>>) =>
  paints.map((paint) => paint.boundVariables.color.id);

type FakeNode = {
  id: string;
  name: string;
  type: string;
  fills?: unknown[];
  strokes?: unknown[];
  children?: FakeNode[];
  parent?: FakeNode | { type: string };
  explicitVariableModes: Record<string, string>;
  overrides?: Array<{ id: string; overriddenFields: string[] }>;
  /** For an instance, its main component. */
  getMainComponentAsync: () => Promise<FakeNode | null>;
  /** Shared plugin data, e.g. a stamp, by key. */
  shared?: Record<string, string>;
  getSharedPluginData: (namespace: string, key: string) => string;
};

/** A fake `getSharedPluginData` that reads `shared`. */
function getSharedPluginData(
  this: { shared?: Record<string, string> },
  _namespace: string,
  key: string,
) {
  return this.shared?.[key] ?? '';
}

const node = (
  props: Partial<FakeNode> & Pick<FakeNode, 'id' | 'name' | 'type'>,
): FakeNode => ({
  fills: [],
  strokes: [],
  explicitVariableModes: {},
  getSharedPluginData,
  getMainComponentAsync: async () => null,
  ...props,
});

/**
 * A Dialog component with a neutral border and an instance. The instance has a layer that follows the border
 * (the main layer 2:2) and one with an overridden neutral fill.
 */
function setup() {
  const border = node({
    id: '2:2',
    name: 'Border',
    type: 'RECTANGLE',
    strokes: [bound('n-border')],
  });
  const follows = node({
    id: 'I3:3;2:2',
    name: 'Border',
    type: 'RECTANGLE',
    strokes: [bound('n-border')],
  });
  const overridden = node({
    id: 'I3:3;4:4',
    name: 'Icon',
    type: 'VECTOR',
    fills: [bound('n-text')],
  });
  const instance = node({
    id: '3:3',
    name: 'Close',
    type: 'INSTANCE',
    children: [follows, overridden],
  });
  const component = node({
    id: '1:1',
    name: 'Dialog',
    type: 'COMPONENT',
    children: [border, instance],
    parent: { type: 'PAGE' },
  });
  const page = {
    id: '0:1',
    name: '❖  Dialog',
    loadAsync: async () => {},
    getSharedPluginData,
    findAllWithCriteria: () => [component],
  };
  vi.stubGlobal('figma', {
    mixed: Symbol('mixed'),
    root: { children: [page] },
    variables: {
      getLocalVariableCollectionsAsync: async () => [
        { id: 'semantic', name: 'Semantic', modes: [] },
        { id: 'color', name: 'Color', modes: [] },
      ],
      getLocalVariablesAsync: async () => VARIABLES,
      getVariableByIdAsync: async (id: string) =>
        VARIABLES.find((v) => v.id === id) ?? null,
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
  return { border, follows, overridden };
}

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

const newLog = (): MigrationLog => ({ changes: new Map(), warnings: [] });

describe('rebindComponents', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('changes nothing in a dry run, and doesn’t count layers that follow their main component', async () => {
    const { border, follows, overridden } = setup();
    const log = newLog();

    await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
      dryRun: true,
      log,
      pause: noPause,
    });

    expect([...log.changes.values()]).toEqual([
      {
        page: 'Dialog',
        component: 'Dialog',
        what: 'Stroke',
        from: 'neutral border-subtle',
        to: 'border-muted',
        count: 1,
      },
      {
        page: 'Dialog',
        component: 'Dialog',
        what: 'Fill',
        from: 'neutral text-default',
        to: 'text-default',
        count: 1,
      },
    ]);
    expect(boundId(border.strokes as never)).toEqual(['n-border']);
    expect(boundId(follows.strokes as never)).toEqual(['n-border']);
    expect(boundId(overridden.fills as never)).toEqual(['n-text']);
    expect(log.warnings).toEqual([]);
  });

  it('rebinds the main component’s layers and the overrides in instances', async () => {
    const { border, overridden } = setup();
    const log = newLog();

    await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
      dryRun: false,
      log,
      pause: noPause,
    });

    expect(boundId(border.strokes as never)).toEqual(['border-muted']);
    expect(boundId(overridden.fills as never)).toEqual(['text-default']);
  });

  it('binds a solid paint without a variable when a rule asks, and leaves the others', async () => {
    const { border } = setup();
    const raw = (value: number) => ({
      type: 'SOLID',
      color: { r: value / 255, g: value / 255, b: value / 255 },
    });
    border.fills = [raw(38), raw(255)];
    const log = newLog();

    await rebindComponents(
      [{ page: 'Dialog', name: 'Dialog' }],
      {
        ...rules,
        unboundPaint: ({ path, hex }) =>
          path === '/Border' && hex === '#262626'
            ? { collection: 'Color', name: 'text-default' }
            : null,
      },
      { dryRun: false, log, pause: noPause },
    );

    const [first, second] = border.fills as Array<ReturnType<typeof bound>>;
    expect(first.boundVariables.color.id).toBe('text-default');
    expect(second.boundVariables).toBeUndefined();
    expect([...log.changes.values()]).toContainEqual({
      page: 'Dialog',
      component: 'Dialog',
      what: 'Fill',
      from: '#262626 (no variable)',
      to: 'text-default',
      fromColor: 'rgb(38 38 38 / 1)',
      count: 1,
    });
  });

  it('gives each change the colors for swatches, in the default modes', async () => {
    setup();
    const { variables } = (
      globalThis as unknown as {
        figma: { variables: Record<string, unknown> };
      }
    ).figma;
    // Semantic has one mode, which points to Light in Color scheme; Color's default mode is accent.
    const values: Record<string, Record<string, unknown>> = {
      'n-border': { s: { type: 'VARIABLE_ALIAS', id: 'scheme-gray' } },
      'scheme-gray': {
        light: { r: 0.8, g: 0.8, b: 0.8, a: 1 },
        dark: { r: 0.2, g: 0.2, b: 0.2, a: 1 },
      },
      'border-muted': {
        neutral: { r: 0.5, g: 0.5, b: 0.5, a: 1 },
        accent: { r: 0, g: 0, b: 1, a: 1 },
      },
    };
    const all = [
      ...VARIABLES,
      { id: 'scheme-gray', name: 'gray', variableCollectionId: 'scheme' },
    ].map((variable) => ({
      ...variable,
      valuesByMode: values[variable.id] ?? {},
    }));
    variables.getLocalVariableCollectionsAsync = async () => [
      { id: 'semantic', name: 'Semantic', modes: [], defaultModeId: 's' },
      { id: 'color', name: 'Color', modes: [], defaultModeId: 'accent' },
      { id: 'scheme', name: 'Color scheme', modes: [], defaultModeId: 'light' },
    ];
    variables.getLocalVariablesAsync = async () => all;
    variables.getVariableByIdAsync = async (id: string) =>
      all.find((variable) => variable.id === id) ?? null;
    const log = newLog();

    await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
      dryRun: true,
      log,
      pause: noPause,
    });

    expect([...log.changes.values()]).toContainEqual(
      expect.objectContaining({
        from: 'neutral border-subtle',
        to: 'border-muted',
        fromColor: 'rgb(204 204 204 / 1)',
        toColor: 'rgb(0 0 255 / 1)',
      }),
    );
  });

  it('removes paints when the rules say so', async () => {
    const { border } = setup();

    await rebindComponents(
      [{ page: 'Dialog', name: 'Dialog' }],
      { paint: ({ property }) => (property === 'stroke' ? 'remove' : null) },
      { dryRun: false, log: newLog(), pause: noPause },
    );

    expect(border.strokes).toEqual([]);
  });

  it('leaves layers alone when the variable to use is missing', async () => {
    const { border } = setup();
    const log = newLog();

    await rebindComponents(
      [{ page: 'Dialog', name: 'Dialog' }],
      { paint: () => ({ collection: 'Color', name: 'surface-muted' }) },
      { dryRun: false, log, pause: noPause },
    );

    expect(boundId(border.strokes as never)).toEqual(['n-border']);
    expect(log.changes.size).toBe(0);
    expect(log.warnings).toHaveLength(2);
    expect(log.warnings[0]).toMatch(/^Color\/surface-muted is missing/);
  });

  describe('a layer that follows a layer the run changes', () => {
    /**
     * Paragraph, and Error summary with an instance of it. The instance's text follows Paragraph's: it reads
     * Paragraph's fills until it's given its own, as in Figma.
     */
    function setupFollowing() {
      setup();
      const text = node({
        id: '5:5',
        name: 'Text',
        type: 'RECTANGLE',
        fills: [bound('n-text')],
      });
      const paragraph = node({
        id: '4:4',
        name: 'Paragraph',
        type: 'COMPONENT',
        children: [text],
        parent: { type: 'PAGE' },
      });
      let own: unknown[] | null = null;
      const follows = node({ id: 'I6:6;5:5', name: 'Text', type: 'RECTANGLE' });
      Object.defineProperty(follows, 'fills', {
        get: () => own ?? text.fills,
        set: (fills: unknown[]) => {
          own = fills;
        },
      });
      const instance = node({
        id: '6:6',
        name: 'Paragraph',
        type: 'INSTANCE',
        children: [follows],
      });
      follows.parent = instance;
      const errorSummary = node({
        id: '7:7',
        name: 'Error summary',
        type: 'COMPONENT',
        children: [instance],
        parent: { type: 'PAGE' },
      });
      const { root } = (
        globalThis as unknown as {
          figma: { root: { children: unknown[] } };
        }
      ).figma;
      root.children.push({
        id: '0:2',
        name: 'Error summary',
        loadAsync: async () => {},
        getSharedPluginData,
        findAllWithCriteria: () => [paragraph, errorSummary],
      });
      return { text, follows, hasOwnFills: () => own !== null };
    }

    const targets = [
      { page: 'Error summary', name: 'Paragraph' },
      { page: 'Error summary', name: 'Error summary' },
    ];
    // Like the muted colors migration: text in Error summary is danger, the rest moves to the same step.
    const errorSummaryRules: RebindRules = {
      paint: (context) =>
        context.component === 'Error summary' &&
        context.variable.name === 'color/neutral/text-default'
          ? { collection: 'Semantic', name: 'color/danger/text-default' }
          : rules.paint(context),
    };

    it('gets its own rule when it differs from the one the layer it follows got', async () => {
      const { text, follows } = setupFollowing();

      await rebindComponents(targets, errorSummaryRules, {
        dryRun: false,
        log: newLog(),
        pause: noPause,
      });

      expect(boundId(text.fills as never)).toEqual(['text-default']);
      expect(boundId(follows.fills as never)).toEqual(['danger-text']);
    });

    it('shows that change in the preview, from the variable it had before', async () => {
      setupFollowing();
      const log = newLog();

      await rebindComponents(targets, errorSummaryRules, {
        dryRun: true,
        log,
        pause: noPause,
      });

      expect(
        [...log.changes.values()].filter(
          (change) => change.component === 'Error summary',
        ),
      ).toEqual([
        {
          page: 'Error summary',
          component: 'Error summary',
          what: 'Fill',
          from: 'neutral text-default',
          to: 'danger text-default',
          count: 1,
        },
      ]);
    });

    it('finds what each paint had before, also when two were changed to the same variable', async () => {
      const { text, follows } = setupFollowing();
      text.fills = [bound('n-text'), bound('n-text-subtle')];
      // Both become text-default, and only text-subtle becomes danger in Error summary.
      const sameStepRules: RebindRules = {
        paint: (context) => {
          if (context.variable.name !== 'color/neutral/text-subtle') {
            return rules.paint(context);
          }
          return context.component === 'Error summary'
            ? { collection: 'Semantic', name: 'color/danger/text-default' }
            : { collection: 'Color', name: 'text-default' };
        },
      };

      await rebindComponents(targets, sameStepRules, {
        dryRun: false,
        log: newLog(),
        pause: noPause,
      });

      expect(boundId(text.fills as never)).toEqual([
        'text-default',
        'text-default',
      ]);
      expect(boundId(follows.fills as never)).toEqual([
        'text-default',
        'danger-text',
      ]);
    });

    it('finds what each paint had before when a paint before it was removed', async () => {
      const { text, follows } = setupFollowing();
      text.fills = [bound('n-border'), bound('n-text')];
      // The border paint is removed everywhere, so the text paint moves up in the layers that follow Paragraph.
      const removingRules: RebindRules = {
        paint: (context) =>
          context.variable.name === 'color/neutral/border-subtle'
            ? 'remove'
            : errorSummaryRules.paint(context),
      };

      await rebindComponents(targets, removingRules, {
        dryRun: false,
        log: newLog(),
        pause: noPause,
      });

      expect(boundId(text.fills as never)).toEqual(['text-default']);
      expect(boundId(follows.fills as never)).toEqual(['danger-text']);
    });

    it('keeps following, and isn’t counted, when its rule gives the same', async () => {
      const { follows, hasOwnFills } = setupFollowing();
      const log = newLog();

      await rebindComponents(targets, rules, {
        dryRun: true,
        log,
        pause: noPause,
      });
      expect(
        [...log.changes.values()].some(
          (change) => change.component === 'Error summary',
        ),
      ).toBe(false);

      await rebindComponents(targets, rules, {
        dryRun: false,
        log: newLog(),
        pause: noPause,
      });
      expect(hasOwnFills()).toBe(false);
      expect(boundId(follows.fills as never)).toEqual(['text-default']);
    });
  });

  it('finds a renamed page by its components, and names it in the preview', async () => {
    setup();
    const { root } = (
      globalThis as unknown as {
        figma: {
          root: {
            children: Array<{
              name: string;
              findAllWithCriteria: () => unknown[];
            }>;
          };
        };
      }
    ).figma;
    // A page is only found by its components with two of them, so it has a second one.
    const page = root.children[0];
    const components = page.findAllWithCriteria();
    const header = node({
      id: '5:5',
      name: '_Header',
      type: 'COMPONENT',
      parent: { type: 'PAGE' },
    });
    page.findAllWithCriteria = () => [...components, header];
    page.name = '❖  Modal';
    const log = newLog();

    await rebindComponents(
      [
        { page: 'Dialog', name: 'Dialog' },
        { page: 'Dialog', name: '_Header' },
      ],
      rules,
      { dryRun: true, log, pause: noPause },
    );

    expect(log.warnings).toEqual([]);
    expect([...log.changes.values()].map((change) => change.page)).toEqual([
      'Dialog (page ‘Modal’)',
      'Dialog (page ‘Modal’)',
    ]);
  });

  it('only warns about a component that is on none of the pages with the name', async () => {
    setup();
    const { root } = (
      globalThis as unknown as { figma: { root: { children: unknown[] } } }
    ).figma;
    root.children.push({
      name: 'Dialog',
      loadAsync: async () => {},
      getSharedPluginData,
      findAllWithCriteria: () => [],
    });
    const log = newLog();

    await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
      dryRun: true,
      log,
      pause: noPause,
    });

    expect(log.warnings).toEqual([]);
    expect([...log.changes.values()].map((change) => change.count)).toEqual([
      1, 1,
    ]);
  });

  it('searches each page once, leaves pages found by name out of the fallback, and changes a component once', async () => {
    setup();
    const { root } = (
      globalThis as unknown as {
        figma: {
          root: {
            children: Array<{ findAllWithCriteria: () => unknown[] }>;
          };
        };
      }
    ).figma;
    const dialogPage = root.children[0];
    const original = dialogPage.findAllWithCriteria;
    const search = vi.fn(original);
    dialogPage.findAllWithCriteria = search;
    // Another page with the same component, and one of its own that only Popup lists.
    const close = node({
      id: '9:9',
      name: 'Close',
      type: 'COMPONENT',
      parent: { type: 'PAGE' },
    });
    const modal = {
      name: '❖  Modal',
      loadAsync: async () => {},
      getSharedPluginData,
      findAllWithCriteria: () => [...original(), close],
    };
    root.children.push(modal);
    const log = newLog();

    await rebindComponents(
      [
        { page: 'Dialog', name: 'Dialog' },
        { page: 'Popup', name: 'Dialog' },
        { page: 'Popup', name: 'Close' },
      ],
      rules,
      { dryRun: true, log, pause: noPause },
    );

    // Dialog is found by name, so it isn't searched again for Popup, which is found on Modal.
    expect(search).toHaveBeenCalledTimes(1);
    expect(log.warnings).toEqual([]);
    // The same component is on both pages, so it's counted once, under the first.
    expect([...log.changes.values()].map((change) => change.page)).toEqual([
      'Dialog',
      'Dialog',
    ]);
  });

  it('finds a stamped page and component, whatever they’re called now', async () => {
    setup();
    const { root } = (
      globalThis as unknown as {
        figma: {
          root: {
            children: Array<{
              id: string;
              name: string;
              shared?: Record<string, string>;
              findAllWithCriteria: () => FakeNode[];
            }>;
          };
        };
      }
    ).figma;
    const page = root.children[0];
    page.name = '❖  Modal';
    page.shared = { page: 'Dialog', id: page.id };
    const [component] = page.findAllWithCriteria();
    component.name = 'Dialogue';
    component.shared = { component: 'Dialog', id: component.id };
    // A page named Dialog, stamped as another page, isn't used for Dialog.
    const search = vi.fn(() => [] as FakeNode[]);
    root.children.push({
      id: '0:2',
      name: 'Dialog',
      shared: { page: 'Card', id: '0:2' },
      loadAsync: async () => {},
      getSharedPluginData,
      findAllWithCriteria: search,
    } as never);
    const log = newLog();

    await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
      dryRun: true,
      log,
      pause: noPause,
    });

    expect(log.warnings).toEqual([]);
    expect(search).not.toHaveBeenCalled();
    expect([...log.changes.values()].map((change) => change.page)).toEqual([
      'Dialog (page ‘Modal’)',
      'Dialog (page ‘Modal’)',
    ]);
  });

  it('compares stamps like names, and ignores a stamp copied to another page', async () => {
    setup();
    const { root } = (
      globalThis as unknown as {
        figma: { root: { children: Array<{ id: string; shared?: object }> } };
      }
    ).figma;
    root.children[0].shared = { page: 'DIALOG', id: '0:1' };
    // A duplicate of the Dialog page, with the stamp it was copied with.
    const search = vi.fn(() => [] as FakeNode[]);
    root.children.push({
      id: '0:9',
      name: 'Dialog examples',
      shared: { page: 'Dialog', id: '0:1' },
      loadAsync: async () => {},
      getSharedPluginData,
      findAllWithCriteria: search,
    } as never);
    const log = newLog();

    await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
      dryRun: true,
      log,
      pause: noPause,
    });

    expect(log.warnings).toEqual([]);
    expect(log.changes.size).toBeGreaterThan(0);
    expect(search).not.toHaveBeenCalled();
  });

  // A page the migration doesn't know, with the user's own component and a neutral border in it.
  function addOtherPage() {
    const border = node({
      id: '9:2',
      name: 'Border',
      type: 'RECTANGLE',
      strokes: [bound('n-border')],
    });
    const component = node({
      id: '9:1',
      name: 'My card',
      type: 'COMPONENT',
      children: [border],
      parent: { type: 'PAGE' },
    });
    const page = {
      id: '0:2',
      name: '🛑 Kort',
      loadAsync: vi.fn(async () => {}),
      getSharedPluginData,
      findAllWithCriteria: () => [component],
    };
    (figma.root.children as unknown[]).push(
      page,
      // A page used as a divider in the page list.
      {
        id: '0:3',
        name: '———',
        loadAsync: async () => {},
        getSharedPluginData,
        findAllWithCriteria: () => [],
      },
    );
    return { border, page };
  }

  it('offers no other pages when it found all of its pages, and doesn’t load them', async () => {
    setup();
    const { border, page } = addOtherPage();
    const log = newLog();

    await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
      dryRun: false,
      log,
      pause: noPause,
    });

    expect(log.otherPages).toEqual([]);
    expect(log.missingPages).toBeUndefined();
    expect(boundId(border.strokes as never)).toEqual(['n-border']);
    expect(page.loadAsync).not.toHaveBeenCalled();
  });

  it('when one of its pages is missing, offers the other pages with components, and leaves them alone', async () => {
    setup();
    const { border } = addOtherPage();
    const log = newLog();

    await rebindComponents(
      [
        { page: 'Dialog', name: 'Dialog' },
        { page: 'Tooltip', name: 'Tooltip' },
      ],
      rules,
      { dryRun: false, log, pause: noPause },
    );

    expect(log.missingPages).toEqual(['Tooltip']);
    // Not the divider page, which has no components.
    expect(log.otherPages).toEqual([{ id: '0:2', name: 'Kort' }]);
    expect(boundId(border.strokes as never)).toEqual(['n-border']);
  });

  it('changes every component on a page the user chose, grouped under that page', async () => {
    setup();
    const { border } = addOtherPage();
    const log = newLog();

    await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
      dryRun: false,
      log,
      pause: noPause,
      pageIds: ['0:2'],
    });

    expect(boundId(border.strokes as never)).toEqual(['border-muted']);
    expect([...log.changes.values()]).toContainEqual({
      page: 'Kort (page you chose)',
      component: 'My card',
      what: 'Stroke',
      from: 'neutral border-subtle',
      to: 'border-muted',
      count: 1,
    });
    // Still listed, so it stays ticked in the next preview.
    expect(log.otherPages).toEqual([{ id: '0:2', name: 'Kort' }]);
  });

  it('gives a component on a chosen page the rules of the migration’s component with that name', async () => {
    setup();
    addOtherPage();
    const pages: string[] = [];
    const log = newLog();

    // `my  Card` isn't on the Dialog page, where the migration looks for it, but on the chosen page.
    await rebindComponents(
      [
        { page: 'Dialog', name: 'Dialog' },
        { page: 'Dialog', name: 'my  Card' },
      ],
      {
        paint: (context) => {
          pages.push(`${context.page}/${context.component}`);
          return null;
        },
      },
      { dryRun: true, log, pause: noPause, pageIds: ['0:2'] },
    );

    expect(pages).toContain('Dialog/my  Card');
    expect(pages).not.toContain('/My card');
  });

  it('finds a component whose name differs in spaces and case', async () => {
    setup();
    const log = newLog();

    // The file's component is `Dialog`.
    await rebindComponents([{ page: 'Dialog', name: 'Dia Log' }], rules, {
      dryRun: true,
      log,
      pause: noPause,
    });

    expect(log.warnings).toEqual([]);
    expect(log.changes.size).toBeGreaterThan(0);
  });

  it('warns about components and pages that aren’t in the file', async () => {
    setup();
    const log = newLog();

    await rebindComponents(
      [
        { page: 'Dialog', name: 'Modal' },
        { page: 'Tooltip', name: 'Tooltip' },
      ],
      rules,
      { dryRun: true, log, pause: noPause },
    );

    expect(log.warnings).toEqual([
      'No “Modal” component on the “Dialog” page, so it wasn’t updated.',
      'No “Tooltip” page in this file (symbols in front of page names are ignored), so its component “Tooltip” wasn’t updated. If you renamed the page, choose it under “Did you rename a UI kit page?”.',
    ]);
  });
});

describe('pageComponents', () => {
  const on = (...names: string[]) =>
    names.map((name) => ({ page: 'Icons', name }));

  it('names the components, and counts the internal ones', () => {
    expect(pageComponents(on('Avatar'))).toBe('its component “Avatar” wasn’t');
    expect(pageComponents(on('Avatar', 'Badge', 'Chip'))).toBe(
      'its components “Avatar”, “Badge” and “Chip” weren’t',
    );
    expect(pageComponents(on('Avatar', '.table-avatar'))).toBe(
      'its components “Avatar” and an internal one weren’t',
    );
    expect(
      pageComponents(on('.INTERNAL ICONS', '.Scalable checkmark/medium')),
    ).toBe('its 2 internal components weren’t');
    expect(pageComponents(on('_Header'))).toBe('its internal component wasn’t');
  });
});

describe('hasAnyPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('finds the pages by name or stamp, without loading them', () => {
    const loadAsync = vi.fn();
    vi.stubGlobal('figma', {
      root: {
        children: [
          { id: '0:1', name: '❖  Dialog', loadAsync, getSharedPluginData },
          {
            id: '0:2',
            name: 'Kort',
            shared: { page: 'Card', id: '0:2' },
            loadAsync,
            getSharedPluginData,
          },
        ],
      },
    });

    expect(hasAnyPage(['Tooltip', 'Dialog'])).toBe(true);
    expect(hasAnyPage(['Card'])).toBe(true);
    expect(hasAnyPage(['Tooltip'])).toBe(false);
    expect(loadAsync).not.toHaveBeenCalled();
  });
});

describe('matchPagesByComponents', () => {
  const targets = [
    ...['Dialog', '_Header', '_Content', '_Footer'].map((name) => ({
      page: 'Dialog',
      name,
    })),
    ...['_Container', '_Header', '_Content', '_Footer', '_Card_title'].map(
      (name) => ({ page: 'Card', name }),
    ),
  ];
  const dialog = new Set(['Dialog', '_Header', '_Content', '_Footer']);
  const card = new Set(['_Container', '_Header', '_Content', '_Footer']);

  it('finds a renamed page by its components', () => {
    expect(matchPagesByComponents(targets, ['Dialog'], [card, dialog])).toEqual(
      new Map([['Dialog', [1]]]),
    );
  });

  it('finds a renamed page by components whose names differ in spaces and case', () => {
    const avatarStack = ['Avatar stack', 'Avatar group'].map((name) => ({
      page: 'Avatar stack',
      name,
    }));
    for (const name of ['Avatar Stack', 'AvatarStack']) {
      expect(
        matchPagesByComponents(
          avatarStack,
          ['Avatar stack'],
          [card, new Set([name, 'avatar group'])],
        ),
      ).toEqual(new Map([['Avatar stack', [1]]]));
    }
  });

  it('doesn’t find a page with one component by its components, as the user may have one with that name', () => {
    const divider = [{ page: 'Divider', name: 'Divider' }];
    expect(
      matchPagesByComponents(divider, ['Divider'], [new Set(['Divider'])]).size,
    ).toBe(0);
  });

  it('doesn’t match on names that other pages use too', () => {
    // Card's page has _Header, _Content and _Footer, but not Dialog.
    expect(matchPagesByComponents(targets, ['Dialog'], [card]).size).toBe(0);
  });

  it('needs at least half of the page’s components', () => {
    expect(
      matchPagesByComponents(targets, ['Dialog'], [new Set(['Dialog'])]).size,
    ).toBe(0);
    expect(
      matchPagesByComponents(
        targets,
        ['Dialog'],
        [new Set(['Dialog', '_Header'])],
      ),
    ).toEqual(new Map([['Dialog', [0]]]));
  });

  it('uses the page with the most components, or all of them when they tie', () => {
    const some = new Set(['Dialog', '_Header']);
    expect(matchPagesByComponents(targets, ['Dialog'], [some, dialog])).toEqual(
      new Map([['Dialog', [1]]]),
    );
    expect(
      matchPagesByComponents(targets, ['Dialog'], [dialog, some, dialog]),
    ).toEqual(new Map([['Dialog', [0, 2]]]));
  });
});

describe('normalizePageName', () => {
  it('ignores the symbols, spacing and case in page names', () => {
    expect(normalizePageName('❖  Error summary')).toBe('errorsummary');
    expect(normalizePageName('❖  Textarea  ')).toBe('textarea');
    expect(normalizePageName('🛑 Dialog')).toBe(normalizePageName('Dialog'));
    for (const name of ['Avatar Stack', 'AvatarStack', 'avatar-stack']) {
      expect(normalizePageName(name)).toBe(normalizePageName('Avatar stack'));
    }
  });
});

describe('looseComponentName', () => {
  it('ignores spaces and case, but keeps the symbols that tell components apart', () => {
    expect(looseComponentName('Avatar Stack')).toBe(
      looseComponentName('Avatar stack'),
    );
    expect(looseComponentName('AvatarStack')).toBe(
      looseComponentName('Avatar stack'),
    );
    expect(looseComponentName('_Header')).not.toBe(
      looseComponentName('Header'),
    );
  });
});

describe('describeVariable', () => {
  it('names semantic colors by color and step, and Color variables by step', () => {
    expect(
      describeVariable({
        collection: 'Semantic',
        name: 'color/neutral/border-subtle',
      }),
    ).toBe('neutral border-subtle');
    expect(
      describeVariable({ collection: 'Color', name: 'border-muted' }),
    ).toBe('border-muted');
    expect(describeVariable({ collection: 'Size', name: 'size/1' })).toBe(
      'Size/size/1',
    );
  });
});

/** Stubs a file with one page, Dialog, holding the given components, and links each layer to its parent. */
function stubFile(components: FakeNode[], figmaProps: object = {}) {
  const link = (parent: FakeNode) => {
    for (const child of parent.children ?? []) {
      child.parent = parent;
      link(child);
    }
  };
  for (const component of components) {
    component.parent = { type: 'PAGE' };
    link(component);
  }
  const page = {
    name: '❖  Dialog',
    loadAsync: async () => {},
    getSharedPluginData,
    findAllWithCriteria: () => components,
  };
  vi.stubGlobal('figma', {
    mixed: Symbol('mixed'),
    root: { children: [page] },
    variables: {
      getLocalVariableCollectionsAsync: async () => [
        { id: 'semantic', name: 'Semantic', modes: [] },
        { id: 'color', name: 'Color', modes: [] },
      ],
      getLocalVariablesAsync: async () => VARIABLES,
      getVariableByIdAsync: async (id: string) =>
        VARIABLES.find((v) => v.id === id) ?? null,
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
    ...figmaProps,
  });
}

describe('rebindComponents in a dry run', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('counts an override in a nested instance once, whatever order the targets are in', async () => {
    // The icon in _Header's close button has an overridden fill. Dialog has an instance of _Header, so the same
    // icon is in Dialog too, following _Header.
    const header = node({
      id: '5:5',
      name: '_Header',
      type: 'COMPONENT',
      children: [
        node({
          id: '6:6',
          name: 'Close',
          type: 'INSTANCE',
          overrides: [{ id: 'I6:6;7:7', overriddenFields: ['fills'] }],
          children: [
            node({
              id: 'I6:6;7:7',
              name: 'Icon',
              type: 'VECTOR',
              fills: [bound('n-text')],
            }),
          ],
        }),
      ],
    });
    const dialog = node({
      id: '1:1',
      name: 'Dialog',
      type: 'COMPONENT',
      children: [
        node({
          id: '8:8',
          name: '_Header',
          type: 'INSTANCE',
          children: [
            node({
              id: 'I8:8;6:6',
              name: 'Close',
              type: 'INSTANCE',
              children: [
                node({
                  id: 'I8:8;6:6;7:7',
                  name: 'Icon',
                  type: 'VECTOR',
                  fills: [bound('n-text')],
                }),
              ],
            }),
          ],
        }),
      ],
    });
    stubFile([dialog, header]);
    const log = newLog();

    await rebindComponents(
      [
        { page: 'Dialog', name: 'Dialog' },
        { page: 'Dialog', name: '_Header' },
      ],
      rules,
      { dryRun: true, log, pause: noPause },
    );

    expect([...log.changes.values()]).toEqual([
      {
        // _Header is on the Dialog page, so its changes are listed under Dialog, as _Header's.
        page: 'Dialog',
        component: '_Header',
        what: 'Fill',
        from: 'neutral text-default',
        to: 'text-default',
        count: 1,
      },
    ]);
  });

  it('doesn’t count a layer that follows its main component through an instance in between', async () => {
    // Paragraph's fill changes. _Content has an instance of Paragraph, and Dialog one of _Content, so both have
    // the same fill, following Paragraph. Only Paragraph's own layer is counted.
    const paragraph = node({
      id: '5:6',
      name: 'Paragraph',
      type: 'COMPONENT',
      fills: [bound('n-text')],
    });
    const content = node({
      id: '3:3',
      name: '_Content',
      type: 'COMPONENT',
      children: [
        node({
          id: '3:4',
          name: 'Paragraph',
          type: 'INSTANCE',
          children: [
            node({
              id: 'I3:4;5:7',
              name: 'Text',
              type: 'RECTANGLE',
              fills: [bound('n-text')],
            }),
          ],
        }),
      ],
    });
    // The text layer in Paragraph is 5:7; the paragraph component itself is changed too.
    paragraph.children = [
      node({
        id: '5:7',
        name: 'Text',
        type: 'RECTANGLE',
        fills: [bound('n-text')],
      }),
    ];
    const dialog = node({
      id: '1:1',
      name: 'Dialog',
      type: 'COMPONENT',
      children: [
        node({
          id: '1:2',
          name: '_Content',
          type: 'INSTANCE',
          children: [
            node({
              id: 'I1:2;3:4',
              name: 'Paragraph',
              type: 'INSTANCE',
              children: [
                node({
                  id: 'I1:2;3:4;5:7',
                  name: 'Text',
                  type: 'RECTANGLE',
                  fills: [bound('n-text')],
                }),
              ],
            }),
          ],
        }),
      ],
    });
    stubFile([dialog, content, paragraph]);
    const log = newLog();

    await rebindComponents(
      ['Dialog', '_Content', 'Paragraph'].map((name) => ({
        page: 'Dialog',
        name,
      })),
      rules,
      { dryRun: true, log, pause: noPause },
    );

    // Paragraph's own fill and its text layer.
    expect([...log.changes.values()].map((change) => change.count)).toEqual([
      2,
    ]);
  });

  it('counts a layer in an instance that was overridden with the same variable as its main component', async () => {
    const border = node({
      id: '2:2',
      name: 'Border',
      type: 'RECTANGLE',
      strokes: [bound('n-border')],
    });
    const overridden = node({
      id: 'I3:3;2:2',
      name: 'Border',
      type: 'RECTANGLE',
      strokes: [bound('n-border')],
    });
    const instance = node({
      id: '3:3',
      name: 'Close',
      type: 'INSTANCE',
      overrides: [{ id: 'I3:3;2:2', overriddenFields: ['strokes'] }],
      children: [overridden],
    });
    stubFile([
      node({
        id: '1:1',
        name: 'Dialog',
        type: 'COMPONENT',
        children: [border, instance],
      }),
    ]);
    const log = newLog();

    await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
      dryRun: true,
      log,
      pause: noPause,
    });

    expect([...log.changes.values()].map((change) => change.count)).toEqual([
      2,
    ]);
  });

  describe('an instance in a target component', () => {
    /**
     * _Header, and Dialog with two instances of it: one with the fill it gets from _Header, and one with a fill of
     * its own, which is overridden. Dialog comes first, so it's visited before _Header.
     */
    function setupInstances() {
      const header = node({
        id: '1:1',
        name: '_Header',
        type: 'COMPONENT',
        fills: [bound('n-text')],
      });
      let own: unknown[] | null = null;
      const follows = node({
        id: '2:2',
        name: '_Header',
        type: 'INSTANCE',
        getMainComponentAsync: async () => header,
      });
      Object.defineProperty(follows, 'fills', {
        get: () => own ?? header.fills,
        set: (fills: unknown[]) => {
          own = fills;
        },
      });
      const overridden = node({
        id: '2:3',
        name: '_Header',
        type: 'INSTANCE',
        fills: [bound('n-text')],
        overrides: [{ id: '2:3', overriddenFields: ['fills'] }],
        getMainComponentAsync: async () => header,
      });
      stubFile([
        node({
          id: '2:1',
          name: 'Dialog',
          type: 'COMPONENT',
          children: [follows, overridden],
        }),
        header,
      ]);
      return { header, follows, overridden, hasOwnFills: () => own !== null };
    }

    const targets = [
      { page: 'Dialog', name: 'Dialog' },
      { page: 'Dialog', name: '_Header' },
    ];

    it('follows its main component, and only an overridden one is counted', async () => {
      setupInstances();
      const log = newLog();

      await rebindComponents(targets, rules, {
        dryRun: true,
        log,
        pause: noPause,
      });

      expect(
        [...log.changes.values()].map(({ component, count }) => ({
          component,
          count,
        })),
      ).toEqual([
        { component: '_Header', count: 1 },
        { component: 'Dialog', count: 1 },
      ]);
    });

    it('keeps following its main component, and an overridden one is changed', async () => {
      const { header, follows, overridden, hasOwnFills } = setupInstances();

      await rebindComponents(targets, rules, {
        dryRun: false,
        log: newLog(),
        pause: noPause,
      });

      expect(boundId(header.fills as never)).toEqual(['text-default']);
      expect(hasOwnFills()).toBe(false);
      expect(boundId(follows.fills as never)).toEqual(['text-default']);
      expect(boundId(overridden.fills as never)).toEqual(['text-default']);
    });
  });

  it('changes the color of empty text', async () => {
    const font = { family: 'Inter', style: 'Regular' };
    const text = {
      ...node({
        id: '9:9',
        name: 'Title',
        type: 'TEXT',
        fills: [bound('n-text')],
      }),
      characters: '',
      fontName: font,
      getStyledTextSegments: () => [],
      getRangeAllFontNames: () => [],
    };
    const loadFontAsync = vi.fn(async () => {});
    stubFile(
      [
        node({
          id: '1:1',
          name: 'Dialog',
          type: 'COMPONENT',
          children: [text],
        }),
      ],
      { loadFontAsync },
    );
    const log = newLog();

    await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
      dryRun: false,
      log,
      pause: noPause,
    });

    expect(boundId(text.fills as never)).toEqual(['text-default']);
    expect(loadFontAsync).toHaveBeenCalledWith(font);
    expect([...log.changes.values()]).toEqual([
      {
        page: 'Dialog',
        component: 'Dialog',
        what: 'Text',
        from: 'neutral text-default',
        to: 'text-default',
        count: 1,
      },
    ]);
  });

  it('warns about text in a font that isn’t available, and doesn’t count it', async () => {
    const text = {
      ...node({
        id: '9:9',
        name: 'Title',
        type: 'TEXT',
        fills: [bound('n-text')],
      }),
      characters: 'Text',
      getStyledTextSegments: () => [
        { start: 0, end: 4, fills: [bound('n-text')] },
      ],
      getRangeAllFontNames: () => [{ family: 'Missing', style: 'Regular' }],
    };
    stubFile(
      [
        node({
          id: '1:1',
          name: 'Dialog',
          type: 'COMPONENT',
          children: [text],
        }),
      ],
      {
        loadFontAsync: async () => {
          throw new Error('Font not found');
        },
      },
    );
    const log = newLog();

    await rebindComponents([{ page: 'Dialog', name: 'Dialog' }], rules, {
      dryRun: true,
      log,
      pause: noPause,
    });

    expect(log.changes.size).toBe(0);
    expect(log.warnings).toEqual([
      "Skipped text in Dialog, as the font Missing Regular isn't available.",
    ]);
  });
});

describe('sourceLayerId', () => {
  it('gives the same layer one instance down', () => {
    expect(sourceLayerId('I1:2;3:4')).toBe('3:4');
    expect(sourceLayerId('I1:2;3:4;5:6')).toBe('I3:4;5:6');
    expect(sourceLayerId('3:4')).toBeNull();
  });
});
