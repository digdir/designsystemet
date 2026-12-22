import type { GlobalAttributes } from './manifest.ts';

/** Content split into panels, where one is shown at a time. */
export interface Tabs extends GlobalAttributes {
  class: 'ds-tabs';
}
