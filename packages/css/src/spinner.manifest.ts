import type { GlobalAttributes } from './manifest.ts';

/** Shows that something is loading. */
export interface Spinner extends GlobalAttributes {
  class: 'ds-spinner';
  /** The size of the spinner. */
  'data-size'?: '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}
