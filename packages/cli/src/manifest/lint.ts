import fs from 'node:fs';
import path from 'node:path';
import { createManifestLoader } from './load.ts';
import { type Diagnostic, validate } from './validate.ts';

export type LintMessage = {
  /** `value` for a value the attribute does not take, `deprecated` for an attribute that is deprecated */
  kind: Diagnostic['kind'];
  message: string;
  /** Lines and columns are counted from 1 */
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
};

export type LintResult = {
  /** Every file that was checked, with what was found in it */
  files: { file: string; messages: LintMessage[] }[];
  /** Files that could not be checked, as no manifest was found for them */
  withoutManifest: string[];
};

/** The files that are checked in a folder: HTML and what can have templates */
const EXTENSIONS = /\.(?:html?|[cm]?[jt]sx?|vue|svelte|astro|mdx)$/;
/** Folders that are not searched */
const IGNORED = /^(?:node_modules|dist|build|coverage|\..*)$/;

const readFile = (file: string) => {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {}
};

/**
 * The files to check for some paths: a file is itself, a folder is the files in it, also in its folders,
 * and anything else is a glob. Files in `node_modules` are never among them.
 */
export function findLintFiles(paths: string[], cwd = process.cwd()): string[] {
  const inFolder = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const file = path.join(dir, entry.name);

      if (entry.isDirectory()) return IGNORED.test(entry.name) ? [] : inFolder(file);
      return EXTENSIONS.test(entry.name) ? [file] : [];
    });
  const files = paths.flatMap((given) => {
    const file = path.resolve(cwd, given);
    const stat = fs.statSync(file, { throwIfNoEntry: false });

    if (stat?.isDirectory()) return inFolder(file);
    if (stat?.isFile()) return [file];
    return fs
      .globSync(given, { cwd })
      .map((found) => path.resolve(cwd, found))
      .filter((found) => !found.split(path.sep).includes('node_modules') && fs.statSync(found).isFile());
  });

  return [...new Set(files)].sort();
}

/**
 * Checks files against the manifest: values an attribute does not take on that element, and deprecated attributes.
 * Each file is checked with `manifest`, or without it, with the closest `designsystemet.manifest.json`
 * in or above its folder, then the one in the `@digdir/designsystemet-css` that is installed there.
 */
export function lintFiles(files: string[], { manifest }: { manifest?: string } = {}): LintResult {
  const loadManifest = createManifestLoader({ file: manifest && path.resolve(manifest) });
  const result: LintResult = { files: [], withoutManifest: [] };

  for (const file of files) {
    const loaded = loadManifest(path.dirname(file));

    if (!loaded) {
      result.withoutManifest.push(file);
      continue;
    }

    const text = fs.readFileSync(file, 'utf8');
    // Where each line starts, to give the places as lines and columns
    const lines = [0, ...[...text.matchAll(/\n/g)].map((match) => match.index + 1)];
    const toPlace = (offset: number) => {
      const line = lines.filter((start) => start <= offset).length;
      return { line, column: offset - lines[line - 1] + 1 };
    };

    result.files.push({
      file,
      messages: validate(loaded, text, { file, readFile }).map(({ kind, message, range }) => {
        const [start, end] = [toPlace(range.start), toPlace(range.end)];
        return { kind, message, ...start, endLine: end.line, endColumn: end.column };
      }),
    });
  }

  return result;
}

/** Whether the files follow the manifest. A deprecated attribute is reported, but is not wrong yet. */
export function isLintOk({ files, withoutManifest }: LintResult): boolean {
  return !withoutManifest.length && !files.some(({ messages }) => messages.some(({ kind }) => kind === 'value'));
}

/** The result as text for a terminal, with paths as seen from `cwd` */
export function formatLint({ files, withoutManifest }: LintResult, cwd = process.cwd()): string {
  const toPath = (file: string) => path.relative(cwd, file) || file;
  const messages = files.flatMap(({ messages }) => messages);
  const count = (kind: Diagnostic['kind']) => messages.filter((message) => message.kind === kind).length;
  const found = files
    .filter(({ messages }) => messages.length)
    .map(({ file, messages }) => {
      const places = messages.map(({ line, column }) => `${line}:${column}`);
      const width = Math.max(...places.map((place) => place.length));
      const rows = messages.map(
        ({ kind, message }, index) =>
          `  ${places[index].padEnd(width)}  ${kind === 'value' ? 'warning   ' : 'deprecated'}  ${message}`,
      );

      return [toPath(file), ...rows, ''].join('\n');
    });

  return [
    ...found,
    withoutManifest.length &&
      `Found no manifest for ${toCount(withoutManifest.length, 'file')}, so ${withoutManifest.length === 1 ? 'it was' : 'they were'} not checked. Create one with "designsystemet manifest", install @digdir/designsystemet-css, or give one with --manifest:\n${withoutManifest.map((file) => `  ${toPath(file)}`).join('\n')}\n`,
    `Checked ${toCount(files.length, 'file')}: ${toCount(count('value'), 'warning')}, ${count('deprecated')} deprecated.`,
  ]
    .filter(Boolean)
    .join('\n');
}

const toCount = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
