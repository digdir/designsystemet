/**
 * Dates the undated versions in changelog.json. group-changelogs.ts runs before the newest
 * version is released, so this runs in the www deploy, once it is. A version without a release
 * yet, e.g. in the preview of an open release PR, stays undated.
 *
 * Usage: node scripts/date-changelog.ts [--dry-run]
 *   Plain `node`, since the deploy does not install packages. Needs `gh` and a GH_TOKEN.
 *   --dry-run  only prints what would be dated, and does not fail when the releases can't be
 *              read. The Checks workflow uses it to see that the script runs without packages.
 */
import { promises as fs } from 'node:fs';
import { addReleaseDates } from './changelog-dates.ts';
import type { Changelog } from './changelog-types.ts';

// As CHANGELOG_JSON in group-changelogs.ts
const file = 'changelog.json';

async function main() {
  const changelog: Changelog = JSON.parse(await fs.readFile(file, 'utf8'));
  const dryRun = process.argv.includes('--dry-run');
  let releases: Changelog['releases'];
  try {
    releases = addReleaseDates(changelog.releases, { required: true });
  } catch (error) {
    // A deploy fails rather than leave out dates it could have added
    if (!dryRun) throw error;
    console.warn(`Warning: ${(error as Error).message}`);
    return;
  }
  const dated = releases.filter(
    (release, i) => release !== changelog.releases[i],
  );
  if (dated.length === 0) {
    console.log('No versions to date.');
    return;
  }

  if (!dryRun) {
    await fs.writeFile(
      file,
      `${JSON.stringify({ ...changelog, releases }, null, 2)}\n`,
      'utf8',
    );
  }
  for (const { version, date } of dated)
    console.log(`${dryRun ? 'Would date' : 'Dated'} ${version} as ${date}.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
