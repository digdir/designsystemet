import {
  Card,
  Heading,
  Paragraph,
  Spinner,
  Tag,
} from '@digdir/designsystemet-react';
import {
  PaletteIcon,
  RocketIcon,
  TagIcon,
  UploadIcon,
} from '@navikt/aksel-icons';
import shared from '../components/shared.module.css';
import layout from '../layout.module.css';
import classes from './home.module.css';

// A maintainers' card on the start view.
type Utility = {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  /** A short status under the label, e.g. how much of the file is stamped. */
  note?: string;
  /** Shown instead of the label while the utility runs, with a spinner instead of the icon. */
  busyLabel?: string;
};

export function HomeView({
  onImport,
  onUpdateKit,
  pendingMigrations = 0,
  onStampUiKit,
  stamping = false,
  stampedPages = null,
  uploadOnly = false,
  onSwitchImportView,
}: {
  onImport: () => void;
  onUpdateKit: () => void;
  pendingMigrations?: number;
  /** The card is only shown when it's given. */
  onStampUiKit?: () => void;
  stamping?: boolean;
  /** Null if not known yet. */
  stampedPages?: number | null;
  /** Which import view is on: only a file upload, or also a text field. */
  uploadOnly?: boolean;
  /** The card to switch is only shown when it's given. */
  onSwitchImportView?: () => void;
}): React.JSX.Element {
  // In their own section, so it's clear they aren't for everyone.
  const maintainerUtilities: Utility[] = [];
  if (onStampUiKit) {
    maintainerUtilities.push({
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
    });
  }
  if (onSwitchImportView) {
    maintainerUtilities.push({
      label: 'Switch import view',
      icon: <UploadIcon />,
      onClick: onSwitchImportView,
      note: uploadOnly ? 'Now: upload only' : 'Now: with text field',
    });
  }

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
        <UtilitySection label='For maintainers'>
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

/** Without a heading, as the yellow cards say they're dev-only; `label` names the section for screen readers. */
function UtilitySection({
  label,
  children,
}: {
  label: string;
  children: Utility[];
}): React.JSX.Element {
  return (
    <section className={classes.utilities} aria-label={label}>
      {children.map((utility) => (
        <UtilityCard key={utility.label} {...utility} />
      ))}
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
    // Only maintainers' utilities, which are hidden in releases.
    <Card asChild className={`${classes.utilityCard} ${shared.devOnly}`}>
      <button
        type='button'
        onClick={onClick}
        aria-busy={busyLabel ? true : undefined}
        aria-disabled={busyLabel ? true : undefined}
      >
        <span aria-hidden className={shared.cardIcon}>
          {busyLabel ? <Spinner aria-hidden data-size='md' /> : icon}
        </span>
        <span className={classes.utilityLabel}>{busyLabel ?? label}</span>
        {note && !busyLabel && (
          <span className={classes.utilityNote}>{note}</span>
        )}
      </button>
    </Card>
  );
}
