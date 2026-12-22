import type { GlobalAttributes } from './manifest.ts';

/** Hides the element visually, but keeps it available to screen readers. */
export interface SrOnly extends GlobalAttributes {
  class: 'ds-sr-only';
}

/** Shows the focus ring when the element has keyboard focus. */
export interface Focus extends GlobalAttributes {
  class: 'ds-focus';
}

/** Shows the focus ring inside the element when it has keyboard focus. */
export interface FocusInset extends GlobalAttributes {
  class: 'ds-focus--inset';
}

/** Shows the focus ring when the element or an element inside it has focus. */
export interface FocusWithin extends GlobalAttributes {
  class: 'ds-focus--within';
}

/** Always shows the focus ring. */
export interface FocusVisible extends GlobalAttributes {
  class: 'ds-focus--visible';
}

/** Always shows the focus ring inside the element. */
export interface FocusVisibleInset extends GlobalAttributes {
  class: 'ds-focus--visible--inset';
}

/** Hides the focus ring of the element. */
export interface FocusHide extends GlobalAttributes {
  class: 'ds-focus--hide';
}
