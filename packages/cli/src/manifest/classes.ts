import path from 'node:path';
import { findComposed, findStyleImports, findStyleModule, type ReadFile } from './css-modules.ts';
import { findStrings, type Range, type Tag, type TagAttribute } from './scan.ts';

export type FileOptions = {
  /** The path of the file the text is from, to find the style files it imports */
  file?: string;
  readFile?: ReadFile;
};

export type ClassNames = {
  /** The class names that are written out */
  names: (Range & { text: string })[];
  /** Where a class name can be written: the value, or each string in an expression */
  strings: (Range & { isOpen?: boolean })[];
  /** `styles.name` and `styles['name']`, which can be class names from a CSS Modules file */
  members: { object: string; property: string }[];
};

// class, className (React), :class (Vue), class:list (Astro), [class] and [ngClass] (Angular), classList (Solid)
const CLASS_ATTRIBUTE =
  /^(?:class|className|:class|v-bind:class|x-bind:class|class:list|\[class\]|\[?ngClass\]?|classList)$/;
const CLASS_DIRECTIVE = /^(?:class:|\[class\.)([^\]]+)\]?$/; // class:name (Svelte) and [class.name] (Angular)
const TEXT_VALUE = /^(?:class|className)$/; // Where a quoted value is class names, not an expression
const MEMBER = /([A-Za-z_$][\w$]*)\s*(?:\.\s*([A-Za-z_$][\w$]*)|\[\s*['"]([^'"]+)['"]\s*\])/g;

/** The class names in an attribute, or nothing when the attribute is not for class names */
export function readClassNames(attribute: TagAttribute, text: string): ClassNames | undefined {
  const { name, value } = attribute;
  const directive = name.match(CLASS_DIRECTIVE)?.[1];
  const split = (range: Range) =>
    [...text.slice(range.start, range.end).matchAll(/[^\s${}]+/g)].map((match) => ({
      text: match[0],
      start: range.start + match.index,
      end: range.start + match.index + match[0].length,
    }));

  if (directive && name !== 'class:list') {
    const start = attribute.end - directive.length - (name.endsWith(']') ? 1 : 0);
    return {
      names: [{ text: directive, start, end: start + directive.length }],
      strings: [],
      members: [],
    };
  }
  if (!CLASS_ATTRIBUTE.test(name) || !value) return;
  if (value.kind !== 'expression' && TEXT_VALUE.test(name))
    return { names: split(value), strings: [value], members: [] };

  const strings = findStrings(text, value);
  const members = [...value.text.matchAll(MEMBER)].map(([, object, dot, bracket]) => ({
    object,
    property: dot ?? bracket,
  }));

  return { names: strings.flatMap(split), strings, members };
}

/** Every class name the element of a tag gets, also through CSS Modules */
export function getClasses(tag: Tag, text: string, { file, readFile }: FileOptions = {}): string[] {
  const classNames = tag.attributes.flatMap((attribute) => readClassNames(attribute, text) ?? []);
  const classes = classNames.flatMap(({ names }) => names.map((name) => name.text));
  const members = classNames.flatMap(({ members }) => members);
  const imports = members.length ? findStyleImports(text) : new Map<string, string>();
  const read = (from: string) => (specifier: string) =>
    specifier.startsWith('.') ? readFile?.(path.resolve(path.dirname(from), specifier)) : undefined;

  for (const { object, property } of members) {
    const specifier = imports.get(object);
    const imported = file && specifier?.startsWith('.') ? path.resolve(path.dirname(file), specifier) : undefined;
    const css = object === '$style' ? findStyleModule(text) : imported && readFile?.(imported);

    if (css) classes.push(...findComposed(css, property, read(imported ?? file ?? '')));
  }

  return [...new Set(classes)];
}
