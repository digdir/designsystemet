import {
  Card,
  Heading,
  Paragraph,
  Spinner,
  Tag,
} from '@digdir/designsystemet-react';
import { PaletteIcon, RocketIcon, TagIcon } from '@navikt/aksel-icons';
import shared from '../components/shared.module.css';
import layout from '../layout.module.css';
import classes from './home.module.css';

// A small card for maintainers on the start view.
type Utility = {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  /** A short status under the label, e.g. how much of the file is stamped. */
  note?: string;
  /** Shown instead of the label while the utility runs, with a spinner instead of the icon. */
  busyLabel?: string;
};

// The start view: import the theme, or update the UI kit's components.
export function HomeView({
  onImport,
  onUpdateKit,
  pendingMigrations = 0,
  onStampUiKit,
  stamping = false,
  stampedPages = null,
}: {
  onImport: () => void;
  onUpdateKit: () => void;
  /** The number of migrations not applied to this file yet. */
  pendingMigrations?: number;
  /** Stamps the UI kit's source file for migrations. The maintainers' section is only shown when it's given. */
  onStampUiKit?: () => void;
  stamping?: boolean;
  /** How many pages in this file are stamped, or null if not known yet. */
  stampedPages?: number | null;
}): React.JSX.Element {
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
    <div className={`${layout.view} ${classes.view}`}>
      <div className={classes.intro}>
        <Heading level={1} data-size='sm'>
          Designsystemet
        </Heading>
        <Paragraph>
          Import your theme and keep the components in your Figma files up to
          date.
        </Paragraph>
      </div>

      <div className={classes.mainCards}>
        <MainCard
          title='Import'
          icon={<PaletteIcon />}
          onClick={onImport}
          description='Creates or updates the variables and styles in this file from your config.'
        />
        <MainCard
          title='Migrate'
          icon={<RocketIcon />}
          onClick={onUpdateKit}
          description='Brings the UI kit’s components in this file up to date with a new release.'
          status={
            pendingMigrations > 0
              ? `${pendingMigrations} ${pendingMigrations === 1 ? 'migration' : 'migrations'} to apply`
              : undefined
          }
        />
      </div>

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

function MainCard({
  title,
  icon,
  onClick,
  description,
  status,
}: {
  title: string;
  icon: React.ReactNode;
  onClick: () => void;
  description: string;
  /** E.g. how many migrations are due, as a tag so it stands out. */
  status?: string;
}): React.JSX.Element {
  return (
    <Card asChild className={classes.mainCard}>
      <button type='button' onClick={onClick}>
        <span aria-hidden className={shared.cardIcon}>
          {icon}
        </span>
        <span className={classes.mainCardText}>
          <Heading level={2} data-size='xs'>
            {title}
          </Heading>
          <Paragraph>{description}</Paragraph>
          {status && (
            <Tag data-color='accent' data-size='sm' className={classes.status}>
              {status}
            </Tag>
          )}
        </span>
      </button>
    </Card>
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
    <section className={classes.utilities} aria-labelledby={id}>
      <Heading level={2} data-size='xs' id={id}>
        {title}
      </Heading>
      {description && <Paragraph data-size='sm'>{description}</Paragraph>}
      <div className={classes.utilityGrid}>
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
  note,
  busyLabel,
}: Utility): React.JSX.Element {
  return (
    <Card asChild className={classes.utilityCard}>
      <button
        type='button'
        onClick={onClick}
        aria-busy={busyLabel ? true : undefined}
        aria-disabled={busyLabel ? true : undefined}
      >
        <span aria-hidden className={shared.cardIcon}>
          {busyLabel ? (
            <Spinner data-color='accent' aria-hidden data-size='md' />
          ) : (
            icon
          )}
        </span>
        <span className={classes.utilityLabel}>{busyLabel ?? label}</span>
        {note && !busyLabel && (
          <span className={classes.utilityNote}>{note}</span>
        )}
      </button>
    </Card>
  );
}
