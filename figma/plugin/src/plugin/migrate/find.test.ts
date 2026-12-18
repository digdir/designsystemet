import { describe, expect, it } from 'vitest';
import { answerTo, SKIP } from '../engine/questions';
import {
  type ComponentInfo,
  type FindInput,
  findTargets,
  looksLikeUiKitCopy,
  type PageInfo,
} from './find';

const pages: PageInfo[] = [
  { key: 'p1', name: '❖  Dialog', stamp: '' },
  { key: 'p2', name: '🛑 Kort', stamp: '' },
  { key: 'p3', name: 'Popup', stamp: '' },
];

const allComponents = new Map<string, ComponentInfo[]>([
  ['p1', [{ id: 'c1', name: 'Dialog' }]],
  [
    'p2',
    [
      { id: 'c2', name: 'Tooltip' },
      { id: 'c3', name: 'My card' },
    ],
  ],
  ['p3', [{ id: 'c4', name: 'Tip' }]],
]);

const targets = [
  { page: 'Dialog', name: 'Dialog' },
  { page: 'Tooltip', name: 'Tooltip' },
];

/** Finds with every page read, as the caller does by reading what `needs` lists. */
function find(input: Partial<FindInput> = {}) {
  const components = new Map<string, ComponentInfo[]>();
  const full = { targets, pages, components, ...input };
  let result = findTargets(full);
  while (result.needs.length > 0) {
    for (const key of result.needs) {
      components.set(key, allComponents.get(key) ?? []);
    }
    result = findTargets(full);
  }
  return { result, read: [...components.keys()] };
}

describe('findTargets', () => {
  it('reads only the pages it found when none is missing', () => {
    const { result, read } = find({
      targets: [{ page: 'Dialog', name: 'Dialog' }],
    });

    expect(read).toEqual(['p1']);
    expect(result.roots).toEqual([
      { target: { page: 'Dialog', name: 'Dialog' }, componentId: 'c1' },
    ]);
    expect(result.questions).toEqual([]);
  });

  it('asks which page a missing page is, offering the pages with components, and skips it by default', () => {
    const { result } = find({
      targets: [
        { page: 'Dialog', name: 'Dialog' },
        { page: 'Tooltip', name: 'Tooltip' },
        { page: 'Tooltip', name: 'Arrow' },
      ],
    });

    expect(result.missingPages).toEqual(['Tooltip']);
    expect(result.questions).toEqual([
      expect.objectContaining({
        id: 'missing-page:Tooltip',
        options: [
          { value: 'p1', label: 'Dialog' },
          { value: 'p2', label: 'Kort' },
          { value: 'p3', label: 'Popup' },
          { value: SKIP, label: 'Skip it' },
        ],
        default: [SKIP],
      }),
    ]);
    expect(result.roots.map((root) => root.componentId)).toEqual(['c1']);
  });

  it('uses the page the user says a missing page is', () => {
    const { result } = find({
      decisions: { 'missing-page:Tooltip': ['p2'] },
    });

    expect(result.missingPages).toEqual([]);
    expect(result.notFound).toEqual({ pages: [], components: [] });
    expect(result.roots).toContainEqual({
      target: { page: 'Tooltip', name: 'Tooltip' },
      componentId: 'c2',
      pageLabel: 'Tooltip (page ‘Kort’)',
    });
  });

  it('asks which component a missing one is, and uses the answer', () => {
    const withAnswer = find({
      targets: [{ page: 'Dialog', name: 'Modal' }],
      decisions: { 'missing-component:Dialog:Modal': ['c1'] },
    });
    const without = find({ targets: [{ page: 'Dialog', name: 'Modal' }] });

    expect(without.result.questions).toEqual([
      expect.objectContaining({
        id: 'missing-component:Dialog:Modal',
        options: [
          { value: 'c1', label: 'Dialog' },
          { value: SKIP, label: 'Skip it' },
        ],
      }),
    ]);
    expect(without.result.notFound).toEqual({
      pages: [],
      components: [{ page: 'Dialog', names: ['Modal'] }],
    });
    expect(withAnswer.result.roots).toEqual([
      { target: { page: 'Dialog', name: 'Modal' }, componentId: 'c1' },
    ]);
    expect(withAnswer.result.notFound).toEqual({ pages: [], components: [] });
  });
});

