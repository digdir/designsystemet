// A small stand-in for the types in @digdir/designsystemet-css, and what a consumer makes from them
type Override<T, U> = Omit<T, keyof U> & U;

/** Attributes that can be set on any element. */
interface GlobalAttributes {
  /** The size used by the element and its descendants. */
  'data-size'?: 'sm' | 'md' | 'lg' | (string & {});
}

/** A button. */
interface Button extends GlobalAttributes {
  class: 'ds-button';
  /**
   * The visual weight of the button.
   * @default 'primary'
   */
  'data-variant'?: 'primary' | 'secondary';
  /**
   * Makes the button wide.
   * @deprecated Use `data-fullwidth` instead.
   */
  'data-wide'?: boolean;
}

/** A chip. */
interface Chip extends GlobalAttributes {
  class: 'ds-chip';
}

interface Components {
  button: Button;
  chip: Chip;
}

export interface Manifest {
  components: Components;
  attributes: GlobalAttributes;
}

export type MyManifest = Override<
  Manifest,
  {
    components: Override<
      Omit<Components, 'chip'>,
      {
        /** Our button. */
        button: Override<
          Button,
          {
            class: 'my-button';
            /** Our own variants. */
            'data-variant'?: 'primary' | 'ghost';
          }
        >;
      }
    >;
  }
>;

export type Impossible = Manifest & {
  components: { button: { class: 'my-button' } };
};

export type ImpossibleAttribute = Override<
  Manifest,
  {
    components: {
      button: Omit<Button, 'data-variant'> & { class: 'my-button' };
    };
  }
>;
