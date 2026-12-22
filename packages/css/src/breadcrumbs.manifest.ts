import type { GlobalAttributes } from './manifest.ts';

/** A trail of links that shows where the page is in the hierarchy. */
export interface Breadcrumbs extends GlobalAttributes {
  class: 'ds-breadcrumbs';
}
