// A small stand-in for the types in @digdir/designsystemet-css.
// workspace/designsystemet.manifest.json is made from it with:
// pnpm --filter @digdir/designsystemet designsystemet manifest ./tests/manifest/components.ts --out ./tests/manifest/workspace/designsystemet.manifest.json

/** Attributes that can be set on any element. */
interface GlobalAttributes {
  /** The color used by the element and its descendants. */
  'data-color'?: 'accent' | 'neutral' | 'danger' | (string & {});
  /**
   * The size used by the element and its descendants.
   * @default 'md'
   */
  'data-size'?: 'sm' | 'md' | 'lg';
  /** The text of a tooltip shown when the user hovers or focuses the element. */
  'data-tooltip'?: string;
}

/** A button, or a link that looks like a button. */
interface Button extends GlobalAttributes {
  class: 'ds-button';
  /**
   * The visual weight of the button.
   * @default 'primary'
   */
  'data-variant'?: 'primary' | 'secondary' | 'tertiary';
  /** Makes the button square, for a button with only an icon. */
  'data-icon'?: boolean;
  /**
   * Makes the button wide.
   * @deprecated Use `data-fullwidth` instead.
   */
  'data-wide'?: boolean;
  /** How many items the button has. */
  'data-count'?: number;
}

/** A message that gives the user important information. */
interface Alert extends GlobalAttributes {
  class: 'ds-alert';
  /**
   * The severity of the alert.
   * @default 'info'
   */
  'data-color'?: 'info' | 'danger';
}

/** A row of avatars. */
interface AvatarStack extends GlobalAttributes {
  class: 'ds-avatar-stack';
  /** Lets the avatars spread out on hover. */
  'data-expandable'?: boolean | 'fixed';
}

/** An element with a tooltip. */
interface Tooltip {
  'data-tooltip': string;
  /**
   * Where the tooltip is placed.
   * @default 'top'
   */
  'data-placement'?: 'top' | 'bottom';
}

export interface Manifest {
  components: {
    button: Button;
    alert: Alert;
    avatarStack: AvatarStack;
    tooltip: Tooltip;
  };
  attributes: GlobalAttributes;
}
