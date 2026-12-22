import type { GlobalAttributes } from './manifest.ts';

/** A container that groups related content. */
export interface Card extends GlobalAttributes {
  class: 'ds-card';
  /**
   * The background color of the card.
   * @default 'default'
   */
  'data-variant'?: 'default' | 'tinted';
}

/** A section of a card, with its own padding and a divider towards the next section. */
export interface CardBlock extends GlobalAttributes {
  class: 'ds-card__block';
}
