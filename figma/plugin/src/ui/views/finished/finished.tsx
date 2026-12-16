import { Card, Heading, Paragraph } from '@digdir/designsystemet-react';
import {
  CheckmarkCircleIcon,
  ChevronRightIcon,
  TasklistIcon,
} from '@navikt/aksel-icons';
import layout from '../../layout.module.css';
import shared from '../../shared.module.css';
import classes from './finished.module.css';

// Shown when an import or a UI kit update has finished: how to go back, and a card that opens what it changed.
export function FinishedView({
  title,
  message,
  summary,
  warning = false,
  onShowLog,
  restorePoint,
  children,
}: {
  title: string;
  message: string;
  /** What changed in short, on the card, e.g. `1,045 changes, 2 warnings`. */
  summary: string;
  /** Whether there are warnings, which colors the summary. */
  warning?: boolean;
  /** Opens what changed. */
  onShowLog: () => void;
  /** How to go back to the version saved before, above the card, so it's seen: testers missed it under the card. */
  restorePoint?: React.ReactNode;
  /** Shown under the card, e.g. what to do next. */
  children?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className={layout.statusView}>
      <CheckmarkCircleIcon
        className={classes.icon}
        data-color='success'
        data-size='lg'
      />
      <Heading level={2} data-size='sm'>
        {title}
      </Heading>
      <Paragraph>{message}</Paragraph>
      {restorePoint}
      <Card asChild className={classes.card}>
        <button type='button' onClick={onShowLog}>
          <span aria-hidden className={shared.cardIcon}>
            <TasklistIcon />
          </span>
          <span className={classes.cardText}>
            <Heading level={3} data-size='xs'>
              See what has changed
            </Heading>
            <Paragraph
              data-size='sm'
              data-color={warning ? 'warning' : undefined}
              className={classes.cardSummary}
            >
              {summary}
            </Paragraph>
          </span>
          <ChevronRightIcon aria-hidden className={classes.cardArrow} />
        </button>
      </Card>
      {children}
    </div>
  );
}

/** An import's changes and warnings in short, e.g. `93 changes, 2 warnings`. */
export function importSummary(
  changeCount: number,
  warningCount: number,
): string {
  return [
    changeCount === 0
      ? 'Nothing was changed'
      : `${changeCount.toLocaleString('en')} ${changeCount === 1 ? 'change' : 'changes'}`,
    warningCount > 0 &&
      `${warningCount} ${warningCount === 1 ? 'warning' : 'warnings'}`,
  ]
    .filter(Boolean)
    .join(', ');
}
