import type { FileOptions } from './classes.ts';
import { getElement, readName } from './element.ts';
import type { Attribute, Manifest } from './manifest.ts';
import { findStrings, findTags, type Range, type TagAttribute } from './scan.ts';

export type Diagnostic = {
  /** `value` for a value the attribute does not take, `deprecated` for an attribute that is deprecated */
  kind: 'value' | 'deprecated';
  message: string;
  range: Range;
  /** Ways to make it right, each by putting a text in a range */
  fixes: { title: string; insert: string; range: Range }[];
};

/**
 * What in a text does not follow the manifest: values an attribute does not take on that element,
 * and deprecated attributes. Only what is certain is reported, so a value from an expression is not,
 * and neither is an attribute the manifest does not know, as any `data-*` attribute is valid.
 */
export function validate(manifest: Manifest, text: string, options?: FileOptions): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];

  for (const tag of findTags(text)) {
    const element = getElement(manifest, tag, text, options);

    for (const tagAttribute of tag.attributes) {
      const { name } = readName(tagAttribute.name);
      const known = element.attributes.get(name);
      // Two components on one element can have the same attribute, with their own values
      const own = element.components.flatMap(
        (component) =>
          (component.own.has(name) && component.attributes.find((attribute) => attribute.name === name)) || [],
      );
      const attributes = own.length ? own : known ? [known.attribute] : [];
      const value = readText(text, tagAttribute);
      const deprecated = attributes.length && attributes.every((attribute) => attribute.deprecated);
      const nameRange = {
        start: tagAttribute.end - name.length,
        end: tagAttribute.end,
      };

      if (deprecated) {
        const reason = attributes[0].deprecated;

        diagnostics.push({
          kind: 'deprecated',
          message: `${name} is deprecated.${typeof reason === 'string' ? ` ${reason}` : ''}`,
          range: tagAttribute.name.endsWith(']')
            ? {
                ...nameRange,
                start: nameRange.start - 1,
                end: nameRange.end - 1,
              }
            : nameRange,
          fixes: [],
        });
      }
      if (value && attributes.length && !attributes.some((attribute) => takes(attribute, value.text))) {
        const values = [...new Set(attributes.flatMap((attribute) => attribute.values))];

        diagnostics.push({
          kind: 'value',
          message: `${name} can not be "${value.text}". Use ${toList(values)}.`,
          range: value.range.start === value.range.end ? nameRange : value.range,
          fixes: values.map((insert) => ({
            title: `Change to "${insert}"`,
            insert: `${value.quote}${insert}${value.quote}`,
            range: value.range,
          })),
        });
      }
    }
  }

  return diagnostics;
}

/** Whether a value is right for an attribute, or can not be said to be wrong */
function takes({ values, open, presence }: Attribute, value: string): boolean {
  if (open || !values.length) return true;
  // An attribute that can be written without a value is on when it is empty or "true"
  return values.includes(value) || (presence && ['', 'true', 'false'].includes(value));
}

// What a template or code fills in: {{ a }}, {a}, ${a}, <?= $a ?>, <%= a %>, @a and ' + a + '
const TEMPLATE = /[{}$<>'"`@]/;

/** The value of an attribute when it is written out, with where it is and the quotes it needs when it has none */
function readText(text: string, { name, value }: TagAttribute) {
  if (!value || value.isOpen) return;
  if (value.kind !== 'expression' && !readName(name).isBound && TEMPLATE.test(value.text)) return;
  if (value.kind === 'bare') return { text: value.text, range: value as Range, quote: '"' };
  if (value.kind === 'quoted' && !readName(name).isBound) return { text: value.text, range: value as Range, quote: '' };

  // An expression that is one string, and nothing else: data-color={'accent'} or :data-color="'accent'"
  const [string, ...others] = findStrings(text, value);
  const isOnlyString = string && !others.length && value.text.trim().length === string.text.length + 2;

  if (isOnlyString && !string.text.includes('${')) return { text: string.text, range: string as Range, quote: '' };
}

/** "a", "b" or "c" */
function toList(values: string[]): string {
  const quoted = values.map((value) => `"${value}"`);

  return quoted.length > 1 ? `${quoted.slice(0, -1).join(', ')} or ${quoted.at(-1)}` : (quoted[0] ?? '');
}
