import {
  ARIA_LABEL,
  ARIA_LABELLEDBY,
  attr,
  onHotReload,
  onMutation,
  useId,
} from '../utils/utils';

const ATTR_FIELD = 'data-field';
const MANAGED = new WeakMap<Element, string>(); // Keep track of aria-labelledby values we have set, so we never overwrite values set by consumer

// NOTE:
// <fieldset> descriptions should be accessible to screen reader users. However, using aria-describedby
// on <fieldset> causes all child <input> elements to inherit the same description, resulting in redundant and confusing announcements.
// To avoid this, we use aria-labelledby to reference both the legend and the description.
// aria-labelledby is only announced when screen readers enter the fieldset, not when navigating its child elements.
// This means the accessible name of <fieldset> includes both the legend and description, which may differ from some test expectations,
// but as of March 2026, this approach provides the best user experience across assistive technologies.
// This approach is also verified by the chief of accessibility at NRK and the accessibility expert at NAV
const handleFieldsetMutation = (fieldset: HTMLFieldSetElement) => {
  const prev = attr(fieldset, ARIA_LABELLEDBY);
  if (prev && prev !== MANAGED.get(fieldset)) return; // Skip if aria-labelledby is set by consumer

  let ids = '';
  const hasLabel = attr(fieldset, ARIA_LABEL)?.trim(); // Using attribute as Happy DOM does not support .ariaLabel
  for (const el of fieldset.children) {
    const isLegend = !hasLabel && el.nodeName === 'LEGEND'; // Skip <legend> if aria-label
    const isLegendOrDescription = isLegend;
    attr(el, ATTR_FIELD) === 'description' ||
      (el.nodeName === 'P' && el.previousElementSibling?.nodeName === 'LEGEND'); // @deprecated v2 Backwards compatibility

    if (isLegendOrDescription) ids += (ids ? ' ' : '') + useId(el);
  }

  // aria-labelledby overrules aria-label, so let <fieldset> reference itself to use its aria-label as the first part of the name.
  if (hasLabel && ids) ids = `${useId(fieldset)} ${ids}`;

  attr(fieldset, ARIA_LABELLEDBY, ids || null);
  if (ids) MANAGED.set(fieldset, ids);
  else MANAGED.delete(fieldset);
};

// Only update the fieldsets affected by the mutations, so large pages with many fieldsets stay fast
const handleMutations = (_: Document, edits?: Partial<MutationRecord>[]) => {
  if (!edits) edits = [{ addedNodes: document.querySelectorAll('fieldset') }]; // Initial run

  const mutated = new Set<HTMLFieldSetElement>();
  for (const { type, target, addedNodes } of edits) {
    if (isFieldset(target)) mutated.add(target);
    else if (type === 'attributes' && isFieldset(target?.parentNode))
      mutated.add(target.parentNode); // data-field of a direct child changed

    for (const node of addedNodes as NodeListOf<Element>) {
      if (node.nodeType !== 1) continue;
      if (isFieldset(node)) mutated.add(node);
      for (const el of node.getElementsByTagName('fieldset')) mutated.add(el); // Fieldsets inside added subtrees
    }
  }
  for (const el of mutated) if (el.isConnected) handleFieldsetMutation(el);
};

const isFieldset = (el: unknown): el is HTMLFieldSetElement =>
  (el as Node)?.nodeName === 'FIELDSET';

onHotReload('fieldset', () => [
  onMutation(document, handleMutations, {
    attributeFilter: [ATTR_FIELD, ARIA_LABEL], // Sync add or remove description or aria-label
    attributes: true,
    childList: true,
    subtree: true,
  }),
]);
