import { Heading, Paragraph, Tag } from '@digdir/designsystemet-react';
import { Error404 } from '@internal/components';
import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse } from 'react-router';
import { type ChangelogPackage, changelogPackages } from '~/_utils/changelog';
import classes from './releases.module.css';

/** The parts shared by the list of releases (releases.tsx) and the page of one (release.tsx) */

export function ReleaseDate({ date, lang }: { date: string; lang: string }) {
  return (
    <time dateTime={date}>
      {new Intl.DateTimeFormat(lang === 'no' ? 'nb-NO' : 'en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(date))}
    </time>
  );
}

/** When a version was released, and when it was published in Figma, in the language of the page */
export function ReleaseDates({
  date,
  figmaPublished,
  lang,
}: {
  date?: string;
  figmaPublished?: string;
  lang: string;
}) {
  const { t } = useTranslation();
  if (!date && !figmaPublished) return null;

  return (
    <p className={classes.releaseDates} lang={lang} data-color='neutral'>
      {date ? (
        <span>
          {t('changelog.released')} <ReleaseDate date={date} lang={lang} />
        </span>
      ) : null}
      {/* The dot between the dates is only drawn, so their text is kept apart by this */}
      {date && figmaPublished ? ' ' : null}
      {figmaPublished ? (
        <span>
          {t('changelog.figma-published')}{' '}
          <ReleaseDate date={figmaPublished} lang={lang} />
        </span>
      ) : null}
    </p>
  );
}

/** The label of a package, in the language of the page */
export function usePackageLabel() {
  const { t } = useTranslation();
  return ({ id, label }: ChangelogPackage) =>
    id === 'www' ? t('changelog.documentation') : label;
}

/** The packages a change, or a version, was released in */
export function PackageTags({
  packages,
  lang,
  labelled = false,
}: {
  packages: readonly string[];
  /** The language of the page, which the names of the packages are in */
  lang: string;
  /** Names the list for screen readers, where no text before it says what it lists */
  labelled?: boolean;
}) {
  const { t } = useTranslation();
  const packageLabel = usePackageLabel();

  return (
    // A list, so screen readers read the packages separately
    <ul
      className={classes.tags}
      lang={lang}
      aria-label={labelled ? t('changelog.packages-name') : undefined}
    >
      {changelogPackages(packages).map((pkg) => (
        <li key={pkg.id}>
          <Tag data-color={pkg.color} data-size='sm'>
            {packageLabel(pkg)}
          </Tag>
        </li>
      ))}
    </ul>
  );
}

export function ReleasesError({ error }: { error: unknown }) {
  const { t } = useTranslation();

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <Error404 />;
  }
  const details =
    import.meta.env.DEV && error instanceof Error
      ? error.message
      : t('errors.default.details');

  return (
    <div className='l-content-container' id='main'>
      <Heading level={1}>{t('errors.default.title')}</Heading>
      <Paragraph>{details}</Paragraph>
    </div>
  );
}
