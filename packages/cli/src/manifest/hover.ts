import { type FileOptions, readClassNames } from './classes.ts';
import { describe, getElement, readName } from './element.ts';
import type { Manifest } from './manifest.ts';
import { findTag, getPosition, type Range } from './scan.ts';

export type Hover = {
  /** Markdown */
  contents: string;
  range: Range;
};

/** What the manifest says about the class name or attribute at a place in a text */
export function hover(manifest: Manifest, text: string, offset: number, options?: FileOptions): Hover | undefined {
  // A tag is found from inside it, and the hover can be on the first letter after the tag name
  const tag = findTag(text, offset + 1) ?? findTag(text, offset);
  const position = tag && getPosition(tag, text, offset, true);

  if (!tag || !position?.attribute) return;

  const classNames = readClassNames(position.attribute, text);

  if (classNames) {
    const name = classNames.names.find(({ start, end }) => offset >= start && offset <= end);
    const component = name && manifest.components.find(({ classes }) => classes.includes(name.text));

    return component?.description ? { contents: component.description, range: name as Range } : undefined;
  }

  const { attributes } = getElement(manifest, tag, text, options);
  const attribute = attributes.get(readName(position.attribute.name).name)?.attribute;
  const values = attribute?.values.map((value) => `\`${value}\``).join(' | ');

  if (!attribute) return;

  return {
    contents: [describe(attribute), values && `Values: ${values}${attribute.open ? ' or your own' : ''}`]
      .filter(Boolean)
      .join('\n\n'),
    range: position.kind === 'name' ? position.range : position.value,
  };
}
