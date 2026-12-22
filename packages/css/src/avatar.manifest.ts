import type { GlobalAttributes } from './manifest.ts';

/** A picture, initials or icon that represents a person or organisation. */
export interface Avatar extends GlobalAttributes {
  class: 'ds-avatar';
  /**
   * The shape of the avatar.
   * @default 'circle'
   */
  'data-variant'?: 'circle' | 'square';
  /** Initials to show when the avatar has no content. */
  'data-initials'?: string;
  /** The size of the avatar. */
  'data-size'?: 'xs' | 'sm' | 'md' | 'lg';
}
