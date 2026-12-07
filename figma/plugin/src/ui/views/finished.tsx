import { Card, Heading, Paragraph } from '@digdir/designsystemet-react';
import {
  CheckmarkCircleIcon,
  ChevronRightIcon,
  TasklistIcon,
} from '@navikt/aksel-icons';

// Shown when an import or a UI kit update has finished, with a card that opens what it changed.
export function FinishedView({
  title,
  message,
  summary,
  warning = false,
  onShowLog,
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
  /** Shown under the card, e.g. how to go back. */
  children?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className='status-view'>
      <CheckmarkCircleIcon
        className='finished-icon'
        data-color='success'
        data-size='lg'
      />
      <Heading level={2} data-size='sm'>
        {title}
      </Heading>
      <Paragraph>{message}</Paragraph>
      <Card asChild className='row-card finished-log-card'>
        <button type='button' onClick={onShowLog}>
          <span aria-hidden className='home-card-icon'>
            <TasklistIcon />
          </span>
          <span className='row-card-text'>
            <Heading level={3} data-size='xs'>
              See what has changed
            </Heading>
            <Paragraph
              data-size='sm'
              data-color={warning ? 'warning' : undefined}
              className='row-card-summary'
            >
              {summary}
            </Paragraph>
          </span>
          <ChevronRightIcon aria-hidden className='row-card-arrow' />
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
