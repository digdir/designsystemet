import {
  Button,
  Chip,
  Field,
  Fieldset,
  Heading,
  Input,
  Label,
  Paragraph,
  EXPERIMENTAL_Suggestion as Suggestion,
  Tag,
} from '@digdir/designsystemet-react';
import { ArrowRightIcon } from '@navikt/aksel-icons';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Link,
  useLocation,
  useNavigate,
  useNavigation,
  useSearchParams,
} from 'react-router';
import { CHANGELOG_PACKAGES } from '~/_utils/changelog';
import { getReleaseList, type ReleaseSummary } from '~/_utils/changelog.server';
import { generateMetadata } from '~/_utils/metadata';
import i18nConf from '~/i18n';
import i18n from '~/i18next.server';
import type { Route } from './+types/releases';
import {
  PackageTags,
  ReleaseDates,
  ReleasesError,
  usePackageLabel,
} from './release-parts';
import classes from './releases.module.css';

/**
 * The list of releases, read from changelog.json at the root of the repo. Each version has its own
 * page with its changes, see release.tsx. The list is filtered here by the search params, see
 * getReleaseList. Only the page without search params is prerendered; with them, server.js leaves
 * the request to React Router.
 */
export async function loader({ params: { lang }, request }: Route.LoaderArgs) {
  if (!lang || !i18nConf.supportedLngs.includes(lang)) {
    throw new Response('Not Found', { status: 404, statusText: 'Not Found' });
  }
  const t = await i18n.getFixedT(lang);

  return {
    ...getReleaseList(new URL(request.url).searchParams),
    lang,
    metadata: {
      title: t('changelog.title'),
      description: t('changelog.description'),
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

/** How many of the things the newest version is about that are named */
const MAX_TOPICS = 6;

/** A version in the list, which links to the page with its changes */
function ReleaseRow({
  release: { version, date, figmaPublished, changeCount, hasMajor, packages },
  query,
  lang,
}: {
  release: ReleaseSummary;
  /** The words searched for, which the page of the version highlights */
  query: string;
  lang: string;
}) {
  const { t } = useTranslation();
  const id = `release-${version}`;

  return (
    // A click anywhere in the row is passed on to its link, see clickdelegatefor in
    // @digdir/designsystemet-web. The link is still only the version, which is what is read
    // and focused, and the text of the row can be selected.
    <li className={classes.row} data-clickdelegatefor={id}>
      <div className={classes.rowTitle}>
        <Heading level={3} data-size='xs'>
          <Link
            id={id}
            to={{
              pathname: `/${lang}/releases/${version}`,
              search: query ? new URLSearchParams({ q: query }).toString() : '',
            }}
            className={classes.rowLink}
            // The pages of the versions are prerendered, so this is a small static file
            prefetch='intent'
          >
            <span className='ds-sr-only'>{t('changelog.version')} </span>
            {version}
          </Link>
        </Heading>
        <ReleaseDates date={date} figmaPublished={figmaPublished} lang={lang} />
      </div>
      <div className={classes.rowDetails}>
        <span className={classes.count}>
          {t(query ? 'changelog.matches' : 'changelog.changes', {
            count: changeCount,
          })}
        </span>
        {hasMajor ? (
          <Tag data-color='warning' data-size='sm'>
            {t('changelog.breaking')}
          </Tag>
        ) : null}
        <PackageTags packages={packages} lang={lang} labelled />
      </div>
      <ArrowRightIcon aria-hidden className={classes.rowArrow} />
    </li>
  );
}

const subscribeToNothing = () => () => {};

/**
 * The filters in the URL, and a function to change them. The loader filters the releases by them.
 *
 * A change is shown at once, before the navigation to the new URL is done. Further changes build
 * on it, so quick changes in a row are not lost.
 */
function useFilterParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isHydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  const current = searchParams.toString();
  // The filters being navigated to, and the URL they were changed from. When the URL changes,
  // the navigation is done (or replaced by another one, like the back button), so they are dropped.
  const [pending, setPending] = useState<{
    params: URLSearchParams;
    from: string;
  } | null>(null);
  const params = pending?.from === current ? pending.params : searchParams;
  // Dropped once the URL has changed, so they are not used again when the URL goes back to the
  // one they were changed from, e.g. with the back button
  useEffect(() => {
    setPending((value) => (value && value.from !== current ? null : value));
  }, [current]);
  // updateParams can be called from an earlier render, e.g. when typing in the search field
  // stops. It reads the latest filters from here.
  const latest = useRef({ params, current });
  latest.current = { params, current };

  function updateParams(
    change: (next: URLSearchParams) => void,
    { replace = false } = {},
  ) {
    const next = new URLSearchParams(latest.current.params);
    change(next);
    setPending({ params: next, from: latest.current.current });
    setSearchParams(next, { preventScrollReset: true, replace });
  }

  return { params, updateParams, isHydrated };
}

export default function Releases({ loaderData }: Route.ComponentProps) {
  const { lang, releases, latest, versions, filters, matchCount } = loaderData;
  const { t } = useTranslation();
  const { params, updateParams, isHydrated } = useFilterParams();
  const navigation = useNavigation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // Focused after resetting the filters, so the reader continues from the results
  const statusRef = useRef<HTMLParagraphElement>(null);
  const packageLabel = usePackageLabel();

  // The chips follow the URL being navigated to, the rest follows what the loader returned
  const selectedPackages = params.getAll('package');

  /** Changes only this package, so the search and the other packages are kept */
  function setPackage(id: string, checked: boolean) {
    updateParams((next) => {
      const others = next.getAll('package').filter((item) => item !== id);
      next.delete('package');
      for (const item of checked ? [...others, id] : others)
        next.append('package', item);
    });
  }

  // The old changelog pages linked to versions as e.g. `#1240` for 1.24.0. Hashes are not sent to
  // the server, so this is checked once the page has hydrated.
  useEffect(() => {
    const [, digits, repeat = 0] =
      /^#(\d+)(?:-(\d+))?$/.exec(window.location.hash) ?? [];
    if (!digits) return;
    // Versions with the same digits were numbered from the newest: `#1110` was 1.11.0 and
    // `#1110-1` was 1.1.10
    const version = versions.filter(
      (version) => version.replaceAll('.', '') === digits,
    )[Number(repeat)];
    // Replaced, so going back leaves the page instead of coming here again
    if (version) navigate(`/${lang}/releases/${version}`, { replace: true });
  }, []);

  // What is typed in the search field. The URL is updated when typing stops, so the list and the
  // count of results (which screen readers announce) do not change on every key.
  const query = params.get('q')?.trim() ?? '';
  const [searchInput, setSearchInput] = useState(query);
  const sentQuery = useRef(query);
  // The search in the URL changed in another way, e.g. reset or the back button
  useEffect(() => {
    if (query === sentQuery.current) return;
    sentQuery.current = query;
    setSearchInput(query);
  }, [query]);
  useEffect(() => {
    const next = searchInput.trim();
    if (next === sentQuery.current) return;
    const timer = setTimeout(() => {
      sentQuery.current = next;
      updateParams(
        (params) => {
          if (next) params.set('q', next);
          else params.delete('q');
        },
        { replace: true },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // From the URL being navigated to and what is typed, like the chips, so the reset button shows
  // and hides at once
  const hasFilters = selectedPackages.length > 0 || searchInput.trim() !== '';

  const status = [
    matchCount !== null ? t('changelog.matches', { count: matchCount }) : '',
    t('changelog.results', { count: releases.length }),
  ]
    .filter(Boolean)
    .join(', ');

  const latestRelease = latest
    ? releases.find(({ version }) => version === latest.version)
    : undefined;

  return (
    <div className='l-content-container' id='main'>
      <div className={classes.page}>
        <div className={classes.header}>
          <Heading data-size='lg' level={1}>
            {t('changelog.title')}
          </Heading>
          <Paragraph data-size='lg'>{t('changelog.description')}</Paragraph>
        </div>

        {/* The newest version, with what it is about. Not while filtering, when the list is what
         * was asked for */}
        {latest && latestRelease ? (
          <section
            className={classes.latest}
            data-color='brand3'
            aria-labelledby='latest-release'
          >
            <p className={classes.latestLabel}>{t('changelog.latest')}</p>
            <Heading level={2} data-size='md' id='latest-release'>
              {t('changelog.version')} {latest.version}
            </Heading>
            <ReleaseDates
              date={latestRelease.date}
              figmaPublished={latestRelease.figmaPublished}
              lang={lang}
            />
            {latest.topics.length > 0 ? (
              <Paragraph>
                {t('changelog.changes-to')}{' '}
                {/* The names are from the changes, which are in English */}
                <span lang='en'>
                  {latest.topics.slice(0, MAX_TOPICS).join(', ')}
                </span>
                {latest.topics.length > MAX_TOPICS
                  ? ` ${t('changelog.more', { count: latest.topics.length - MAX_TOPICS })}`
                  : null}
              </Paragraph>
            ) : null}
            <div className={classes.latestFooter}>
              <Button asChild>
                <Link
                  to={`/${lang}/releases/${latest.version}`}
                  prefetch='intent'
                >
                  {t('changelog.see-changes', {
                    count: latestRelease.changeCount,
                  })}
                  {/* So the link also says which version when read on its own, e.g. in a list of
                   * links */}
                  <span className='ds-sr-only'>
                    {' '}
                    {t('changelog.in-version', { version: latest.version })}
                  </span>
                  <ArrowRightIcon aria-hidden />
                </Link>
              </Button>
              <PackageTags
                packages={latestRelease.packages}
                lang={lang}
                labelled
              />
            </div>
          </section>
        ) : null}

        <Heading level={2} data-size='sm' className={classes.listHeading}>
          {t('changelog.all')}
        </Heading>

        {/* Disabled until hydrated, as changes before that would be lost */}
        <search className={classes.filters}>
          {/* The label is a direct child of Field, which spaces it from the field and links them */}
          <Field className={classes.search}>
            <Label>{t('changelog.search')}</Label>
            <Suggestion>
              <Input
                type='search'
                value={searchInput}
                disabled={!isHydrated}
                onChange={(event) => setSearchInput(event.target.value)}
              />
              <Suggestion.Clear />
            </Suggestion>
          </Field>

          <Fieldset>
            <Fieldset.Legend>{t('changelog.packages')}</Fieldset.Legend>
            <div className={classes.chips}>
              {CHANGELOG_PACKAGES.map((pkg) => (
                <Chip.Checkbox
                  key={pkg.id}
                  name='package'
                  value={pkg.id}
                  disabled={!isHydrated}
                  checked={selectedPackages.includes(pkg.id)}
                  onChange={(event) => setPackage(pkg.id, event.target.checked)}
                >
                  {packageLabel(pkg)}
                </Chip.Checkbox>
              ))}
            </div>
          </Fieldset>
          <div className={classes.status}>
            <Paragraph
              ref={statusRef}
              role='status'
              tabIndex={-1}
              data-size='sm'
              data-color='neutral'
            >
              {status}
            </Paragraph>
            {/* Only when there is something to reset. Focus moves to the status when it is used, so
             * it is not lost when the button goes away. */}
            {hasFilters ? (
              <Button
                variant='tertiary'
                data-size='sm'
                aria-disabled={!isHydrated}
                onClick={() => {
                  updateParams((next) => {
                    for (const key of ['package', 'q']) next.delete(key);
                  });
                  // Already cleared in the URL, so typing stops is not waited for
                  sentQuery.current = '';
                  setSearchInput('');
                  statusRef.current?.focus();
                }}
              >
                {t('changelog.reset')}
              </Button>
            ) : null}
          </div>
        </search>

        {releases.length === 0 ? (
          <Paragraph>{t('changelog.empty')}</Paragraph>
        ) : (
          <ul
            className={classes.list}
            data-color='neutral'
            // Only while the list is filtered, not while a version it links to is loading
            aria-busy={
              (navigation.state === 'loading' &&
                navigation.location.pathname === pathname) ||
              undefined
            }
          >
            {releases.map((release) => (
              <ReleaseRow
                key={release.version}
                release={release}
                query={filters.query}
                lang={lang}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <ReleasesError error={error} />;
}
