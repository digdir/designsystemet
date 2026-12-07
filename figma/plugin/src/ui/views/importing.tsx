import { Heading, Paragraph, Spinner } from '@digdir/designsystemet-react';

export type Progress = {
  /** 1-based number of the step in progress. */
  step: number;
  total: number;
  label: string;
  note?: string;
};

// Shown during the import: which step is running, and how far along the import is.
export function ImportingView({
  progress,
  title = 'Importing to Figma',
  hint,
}: {
  progress: Progress | null;
  title?: string;
  /** Shown under the progress, e.g. to keep the window open, unless the step has a note. */
  hint?: string;
}): React.JSX.Element {
  return (
    <div className='status-view' role='status'>
      <Spinner data-color='accent' aria-hidden data-size='lg' />
      <Heading level={2} data-size='sm'>
        {title}
      </Heading>
      {progress ? (
        <>
          <progress
            className='progress'
            data-color='accent'
            max={progress.total}
            value={progress.step}
            aria-label={`Step ${progress.step} of ${progress.total}`}
          />
          <Paragraph>
            Step {progress.step} of {progress.total}: {progress.label}
          </Paragraph>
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
