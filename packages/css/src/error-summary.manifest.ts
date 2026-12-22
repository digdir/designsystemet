import type { GlobalAttributes } from './manifest.ts';

/** A summary of the errors in a form, with links to the fields. */
export interface ErrorSummary extends GlobalAttributes {
  class: 'ds-error-summary';
}
