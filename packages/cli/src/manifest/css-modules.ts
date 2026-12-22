/** Reads a file, or gives nothing when it can not be read */
export type ReadFile = (file: string) => string | undefined;

const STYLE_IMPORT =
  /import\s+(?:\*\s+as\s+)?([\w$]+)\s+from\s+['"]([^'"?]+\.(?:css|scss|sass|less|pcss))(?:\?[^'"]*)?['"]/g;
const STYLE_MODULE = /<style[^>]*\bmodule\b[^>]*>([\s\S]*?)<\/style>/g;
const COMPOSES = /(?:\bcomposes\s*:|@composes\s)\s*([^;}]+)/g;
const MAX_DEPTH = 5;

/** The style files a text imports, by the name they are imported as: `import styles from './button.module.css'` */
export function findStyleImports(text: string): Map<string, string> {
  return new Map([...text.matchAll(STYLE_IMPORT)].map(([, name, file]) => [name, file]));
}

/** The CSS in `<style module>` of a Vue file, which is used as `$style.name` */
export function findStyleModule(text: string): string {
  return [...text.matchAll(STYLE_MODULE)].map(([, css]) => css).join('\n');
}

/**
 * The class names an element gets from a class in a CSS Modules file: the class itself,
 * and what it composes with `composes: ds-button from global` or `@composes ds-button from './button.css'`.
 * `read` gets the CSS of a file that is composed from.
 */
export function findComposed(css: string, name: string, read?: ReadFile, depth = 0): string[] {
  const escaped = name.replace(/[^\w-]/g, '\\$&');
  // styles.myButton can be .my-button in the file
  const dashed = escaped.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  const selector = new RegExp(`\\.(?:${escaped}|${dashed})(?![\\w-])[^{};]*\\{`, 'g');
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const classes = new Set([name]);

  for (const rule of depth < MAX_DEPTH ? withoutComments.matchAll(selector) : []) {
    const body = readBlock(withoutComments, rule.index + rule[0].length);

    for (const [, value] of body.matchAll(COMPOSES)) {
      const [names, from] = value.trim().split(/\s+from\s+/);
      const file = from?.replace(/^['"]|['"]$/g, '');
      const composedCss = !file ? withoutComments : file === 'global' ? '' : (read?.(file) ?? '');

      for (const composed of names.split(/\s+/).filter(Boolean)) {
        for (const found of findComposed(composedCss, composed, read, depth + 1)) classes.add(found);
      }
    }
  }

  return [...classes];
}

/** The text from `start` to the brace that closes the block `start` is in */
function readBlock(css: string, start: number): string {
  let depth = 1;
  let end = start;

  for (; end < css.length && depth; end++) {
    if (css[end] === '{') depth++;
    if (css[end] === '}') depth--;
  }

  return css.slice(start, end);
}
