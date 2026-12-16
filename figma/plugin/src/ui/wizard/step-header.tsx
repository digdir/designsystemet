import {
  Alert,
  Button,
  Heading,
  Paragraph,
} from '@digdir/designsystemet-react';
import type { Unfinished } from '../../types';
import { formatDate } from './steps';
import classes from './wizard.module.css';

/** A step's heading, with where it is in the flow, then a notice that the last Apply didn't finish, and an error. */
export function StepHeader({
  title,
  count,
  unfinished,
  onDismissUnfinished,
  error,
}: {
  title: string;
  /** E.g. `Step 1 of 3`. The footer shows it too, hidden from screen readers, so the heading says it. */
  count?: string;
  /** Only on the first step. */
  unfinished?: Unfinished;
  onDismissUnfinished: () => void;
  error?: string;
}): React.JSX.Element {
  return (
    <>
      <Heading level={2} data-size='sm'>
        {count && <span className='ds-sr-only'>{count}: </span>}
        {title}
      </Heading>
      {unfinished && (
        <UnfinishedWarning
          unfinished={unfinished}
          onDismiss={onDismissUnfinished}
        />
      )}
      {error && <Alert data-color='danger'>{error}</Alert>}
    </>
  );
}

/** Says the last Apply didn't finish, how to go back, and that going on shows only what's left. */
function UnfinishedWarning({
  unfinished,
  onDismiss,
}: {
  unfinished: Unfinished;
  onDismiss: () => void;
}): React.JSX.Element {
  const started = formatDate(unfinished.startedAt, true);
  return (
    <Alert data-color='warning' className={classes.unfinished}>
      <Heading level={3} data-size='xs'>
        The last update didn’t finish
      </Heading>
      <Paragraph data-size='sm'>
        It started {started}, and stopped before it was done, e.g. because Figma
        was closed. Some changes may be missing.
      </Paragraph>
      <Paragraph data-size='sm'>
        {unfinished.savedVersion
          ? `To go back, restore “${unfinished.savedVersion}” under File → Show version history. `
          : ''}
        To finish it, continue: the plugin checks the file as it is now, and the
        preview shows what’s left.
      </Paragraph>
      <Button data-size='sm' variant='secondary' onClick={onDismiss}>
        Don’t show again
      </Button>
    </Alert>
  );
}
