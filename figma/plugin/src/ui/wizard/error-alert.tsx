import { Alert } from '@digdir/designsystemet-react';
import { Fragment } from 'react';
import type { Blocker } from '../../types';
import { ExternalLink } from '../lib/external-link';

/** Why the last plan couldn't be made: a message, or what stops the import. */
export function ErrorAlert({
  error,
}: {
  error: string | Blocker[];
}): React.JSX.Element {
  const blockers = typeof error === 'string' ? [{ message: error }] : error;
  return (
    <Alert data-color='danger' role='alert'>
      {blockers.map((blocker, index) => (
        <Fragment key={blocker.message}>
          {index > 0 && ' '}
          <BlockerText {...blocker} />
        </Fragment>
      ))}
    </Alert>
  );
}

function BlockerText({ message, link }: Blocker): React.JSX.Element {
  if (!link) return <>{message}</>;
  const [before, after] = message.split(link.text);
  return (
    <>
      {before}
      <ExternalLink data-color='danger' href={link.url}>
        {link.text}
      </ExternalLink>
      {after}
    </>
  );
}
