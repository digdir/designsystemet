import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';
import postcssNesting from 'postcss-nesting';
import selectorParser from 'postcss-selector-parser';
import { postcssComposes } from './postcss-composes.mjs';

type Attributes = Record<string, Set<string>>;
type Css = {
  /** The attributes used on each class name, with the values the CSS looks for */
  classes: Record<string, Attributes>;
  /** The attributes used without a class name, with the values the CSS looks for */
  attributes: Attributes;
};
type Compound = selectorParser.Node[];
type Found = { classes: string[]; attributes: selectorParser.Attribute[] };

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src');
const THEME = path.join(ROOT, 'theme', 'designsystemet.css');

/** Reads which class names and `data-*` attributes the CSS responds to */
export async function readCss() {
  const css: Css = { classes: {}, attributes: {} };
  const files = fs
    .readdirSync(SRC)
    .filter((file) => file.endsWith('.css'))
    .map((file) => path.join(SRC, file));

  for (const from of [...files, THEME]) {
    const plugins = from === THEME ? [] : [postcssComposes(), postcssNesting()];
    const { root } = await postcss(plugins).process(fs.readFileSync(from), {
      from,
    });

    root.walkRules((rule) => {
      const { parent } = rule;
      if (parent?.type === 'atrule' && parent.name.endsWith('keyframes'))
        return;

      const selectors = selectorParser().astSync(rule.selector);
      let rootClass: string | undefined;

      selectors.walkClasses(({ value }) => {
        if (value.startsWith('ds-')) rootClass ??= value;
      });
      selectors.each((selector) => readSelector(selector, css));

      // attr(data-text) also makes the CSS respond to an attribute
      rule.each((decl) => {
        if (decl.type !== 'decl') return;
        const target = rootClass ? getClass(css, rootClass) : css.attributes;

        for (const [, name] of decl.value.matchAll(
          /attr\(\s*(data-[a-z0-9-]+)/g,
        ))
          target[name] ??= new Set();
      });
    });
  }

  return css;
}

function readSelector(selector: selectorParser.Selector, css: Css) {
  for (const nodes of splitCompounds(selector)) readCompound(nodes, css);
}

/** Splits `a > b c` into the parts that each match one element */
function splitCompounds(selector: selectorParser.Selector) {
  const compounds: Compound[] = [[]];

  selector.each((node) => {
    if (node.type === 'combinator') compounds.push([]);
    else compounds.at(-1)?.push(node);
  });

  return compounds;
}

function readCompound(nodes: Compound, css: Css) {
  const found: Found = { classes: [], attributes: [] };

  collect(nodes, found, css);

  const targets = found.classes.map((name) => getClass(css, name));

  for (const { attribute, operator, value } of found.attributes) {
    if (!attribute.startsWith('data-')) continue;
    for (const target of targets.length ? targets : [css.attributes]) {
      target[attribute] ??= new Set();
      if (operator === '=' && value) target[attribute].add(value);
    }
  }
}

function collect(nodes: Compound, found: Found, css: Css, isNegated = false) {
  for (const node of nodes) {
    if (node.type === 'attribute') found.attributes.push(node);
    if (node.type === 'class' && !isNegated && node.value.startsWith('ds-'))
      found.classes.push(node.value);
    if (node.type !== 'pseudo') continue;

    node.each((inner) => {
      // What is inside :has() is about other elements
      if (node.value === ':has') return readSelector(inner, css);

      // In `:is(a > b)`, only `b` is about this element
      const compounds = splitCompounds(inner);
      const last = compounds.pop() ?? [];

      for (const other of compounds) readCompound(other, css);
      collect(last, found, css, isNegated || node.value === ':not');
    });
  }
}

function getClass(css: Css, name: string) {
  css.classes[name] ??= {};
  return css.classes[name];
}
