import { type FileOptions, readClassNames } from './classes.ts';
import { describe, getElement, readName } from './element.ts';
import type { Attribute, Manifest } from './manifest.ts';
import { findStrings, findTag, getPosition, type Range, type TagAttribute, type TagValue } from './scan.ts';

export type Completion = {
  label: string;
  kind: 'attribute' | 'value' | 'class' | 'variable' | 'color';
  /** Markdown */
  documentation?: string;
  detail?: string;
  deprecated: boolean;
  /** The text to put in `range`. A snippet, with places for the cursor, when `isSnippet`. */
  insert: string;
  isSnippet: boolean;
  range: Range;
  /** Suggestions are shown ordered by this */
  sort: string;
};

export type CompleteOptions = FileOptions & {
  /** Whether the editor takes snippets, so an attribute can be inserted with its quotes and values */
  snippets?: boolean;
};

/** The suggestions at a place in a text: class names, attributes for the element and values for the attribute */
export function complete(
  manifest: Manifest,
  text: string,
  offset: number,
  options: CompleteOptions = {},
): Completion[] {
  const tag = findTag(text, offset);
  const position = tag && getPosition(tag, text, offset);

  if (!tag || !position) return [];

  const element = getElement(manifest, tag, text, options);

  if (position.kind === 'name') {
    const typed = position.attribute && readName(position.attribute.name);
    const others = tag.attributes.filter((attribute) => attribute !== position.attribute);
    const used = new Set(others.map((attribute) => readName(attribute.name).name));
    const hasValue = Boolean(position.attribute?.value) || /^\s*=/.test(text.slice(position.range.end));
    // Only the name is replaced, not what binds it, as in :data-color and [attr.data-color]
    const end = position.range.end - (typed?.isBound && position.attribute?.name.endsWith(']') ? 1 : 0);
    const start = end - (typed?.name.length ?? 0);

    return [...element.attributes.values()]
      .filter(({ attribute }) => !used.has(attribute.name))
      .map(({ attribute, own }): Completion => {
        const withValue = options.snippets && !hasValue && !typed?.isBound && !attribute.presence;

        return {
          label: attribute.name,
          kind: 'attribute',
          documentation: describe(attribute),
          detail: attribute.values.join(' | ') || undefined,
          deprecated: Boolean(attribute.deprecated),
          insert: withValue ? `${attribute.name}="${toPlaceholder(attribute)}"` : attribute.name,
          isSnippet: Boolean(withValue),
          range: { start, end },
          sort: `${own ? 0 : 1}${attribute.name}`,
        };
      })
      .sort((a, b) => a.sort.localeCompare(b.sort));
  }

  const classNames = readClassNames(position.attribute, text);

  if (classNames) {
    const string = classNames.strings.find(({ start, end }) => offset >= start && offset <= end);
    const range = string && getWord(text, toRange(string, offset), offset);
    const current = range && text.slice(range.start, range.end);

    return manifest.components.flatMap((component) =>
      component.classes
        .filter((name) => range && (name === current || !element.classes.includes(name)))
        .map((name, index) => ({
          label: name,
          kind: 'class' as const,
          documentation: component.description,
          deprecated: false,
          insert: name,
          isSnippet: false,
          range: range as Range,
          sort: `${index}${name}`,
        })),
    );
  }

  const attribute = element.attributes.get(readName(position.attribute.name).name)?.attribute;
  const place = attribute && getValuePlace(text, position.attribute, position.value, offset);

  if (!attribute || !place) return [];

  return attribute.values.map((value, index) => ({
    label: value,
    kind: 'value',
    detail: value === attribute.default ? 'Default' : undefined,
    deprecated: false,
    insert: `${place.quote}${value}${place.quote}`,
    isSnippet: false,
    range: place.range,
    sort: String(index).padStart(3, '0'),
  }));
}

/** Where a value is written, and the quotes it needs when it has none */
function getValuePlace(text: string, attribute: TagAttribute, value: TagValue, offset: number) {
  if (value.kind === 'bare') return { range: value as Range, quote: '"' };
  if (value.kind === 'quoted' && !readName(attribute.name).isBound) return { range: toRange(value, offset), quote: '' };

  // An expression, where the value is a string: data-color={'accent'} or :data-color="'accent'"
  const string = findStrings(text, value).find(({ start, end }) => offset >= start && offset <= end);

  if (string) return { range: toRange(string, offset), quote: '' };
  if (!value.text.trim()) return { range: value as Range, quote: "'" };
}

/** Where a value is. One with a quote that is not closed yet ends at the cursor, as what is after it can be anything. */
const toRange = ({ start, end, isOpen }: Range & { isOpen?: boolean }, offset: number): Range => ({
  start,
  end: isOpen ? Math.max(start, Math.min(end, offset)) : end,
});

/** The word at `offset` in a range, where words are separated by spaces */
function getWord(text: string, range: Range, offset: number): Range {
  let { start, end } = { start: offset, end: offset };

  while (start > range.start && !/\s/.test(text[start - 1])) start--;
  while (end < range.end && !/\s/.test(text[end])) end++;
  return { start, end };
}

/** The part of a snippet where the value is written: a choice between the values when there are no others */
function toPlaceholder({ values, open }: Attribute): string {
  const escapeChoice = (value: string) => value.replace(/[\\$},|]/g, '\\$&');

  return values.length && !open ? `\${1|${values.map(escapeChoice).join(',')}|}` : '$1';
}
