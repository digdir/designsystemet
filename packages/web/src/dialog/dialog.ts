import '../invokers/invokers'; // Make sure to import invokers so command="show-modal" works as expected
import {
  ARIA_LABEL,
  ARIA_LABELLEDBY,
  attr,
  getComposedPath,
  getComposedTarget,
  getRoot,
  getText,
  on,
  onHotReload,
  QUICK_EVENT,
  warn,
} from '../utils/utils';

const NON_MODAL = '--show-non-modal';
const HAS_POPUP = new Set(['show-modal', NON_MODAL]); // Ensure buttons that trigger a modal dialog has aria-haspopup="dialog" for better screen reader experience
const ROOTS = new Map<ShadowRoot, () => void>(); // Toggle event is not composed, so we listen on each ShadowRoot
const SELECTOR_DIALOG = 'DIALOG';
const WARN = `\nAdd a heading (h2-h6), or set ${ARIA_LABEL} or ${ARIA_LABELLEDBY} to provide an accessible name for screen readers.`;
let DOWN_INSIDE = false; // Prevent close if selecting text inside dialog

// Polyfill closedby functionality in Safari
// Also in Safari 26.2 where `closedBy` property is supported natively,
// but no corresponding functionality/behavior is implemented.
const handleClosedbyAny = (event: Event) => {
  const { type, clientX: x = 0, clientY: y = 0 } = event as MouseEvent;
  const el = getComposedTarget(event);
  if (el && type === 'pointerdown') {
    for (const dialog of getComposedPath(el)) {
      if (dialog.nodeName !== SELECTOR_DIALOG) continue;
      const r = (dialog as Element).getBoundingClientRect();
      DOWN_INSIDE = r.top <= y && y <= r.bottom && r.left <= x && x <= r.right;
      return; // Stop traversing once we find a dialog
    }
  } else {
    const isDialog = el?.nodeName === SELECTOR_DIALOG; // Faster than el instanceof HTMLDialogElement
    const isClose = isDialog && !DOWN_INSIDE && attr(el, 'closedby') === 'any';

    DOWN_INSIDE = false; // Reset on every pointerup
    if (isClose) setTimeout(close, 0, el); // Close if browser did not do it
  }
};

const close = (dialog: HTMLDialogElement) => dialog.open && dialog.close();

const addRoot = (root: Node) =>
  root instanceof ShadowRoot &&
  !ROOTS.has(root) &&
  ROOTS.set(root, on(root, 'toggle', handleToggle, QUICK_EVENT));

// Runs on focus and click, as command="show-modal" opens the dialog without calling showModal(),
// and a click on the button always reaches document, unlike focus moving inside a ShadowRoot
const handleFocusOrClick = (event: Event) => {
  for (const [root, off] of ROOTS)
    if (!root.host?.isConnected && ROOTS.delete(root)) off(); // Prune roots whose host is removed, to avoid unbounded growth

  for (const el of event.composedPath() as Element[]) {
    const command = el.nodeName === 'BUTTON' && attr(el, 'command');
    if (command && HAS_POPUP.has(command)) attr(el, 'aria-haspopup', 'dialog');
    addRoot(el);
  }
};

const handleCommand = ({ command, target }: Event & { command?: string }) =>
  command === NON_MODAL && target instanceof HTMLDialogElement && target.show();

// Using toggle event to augment accessible name, as this runs both on user open,
// and programmatic showModal()/show(), while avoiding mutation observer overhead
const handleToggle = (e: Partial<ToggleEvent>) => {
  const el = e.target as HTMLDialogElement | null;
  if (el?.nodeName !== SELECTOR_DIALOG || e.newState !== 'open') return;
  const label =
    attr(el, ARIA_LABEL)?.trim() || attr(el, ARIA_LABELLEDBY)?.trim();
  const heading = !label && getText(el.querySelector('h2,h3,h4,h5,h6'));
  const focus = getRoot(el).activeElement;

  // Using aria-label instead of aria-labelledby to avoid need of suppressHydrationWarning on all heading elements
  if (heading) attr(el, ARIA_LABEL, heading);
  else if (!label) warn('Missing accessible name on:', el, WARN);

  // Toggle is async, so the dialog might have closed again or browser might have autofocused already
  if (el.open && (focus === el || !el.contains(focus)))
    for (const auto of el.querySelectorAll<HTMLElement>('[autofocus]'))
      if (auto.closest('dialog,[popover]') === el) return auto.focus();
};

// Closed ShadowRoots are not supported, as events from inside them are retargeted to the host, so the dialog can not be reached from document
onHotReload('dialog', () => {
  const proto = HTMLDialogElement.prototype;
  const { show, showModal } = proto; // Store originals
  const isSupported = typeof show === 'function'; // Check for JSDOM
  const withRoot = (method: () => void) =>
    function (this: HTMLDialogElement) {
      addRoot(getRoot(this)); // Also register when programmatically opened inside shadow DOM
      return method.call(this);
    };

  if (isSupported) proto.show = withRoot(show);
  if (isSupported) proto.showModal = withRoot(showModal);

  return [
    on(document, 'command', handleCommand, QUICK_EVENT),
    on(document, 'focus click', handleFocusOrClick, QUICK_EVENT),
    on(document, 'toggle', handleToggle, QUICK_EVENT),
    on(document, 'pointerdown pointerup', handleClosedbyAny, QUICK_EVENT),
    () => {
      if (isSupported) proto.show = show; // Restore original methods on hot reload
      if (isSupported) proto.showModal = showModal;
      for (const off of ROOTS.values()) off();
      ROOTS.clear();
    },
  ];
});
