/**
 * Builds changelog.json from the package changelogs: one entry per version, where a change that
 * several packages share is listed once, with those packages. Its shape is in changelog-types.ts.
 *
 * Usage: pnpm node scripts/group-changelogs.ts [option]
 *   (none)               adds the versions missing from changelog.json
 *   --all                rebuilds every version, losing edits made by hand except `figmaPublished`
 *   --release <version>  prints the version as markdown, for the GitHub release and the release PR
 *   --check              checks changelog.json, that every package is listed, and the changesets
 *
 * Versions already in changelog.json are kept, so they can be edited by hand, e.g. to merge two
 * changes or add `notes` or `figmaPublished` (see figma/README.md). Only a missing release date is
 * added, see release-dates.ts.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import type {
  Link,
  List,
  ListItem,
  Nodes,
  Paragraph,
  PhrasingContent,
  RootContent,
} from 'mdast';
import { toString as textOf } from 'mdast-util-to-string';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkStringify from 'remark-stringify';
import { unified } from 'unified';
import { CHANGELOG_PACKAGES } from './changelog-packages.ts';
import {
  CHANGE_HEADINGS,
  type Change,
  type Changelog,
  type ChangeType,
  type Release,
} from './changelog-types.ts';
import { addReleaseDates } from './release-dates.ts';

const ROOT = process.cwd();
const CHANGELOG_JSON = path.join(ROOT, 'changelog.json');

// The last version before 1.0.0. It and older versions are left out.
const CUTOFF_VERSION = '0.101.0';

// What the GitHub release and the release PR say for a version without changes
const NO_CHANGES = 'No changes in this release.';

/** The order packages are listed in under each change, see changelog-packages.ts */
const PACKAGE_ORDER: string[] = CHANGELOG_PACKAGES.map(
  ({ packageName }) => packageName,
);
const packageOrder = (name: string) => {
  const index = PACKAGE_ORDER.indexOf(name);
  if (index === -1)
    throw new Error(
      `${name} is not in CHANGELOG_PACKAGES in scripts/changelog-packages.ts`,
    );
  return index;
};

/** Biggest first */
const CHANGE_TYPES = Object.keys(CHANGE_HEADINGS) as ChangeType[];

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkStringify, { bullet: '-', emphasis: '_', listItemIndent: 'one' })
  .freeze();

const parseMarkdown = (markdown: string) => processor.parse(markdown);

const toMarkdown = (nodes: RootContent[]) =>
  processor.stringify({ type: 'root', children: nodes }).trim();

/** The text of a change without its markup, e.g. `**Dialog:** …` reads `Dialog: …`. */
const plainText = (markdown: string) => textOf(parseMarkdown(markdown)).trim();

// The line the changeset generator adds before the change of a first-time contributor
const isThanks = (text: string) => text.startsWith('🎉 Thanks ');
// The line changesets writes when a dependency was bumped, `Updated dependencies [<commits>]:`.
// The packages are versioned together, so it says nothing.
const isDependencyBump = (text: string) =>
  /^Updated dependencies \[[^\]]*\]:/.test(text);

/** A version in a package's CHANGELOG.md, with its changes as they are written there */
type PackageVersion = {
  version: string;
  items: { type: ChangeType; markdown: string; thanks?: string }[];
};

/** The stable versions in a package's CHANGELOG.md, in file order, down to CUTOFF_VERSION. */
function parsePackageChangelog(md: string): PackageVersion[] {
  const versions: PackageVersion[] = [];
  let version: PackageVersion | null = null;
  let type: ChangeType = 'patch';

  for (const node of parseMarkdown(md).children) {
    if (node.type === 'heading' && node.depth === 2) {
      const heading = textOf(node).trim();
      if (heading === CUTOFF_VERSION) break;
      // A pre-release heading, e.g. `## 1.0.0-next.14`, ends the version before it and is left out
      version = /^\d+\.\d+\.\d+$/.test(heading)
        ? { version: heading, items: [] }
        : null;
      if (version) versions.push(version);
      type = 'patch';
      continue;
    }
    if (!version) continue;

    if (node.type === 'heading' && node.depth === 3) {
      const heading = textOf(node).trim();
      type =
        CHANGE_TYPES.find((key) => CHANGE_HEADINGS[key] === heading) ?? type;
    } else if (node.type === 'list') {
      // Thanks lines belong to the next change in the same list, and are dropped with it
      let thanks: string | undefined;
      for (const item of node.children) {
        const markdown = toMarkdown(item.children);
        const text = plainText(markdown);
        if (isDependencyBump(text)) {
          thanks = undefined;
          continue;
        }
        if (isThanks(text)) {
          // One line for each first-time contributor
          thanks = thanks ? `${thanks}\n\n${markdown}` : markdown;
          continue;
        }
        version.items.push({ type, markdown, ...(thanks && { thanks }) });
        thanks = undefined;
      }
    }
  }
  return versions;
}

