import type { GlobalAttributes } from './manifest.ts';

/** A list of overlapping avatars. */
export interface AvatarStack extends GlobalAttributes {
  class: 'ds-avatar-stack';
  /**
   * Expands the avatars on hover and focus to show them in full.
   * With `fixed`, the width of the stack does not change when the avatars expand.
   */
  'data-expandable'?: boolean | 'fixed';
}
