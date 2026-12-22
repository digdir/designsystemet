import type { GlobalAttributes } from './manifest.ts';

/** A form control: input, textarea, select, checkbox, radio or switch. */
export interface Input extends GlobalAttributes {
  class: 'ds-input';
  /**
   * The width of a select.
   * With `auto`, it is as wide as its content.
   * @default 'full'
   */
  'data-width'?: 'full' | 'auto';
  /**
   * Shows a checkbox as indeterminate.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-indeterminate'?: boolean;
}
