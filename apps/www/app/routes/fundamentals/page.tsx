import { join } from 'node:path';
import { Button, Heading, Paragraph } from '@digdir/designsystemet-react';
import { Error404 } from '@internal/components';
import { PencilLineIcon } from '@navikt/aksel-icons';
import cl from 'clsx/lite';
import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse } from 'react-router';
import {
  ColorScaleOverview,
  ColorSwatches,
} from '~/_components/color-examples/color-examples';
import { ColorNameAnatomy } from '~/_components/color-name-anatomy/color-name-anatomy';
import { ColorScaleTable } from '~/_components/color-scale-table/color-scale-table';
import { ColorUsageExample } from '~/_components/color-usage-example/color-usage-example';
import { EditPageOnGithub } from '~/_components/edit-page-on-github/edit-page-on-github';
import { MDXComponents } from '~/_components/mdx-components/mdx-components';
import {
  ComponentSizeBalance,
  ComponentSizeMix,
  ComponentSizes,
} from '~/_components/size-examples/size-examples';
import { TableOfContents } from '~/_components/table-of-contents/toc';
import { getColorExamples } from '~/_utils/color-examples.server';
import { formatDate } from '~/_utils/date';
import { getFileFromContentDir } from '~/_utils/files.server';
import { generateFromMdx } from '~/_utils/generate-from-mdx';
import { generateMetadata } from '~/_utils/metadata';
import { stripTrailingSlash } from '~/_utils/strip-trailing-slash';
import { getStories } from '../../_utils/get-stories.server';
import type { Route } from './+types/page';
import classes from './page.module.css';

export async function loader({ params }: Route.LoaderArgs) {
  // RR v8 prerenders HTML with a trailing slash; strip it from the splat param.
  const file = stripTrailingSlash(params['*']);

  // Read the file content
  const fileContent = getFileFromContentDir(
    join('fundamentals', params.lang, `${file}.mdx`),
  );

  if (!fileContent) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  const stories = await getStories({
    path: join('fundamentals', params.lang, `${file}.stories.tsx`),
  });

  // Bundle the MDX content
  const result = await generateFromMdx(fileContent);

  return {
    code: result.code,
    frontmatter: result.frontmatter,
    lang: params.lang,
    toc: result.toc,
    stories,
    colorExamples: getColorExamples(),
  };
}

export const meta = ({ loaderData, location }: Route.MetaArgs) => {
  if (!loaderData)
    return [
      {
        title: 'Designsystemet',
      },
    ];
  const {
    frontmatter: { title, description },
  } = loaderData;
  return generateMetadata({
    title,
    description,
    pathname: location.pathname,
  });
};

export default function Fundamentals({
  loaderData: { code, frontmatter, lang, toc },
}: Route.ComponentProps) {
  const { t } = useTranslation();
  const feedbackUrl = new URL(
    'https://github.com/digdir/designsystemet/issues/new',
  );
  feedbackUrl.searchParams.set('template', 'BLANK_ISSUE');
  feedbackUrl.searchParams.set(
    'title',
    `Feedback: Fundamentals - ${frontmatter.title}`,
  );
  return (
    <>
      <div className={classes.header}>
        <div className={classes.headerText}>
          <Heading data-size='xs' asChild>
            <p>{t('fundamentals.title')}</p>
          </Heading>
          <Heading data-size='lg' level={1}>
            {frontmatter.title}
          </Heading>
          {frontmatter.description && (
            <Paragraph data-size='lg' style={{ marginTop: '12px' }}>
              {frontmatter.description}
            </Paragraph>
          )}
          {frontmatter.date && (
            <div className={classes.date}>
              {`${t('updated')} ${formatDate(frontmatter.date, lang)}`}
            </div>
          )}
        </div>
      </div>
      <TableOfContents items={toc}>
        <div className='toc-feedback'>
          <Paragraph data-size='sm'>{t('toc.feedback.page')}</Paragraph>
          <Button
            data-color='neutral'
            data-size='sm'
            variant='secondary'
            asChild
          >
            <a href={feedbackUrl.toString()}>
              <PencilLineIcon aria-hidden /> {t('toc.feedback.link')}
            </a>
          </Button>
        </div>
      </TableOfContents>
      <div className={cl(classes.content, 'u-rich-text')}>
        <MDXComponents
          code={code}
          components={{
            ColorScaleTable: ColorScaleTable as React.ComponentType<unknown>,
            // These read `colorExamples` from this page's loader
            ColorScaleOverview:
              ColorScaleOverview as React.ComponentType<unknown>,
            ColorSwatches: ColorSwatches as React.ComponentType<unknown>,
            ColorNameAnatomy: ColorNameAnatomy as React.ComponentType<unknown>,
            ColorUsageExample:
              ColorUsageExample as React.ComponentType<unknown>,
            ComponentSizes: ComponentSizes as React.ComponentType<unknown>,
            ComponentSizeBalance:
              ComponentSizeBalance as React.ComponentType<unknown>,
            ComponentSizeMix: ComponentSizeMix as React.ComponentType<unknown>,
          }}
        />
        <EditPageOnGithub />
      </div>
    </>
  );
}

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
