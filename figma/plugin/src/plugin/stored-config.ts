// The config of the last import, kept in the file's plugin data, so the next import can start from it and the
// plugin can say which theme the file has. Only this plugin can read it.

import type { LastImport } from '../types';

const KEY = 'lastImport';
// Figma allows 100 kB of plugin data. Room is left for the plugin's other data on the document, e.g. the applied
// UI kit updates and the file's ID. Configs are usually a few kB; a larger one isn't kept.
const MAX_BYTES = 90_000;

/**
 * Keeps the config in the file. Call it as the import starts writing, so it's in the same undo step as its first
 * changes. Doesn't throw: the import goes on without it.
 */
export function storeConfig(config: string): void {
  try {
    const themes = Object.keys(
      (JSON.parse(config) as { themes?: Record<string, unknown> }).themes ?? {},
    );
    const stored: LastImport = {
      config,
      themes,
      importedAt: new Date().toISOString(),
    };
    const text = JSON.stringify(stored);
    // A config too large to keep clears the last one, which the file no longer has.
    figma.root.setPluginData(KEY, utf8Length(text) > MAX_BYTES ? '' : text);
  } catch (error) {
    console.error('Could not keep the config in the file:', error);
  }
}

/** The last import's config, if the file has one. */
export function readStoredConfig(): LastImport | undefined {
  try {
    const value: unknown = JSON.parse(figma.root.getPluginData(KEY) || 'null');
    return isLastImport(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

const isLastImport = (value: unknown): value is LastImport =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as LastImport).config === 'string' &&
  typeof (value as LastImport).importedAt === 'string' &&
  Array.isArray((value as LastImport).themes);

/** The length in bytes as UTF-8, as plugin data is measured. Figma's plugin sandbox has no TextEncoder. */
function utf8Length(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}
