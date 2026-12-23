import { join } from 'node:path';
import {
  Alert,
  Button,
  Heading,
  Paragraph,
} from '@digdir/designsystemet-react';
import { Error404 } from '@internal/components';
import { PencilLineIcon } from '@navikt/aksel-icons';
import cl from 'clsx/lite';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, useRouteLoaderData } from 'react-router';
import { EditPageOnGithub } from '~/_components/edit-page-on-github/edit-page-on-github';
import {
  LiveComponent,
  type LiveComponentProps,
} from '~/_components/live-component/live-components';
import { MDXComponents } from '~/_components/mdx-components/mdx-components';
import { TableOfContents } from '~/_components/table-of-contents/toc';
import { extractStories } from '~/_utils/extract-stories.server';
import {
  getFileFromContentDir,
  resolveContentPath,
} from '~/_utils/files.server';
import { generateFromMdx } from '~/_utils/generate-from-mdx';
import { generateMetadata } from '~/_utils/metadata';
import { getStoryHtml } from '~/_utils/story-html';
import { stripTrailingSlash } from '~/_utils/strip-trailing-slash';
import i18nConf from '~/i18n';
import type { Route } from './+types/text';
import classes from './component.module.css';

export async function loader({ params }: Route.LoaderArgs) {
  const { lang } = params;
  // RR v8 prerenders HTML with a trailing slash; strip it from the splat param.
  const file = stripTrailingSlash(params['*']);
  const storiesPath = i18nConf.supportedLngs.includes(lang)
    ? resolveContentPath('components-docs', lang, `${file}.stories.tsx`)
    : null;

  if (!storiesPath) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  // Read the file content
  const fileContent = getFileFromContentDir(
    join('components-docs', lang, `${file}.mdx`),
  );

  if (!fileContent) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  // Bundle the MDX content
  const result = await generateFromMdx(fileContent);
  const storyEntries = extractStories(storiesPath);

  return {
    code: result.code,
    frontmatter: result.frontmatter,
    lang: params.lang,
    toc: result.toc,
    stories: storyEntries,
    metadata: {
      title: result.frontmatter.title,
    },
    githubLink: `https://github.com/digdir/designsystemet/tree/main/apps/www/app/content/components-docs/${lang}/${file}.mdx`,
  };
}

export const meta = ({ loaderData, location }: Route.MetaArgs) => {
  if (!loaderData)
    return [
      {
        title: 'Designsystemet.no',
      },
    ];
  const {
    metadata: { title },
    frontmatter,
  } = loaderData;
  return generateMetadata({
    title,
    description: frontmatter.description,
    pathname: location.pathname,
  });
};

export default function Text({
  loaderData: { code, frontmatter, githubLink, toc },
}: Route.ComponentProps) {
  const { t } = useTranslation();
  const feedbackUrl = new URL(
    'https://github.com/digdir/designsystemet/issues/new',
  );
  feedbackUrl.searchParams.set('template', 'BLANK_ISSUE');
  feedbackUrl.searchParams.set('title', `Feedback: ${frontmatter.title}`);
  return (
    <>
      <div className={classes.textPageHeader}>
        <Heading data-size='lg' level={1}>
          {frontmatter.title}
        </Heading>
      </div>
      <TableOfContents items={toc} level={3}>
        <div className={'toc-feedback'}>
          <Paragraph data-size='sm'>{t('toc.feedback.component')}</Paragraph>
          <Button data-size='sm' variant='secondary' asChild>
            <a href={feedbackUrl.toString()}>
              <PencilLineIcon aria-hidden /> {t('toc.feedback.link')}
            </a>
          </Button>
        </div>
      </TableOfContents>
      <div className={cl(classes.textPage, 'u-rich-text')}>
        <MDXComponents
          code={code}
          components={{
            Story: Story as unknown as ComponentType<unknown>,
          }}
        />
        <EditPageOnGithub href={githubLink} />
      </div>
    </>
  );
}

const Story = ({
  story,
  layout,
}: Omit<LiveComponentProps, 'html' | 'name'>) => {
  const data = useRouteLoaderData<Route.ComponentProps['loaderData']>(
    'component-text-page',
  );
  if (!data) return null;

  const { stories } = data;

  const foundStory = stories.find((s) => s.name === story);
  if (!foundStory) return <Alert lang='en'>Story not found: {story}</Alert>;
  return (
    <LiveComponent
      story={foundStory.code}
      name={foundStory.name}
      html={getStoryHtml(foundStory)}
      layout={layout}
    />
  );
};

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { t } = useTranslation();

  const message = t('errors.default.title');
  let details = t('errors.default.details');

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      return <Error404 />;
    }
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
  }

  return (
    <div>
      <Heading level={1}>{message}</Heading>
      <Paragraph>{details}</Paragraph>
    </div>
  );
}