// Renovate's grouped updates, worded a few ways over time, e.g. "Updated non-major dependencies"
// or "fix(deps): update npm non-major dependencies". Each version lists them as one change. Only
// the start is matched, so a change that just mentions them is kept.
const DEPENDENCY_UPDATES_TEXT = 'Update npm non-major dependencies';
const DEPENDENCY_UPDATES =
  /^(?:fix\(deps\): )?(?:update npm|updated) non-major dependenc/i;
const isDependencyUpdates = (change: Change) =>
  DEPENDENCY_UPDATES.test(plainText(change.markdown));

/** The first raw HTML in markdown, e.g. `<Button>` outside backticks. It isn't shown, so it fails */
function rawHtml(markdown: string): string | undefined {
  let found: string | undefined;
  const visit = (node: Nodes) => {
    if (node.type === 'html') found ??= node.value;
    else if ('children' in node) node.children.forEach(visit);
  };
  visit(parseMarkdown(markdown));
  return found;
}
const HTML_PROBLEM = 'is read as HTML and left out. Write code in backticks.';

/** The number of the pull request a link goes to, e.g. 5613 for …/pull/5613 */
const pullNumber = (link: Link) => Number(link.url.split('/pull/')[1]);

/** The links to pull requests, e.g. [#5613](…), and commits, e.g. [`cc33a61`](…), in a change */
function changeLinks(markdown: string): Link[] {
  const links: Link[] = [];
  const visit = (node: Nodes) => {
    if (
      node.type === 'link' &&
      (node.url.includes('/pull/') || node.url.includes('/commit/'))
    ) {
      links.push(node);
    }
    if ('children' in node) node.children.forEach(visit);
  };
  visit(parseMarkdown(markdown));
  return links;
}

/** A version's dependency updates as one change with all their links, in place of the first */
function mergeDependencyUpdates(changes: Change[]): Change[] {
  const updates = changes.filter(isDependencyUpdates);
  if (updates.length === 0) return changes;

  const links = new Map<string, Link>();
  for (const update of updates) {
    for (const link of changeLinks(update.markdown)) links.set(link.url, link);
  }
  // Pull requests in number order, then commits
  const linkOrder = (link: Link) => pullNumber(link) || Infinity;
  const sortedLinks = [...links.values()].sort(
    (a, b) => linkOrder(a) - linkOrder(b),
  );

  const thanks = [
    ...new Set(updates.flatMap((update) => update.thanks ?? [])),
  ].join('\n\n');

  const text = (value: string): PhrasingContent => ({ type: 'text', value });
  const merged: Change = {
    type: updates
      .map((update) => update.type)
      .reduce((a, b) =>
        CHANGE_TYPES.indexOf(a) < CHANGE_TYPES.indexOf(b) ? a : b,
      ),
    packages: [...new Set(updates.flatMap((update) => update.packages))].sort(
      (a, b) => packageOrder(a) - packageOrder(b),
    ),
    markdown: toMarkdown([
      {
        type: 'paragraph',
        children: [
          text(`${DEPENDENCY_UPDATES_TEXT} (`),
          ...sortedLinks.flatMap((link, index) =>
            index === 0 ? [link] : [text(', '), link],
          ),
          text(')'),
        ],
      },
    ]),
    ...(thanks && { thanks }),
  };

  return changes.flatMap((change) =>
    change === updates[0]
      ? [merged]
      : isDependencyUpdates(change)
        ? []
        : [change],
  );
}

