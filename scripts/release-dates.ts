/**
 * The release dates in changelog.json: the day a version's GitHub release was published, in Norway.
 * Used by group-changelogs.ts, where the version being prepared has no release yet and stays
 * undated, and by date-changelog.ts in the www deploy, once that release exists.
 *
 * Only imports from Node, since the deploy does not install packages. Needs `gh` and a GH_TOKEN.
 */
import { execFileSync } from 'node:child_process';

/** The day in Norway as `YYYY-MM-DD`. sv-SE is a trick: Swedish dates are written that way. */
const osloDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' });

/** tag → `YYYY-MM-DD`, read once */
let published: Map<string, string> | undefined;

/** Throws when the releases can't be read. A version without a release is just left undated. */
function publishedDates() {
  if (published) return published;
  let releases: { tagName: string; publishedAt: string; isDraft: boolean }[];
  try {
    releases = JSON.parse(
      execFileSync(
        'gh',
        [
          'release',
          'list',
          '--limit',
          '1000',
          '--json',
          'tagName,publishedAt,isDraft',
        ],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      ),
    );
  } catch (error) {
    const { stderr, message } = error as { stderr?: string; message?: string };
    throw new Error(
      `Could not read the GitHub releases with gh, so the versions can't be dated: ${stderr?.trim() || message}`,
    );
  }
  published = new Map();
  for (const { tagName, publishedAt, isDraft } of releases) {
    // A draft is not published. `gh` gives it the date 0001-01-01, not an empty one.
    if (!isDraft) published.set(tagName, osloDay.format(new Date(publishedAt)));
  }
  return published;
}

/** From the `v<version>` release, or for 1.0.3 and older, the release of the CLI package */
export const getReleaseDate = (version: string): string | undefined =>
  publishedDates().get(`v${version}`) ??
  publishedDates().get(`@digdir/designsystemet@${version}`);

/**
 * Dates the versions without a date. When the releases can't be read, it throws if `required`,
 * and else warns and leaves them for a later run.
 */
export function addReleaseDates<T extends { version: string; date?: string }>(
  releases: T[],
  { required = false }: { required?: boolean } = {},
): T[] {
  try {
    return releases.map((release) => {
      const date = release.date ?? getReleaseDate(release.version);
      if (!date || release.date) return release;
      // Right after `version` in changelog.json
      const { version, ...rest } = release;
      return { version, date, ...rest } as T;
    });
  } catch (error) {
    if (required) throw error;
    console.warn(`Warning: ${(error as Error).message}`);
    return releases;
  }
}
