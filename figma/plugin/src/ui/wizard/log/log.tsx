import { Alert, Heading } from '@digdir/designsystemet-react';
import type { MigrationSummary } from '../../../types';
import shared from '../../components/shared.module.css';
import {
  MigrationSummaryView,
  NotFound,
  notFound,
} from '../migrations/migrations';
import { WizardPart } from '../part/part';
import type { Result } from '../types';
import { importSummary } from './import-changes';
import { ImportLogView } from './import-log';
import classes from './log.module.css';
import { notifications } from './notifications';

/** What an Apply changed, or how far it got before it stopped: the import's log, then the migrations'. */
export function LogStep({
  result,
  imported,
  showTimings,
  error,
}: {
  result: Result;
  imported: boolean;
  showTimings: boolean;
  /** Why trying again couldn't plan, if it couldn't. */
  error?: string;
}): React.JSX.Element {
  const importLog = (
    <ImportLogView
      title={null}
      notifications={notifications(result, showTimings)}
      changes={result.changes}
      failed={result.failed}
    />
  );
  return (
    <>
      {error && <Alert data-color='danger'>{error}</Alert>}
      <Heading level={2} data-size='sm'>
        {result.failed ? 'The update stopped' : 'What changed'}
      </Heading>
      {imported ? (
        <WizardPart
          kind='import'
          summary={importSummary(result.changes.length, result.warnings.length)}
        >
          {importLog}
        </WizardPart>
      ) : (
        // Without an import, the log still has the error.
        result.failed && importLog
      )}
      {result.migrations.length > 0 && (
        <WizardPart kind='update'>
          <UpdatesLog migrations={result.migrations} />
        </WizardPart>
      )}
    </>
  );
}

/** The UI kit updates in the log: what to check, then each update's changes. */
function UpdatesLog({
  migrations,
}: {
  migrations: MigrationSummary[];
}): React.JSX.Element {
  return (
    <>
      {migrations.some((summary) => !summary.error && summary.total > 0) && (
        <section className={classes.whatToCheck}>
          <Heading level={4} data-size='2xs'>
            What to check
          </Heading>
          <ul className={shared.detailList}>
            <li>Open the pages below, and check the components.</li>
            <li>
              Set a Color mode on an instance of one of them. It now follows
              that color.
            </li>
            <li>
              If this file is a library, publish it, so the files that use it
              get the changes.
            </li>
          </ul>
        </section>
      )}
      {migrations.map((summary) => (
        <MigrationSummaryView key={summary.id} summary={summary} done />
      ))}
      <NotFound warnings={notFound(migrations)} />
    </>
  );
}