/** By type, biggest first, then by text without markup. Dependency updates last in their type. */
const sortChanges = (changes: Change[]) =>
  changes
    .map((change) => ({
      change,
      text: plainText(change.markdown),
      last: isDependencyUpdates(change),
    }))
    .sort(
      (a, b) =>
        CHANGE_TYPES.indexOf(a.change.type) -
          CHANGE_TYPES.indexOf(b.change.type) ||
        Number(a.last) - Number(b.last) ||
        a.text.localeCompare(b.text, 'en', { sensitivity: 'base' }),
    )
    .map(({ change }) => change);

/** The packages with a changelog, in packages/, figma/ and apps/ */
async function findPackages() {
  const pkgs: { name: string; dir: string }[] = [];
  for await (const file of fs.glob('{packages,figma,apps}/*/CHANGELOG.md', {
    cwd: ROOT,
  })) {
    const dir = path.join(ROOT, path.dirname(file));
    const { name } = JSON.parse(
      await fs.readFile(path.join(dir, 'package.json'), 'utf8'),
    );
    pkgs.push({ name, dir });
  }
  return pkgs;
}

/** The package changelogs as one list of changes per version, newest first, without dates */
async function groupChangelogs(
  pkgs: Iterable<{ name: string; dir: string }>,
): Promise<Release[]> {
  const releases = new Map<
    string,
    { version: string; changes: Map<string, Change> }
  >();
  const sorted = [...pkgs].sort(
    (a, b) => packageOrder(a.name) - packageOrder(b.name),
  );
  for (const pkg of sorted) {
    const md = await fs.readFile(path.join(pkg.dir, 'CHANGELOG.md'), 'utf8');
    for (const { version, items } of parsePackageChangelog(md)) {
      const release = releases.get(version) ?? { version, changes: new Map() };
      releases.set(version, release);

      // The same text in several package changelogs is one change
      for (const { type, markdown, thanks } of items) {
        const change: Change = release.changes.get(markdown) ?? {
          type,
          packages: [],
          markdown,
          ...(thanks && { thanks }),
        };
        // A change is listed under the biggest bump any of its packages got
        if (CHANGE_TYPES.indexOf(type) < CHANGE_TYPES.indexOf(change.type))
          change.type = type;
        // Some package changelogs list the same change twice in a version
        if (!change.packages.includes(pkg.name)) change.packages.push(pkg.name);
        release.changes.set(markdown, change);
      }
    }
  }
  return [...releases.values()]
    .sort((a, b) => compareVersions(b.version, a.version))
    .map(({ version, changes }) => ({
      version,
      changes: sortChanges(mergeDependencyUpdates([...changes.values()])),
    }));
}

/** Compares two `x.y.z` versions numerically. */
function compareVersions(a: string, b: string) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/** The names of the packages, as on the changelog page on www, e.g. Figma plugin */
const PACKAGE_LABELS = new Map<string, string>(
  CHANGELOG_PACKAGES.map(({ packageName, label }) => [packageName, label]),
);

/** The packages a change affects, as a line under it, e.g. `_Figma plugin · Figma UI kit_`. */
const packagesLine = (change: Change): Paragraph => ({
  type: 'paragraph',
  children: [
    {
      type: 'emphasis',
      children: [
        {
          type: 'text',
          value: change.packages
            .map((name) => PACKAGE_LABELS.get(name) ?? name)
            .join(' · '),
        },
      ],
    },
  ],
});

/** The changes of one type as a markdown list, as mdast, each with the packages it affects. */
function changeList(changes: Change[]): List {
  // A list item can hold any block, e.g. tables and code
  const item = (children: RootContent[]): ListItem => ({
    type: 'listItem',
    spread: true,
    children: children as ListItem['children'],
  });
  return {
    type: 'list',
    ordered: false,
    spread: true,
    children: changes.flatMap((change) => [
      // One list item for each first-time contributor, as in the package changelogs
      ...(change.thanks
        ? parseMarkdown(change.thanks).children.map((node) => item([node]))
        : []),
      item([...parseMarkdown(change.markdown).children, packagesLine(change)]),
    ]),
  };
}

