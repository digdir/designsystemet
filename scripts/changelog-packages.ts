/**
 * The packages in the changelog, in the order they are shown, with their labels. Used by
 * group-changelogs.ts, which fails on a package that is missing here, and by www, which also uses
 * the colors and the `id` in the URL, e.g. `?package=css&package=react`.
 *
 * The colors group the tags: CSS and Web success, React brand3, Figma brand1, the rest neutral.
 */
export const CHANGELOG_PACKAGES = [
  {
    id: 'css',
    packageName: '@digdir/designsystemet-css',
    label: 'CSS',
    color: 'success',
  },
  {
    id: 'web',
    packageName: '@digdir/designsystemet-web',
    label: 'Web',
    color: 'success',
  },
  {
    id: 'react',
    packageName: '@digdir/designsystemet-react',
    label: 'React',
    color: 'brand3',
  },
  {
    id: 'figma-plugin',
    packageName: 'figma-plugin',
    label: 'Figma plugin',
    color: 'brand1',
  },
  {
    id: 'figma-ui-kit',
    packageName: 'figma-ui-kit',
    label: 'Figma UI kit',
    color: 'brand1',
  },
  {
    id: 'cli',
    packageName: '@digdir/designsystemet',
    label: 'CLI',
    color: 'neutral',
  },
  {
    id: 'types',
    packageName: '@digdir/designsystemet-types',
    label: 'Types',
    color: 'neutral',
  },
  {
    id: 'www',
    packageName: '@web/www',
    label: 'Documentation',
    color: 'neutral',
  },
] as const;

export type ChangelogPackage = (typeof CHANGELOG_PACKAGES)[number];
export type ChangelogPackageId = ChangelogPackage['id'];
