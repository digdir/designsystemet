import type { Completion } from './complete.ts';
import type { Hover } from './hover.ts';
import type { Range } from './scan.ts';

/** A CSS variable, which is called a custom property in CSS */
export type Variable = {
  /** With its dashes, as in `--ds-size-4` */
  name: string;
  /** Each value it is given, with where: the selector, and what is around it, such as a media query */
  values: { value: string; selector: string }[];
};

const DECLARATION = /^\s*(--[\w-]+)\s*:\s*([\s\S]+?)\s*(?:!important\s*)?$/;
const COLOR = /^(?:#[\da-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\))$/i;
const REFERENCE = /^var\(\s*(--[\w-]+)\s*\)$/;
const NAME = /[\w-]/;
const MAX_VALUES = 6; // In a hover
const MIN_TYPED = 4; // As in --ds

/** The variables some CSS sets. Reads half written CSS too, as it does not parse more than the braces. */
export function readVariables(css: string): Variable[] {
  const variables = new Map<string, Variable>();
  const around: string[] = []; // The selectors and at-rules the place is inside
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let start = 0;

  for (let at = 0; at <= text.length; at++) {
    const char = text[at] ?? ';';

    if (char !== '{' && char !== '}' && char !== ';') continue;

    const part = text.slice(start, at);
    const [, name, value] = (char !== '{' && part.match(DECLARATION)) || [];
    // Layers say nothing about when a value is used
    const selector = around.filter((prelude) => !prelude.startsWith('@layer')).join(' ');

    if (name && !variables.has(name)) variables.set(name, { name, values: [] });
    if (name) variables.get(name)?.values.push({ value: value.replace(/\s+/g, ' '), selector });
    if (char === '{') around.push(part.trim().replace(/\s+/g, ' '));
    if (char === '}') around.pop();
    start = at + 1;
  }

  return [...variables.values()];
}

/** The variable name that is being written at a place, which can be none yet right after `var(` */
function findName(text: string, offset: number): (Range & { isInVar: boolean }) | undefined {
  let [start, end] = [offset, offset];

  while (start > 0 && NAME.test(text[start - 1])) start--;
  while (end < text.length && NAME.test(text[end])) end++;

  const isInVar = /var\(\s*$/.test(text.slice(Math.max(0, start - 20), start));
  // i-- and a--b are not variables, and neither is the start of <!-- a comment -->
  const isVariable =
    text.startsWith('--', start) && !/[\w)\]]/.test(text[start - 1] ?? '') && text.slice(start - 2, start) !== '<!';

  return (start === end && isInVar) || isVariable ? { start, end, isInVar } : undefined;
}

/**
 * The suggestions where a variable name is being written, in CSS or anywhere else: in `var()`,
 * as the property that sets the variable, in a style attribute or in a string.
 * Variables that start with `--_` are for internal use and are left out.
 */
export function completeVariables(variables: Variable[], text: string, offset: number): Completion[] {
  const found = findName(text, offset);
  const typed = found ? text.slice(found.start, offset) : '';
  const byName = new Map(variables.map((variable) => [variable.name, variable]));

  // Outside var(), "--" can be much else, as a flag or a dash, so more of the name is needed
  if (!found || (!found.isInVar && typed.length < MIN_TYPED)) return [];

  const range = { start: found.start, end: found.end };

  return variables
    .filter(({ name }) => name.startsWith(typed) && !name.startsWith('--_'))
    .map(({ name, values }) => {
      const color = findColor(byName, name);
      // The ones that turn other values on and off, as --ds-size--md, are seldom what is wanted
      const order = name.indexOf('--', 2) !== -1 ? 2 : name.startsWith('--dsc-') ? 1 : 0;

      return {
        label: name,
        kind: color ? ('color' as const) : ('variable' as const),
        // An editor shows a color as a swatch when the documentation is only the color
        documentation: color ?? describeVariable(values),
        detail: values[0]?.value,
        deprecated: false,
        insert: name,
        isSnippet: false,
        range,
        sort: `${order}${name}`,
      };
    });
}

/** The values of the variable at a place in a text */
export function hoverVariable(variables: Variable[], text: string, offset: number): Hover | undefined {
  const range = findName(text, offset);
  const variable = range && variables.find(({ name }) => name === text.slice(range.start, range.end));

  return variable && range
    ? { contents: describeVariable(variable.values), range: { start: range.start, end: range.end } }
    : undefined;
}

/** The color a variable is, also when it gets it from another variable. With several values, the first. */
function findColor(variables: Map<string, Variable>, name: string, depth = 0): string | undefined {
  const value = variables.get(name)?.values[0]?.value ?? '';
  const reference = value.match(REFERENCE)?.[1];

  if (COLOR.test(value)) return value;
  return reference && depth < 5 ? findColor(variables, reference, depth + 1) : undefined;
}

/** The values of a variable as Markdown, each with where it has that value */
function describeVariable(values: Variable['values']): string {
  const lines = values
    .slice(0, MAX_VALUES)
    .map(({ value, selector }) => `\`${value}\`${selector ? ` in \`${selector}\`` : ''}`);
  const more = values.length - lines.length;

  return [...lines, more > 0 && `and ${more} more`].filter(Boolean).join('\n\n');
}