/** A version as markdown, for the GitHub release and the release PR */
function formatRelease(release: Release) {
  const nodes: RootContent[] = [
    {
      type: 'heading',
      depth: 2,
      children: [{ type: 'text', value: `designsystemet ${release.version}` }],
    },
    ...(release.notes ? parseMarkdown(release.notes).children : []),
  ];
  for (const type of CHANGE_TYPES) {
    const changes = release.changes.filter((change) => change.type === type);
    if (changes.length === 0) continue;
    nodes.push(
      {
        type: 'heading',
        depth: 3,
        children: [{ type: 'text', value: CHANGE_HEADINGS[type] }],
      },
      changeList(changes),
    );
  }
  if (release.changes.length === 0) {
    nodes.push({
      type: 'paragraph',
      children: [{ type: 'text', value: NO_CHANGES }],
    });
  }
  return toMarkdown(nodes);
}

/** A `YYYY-MM-DD` date that exists, so not e.g. 2026-13-40 */
const isDate = (day: unknown) =>
  typeof day === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  !Number.isNaN(Date.parse(day)) &&
  new Date(day).toISOString().startsWith(day);

const RELEASE_KEYS = ['version', 'date', 'figmaPublished', 'notes', 'changes'];
const CHANGE_KEYS = ['type', 'packages', 'markdown', 'thanks'];

/**
 * Checks a version, since changelog.json can be edited by hand. A mistake fails here, before the
 * release, instead of showing up wrong in the GitHub release or on www. The type is what it should
 * be, not what it is, so every field is checked.
 */
function checkRelease(release: Release) {
  const { version, date, figmaPublished, notes, changes } = release;
  const fail: (problem: string) => never = (problem) => {
    throw new Error(`changelog.json, version ${version}: ${problem}`);
  };
  const isText = (value: unknown) =>
    typeof value === 'string' && value.trim() !== '';
  // e.g. `note` for `notes`, which would be ignored without a word
  const checkKeys = (object: object, keys: string[]) => {
    for (const key of Object.keys(object))
      if (!keys.includes(key)) fail(`${key} is not one of ${keys.join(', ')}`);
  };

  if (!/^\d+\.\d+\.\d+$/.test(version)) fail('not an x.y.z version');
  checkKeys(release, RELEASE_KEYS);
  for (const day of [date, figmaPublished]) {
    if (day !== undefined && !isDate(day))
      fail(`${day} is not a YYYY-MM-DD date`);
  }
  if (notes !== undefined && !isText(notes)) fail('notes is not text');
  // Shown under the heading of the version
  if (notes && parseMarkdown(notes).children.some((n) => n.type === 'heading'))
    fail('notes has a heading');
  const checkHtml = (markdown: string) => {
    const html = rawHtml(markdown);
    if (html) fail(`${html} ${HTML_PROBLEM}`);
  };
  if (notes) checkHtml(notes);
  if (!Array.isArray(changes)) fail('has no list of changes');
  for (const change of changes) {
    if (!change || typeof change !== 'object')
      fail('a change is not an object');
    const { type, packages, markdown, thanks } = change;
    checkKeys(change, CHANGE_KEYS);
    if (!CHANGE_TYPES.includes(type)) fail(`${type} is not a change type`);
    if (!isText(markdown)) fail('a change has no markdown');
    if (thanks !== undefined && !isText(thanks)) fail('thanks is not text');
    checkHtml(thanks ? `${thanks}\n\n${markdown}` : markdown);
    if (!Array.isArray(packages) || packages.length === 0)
      fail('a change has no packages');
    for (const name of packages) {
      if (!PACKAGE_ORDER.includes(name))
        fail(`${name} is not in CHANGELOG_PACKAGES`);
    }
    if (new Set(packages).size !== packages.length)
      fail('a change lists a package twice');
  }
}

/** Checks every version, and that they are newest first, each once. Used when reading and writing. */
function checkChangelog(changelog: Changelog): Changelog {
  if (!Array.isArray(changelog?.releases))
    throw new Error('changelog.json has no list of releases');
  let previous: string | undefined;
  for (const release of changelog.releases) {
    if (!release || typeof release !== 'object')
      throw new Error('changelog.json has a release that is not an object');
    checkRelease(release);
    if (previous && compareVersions(previous, release.version) <= 0)
      throw new Error(
        `changelog.json has ${release.version} after ${previous}, but the versions are newest first, each once`,
      );
    previous = release.version;
  }
  return changelog;
}

