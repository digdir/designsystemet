import type { GlobalAttributes } from './manifest.ts';

/** An input that suggests options while the user types. */
export interface Suggestion extends GlobalAttributes {
  class: 'ds-suggestion';
  /** Lets the user select several options. */
  'data-multiple'?: boolean;
  /** Lets the user add values that are not in the list. */
  'data-creatable'?: boolean;
  /**
   * The text read by screen readers for when a value is added.
   * In English, it is "Added" when not set.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-added'?: string;
  /**
   * The text read by screen readers for the button that clears the text.
   * In English, it is "Clear text" when not set.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-clear'?: string;
  /**
   * The text read by screen readers for when no value is selected.
   * In English, it is "None selected" when not set.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-empty'?: string;
  /**
   * The text read by screen readers that tells how to find the selected values, where `%d` is how many there are.
   * In English, it is "Navigate left to find %d selected" when not set.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-found'?: string;
  /**
   * The text read by screen readers for a value that is not valid.
   * In English, it is "Invalid value" when not set.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-invalid'?: string;
  /**
   * The text read by screen readers for the list of selected values.
   * In English, it is "Selected" when not set.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-items'?: string;
  /**
   * The text read by screen readers between a position and a total, as in "1 of 3".
   * In English, it is "of" when not set.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-of'?: string;
  /**
   * The text read by screen readers for the number of suggestions when there are several, where `%d` is the number.
   * In English, it is "%d suggestions" when not set.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-plural'?: string;
  /**
   * The text read by screen readers that tells how to remove a selected value.
   * In English, it is "Press to remove" when not set.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-remove'?: string;
  /**
   * The text read by screen readers for when a value is removed.
   * In English, it is "Removed" when not set.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-removed'?: string;
  /**
   * The text read by screen readers for the number of suggestions when there is one, where `%d` is the number.
   * In English, it is "%d suggestions" when not set.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-singular'?: string;
  /**
   * The text read by screen readers for the button that shows the suggestions.
   * Needs the JavaScript in `@digdir/designsystemet-web`.
   */
  'data-sr-toggle'?: string;
}
