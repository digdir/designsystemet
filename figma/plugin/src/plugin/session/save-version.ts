// A restore point: a named version in the file's version history, saved before the plugin changes the file.
// Unlike Undo, the user can restore it at any time, from File → Show version history.

import pkg from '../../../package.json';

/** What's about to change, for a version's description, e.g. `{ themes: ['digdir'], migrations: ['Muted colors'] }`. */
export type VersionDetails = { themes?: string[]; migrations?: string[] };

/**
 * A version's description: the plugin, as Figma names the user who ran it, then a line for each detail. Figma shows
 * the title, the time and the user already.
 */
export function versionDescription({
  themes = [],
  migrations = [],
}: VersionDetails): string {
  return [
    `Designsystemet plugin ${pkg.version}`,
    themes.length > 0 &&
      `${themes.length === 1 ? 'Theme' : 'Themes'}: ${themes.join(', ')}`,
    migrations.length > 0 &&
      `${migrations.length === 1 ? 'Migration' : 'Migrations'}: ${migrations.join(', ')}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Saves the file to its version history under the given name, e.g. "Before import". Call it before changing
 * anything, as Figma doesn't promise to include changes made just before the call.
 *
 * Returns the name, or undefined if no version was saved (not an error).
 */
export async function saveVersion(
  name: string,
  details: VersionDetails = {},
): Promise<string | undefined> {
  try {
    const version = await figma.saveVersionHistoryAsync(
      name,
      versionDescription(details),
    );
    return version ? name : undefined;
  } catch (error) {
    console.error(`Could not save the version "${name}":`, error);
    return undefined;
  }
}

/** A sentence for the user about the version that was saved. */
export const savedVersionText = (name: string): string =>
  `The file as it was before is saved in its version history, as "${name}".`;
