import type { Button, Components, Override } from '../src/manifest.ts';

/** What a consumer could write: no chip, and a button with other attributes */
export type Fixture = Override<
  Omit<Components, 'chip'>,
  {
    button: Override<
      Button,
      {
        class: 'my-button';
        /**
         * Our own variants.
         * @default 'ghost'
         */
        'data-variant'?: 'primary' | 'ghost';
        /** Shows a spinner in the button. */
        'data-loading'?: boolean;
      }
    >;
  }
>;
