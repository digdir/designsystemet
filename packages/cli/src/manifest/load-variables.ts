import fs from 'node:fs';
import path from 'node:path';
import { findAbove, findCssPackage, RECHECK_AFTER } from './load.ts';
import { readVariables, type Variable } from './variables.ts';

const CONFIG_FILES = ['designsystemet.config.json', 'designsystemet.config.jsonc'];
const DEFAULT_CSS_DIR = 'designsystemet'; // Where the config writes CSS when it does not say
const DEFAULT_THEME = 'dist/theme/designsystemet.css';
const COMPONENTS = 'dist/src/index.css';

type LoaderOptions = {
  /** CSS files to read the variables of the theme from, instead of searching for them */
  files?: string[];
  /** CSS files to read variables from for a folder where no theme, or no CSS of the components, is found */
  fallback?: { theme?: string[]; components?: string[] };
};

/**
 * The CSS files that set the variables for files in a folder:
 * - the theme: the CSS that the closest `designsystemet.config.json` in or above the folder has built,
 *   and if there is none, the theme that comes with `@digdir/designsystemet-css`
 * - the components, for their `--dsc-*` variables: the CSS of the `@digdir/designsystemet-css` that is installed
 */
export function findVariableFiles(dir: string, themeFiles?: string[]): string[] {
  const { theme, components } = findParts(dir, themeFiles);

  return [...theme, ...components];
}

/** The files of the theme and of the components, which are found each on their own */
function findParts(dir: string, themeFiles?: string[]): { theme: string[]; components: string[] } {
  const config = findAbove(dir, (at) => CONFIG_FILES.map((name) => path.join(at, name)).find(fs.existsSync) ?? '');
  const css = findCssPackage(dir);
  const built = themeFiles ?? (config ? findBuiltThemes(config) : []);
  const theme = built.length ? built : css ? [path.join(css, DEFAULT_THEME)] : [];

  return {
    theme: theme.filter((file) => fs.existsSync(file)),
    components: css && fs.existsSync(path.join(css, COMPONENTS)) ? [path.join(css, COMPONENTS)] : [],
  };
}

/** The CSS files a config has built, which are one for each theme */
function findBuiltThemes(configFile: string): string[] {
  try {
    const config = parseConfig(fs.readFileSync(configFile, 'utf8'));
    const outputs: unknown[] = Array.isArray(config.output) ? config.output : ['css'];
    const dirs = outputs.flatMap((output) => {
      const { type, dir = DEFAULT_CSS_DIR } =
        typeof output === 'string' ? { type: output } : (output as { type?: string; dir?: string });
      return type === 'css' ? [path.resolve(path.dirname(configFile), dir)] : [];
    });

    return dirs.flatMap((dir) =>
      fs
        .readdirSync(dir)
        .filter((name) => name.endsWith('.css') && !name.endsWith('.tailwind.css'))
        .map((name) => path.join(dir, name)),
    );
  } catch {
    return []; // No config that can be read, or nothing built yet
  }
}

/**
 * Reads a config, which is JSON that can have comments and commas after the last item.
 * Done here to keep what editors bundle free of dependencies.
 */
function parseConfig(text: string): { output?: unknown } {
  let json = '';

  for (let at = 0; at < text.length; at++) {
    if (text[at] === '"') {
      const start = at;

      for (at++; at < text.length && text[at] !== '"'; at++) if (text[at] === '\\') at++;
      json += text.slice(start, at + 1);
    } else if (text.startsWith('//', at)) {
      at = text.indexOf('\n', at) === -1 ? text.length : text.indexOf('\n', at);
    } else if (text.startsWith('/*', at)) {
      at = text.indexOf('*/', at + 2) === -1 ? text.length : text.indexOf('*/', at + 2) + 1;
    } else {
      // What is before a closing bracket is not in a string, so a comma there is one after the last item
      json = (/[}\]]/.test(text[at]) ? json.replace(/,\s*$/, '') : json) + text[at];
    }
  }

  return JSON.parse(json) ?? {};
}

/** Gives the variables for files in a folder, and reads them again when their files have changed */
export function createVariablesLoader({ files, fallback = {} }: LoaderOptions = {}) {
  const found = new Map<string, { files: string[]; at: number }>();
  const read = new Map<string, { variables: Variable[]; changed: number }>();
  const merged = new Map<string, Variable[]>();

  // A project can have a theme of its own without the CSS package, and the other way around
  const search = (dir: string) => {
    const { theme, components } = findParts(dir, files?.length ? files : undefined);

    return [
      ...(theme.length ? theme : (fallback.theme ?? [])),
      ...(components.length ? components : (fallback.components ?? [])),
    ];
  };

  return (dir: string): Variable[] => {
    const known = found.get(dir);
    const isFresh = known && Date.now() - known.at < RECHECK_AFTER;
    const variableFiles = isFresh ? known.files : search(dir);
    let key = '';

    if (!isFresh) found.set(dir, { files: variableFiles, at: Date.now() });

    for (const file of variableFiles) {
      const changed = fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0;

      if (read.get(file)?.changed !== changed) {
        let css = '';
        try {
          css = fs.readFileSync(file, 'utf8');
        } catch {}
        read.set(file, { variables: readVariables(css), changed });
      }
      key += `${file}:${changed};`;
    }

    // The same files give the same variables, so they are put together once
    if (!merged.has(key)) {
      const byName = new Map<string, Variable>();

      for (const file of variableFiles) {
        for (const { name, values } of read.get(file)?.variables ?? []) {
          byName.set(name, { name, values: [...(byName.get(name)?.values ?? []), ...values] });
        }
      }
      merged.clear();
      merged.set(key, [...byName.values()]);
    }

    return merged.get(key) ?? [];
  };
}
