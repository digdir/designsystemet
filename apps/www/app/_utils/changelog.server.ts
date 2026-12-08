import type { Nodes as HastNodes, Root as HastRoot } from 'hast';
import type { Nodes as MdastNodes } from 'mdast';
import { toString as textOf } from 'mdast-util-to-string';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
// At the root of the repo, since the GitHub releases are made from it as well
import changelogJson from '../../../../changelog.json';
// Its shape. scripts/group-changelogs.ts writes and checks it, and it is shown as it is.
import type { Release } from '../../../../scripts/changelog-types';
import {
  CHANGE_HEADINGS,
  CHANGELOG_PACKAGES,
  type ChangelogPackageId,
  type ChangeType,
} from './changelog';
import { prettifyCodeBlocks } from './prettify-code-blocks';

const PACKAGE_IDS = new Map<string, ChangelogPackageId>(
  CHANGELOG_PACKAGES.map(({ packageName, id }) => [packageName, id]),
);

/**
 * Markdown to hast. Raw HTML in the markdown is left out (remark-rehype does not keep it), so are
 * HTML comments, and rehype-sanitize removes what could run script, e.g. `javascript:` links.
 * changelog.json is written from changesets, which anyone can open a pull request with.
 */
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize)
  .use(prettifyCodeBlocks);

/** Without the positions in the markdown, which only make the loader data larger */
const withoutPositions = <T extends HastNodes>(node: T): T => {
  const { position: _, ...rest } = node;
  return (
    'children' in node
      ? { ...rest, children: node.children.map(withoutPositions) }
      : rest
  ) as T;
};

const render = async (markdown: string) =>
  withoutPositions(
    (await processor.run(processor.parse(markdown))) as HastRoot,
  );

/** The text of each paragraph, heading, table cell and code block, with a space between them,
 * so the last word of one and the first word of the next are not read as one word */
const blockText = (node: MdastNodes): string =>
  ['paragraph', 'heading', 'tableCell', 'code'].includes(node.type)
    ? textOf(node)
    : 'children' in node
      ? node.children.map(blockText).join(' ')
      : '';

/** The text without markup, in lower case, to search in */
const plainText = (markdown: string) =>
  blockText(processor.parse(markdown))
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const { releases } = changelogJson as { releases: Release[] };

const packageIds = (names: readonly string[]) =>
  names.map((name) => PACKAGE_IDS.get(name) as ChangelogPackageId);

/** The versions, newest first */
export const releaseVersions = releases.map(({ version }) => version);

/** The changes of every release as text, to filter and search in. Made once, on the first use. */
let searchable:
  | {
      release: Release;
      changes: {
        type: ChangeType;
        packages: ChangelogPackageId[];
        text: string;
      }[];
    }[]
  | undefined;

const getSearchable = () => {
  searchable ??= releases.map((release) => ({
    release,
    changes: release.changes.map(({ type, packages, markdown }) => ({
      type,
      packages: packageIds(packages),
      text: plainText(markdown),
    })),
  }));
  return searchable;
};

/**
 * What the changes of a release are about: the bold text they start with, e.g. `**Checkbox,
 * Radio**: …` is Checkbox and Radio. Changes that start in another way are left out.
 */
const topics = ({ changes }: Release) => [
  ...new Set(
    changes.flatMap(({ markdown }) => {
      const [, bold] = /^\*\*(.+?)\*\*/.exec(markdown) ?? [];
      if (!bold) return [];
      // A title with a colon is one topic, e.g. `Pattern: Date and time.`
      return bold.includes(':')
        ? [bold.replace(/\.$/, '')]
        : bold.split(/,\s*/).filter(Boolean);
    }),
  ),
];

/**
 * The list of releases on the landing page, without their changes, filtered by the search params
 * of the page:
 * - `package`: only the versions with changes in these packages (can be given more than once)
 * - `q`: only the versions with changes that have all these words
 */
