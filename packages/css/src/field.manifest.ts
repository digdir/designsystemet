import type { GlobalAttributes } from './manifest.ts';

/** Connects a form control with its label, description and validation message. */
export interface Field extends GlobalAttributes {
  class: 'ds-field';
  /**
   * The side the checkbox, radio or switch is placed on.
   * @default 'start'
   */
  'data-position'?: 'start' | 'end';
  /** With `outline`, a field with a checkbox, radio or switch gets a border. */
  'data-variant'?: 'outline';
}

/** Wraps a form control and its prefix and suffix. */
export interface FieldAffixes extends GlobalAttributes {
  class: 'ds-field-affixes';
}

/** A prefix or suffix shown next to a form control. */
export interface FieldAffix extends GlobalAttributes {
  class: 'ds-field-affix';
}

/** Attributes from `field.css` that can be set on any element. */
export interface FieldAttributes {
  /** The role of the element in a field or fieldset. */
  'data-field'?: 'description' | 'validation' | 'counter';
  /**
   * The maximum number of characters, set on the element with `data-field="counter"`.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-limit'?: number;
  /**
   * The counter text while there are characters left, where `%d` is the number of characters.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-under'?: string;
  /**
   * The counter text when the limit is exceeded, where `%d` is the number of characters.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-over'?: string;
}
