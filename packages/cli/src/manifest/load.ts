import fs from 'node:fs';
import path from 'node:path';
import { type Manifest, readManifest } from './manifest.ts';

export const MANIFEST_FILE = 'designsystemet.manifest.json';
const CSS_PACKAGE = '@digdir/designsystemet-css';
const REACT_PACKAGE = '@digdir/designsystemet-react';
export const RECHECK_AFTER = 2000; // Milliseconds before a folder is searched again

type LoaderOptions = {
  /** A manifest to use instead of searching for one */
  file?: string;
  /** A manifest to use for a folder where none is found */
  fallback?: string;
  /** Called when a manifest is read, or can not be */
  onLoad?: (file: string, error?: unknown) => void;
};

/**
 * The manifest file for files in a folder: the closest `designsystemet.manifest.json` in or above it,
 * and if there is none, the one in the `@digdir/designsystemet-css` that is installed there.
 */
export function findManifestFile(dir: string): string | undefined {
  const own = findAbove(dir, (at) => path.join(at, MANIFEST_FILE));
  const css = findCssPackage(dir);

  return own ?? (css && findInPackage(css));
}

/** The folder of the `@digdir/designsystemet-css` that is installed for files in a folder */
export function findCssPackage(dir: string): string | undefined {
  // With pnpm the CSS package can be reachable only from where the React package really is
  const react = findAbove(dir, (at) => path.join(at, 'node_modules', REACT_PACKAGE));

  return (
    findAbove(dir, (at) => path.join(at, 'node_modules', CSS_PACKAGE)) ??
    (react && findAbove(fs.realpathSync(react), (at) => path.join(at, 'node_modules', CSS_PACKAGE)))
  );
}

/** The first path that exists, of the ones `toPath` gives for a folder and each folder above it */
export function findAbove(dir: string, toPath: (dir: string) => string): string | undefined {
  for (let at = dir; ; at = path.dirname(at)) {
    if (fs.existsSync(toPath(at))) return toPath(at);
    if (path.dirname(at) === at) return;
  }
}

/** The manifest of the CSS package in a folder, which older versions do not have */
function findInPackage(dir: string): string | undefined {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    const file = path.join(dir, pkg.exports?.['./manifest.json'] ?? 'dist/manifest.json');

    return fs.existsSync(file) ? file : undefined;
  } catch {}
}

/** Gives the manifest for files in a folder, and reads it again when its file has changed */
export function createManifestLoader({ file, fallback, onLoad }: LoaderOptions = {}) {
  const found = new Map<string, { file?: string; at: number }>();
  const read = new Map<string, { manifest?: Manifest; changed: number }>();

  return (dir: string): Manifest | undefined => {
    const known = found.get(dir);
    const isFresh = known && Date.now() - known.at < RECHECK_AFTER;
    const manifestFile = file ?? (isFresh ? known.file : (findManifestFile(dir) ?? fallback));

    if (!isFresh) found.set(dir, { file: manifestFile, at: Date.now() });
    if (!manifestFile) return;

    const changed = fs.statSync(manifestFile, { throwIfNoEntry: false })?.mtimeMs ?? 0;
    const cached = read.get(manifestFile);

    if (cached?.changed === changed) return cached.manifest;

    try {
      const manifest = readManifest(JSON.parse(fs.readFileSync(manifestFile, 'utf8')));

      read.set(manifestFile, { manifest, changed });
      onLoad?.(manifestFile);
      return manifest;
    } catch (error) {
      // Keeps the last manifest that could be read, as the file can be half written
      read.set(manifestFile, { manifest: cached?.manifest, changed });
      onLoad?.(manifestFile, error);
      return cached?.manifest;
    }
  };
}