export function getReleaseList(searchParams: URLSearchParams) {
  // No selected packages means no filter: changes in all packages are counted
  const packages = CHANGELOG_PACKAGES.map(({ id }) => id).filter((id) =>
    searchParams.getAll('package').includes(id),
  );
  const query = searchParams.get('q')?.trim() ?? '';
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const isFiltered = packages.length > 0 || words.length > 0;
  /* A version can be published in Figma without changes in the Figma packages, see
   * figma/README.md. It is kept when filtering on them, so the publish date is shown, but not when
   * searching. */
  const keepFigmaPublished =
    !words.length &&
    packages.some((id) => id === 'figma-plugin' || id === 'figma-ui-kit');

  const matching = getSearchable()
    .map(({ release, changes }) => ({
      release,
      changes: changes.filter(
        (change) =>
          (!packages.length ||
            change.packages.some((id) => packages.includes(id))) &&
          words.every((word) => change.text.includes(word)),
      ),
    }))
    .filter(
      ({ release, changes }) =>
        !isFiltered ||
        changes.length > 0 ||
        (keepFigmaPublished && release.figmaPublished),
    );

  const [latest] = releases;

  return {
    releases: matching.map(({ release, changes }) => ({
      version: release.version,
      date: release.date,
      figmaPublished: release.figmaPublished,
      /** The number of changes that match the filters */
      changeCount: changes.length,
      /** Whether any of them can break things for the reader */
      hasMajor: changes.some(({ type }) => type === 'major'),
      /** The packages they were released in, in the order of CHANGELOG_PACKAGES */
      packages: CHANGELOG_PACKAGES.map(({ id }) => id).filter((id) =>
        changes.some((change) => change.packages.includes(id)),
      ),
    })),
    /** The newest version with what it is about, shown above the list when it is not filtered */
    latest:
      latest && !isFiltered
        ? { version: latest.version, topics: topics(latest) }
        : null,
    /** Every version, for links to the old changelog pages, e.g. `#1240` */
    versions: releaseVersions,
    filters: { packages, query },
    /** The number of changes with the words searched for, when searching */
    matchCount: words.length
      ? matching.reduce((sum, { changes }) => sum + changes.length, 0)
      : null,
  };
}

export type ReleaseList = ReturnType<typeof getReleaseList>;
export type ReleaseSummary = ReleaseList['releases'][number];

/** A release with its markdown rendered */
async function renderRelease({
  version,
  date,
  figmaPublished,
  notes,
  changes,
}: Release) {
  const rendered = await Promise.all(
    changes.map(async ({ type, packages, markdown }) => ({
      type,
      packages: packageIds(packages),
      body: await render(markdown),
    })),
  );
  return {
    version,
    date,
    figmaPublished,
    notes: notes ? await render(notes) : null,
    groups: (Object.keys(CHANGE_HEADINGS) as ChangeType[])
      .map((type) => ({
        type,
        changes: rendered
          .filter((change) => change.type === type)
          .map(({ packages, body }) => ({ packages, body })),
      }))
      .filter((group) => group.changes.length > 0),
  };
}

/** Rendered on the first request for the version */
const rendered = new Map<string, ReturnType<typeof renderRelease>>();

/** One version with its changes grouped by type, and the versions before and after it */
export async function getRelease(version: string) {
  const index = releaseVersions.indexOf(version);
  if (index === -1) return null;

  let release = rendered.get(version);
  if (!release) {
    // Not kept when it fails, so the next request tries again
    release = renderRelease(releases[index]).catch((error) => {
      rendered.delete(version);
      throw error;
    });
    rendered.set(version, release);
  }

  return {
    release: await release,
    newer: releaseVersions[index - 1] ?? null,
    older: releaseVersions[index + 1] ?? null,
  };
}

export type ReleasePage = NonNullable<Awaited<ReturnType<typeof getRelease>>>;