/** changelog.json, checked */
async function readChangelog(): Promise<Changelog> {
  const text = await fs.readFile(CHANGELOG_JSON, 'utf8');
  let changelog: Changelog;
  try {
    changelog = JSON.parse(text);
  } catch (error) {
    // The error from JSON.parse does not name the file
    throw new Error(
      `changelog.json is not valid JSON: ${(error as Error).message}`,
    );
  }
  return checkChangelog(changelog);
}

/**
 * Fails when CHANGELOG_PACKAGES lists a package twice, differs from the packages released
 * together, the `fixed` group in .changeset/config.json, or misses a package with a changelog.
 * Found in the PR that changes them, rather than at the next release.
 */
async function checkPackages() {
  const { fixed } = JSON.parse(
    await fs.readFile(path.join(ROOT, '.changeset/config.json'), 'utf8'),
  );
  for (const key of ['id', 'packageName'] as const) {
    const values = CHANGELOG_PACKAGES.map((pkg) => pkg[key]);
    const twice = values.findIndex((value, i) => values.indexOf(value) !== i);
    if (twice !== -1)
      throw new Error(`"${values[twice]}" is in CHANGELOG_PACKAGES twice`);
  }
  const released: string[] = fixed.flat();
  const withChangelog = (await findPackages()).map(({ name }) => name);
  for (const name of [...released, ...withChangelog]) packageOrder(name);
  for (const name of PACKAGE_ORDER) {
    if (!released.includes(name))
      throw new Error(
        `${name} is in CHANGELOG_PACKAGES, but not in \`fixed\` in .changeset/config.json`,
      );
  }
}

/** Fails on HTML in a changeset, in the PR that adds it rather than when the release is prepared */
async function checkChangesets() {
  for await (const file of fs.glob('.changeset/*.md', { cwd: ROOT })) {
    if (file.endsWith('README.md')) continue;
    const text = await fs.readFile(path.join(ROOT, file), 'utf8');
    // Without the front matter
    const html = rawHtml(text.replace(/^---\n[\s\S]*?\n---\n/, ''));
    if (html) throw new Error(`${file}: ${html} ${HTML_PROBLEM}`);
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      all: { type: 'boolean' },
      release: { type: 'string' },
      check: { type: 'boolean' },
    },
  });

  if (values.check) {
    const { releases } = await readChangelog();
    await checkPackages();
    await checkChangesets();
    console.log(`changelog.json: ${releases.length} version(s) checked.`);
    return;
  }

  if (values.release !== undefined) {
    if (!values.release) throw new Error('--release needs a version');
    const found = (await readChangelog()).releases.find(
      (entry) => entry.version === values.release,
    );
    if (!found) {
      console.error(`No version ${values.release} in changelog.json`);
      // Told apart from other failures by update-release-pr-body.sh
      process.exit(2);
    }
    process.stdout.write(`${formatRelease(found)}\n`);
    return;
  }

  // Also with --all, which keeps `figmaPublished`. Fails rather than overwrite a broken file.
  const stored = (await readChangelog()).releases;
  const releases = new Map<string, Release>();
  if (!values.all) {
    // Kept as they are, with any edits made by hand
    for (const entry of stored) releases.set(entry.version, entry);
  }
  const existing = releases.size;

  for (const entry of await groupChangelogs(await findPackages())) {
    if (releases.has(entry.version)) continue;
    // With --all: kept, since it is only written in changelog.json
    const figmaPublished = stored.find(
      ({ version }) => version === entry.version,
    )?.figmaPublished;
    releases.set(entry.version, {
      version: entry.version,
      ...(figmaPublished && { figmaPublished }),
      changes: entry.changes,
    });
  }

  // Checked before it is written, like when it is read
  const changelog = checkChangelog({
    releases: addReleaseDates(
      [...releases.values()].sort((a, b) =>
        compareVersions(b.version, a.version),
      ),
      // --all drops every date, so it fails rather than write them all undated
      { required: Boolean(values.all) },
    ),
  });
  await fs.writeFile(
    CHANGELOG_JSON,
    `${JSON.stringify(changelog, null, 2)}\n`,
    'utf8',
  );
  console.log(
    `changelog.json: ${releases.size - existing} version(s) added, ${releases.size} in total.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
