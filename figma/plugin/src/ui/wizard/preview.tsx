import { Alert, Paragraph } from '@digdir/designsystemet-react';
import shared from '../components/shared.module.css';
import { deletedSummary, importTotal } from './log/import-changes';
import { ImportLogView } from './log/import-log';
import { keptNotification, warningNotifications } from './log/notifications';
import {
  MigrationSummaryView,
  NotFound,
  notFound,
} from './migrations/migrations';
import { WizardPart } from './part/part';
import type { WizardMode } from './steps';
import type { Plan } from './types';

/** The preview: what to check first, then what the import and the migrations will change. Nothing has changed yet. */
export function PreviewStep({
  mode,
  imported,
  plan,
  notice,
}: {
  mode: WizardMode;
  /** Whether the config is imported, on its own or before a migration. */
  imported: boolean;
  plan: Plan | null;
  /** E.g. that the file changed since the last preview. */
  notice?: string;
}): React.JSX.Element {
  return (
    <>
      <Paragraph>Nothing has changed yet.</Paragraph>
      {notice && <Alert data-color='warning'>{notice}</Alert>}
      {plan && <CheckFirst imported={imported} plan={plan} />}
      {imported && plan && (
        <WizardPart kind='import' summary={importTotal(plan.changes)}>
          {mode === 'update' && (
            <Paragraph data-size='sm'>
              Part of the migration: it uses variables from your config, so your
              config is imported first. Both are applied together.
            </Paragraph>
          )}
          <ImportLogView
            title={null}
            notifications={[
              ...warningNotifications(plan.warnings),
              ...keptNotification(plan.kept),
            ]}
            changes={plan.changes}
          />
        </WizardPart>
      )}
      {plan && plan.migrations.length > 0 && (
        <WizardPart kind='update'>
          {plan.migrations.map((summary) => (
            <MigrationSummaryView
              key={summary.id}
              summary={summary}
              done={false}
            />
          ))}
          <NotFound warnings={notFound(plan.migrations)} />
        </WizardPart>
      )}
    </>
  );
}

/**
 * What to check first in the preview, before its details: what the import deletes, and migrations that can't run.
 * The totals are in the parts below: the import's under its heading, each migration's on its card.
 */
function CheckFirst({
  imported,
  plan,
}: {
  imported: boolean;
  plan: Plan;
}): React.JSX.Element | null {
  const deleted = imported ? deletedSummary(plan.changes) : [];
  const cantRun = plan.migrations.flatMap(({ title, error }) =>
    error ? [`${title}: ${error}`] : [],
  );
  if (deleted.length === 0 && cantRun.length === 0) return null;

  return (
    <Alert data-color='warning'>
      <span className={shared.alertTitle}>Before you apply</span>
      {deleted.length > 0 && (
        <ul className={shared.detailList}>
          {deleted.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {cantRun.length > 0 && (
        <ul className={shared.detailList}>
          {cantRun.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </Alert>
  );
}
