import { join } from 'node:path';
import { Heading } from '@digdir/designsystemet-react';
import { HexagonGridIcon } from '@navikt/aksel-icons';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouteLoaderData } from 'react-router';
import {
  Banner,
  BannerHeading,
  BannerIngress,
} from '~/_components/banner/banner';
import { Grid } from '~/_components/grid/grid';
import { MDXComponents } from '~/_components/mdx-components/mdx-components';
import { TeaserCard } from '~/_components/teaser-card/teaser-card';
import { getFileFromContentDir } from '~/_utils/files.server';
import { generateFromMdx } from '~/_utils/generate-from-mdx';
import { generateMetadata, withMetaImage } from '~/_utils/metadata';
import i18nConf from '~/i18n';
import i18n from '~/i18next.server';
import type { Route as LayoutRoute } from '../../layouts/patterns/+types/layout';
import type { Route } from './+types/patterns';

export const loader = async ({
  params: { lang },
}: Route.LoaderArgs): Promise<{
  index: Awaited<ReturnType<typeof generateFromMdx>>;
  lang: string;
  metadata: ReturnType<typeof generateMetadata>;
}> => {
  if (!lang || !i18nConf.supportedLngs.includes(lang)) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  /* Map over files with mdx parser to get title */

  const fileContent = getFileFromContentDir(
    join('patterns', `${lang}_index.mdx`),
  );
  const result = await generateFromMdx(fileContent);

  const t = await i18n.getFixedT(lang);

  return {
    index: result,
    lang,
    metadata: generateMetadata({
      title: t('patterns.title'),
      description: t('patterns.description'),
    }),
  };
};

export const meta: Route.MetaFunction = ({
  loaderData,
  location,
}: Route.MetaArgs) => {
  if (!loaderData) return [{ title: 'Designsystemet' }];
  return withMetaImage(loaderData.metadata, location.pathname);
};

export default function Patterns({
  loaderData: { index },
}: Route.ComponentProps) {
  const { t } = useTranslation();
  const { cats } = useRouteLoaderData(
    'layouts/patterns/layout',
  ) as LayoutRoute.ComponentProps['loaderData'];

  return (
    <>
      <Banner
        style={{ marginBottom: 'var(--page-spacing-top)' }}
        data-color='brand1'
        icon={<HexagonGridIcon />}
      >
        <BannerHeading level={1}>{t('patterns.title')}</BannerHeading>
        <BannerIngress>{t('patterns.description')}</BannerIngress>
      </Banner>
      {Object.entries(cats).map(([category, items]) =>
        items.length ? (
          <Fragment key={category}>
            {category.trim() && <Heading data-size='md'>{category}</Heading>}
            <Grid style={{ marginBottom: 'var(--ds-size-15)' }}>
              {items.map((item) => (
                <TeaserCard
                  key={item.url}
                  title={item.title}
                  href={item.url}
                  description={item.description}
                  level={category.trim() ? 3 : 2}
                />
              ))}
            </Grid>
          </Fragment>
        ) : null,
      )}
      <div className='u-rich-text'>
        <MDXComponents code={index.code} />
      </div>
    </>
  );
}
