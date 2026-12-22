import { Heading, Link } from '@digdir/designsystemet-react';
import {
  HandShakeHeartIcon,
  HexagonGridIcon,
  LightBulbIcon,
} from '@navikt/aksel-icons';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouteLoaderData } from 'react-router';
import {
  Banner,
  BannerHeading,
  BannerIngress,
} from '~/_components/banner/banner';
import { Grid } from '~/_components/grid/grid';
import { RRLink } from '~/_components/link';
import { TeaserCard } from '~/_components/teaser-card/teaser-card';
import { generateMetadata, withMetaImage } from '~/_utils/metadata';
import i18nConf from '~/i18n';
import i18n from '~/i18next.server';
import type { Route as LayoutRoute } from '../../layouts/patterns/+types/layout';
import type { Route } from './+types/patterns';
import classes from './patterns.module.css';

export const loader = async ({
  params: { lang },
}: Route.LoaderArgs): Promise<{
  lang: string;
  metadata: ReturnType<typeof generateMetadata>;
}> => {
  if (!lang || !i18nConf.supportedLngs.includes(lang)) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  const t = await i18n.getFixedT(lang);

  return {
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
  if (!loaderData) return [{ title: 'Designsystemet.no' }];
  return withMetaImage(loaderData.metadata, location.pathname);
};

export default function Patterns() {
  const { t } = useTranslation();
  const { cats } = useRouteLoaderData(
    'layouts/patterns/layout',
  ) as LayoutRoute.ComponentProps['loaderData'];

  return (
    <>
      <Banner data-color='brand1' icon={<HexagonGridIcon />}>
        <BannerHeading level={1}>{t('patterns.title')}</BannerHeading>
        <BannerIngress>{t('patterns.description')}</BannerIngress>
      </Banner>
      <div className={classes.actions}>
        <RRLink to={t('patterns.collaboration.url')}>
          <HandShakeHeartIcon aria-hidden />
          <span>{t('patterns.collaboration.text')}</span>
        </RRLink>
        <Link href='https://github.com/digdir/designsystemet/discussions/new?category=patterns-and-best-practices'>
          <LightBulbIcon aria-hidden />
          <span>{t('patterns.suggest')}</span>
        </Link>
      </div>
      {Object.entries(cats).map(([category, items]) =>
        items.length ? (
          <Fragment key={category}>
            <Heading data-size='md'>{category}</Heading>
            <Grid style={{ marginBottom: 'var(--ds-size-15)' }}>
              {items.map((item) => (
                <TeaserCard
                  key={item.url}
                  title={item.title}
                  href={item.url}
                  description={item.description}
                />
              ))}
            </Grid>
          </Fragment>
        ) : null,
      )}
    </>
  );
}
