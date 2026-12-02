import { Heading, Paragraph } from '@digdir/designsystemet-react';
import { CheckmarkCircleIcon } from '@navikt/aksel-icons';

// Shown when the import has finished. Warnings and what changed are in the import log.
export function FinishedView({
  message,
  warningCount,
}: {
  message: string;
  warningCount: number;
}): React.JSX.Element {
  return (
    <div className='status-view'>
      <CheckmarkCircleIcon className='finished-icon' data-size='lg' />
      <Heading level={2} data-size='sm'>
        Import finished
      </Heading>
      <Paragraph>{message}</Paragraph>
      {warningCount > 0 && (
        <Paragraph data-color='warning'>
          {warningCount} {warningCount === 1 ? 'warning' : 'warnings'}. See the
          import log for details.
        </Paragraph>
      )}
    </div>
  );
}
