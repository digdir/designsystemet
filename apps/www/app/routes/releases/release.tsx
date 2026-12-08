import { Heading, Paragraph } from '@digdir/designsystemet-react';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ExclamationmarkTriangleIcon,
  PackageIcon,
  SparklesIcon,
} from '@navikt/aksel-icons';
import cl from 'clsx/lite';
import type { Root as HastRoot } from 'hast';
import { type Components, toJsxRuntime } from 'hast-util-to-jsx-runtime';
import { type ReactNode, useEffect, useRef } from 'react';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { RRLink } from '~/_components/link';
import { defaultComponents } from '~/_components/mdx-components/mdx-components';
import { CHANGE_HEADINGS, type ChangeType } from '~/_utils/changelog';
import { getRelease } from '~/_utils/changelog.server';
import { clearHighlight, highlightText } from '~/_utils/highlight';
import { generateMetadata } from '~/_utils/metadata';
import i18nConf from '~/i18n';
import i18n from '~/i18next.server';
import type { Route } from './+types/release';
import { PackageTags, ReleaseDates, ReleasesError } from './release-parts';
import classes from './releases.module.css';

const CHANGE_TYPE_ICONS = {
  major: ExclamationmarkTriangleIcon,
  minor: SparklesIcon,
  patch: PackageIcon,
} satisfies Record<ChangeType, unknown>;

/**
 * One version of the changelog, read from changelog.json at the root of the repo. Every version is
 * prerendered, see generate-prerender-paths.ts.
 */
export async function loader({ params: { lang, version } }: Route.LoaderArgs) {
  if (!lang || !i18nConf.supportedLngs.includes(lang)) {
    throw new Response('Not Found', { status: 404, statusText: 'Not Found' });
  }
  const page = version ? await getRelease(version) : null;
  if (!page) {
    throw new Response('Not Found', { status: 404, statusText: 'Not Found' });
  }
  const t = await i18n.getFixedT(lang);

  return {
    ...page,
    lang,
    metadata: {
      title: `${t('changelog.version')} ${page.release.version}`,
      description: t('changelog.version-description', {
        version: page.release.version,
      }),
    },
  };
}

export const meta = ({ loaderData, location }: Route.MetaArgs) => {
  if (!loaderData) return [{ title: 'Designsystemet' }];
  return generateMetadata({
    ...loaderData.metadata,
    pathname: location.pathname,
  });
};

const markdownComponents = defaultComponents as unknown as Components;

/** Markdown rendered on the server, see getRelease */
function Markdown({ tree }: { tree: HastRoot }) {
  return toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    components: markdownComponents,
  });
}

/** The changes of one type in a version */
function Changes({
  type,
  children,
}: {
  type: ChangeType;
  children?: ReactNode;
}) {
  const Icon = CHANGE_TYPE_ICONS[type];

  return (
    <section className={classes.changes}>
      <Heading level={2} data-size='xs' className={classes.changesHeading}>
        {/* Major changes can break things for the reader, so they stand out from the rest */}
        <Icon
          aria-hidden
          data-color={type === 'major' ? 'warning' : 'neutral'}
        />
        {CHANGE_HEADINGS[type]}
      </Heading>
      {/* Written as blocks in the markdown version, see markdown-negotiation.js */}
      <ul data-markdown='blocks'>{children}</ul>
    </section>
  );
}

/** The name of the search highlight, styled with `::highlight(changelog-search)` */
const SEARCH_HIGHLIGHT = 'changelog-search';

export default function Release({ loaderData }: Route.ComponentProps) {
  const {
    lang,
    release: { version, date, figmaPublished, notes, groups },
    newer,
    older,
  } = loaderData;
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const changesRef = useRef<HTMLDivElement>(null);

  // Highlights the words searched for on the list of releases, which links here with them, in the
  // text of the changes, not in the change types or the package tags. The page is prerendered, so
  // this is only known in the browser.
  const query = searchParams.get('q')?.trim() ?? '';
  useEffect(() => {
    if (!changesRef.current || !query) return;
    highlightText(query.split(/\s+/), changesRef.current, {
      name: SEARCH_HIGHLIGHT,
      accept: ({ parentElement }) =>
        Boolean(
          parentElement?.closest(`.${classes.change}`) &&
            !parentElement.closest(`.${classes.tags}`),
        ),
    });
    return () => clearHighlight(SEARCH_HIGHLIGHT);
  }, [version, query]);

  return (
    <div className='l-content-container' id='main'>
      <article className={classes.page}>
        <div className={classes.header}>
          <RRLink to={`/${lang}/releases`} className={classes.back}>
            <ArrowLeftIcon aria-hidden />
            {t('changelog.all')}
          </RRLink>
          <Heading data-size='lg' level={1}>
            {t('changelog.version')} {version}
          </Heading>
          <ReleaseDates
            date={date}
            figmaPublished={figmaPublished}
            lang={lang}
          />
        </div>

        {/* u-rich-text styles the content as on the other docs pages, e.g. inline code. The changes
         * are in English */}
        <div
          ref={changesRef}
          className={cl(classes.release, 'u-rich-text')}
          lang='en'
          data-color='neutral'
        >
          {notes ? (
            <div className={classes.releaseNotes}>
              <Markdown tree={notes} />
            </div>
          ) : null}
          {groups.map(({ type, changes }) => (
            <Changes key={type} type={type}>
              {changes.map(({ packages, body }, index) => (
                <li key={index} className={classes.change}>
                  <Markdown tree={body} />
                  {/* As text, so it is also in the markdown version of the page */}
                  <p className='ds-sr-only' lang={lang}>
                    {t('changelog.packages-label')}
                  </p>
                  <PackageTags packages={packages} lang={lang} />
                </li>
              ))}
            </Changes>
          ))}
          {groups.length > 0 ? null : (
            <Paragraph lang={lang}>{t('changelog.no-changes')}</Paragraph>
          )}
        </div>

        {/* To read the versions one after another, without going by the list */}
        <nav className={classes.adjacent} aria-label={t('changelog.adjacent')}>
          {older ? (
            <RRLink
              to={`/${lang}/releases/${older}`}
              rel='prev'
              prefetch='intent'
            >
              <ArrowLeftIcon aria-hidden />
              <span>
                <span className={classes.adjacentLabel}>
                  {t('changelog.older')}
                  {/* Read as e.g. "Older: version 1.23.0" */}
                  <span className='ds-sr-only'>
                    : {t('changelog.version').toLowerCase()}{' '}
                  </span>
                </span>
                {older}
              </span>
            </RRLink>
          ) : null}
          {newer ? (
            <RRLink
              to={`/${lang}/releases/${newer}`}
              rel='next'
              prefetch='intent'
              className={classes.adjacentNewer}
            >
              <span>
                <span className={classes.adjacentLabel}>
                  {t('changelog.newer')}
                  {/* Read as e.g. "Older: version 1.23.0" */}
                  <span className='ds-sr-only'>
                    : {t('changelog.version').toLowerCase()}{' '}
                  </span>
                </span>
                {newer}
              </span>
              <ArrowRightIcon aria-hidden />
            </RRLink>
          ) : null}
        </nav>
      </article>
    </div>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <ReleasesError error={error} />;
}
