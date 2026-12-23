import * as frontmatterIcons from 'virtual:frontmatter-icons';
import { Heading, Paragraph } from '@digdir/designsystemet-react';
import { LayersIcon, TasklistIcon } from '@navikt/aksel-icons';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouteLoaderData } from 'react-router';
import {
  Banner,
  BannerHeading,
  BannerIngress,
} from '~/_components/banner/banner';
import { FundamentalsCard } from '~/_components/fundamentals-card/fundamentals-card';
import { Grid } from '~/_components/grid/grid';
import { generateMetadata, withMetaImage } from '~/_utils/metadata';
import i18nConf from '~/i18n';
import i18n from '~/i18next.server';
import type { Route as LayoutRoute } from '../../layouts/fundamentals/+types/layout';
import type { Route } from './+types/fundamentals';

export const loader = async ({ params: { lang } }: Route.LoaderArgs) => {
  if (!lang) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  if (!i18nConf.supportedLngs.includes(lang)) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  const t = await i18n.getFixedT(lang);

  return {
    lang,
    metadata: generateMetadata({
      title: t('fundamentals.title'),
      description: t('fundamentals.description'),
    }),
  };
};

export const meta = ({ loaderData, location }: Route.MetaArgs) => {
  if (!loaderData) return [{ title: 'Designsystemet.no' }];
  return withMetaImage(loaderData.metadata, location.pathname);
};

export default function Fundamentals() {
  const { t } = useTranslation();
  const { cats, descriptions } = useRouteLoaderData(
    'layouts/fundamentals/layout',
  ) as LayoutRoute.ComponentProps['loaderData'];

  return (
    <>
      <Banner
        style={{ marginBottom: 'var(--page-spacing-top)' }}
        data-color='brand2'
        icon={<TasklistIcon />}
      >
        <BannerHeading level={1}>{t('fundamentals.title')}</BannerHeading>
        <BannerIngress>{t('fundamentals.description')}</BannerIngress>
      </Banner>
      {Object.entries(cats).map(([key, value]) => {
        return (
          <Fragment key={key}>
            <Heading data-size='md'>{key}</Heading>
            <Paragraph
              style={{
                maxWidth: '65ch',
              }}
            >
              {descriptions[key as keyof typeof descriptions]}
            </Paragraph>
            <Grid>
              {value.map((item) => {
                const Icon =
                  // biome-ignore lint/performance/noDynamicNamespaceImportAccess: only holds the icons used in frontmatter
                  frontmatterIcons[
                    item.icon as keyof typeof frontmatterIcons
                  ] ?? LayersIcon;
                return (
                  <FundamentalsCard
                    key={item.title}
                    title={item.title}
                    url={item.url}
                    color={item.color}
                    description={item.description}
                    icon={<Icon />}
                  />
                );
              })}
            </Grid>
          </Fragment>
        );
      })}
    </>
  );
}