describe('answerTo', () => {
  const question = {
    id: 'q',
    kind: 'missing-page',
    title: '',
    options: [
      { value: 'a', label: 'A' },
      { value: SKIP, label: 'Skip it' },
    ],
    multiple: false,
    default: [SKIP],
  };

  it('uses an answer among the options, and the default otherwise', () => {
    expect(answerTo(question, { q: ['a'] })).toEqual(['a']);
    expect(answerTo(question, { q: ['gone'] })).toEqual([SKIP]);
    expect(answerTo(question, { q: ['a', SKIP] })).toEqual([SKIP]);
    expect(answerTo(question, {})).toEqual([SKIP]);
  });
});

describe('looksLikeUiKitCopy', () => {
  const kitPages = ['Button', 'Card', 'Dialog', 'Table', 'Tabs', 'Tag'];
  const page = (name: string, stamp = ''): PageInfo => ({
    key: name,
    name,
    stamp,
  });

  it('needs at least 3 of the pages by name, and a third of them', () => {
    expect(looksLikeUiKitCopy(kitPages, [page('Card'), page('Table')])).toBe(
      false,
    );
    expect(
      looksLikeUiKitCopy(kitPages, [
        page('❖ Card'),
        page('Table'),
        page('Tabs'),
      ]),
    ).toBe(true);
  });

  it('takes one page with a UI kit stamp', () => {
    expect(looksLikeUiKitCopy(kitPages, [page('Kort', 'Card')])).toBe(true);
  });
});

describe('several pages for one of the migration’s pages', () => {
  const twice: PageInfo[] = [
    { key: 'a', name: '❖  Dialog', stamp: '' },
    { key: 'b', name: 'Popup', stamp: 'Dialog' },
    { key: 'c', name: '❖  Dialog', stamp: '' },
  ];
  const onPages = new Map<string, ComponentInfo[]>([
    ['a', [{ id: 'ca', name: 'Dialog' }]],
    ['b', [{ id: 'cb', name: 'Dialog' }]],
    ['c', [{ id: 'cc', name: 'Dialog' }]],
  ]);
  const findIn = (pagesInFile: PageInfo[], decisions = {}) =>
    findTargets({
      targets: [{ page: 'Dialog', name: 'Dialog' }],
      pages: pagesInFile,
      components: onPages,
      decisions,
    });

  it('updates all of them, and asks which, with each page told apart', () => {
    const result = findIn([twice[0], twice[2]]);

    expect(result.roots.map((root) => root.componentId)).toEqual(['ca', 'cc']);
    expect(result.questions).toEqual([
      {
        id: 'several-pages:Dialog',
        kind: 'several-pages',
        title: '2 pages are the “Dialog” page. Which should be updated?',
        options: [
          { value: 'a', label: 'Dialog (page 1 in the file)' },
          { value: 'c', label: 'Dialog (page 2 in the file)' },
          { value: SKIP, label: 'Skip it' },
        ],
        multiple: true,
        default: ['a', 'c'],
      },
    ]);
    expect(result.notFound).toEqual({ pages: [], components: [] });
  });

  it('updates only the pages the user chose', () => {
    const result = findIn([twice[0], twice[2]], {
      'several-pages:Dialog': ['c'],
    });

    expect(result.roots.map((root) => root.componentId)).toEqual(['cc']);
    expect(result.missingPages).toEqual([]);
  });

  it('leaves the page out when the user skips it, without a warning, and keeps the question', () => {
    const result = findIn([twice[0], twice[2]], {
      'several-pages:Dialog': [SKIP],
    });

    expect(result.roots).toEqual([]);
    expect(result.notFound).toEqual({ pages: [], components: [] });
    expect(result.missingPages).toEqual(['Dialog']);
    expect(result.questions.map((q) => q.id)).toEqual(['several-pages:Dialog']);
  });

  it('doesn’t ask when a stamp tells which page it is', () => {
    const result = findIn(twice);

    expect(result.roots.map((root) => root.componentId)).toEqual(['cb']);
    expect(result.questions).toEqual([]);
  });

  it('doesn’t ask about pages the user chose for a missing page', () => {
    const result = findTargets({
      targets: [{ page: 'Dialog', name: 'Dialog' }],
      pages: [
        { key: 'x', name: 'Modal', stamp: '' },
        { key: 'y', name: 'Modal copy', stamp: '' },
      ],
      components: new Map([
        ['x', [{ id: 'cx', name: 'Dialog' }]],
        ['y', [{ id: 'cy', name: 'Dialog' }]],
      ]),
      decisions: { 'missing-page:Dialog': ['x', 'y'] },
    });

    expect(result.roots.map((root) => root.componentId)).toEqual(['cx', 'cy']);
    expect(result.questions).toEqual([]);
  });
});
