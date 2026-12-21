import { join } from 'node:path';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { Sidebar } from '~/_components/sidebar/sidebar';
import {
  getFileFromContentDir,
  getFilesFromContentDir,
} from '~/_utils/files.server';
import { getFrontmatter } from '~/_utils/get-frontmatter.server';
import i18nConf from '~/i18n';
import type { Route } from './+types/layout';
import classes from './layout.module.css';

export { ErrorBoundary } from '~/root';

export const loader = async ({ params: { lang } }: Route.LoaderArgs) => {
  /* get all patterns content */
  if (!lang || !i18nConf.supportedLngs.includes(lang)) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  /* Get all files in /content/patterns for the lang we have selected */
  const files = getFilesFromContentDir(join('patterns', lang));

  /* Filter out files that are not .mdx */
  const mdxFiles = files.filter((file) => file.relativePath.endsWith('.mdx'));

  /* Pages without a category are listed as patterns */
  const defaultCategory = lang === 'no' ? 'Mønstre' : 'Patterns';

  /* Get titles and URLs for all files */
  const cats: {
    [key: string]: {
      title: string;
      url: string;
      description: string;
      partners: string;
      order: number;
    }[];
  } = {
    /* Sets the order of the groups, with upcoming patterns last */
    [defaultCategory]: [],
    [lang === 'no' ? 'God praksis' : 'Best practices']: [],
  };

  /* Map over files with mdx parser to get title */
  for (const file of mdxFiles) {
    const fileContent = getFileFromContentDir(
      join('patterns', lang, file.relativePath),
    );
    const frontmatter = getFrontmatter(fileContent);

    const title = frontmatter.title || file.relativePath.replace('.mdx', '');
    const url = `/${lang}/patterns/${file.relativePath.replace('.mdx', '')}`;

    const category = frontmatter.category || defaultCategory;

    if (!cats[category]) {
      cats[category] = [];
    }

    cats[category].push({
      title: frontmatter.sidebar_title || title,
      url,
      description: frontmatter.description || '',
      partners: frontmatter.partners || '',
      order: frontmatter.order || 10,
    });
  }

  for (const cat in cats) {
    cats[cat].sort((a, b) => a.order - b.order);
  }

  return { lang, cats };
};

export default function Layout({ loaderData: { cats } }: Route.ComponentProps) {
  const { t } = useTranslation();

  return (
    <div className={'l-content-container'}>
      <Sidebar cats={cats} title={t('patterns.title')} hideCatTitle />
      <div className={classes.content} id='main'>
        <Outlet />
      </div>
    </div>
  );
}
