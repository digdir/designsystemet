import { join } from 'node:path';
import { Outlet } from 'react-router';
import { Sidebar } from '~/_components/sidebar/sidebar';
import {
  getFileFromContentDir,
  getFilesFromContentDir,
  getFoldersInContentDir,
} from '~/_utils/files.server';
import { getFrontmatter } from '~/_utils/get-frontmatter.server';
import i18nConf from '~/i18n';
import i18n from '~/i18next.server';
import type { Route } from './+types/layout';
import classes from './layout.module.css';

export { ErrorBoundary } from '~/root';

export const loader = async ({
  params: { lang },
  request,
}: Route.LoaderArgs) => {
  if (!lang || !i18nConf.supportedLngs.includes(lang)) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  const t = await i18n.getFixedT(lang);

  const cats: {
    [key: string]: {
      title: string;
      url: string;
      order?: number;
      keywords?: string;
    }[];
  } = {
    ' ': [],
  };

  const changelogItem = {
    title: t('changelog.title'),
    url: `/${lang}/changelog`,
    order: 1,
  };
  // Add changelog to an empty category
  cats[' '].push(changelogItem);

  const accessibilityItem = {
    title: t('components.accessibility.title'),
    url: `/${lang}/components/accessibility`,
    order: 2,
  };
  // Add universal design/accessibility page to an empty category
  cats[' '].push(accessibilityItem);

  // Get all folders in components-docs/{lang}
  const docsFolders = getFoldersInContentDir(join('components-docs', lang));
  const reactUtilities = new Set([
    'roving-focus',
    'use-checkbox-group',
    'use-pagination',
    'use-radio-group',
    'use-synchronized-animation',
  ]);

  // Process each folder as a category
  for (const folder of docsFolders) {
    const categoryKey = folder === 'get-started' ? 'getStarted' : folder;
    cats[categoryKey] = [];
    if (folder === 'utilities') {
      cats.utilitiesReact = [];
    }

    // Get all files in this folder
    const filesInFolder = getFilesFromContentDir(
      join('components-docs', lang, folder),
    );

    for (const file of filesInFolder) {
      const fileContent = getFileFromContentDir(
        join('components-docs', lang, folder, `${file.relativePath}`),
      );
      const frontmatter = getFrontmatter(fileContent);
      const slug = file.relativePath.replace('.mdx', '');
      const utilityCategory =
        folder === 'utilities' && reactUtilities.has(slug)
          ? 'utilitiesReact'
          : categoryKey;

      cats[utilityCategory].push({
        title:
          frontmatter.sidebar_title || file.relativePath.replace('.mdx', ''),
        url: `/${lang}/components/${folder}/${slug}`,
        order: parseInt(frontmatter.order, 10) || 9999,
        keywords: frontmatter.search_terms || '',
      });
    }

    // Sort items within the category by order
    cats[categoryKey].sort((a, b) => (a.order || 9999) - (b.order || 9999));
    if (folder === 'utilities') {
      cats.utilitiesReact.sort((a, b) => (a.order || 9999) - (b.order || 9999));
    }
  }

  /* read all folders in content/components */
  const folders = getFoldersInContentDir('/components');

  const components = await Promise.all(
    folders.map(async (folder) => {
      const metadataJson = getFileFromContentDir(
        join('components', folder, 'metadata.json'),
      );

      if (!metadataJson) {
        return {
          category: 'components',
          title: folder,
          url: `/${lang}/components/docs/${folder}`,
        };
      }

      const parsedMetadata = JSON.parse(metadataJson);
      const category = parsedMetadata.category || 'components';

      const overviewMdx = getFileFromContentDir(
        join('components', folder, lang, 'overview.mdx'),
      );
      const keywords = overviewMdx
        ? getFrontmatter(overviewMdx).search_terms || ''
        : '';

      return {
        category,
        title: parsedMetadata[lang].title || folder,
        url: `/${lang}/components/docs/${folder}`,
        keywords,
      };
    }),
  );

  // Group components by category
  const componentCategories = new Set<string>();
  const componentCats: typeof cats = {};

  for (const component of components) {
    const { category, ...item } = component;
    componentCategories.add(category);
    if (!componentCats[category]) {
      componentCats[category] = [];
    }
    componentCats[category].push(item);
  }

  // Sort component categories
  for (const category in componentCats) {
    componentCats[category].sort((a, b) => a.title.localeCompare(b.title));
  }

  // Reorder cats: getStarted first, then component categories, then other doc categories
  const orderedCats: typeof cats = {};

  // 1. Add empty category (for changelog)
  if (cats[' ']) {
    orderedCats[' '] = cats[' '];
  }

  // 2. Add component categories
  Object.entries(componentCats).forEach(([key, value]) => {
    orderedCats[key] = value;
  });

  // 3. Add other doc categories
  Object.entries(cats).forEach(([key, value]) => {
    orderedCats[key] = value;
  });

  // Derive the current doc page from the pathname. Strip any `.data` suffix so
  // single-fetch data requests (e.g. `/accessibility.data`) don't leak into the
  // sidebar links. `filter(Boolean)` drops a trailing-slash empty segment.
  const pathname = new URL(request.url).pathname.replace(/\.data$/, '');
  const compPage = pathname.split('/').filter(Boolean).pop();

  const isComponentPage = request.url.includes('/components/docs/');

  const sidebarSuffix: { [key: string]: string } = {};
  for (const category of componentCategories) {
    sidebarSuffix[category] = isComponentPage ? `/${compPage}` : '/overview';
  }

  return {
    lang,
    cats: orderedCats,
    sidebarSuffix,
  };
};

export default function Layout({
  loaderData: { cats, sidebarSuffix },
}: Route.ComponentProps) {
  return (
    <div className={'l-content-container'} data-color='neutral'>
      <Sidebar
        cats={cats}
        title={'Components'}
        suffix={sidebarSuffix}
        hideCatTitle
        searchable
      />
      <div className={classes.content} id='main'>
        <Outlet />
      </div>
    </div>
  );
}
