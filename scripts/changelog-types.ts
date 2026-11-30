/** The shape of changelog.json. group-changelogs.ts writes and checks it, and www shows it. */

/** The types of change, biggest first, with the headings changesets writes. Used everywhere. */
export const CHANGE_HEADINGS = {
  major: 'Major Changes',
  minor: 'Minor Changes',
  patch: 'Patch Changes',
} as const;

export type ChangeType = keyof typeof CHANGE_HEADINGS;

export type Change = {
  type: ChangeType;
  /** Package names, e.g. `@digdir/designsystemet-css`, see changelog-packages.ts */
  packages: string[];
  markdown: string;
  /** The thanks lines changesets writes before the change, one per first-time contributor */
  thanks?: string;
};

export type Release = {
  version: string;
  /** The release date as `YYYY-MM-DD`, see changelog-dates.ts */
  date?: string;
  /** The date the Figma file was published as `YYYY-MM-DD`, written by hand, see figma/README.md */
  figmaPublished?: string;
  /** Markdown written by hand about the release, without headings */
  notes?: string;
  changes: Change[];
};

/** Newest version first */
export type Changelog = { releases: Release[] };
