import {
  Badge,
  Card,
  Heading,
  Paragraph,
  Spinner,
} from '@digdir/designsystemet-react';
import {
  ArrowCirclepathIcon,
  PaletteIcon,
  RocketIcon,
  TagIcon,
} from '@navikt/aksel-icons';

// A small card on the start view. Add new ones to the lists in HomeView; the grid makes room for them.
type Utility = {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  /** A count shown in the card's corner, e.g. migrations not applied to this file. Hidden when 0. */
  badge?: { count: number; label: string };
  /** A short status under the label, e.g. how much of the file is stamped. */
  note?: string;
  /** Shown instead of the label while the utility runs, with a spinner instead of the icon. */
  busyLabel?: string;
};

// The start view: update the file, which checks what it needs, and utilities that do one part of it.
export function HomeView({
  onUpdateFile,
  onImport,
  onUpdateKit,
  pendingMigrations = 0,
  onStampUiKit,
  stamping = false,
  stampedPages = null,
}: {
  /** Checks what the file needs, and imports the theme and updates the UI kit as needed. */
  onUpdateFile: () => void;
  /** Only imports the theme. */
  onImport: () => void;
  /** Only updates the UI kit's components. */
  onUpdateKit: () => void;
  /** The number of migrations not applied to this file yet. */
  pendingMigrations?: number;
  /** Stamps the UI kit's source file for migrations. The maintainers' section is only shown when it's given. */
  onStampUiKit?: () => void;
  stamping?: boolean;
  /** How many pages in this file are stamped, or null if not known yet. */
  stampedPages?: number | null;
}): React.JSX.Element {
  const utilities: Utility[] = [
    {
      label: 'Import theme',
      icon: <PaletteIcon />,
      onClick: onImport,
    },
    {
      label: 'Update UI kit',
      icon: <RocketIcon />,
      onClick: onUpdateKit,
      badge: {
        count: pendingMigrations,
        label: `${pendingMigrations} ${pendingMigrations === 1 ? 'update' : 'updates'} not applied`,
      },
    },
  ];
  // In their own section, so it's clear they aren't for everyone.
  const maintainerUtilities: Utility[] = onStampUiKit
    ? [
        {
          label: 'Stamp UI kit',
          icon: <TagIcon />,
          onClick: onStampUiKit,
          busyLabel: stamping ? 'Stamping the UI kit…' : undefined,
          note:
            stampedPages === null
              ? undefined
              : stampedPages === 0
                ? 'Not stamped'
                : `${stampedPages} ${stampedPages === 1 ? 'page' : 'pages'} stamped`,
        },
      ]
    : [];

  return (
    <div className='home-view'>
      <div className='home-intro'>
        <Heading level={1} data-size='sm'>
          Designsystemet
        </Heading>
        <Paragraph>
          Import your theme and keep the components in your Figma files up to
          date.
        </Paragraph>
      </div>

      <Card asChild className='home-main-card'>
        <button type='button' onClick={onUpdateFile}>
          <span aria-hidden className='home-card-icon'>
            <ArrowCirclepathIcon />
          </span>
          <span className='home-main-card-text'>
            <Heading level={2} data-size='xs'>
              Update file
            </Heading>
            <Paragraph>
              Checks what this file needs, then imports your theme and updates
              the UI kit’s components, step by step.
            </Paragraph>
            {pendingMigrations > 0 && (
              <Paragraph data-size='sm' className='home-main-card-status'>
                {pendingMigrations}{' '}
                {pendingMigrations === 1 ? 'UI kit update' : 'UI kit updates'}{' '}
                not applied
              </Paragraph>
            )}
          </span>
        </button>
      </Card>

      <UtilitySection id='home-utilities' title='Utilities'>
        {utilities}
      </UtilitySection>
      {maintainerUtilities.length > 0 && (
        <UtilitySection
          id='home-maintainer-utilities'
          title='For maintainers'
          description='Internal tools for the UI kit’s source file. Hidden in releases.'
        >
          {maintainerUtilities}
        </UtilitySection>
      )}
    </div>
  );
}

function UtilitySection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: Utility[];
}): React.JSX.Element {
  return (
    <section className='home-utilities' aria-labelledby={id}>
      <Heading level={2} data-size='xs' id={id}>
        {title}
      </Heading>
      {description && <Paragraph data-size='sm'>{description}</Paragraph>}
      <div className='home-utility-grid'>
        {children.map((utility) => (
          <UtilityCard key={utility.label} {...utility} />
        ))}
      </div>
    </section>
  );
}

function UtilityCard({
  label,
  icon,
  onClick,
  badge,
  note,
  busyLabel,
}: Utility): React.JSX.Element {
  return (
    <Card asChild className='home-utility-card'>
      <button
        type='button'
        onClick={onClick}
        aria-busy={busyLabel ? true : undefined}
        aria-disabled={busyLabel ? true : undefined}
      >
        <span aria-hidden className='home-card-icon'>
          {busyLabel ? (
            <Spinner data-color='accent' aria-hidden data-size='md' />
          ) : (
            icon
          )}
        </span>
        <span className='home-utility-label'>{busyLabel ?? label}</span>
        {note && !busyLabel && (
          <span className='home-utility-note'>{note}</span>
        )}
        {badge && badge.count > 0 && (
          <>
            {/* The count is drawn by CSS, so screen readers get it as text instead. */}
            <Badge
              aria-hidden
              data-color='accent'
              count={badge.count}
              maxCount={9}
              className='home-utility-badge'
            />
            <span className='ds-sr-only'>, {badge.label}</span>
          </>
        )}
      </button>
    </Card>
  );
}
