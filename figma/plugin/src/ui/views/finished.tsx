import { Card, Heading, Paragraph } from '@digdir/designsystemet-react';
import {
  CheckmarkCircleIcon,
  ChevronRightIcon,
  TasklistIcon,
} from '@navikt/aksel-icons';

// Shown when the import has finished, with a card that opens the import log: what changed, and the warnings.
export function FinishedView({
  message,
  changeCount,
  warningCount,
  onShowLog,
}: {
  message: string;
  /** How many changes the import made. */
  changeCount: number;
  warningCount: number;
  /** Opens the import log. */
  onShowLog: () => void;
}): React.JSX.Element {
  const summary = [
    changeCount === 0
      ? 'Nothing was changed'
      : `${changeCount.toLocaleString('en')} ${changeCount === 1 ? 'change' : 'changes'}`,
    warningCount > 0 &&
      `${warningCount} ${warningCount === 1 ? 'warning' : 'warnings'}`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className='status-view'>
      <CheckmarkCircleIcon className='finished-icon' data-size='lg' />
      <Heading level={2} data-size='sm'>
        Import finished
      </Heading>
      <Paragraph>{message}</Paragraph>
      <Card asChild className='finished-log-card'>
        <button type='button' onClick={onShowLog}>
          <span aria-hidden className='home-card-icon'>
            <TasklistIcon />
          </span>
          <span className='finished-log-card-text'>
            <Heading level={3} data-size='xs'>
              See what has changed
            </Heading>
            <Paragraph
              data-size='sm'
              data-color={warningCount > 0 ? 'warning' : undefined}
              className='finished-log-card-summary'
            >
              {summary}
            </Paragraph>
          </span>
          <ChevronRightIcon aria-hidden className='finished-log-card-arrow' />
        </button>
      </Card>
    </div>
  );
}
