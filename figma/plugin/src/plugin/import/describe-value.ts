import type { ImportValue } from '../../types';

/** The name of a variable by its ID, for aliases and bound variables. Undefined when it's not known. */
export type VariableNames = (id: string) => string | undefined;

const noNames: VariableNames = () => undefined;

/**
 * A value from Figma as the import log shows it: colors as hex, with a CSS color for a swatch, aliases as the
 * name of the variable, fonts, line heights, shadows and lists as short text. Undefined for no value.
 */
export function describeValue(
  value: unknown,
  nameOf: VariableNames = noNames,
): ImportValue | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value === 'number') {
    return { text: formatNumber(value) };
  }
  if (typeof value === 'string') {
    return { text: value === '' ? '(empty)' : value };
  }
  if (typeof value === 'boolean') {
    return { text: String(value) };
  }
  if (Array.isArray(value)) {
    const parts = value
      .map((item) => describeValue(item, nameOf))
      .filter((item): item is ImportValue => item !== undefined);
    if (parts.length === 0) {
      return { text: 'none' };
    }
    // One swatch is enough to show one color; for several, the text has them.
    return parts.length === 1
      ? parts[0]
      : { text: parts.map((part) => part.text).join(', ') };
  }
  if (typeof value === 'object') {
    const object = value as Record<string, unknown>;
    if (object.type === 'VARIABLE_ALIAS' && typeof object.id === 'string') {
      return { text: nameOf(object.id) ?? 'unknown variable', alias: true };
    }
    if (isColor(object)) {
      return describeColor(object);
    }
    if (typeof object.family === 'string' && typeof object.style === 'string') {
      return { text: `${object.family} ${object.style}` };
    }
    if (typeof object.unit === 'string') {
      return { text: describeUnitValue(object.unit, object.value) };
    }
    if (object.type === 'DROP_SHADOW' || object.type === 'INNER_SHADOW') {
      return describeShadow(object);
    }
  }
  return { text: JSON.stringify(value) };
}

/** E.g. `#0062BA`, or `#000000 16%` with less than full opacity, as Figma writes them. */
function describeColor(color: {
  r: number;
  g: number;
  b: number;
  a?: number;
}): ImportValue {
  const channels = [color.r, color.g, color.b].map((channel) =>
    Math.round(Math.min(1, Math.max(0, channel)) * 255),
  );
  const hex =
    `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  const alpha = color.a ?? 1;
  const opacity = Math.round(alpha * 100);
  return {
    text: opacity < 100 ? `${hex} ${opacity}%` : hex,
    color: `rgb(${channels.join(' ')} / ${formatNumber(alpha)})`,
  };
}

/** E.g. `0 4 8 0 #000000 16%`: x, y, blur and spread, then the color. */
function describeShadow(shadow: Record<string, unknown>): ImportValue {
  const offset = (shadow.offset ?? {}) as { x?: number; y?: number };
  const numbers = [offset.x, offset.y, shadow.radius, shadow.spread].map(
    (number) => formatNumber(typeof number === 'number' ? number : 0),
  );
  const color = isColor(shadow.color) ? describeColor(shadow.color) : undefined;
  const inner = shadow.type === 'INNER_SHADOW' ? 'inner ' : '';
  return {
    text: `${inner}${numbers.join(' ')}${color ? ` ${color.text}` : ''}`,
    color: color?.color,
  };
}

function describeUnitValue(unit: string, value: unknown): string {
  if (unit === 'AUTO') {
    return 'auto';
  }
  const number = formatNumber(typeof value === 'number' ? value : 0);
  return unit === 'PERCENT' ? `${number}%` : `${number}px`;
}

function isColor(
  value: unknown,
): value is { r: number; g: number; b: number; a?: number } {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { r, g, b } = value as Record<string, unknown>;
  return (
    typeof r === 'number' && typeof g === 'number' && typeof b === 'number'
  );
}

/** Figma keeps numbers as 32-bit floats, so 0.1 comes back as 0.10000000149. Four decimals hide that. */
const formatNumber = (value: number): string =>
  String(Number(value.toFixed(4)));
