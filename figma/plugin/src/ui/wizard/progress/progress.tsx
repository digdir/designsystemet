import { Heading, Paragraph, Spinner } from '@digdir/designsystemet-react';
import layout from '../../layout.module.css';
import classes from './progress.module.css';

export type Progress = {
  /** 1-based number of the step in progress. */
  step: number;
  total: number;
  label: string;
  note?: string;
};

// Shown while the plugin works: what it's doing, and how far along it is.
export function ProgressView({
  progress,
  title,
  level = 2,
  hint,
}: {
  progress: Progress | null;
  title: string;
  /** 3 inside a step, under the step's own heading. */
  level?: 2 | 3;
  /** Shown under the progress, e.g. to keep the window open, unless the step has a note. */
  hint?: string;
}): React.JSX.Element {
  return (
    <div className={layout.statusView} role='status'>
      <Spinner data-color='accent' aria-hidden data-size='lg' />
      <Heading level={level} data-size='sm'>
        {title}
      </Heading>
      {progress ? (
        <>
          <progress
            className={classes.progress}
            data-color='accent'
            max={progress.total}
            value={progress.step}
            aria-label={title}
          />
          {/* Not "Step 2 of 10": these aren't steps the user takes, and the wizard counts those. */}
          <Paragraph>{progress.label}</Paragraph>
          {progress.note && (
            <Paragraph data-color='warning'>{progress.note}</Paragraph>
          )}
        </>
      ) : (
        <Paragraph>Starting…</Paragraph>
      )}
      {/* A step's own note says it better, e.g. that Figma may stop responding during it. */}
      {hint && !progress?.note && <Paragraph data-size='sm'>{hint}</Paragraph>}
    </div>
  );
}
