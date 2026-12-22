import type { GlobalAttributes } from './manifest.ts';

/** A heading. */
export interface Heading extends GlobalAttributes {
  class: 'ds-heading';
  /** The size of the heading. */
  'data-size'?: '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}
