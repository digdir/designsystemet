import type { VariableRef } from './types';

export const refName = (ref: VariableRef): string =>
  `${ref.collection}/${ref.name}`;

/**
 * A variable's name in a summary. Semantic colors are named by color and step (`neutral border-subtle`), and
 * variables in the Color collection, which follow the component's color, by step only (`border-muted`).
 */
export function describeVariable(ref: VariableRef): string {
  const semanticColor = /^color\/([^/]+)\/(.+)$/.exec(ref.name);
  if (ref.collection === 'Semantic' && semanticColor) {
    return `${semanticColor[1]} ${semanticColor[2]}`;
  }
  if (ref.collection === 'Color') return ref.name;
  return refName(ref);
}
