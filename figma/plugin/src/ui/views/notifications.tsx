import {
  Alert,
  Details,
  Heading,
  Paragraph,
  Table,
  Textarea,
} from '@digdir/designsystemet-react';
import type { ImportChange, Notification } from '../../types';
import {
  ACTIONS,
  type ActionCounts,
  countImportChanges,
  formatImportChange,
  groupImportChanges,
  type ImportAction,
  type ImportChangeGroup,
  kindName,
} from '../import-changes';

const ACTION_NAMES: Record<ImportAction, string> = {
  deleted: 'Deleted',
  renamed: 'Renamed',
  updated: 'Updated',
  created: 'Created',
};

// The import log: errors and warnings first, then what the import changed, grouped by collection and style
// type, then the whole log as text for copying, and the timings for debugging.
export function NotificationsView({
  notifications,
  changes,
}: {
  notifications: Notification[];
  changes: ImportChange[];
}): React.JSX.Element {
  const alerts = notifications.filter((n) => n.kind !== 'info');
  const logs = notifications.filter((n) => n.kind === 'info');

  return (
    <div className='notifications-view'>
      <Heading level={2} data-size='sm'>
        Import log
      </Heading>
      {alerts.map((notification, index) => (
        // Notification.kind maps onto Designsystemet severity colors; 'error' is 'danger' there.
        <Alert
          key={index}
          data-color={
            notification.kind === 'error' ? 'danger' : notification.kind
          }
        >
          {notification.text}
          {notification.details && notification.details.length > 0 && (
            <ul className='notification-details'>
              {notification.details.map((line, lineIndex) => (
                <li key={lineIndex}>{line}</li>
              ))}
            </ul>
          )}
        </Alert>
      ))}
      <ImportChanges changes={changes} />
      {changes.length > 0 && (
        <Details>
          <Details.Summary>Whole log as text</Details.Summary>
          <Details.Content>
            <Textarea
              readOnly
              aria-label='Whole log as text'
              className='import-log-text'
              value={changes.map(formatImportChange).join('\n')}
            />
          </Details.Content>
        </Details>
      )}
      {logs.map((notification, index) => (
        <Details key={index}>
          <Details.Summary>{notification.text}</Details.Summary>
          <Details.Content>
            <ul className='notification-details'>
              {notification.details?.map((line, lineIndex) => (
                <li key={lineIndex}>{line}</li>
              ))}
            </ul>
          </Details.Content>
        </Details>
      ))}
    </div>
  );
}

function ImportChanges({
  changes,
}: {
  changes: ImportChange[];
}): React.JSX.Element {
  if (changes.length === 0) {
    return <Paragraph>Nothing was changed.</Paragraph>;
  }
  const counts = countImportChanges(changes);
  const groups = groupImportChanges(changes);
  // Columns only for what happened, e.g. no Renamed column when nothing was renamed.
  const actions = ACTIONS.filter((action) =>
    [...counts.values()].some((forKind) => forKind[action] > 0),
  );
  const deleted = changes.filter((c) => c.action === 'deleted').length;

  return (
    <>
      <section className='import-overview' aria-labelledby='import-total'>
        <Heading level={3} data-size='xs' id='import-total'>
          {number(changes.length)} {changes.length === 1 ? 'change' : 'changes'}
        </Heading>
        <Table data-size='sm' className='import-counts'>
          <Table.Head>
            <Table.Row>
              <Table.HeaderCell>
                <span className='ds-sr-only'>What</span>
              </Table.HeaderCell>
              {actions.map((action) => (
                <Table.HeaderCell key={action}>
                  {ACTION_NAMES[action]}
                </Table.HeaderCell>
              ))}
            </Table.Row>
          </Table.Head>
          <Table.Body>
            {[...counts.entries()].map(([kind, forKind]) => (
              <Table.Row key={kind}>
                <Table.HeaderCell scope='row'>
                  {capitalize(kindName(kind, 2))}
                </Table.HeaderCell>
                {actions.map((action) => (
                  <Table.Cell
                    key={action}
                    data-zero={forKind[action] === 0 || undefined}
                  >
                    {number(forKind[action])}
                  </Table.Cell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
        {deleted > 0 && (
          <Paragraph data-size='sm' className='migration-muted'>
            Deleted ones were made by an earlier import and aren't in the config
            any more.
          </Paragraph>
        )}
      </section>

      <Heading level={3} data-size='2xs' className='migration-muted'>
        Changes by collection
      </Heading>
      {groups.map((group) => (
        <ImportChangeGroupView
          key={group.id}
          group={group}
          // Groups with deletions or renames are open, so the changes to check are in view. A short log is all open.
          defaultOpen={
            groups.length <= 2 ||
            group.counts.deleted > 0 ||
            group.counts.renamed > 0
          }
        />
      ))}
    </>
  );
}

function ImportChangeGroupView({
  group,
  defaultOpen,
}: {
  group: ImportChangeGroup;
  defaultOpen: boolean;
}): React.JSX.Element {
  return (
    <Details defaultOpen={defaultOpen}>
      <Details.Summary>
        {group.title}
        <span className='migration-muted'> · {countsText(group.counts)}</span>
      </Details.Summary>
      <Details.Content className='import-group'>
        {group.sections.map(({ action, rows }) => (
          <section key={action}>
            <Heading
              level={4}
              data-size='2xs'
              className='migration-change-kind'
              data-action={action}
            >
              {ACTION_NAMES[action]}
            </Heading>
            <ul className='import-rows'>
              {rows.map((row, index) => (
                <li key={index}>
                  {/* Names at the top level have no path, so their label is left empty. */}
                  <span className='import-row-label'>{row.label}</span>
                  <span className='import-row-names'>
                    {row.names}
                    {row.note && (
                      <span className='import-row-note'> · {row.note}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </Details.Content>
    </Details>
  );
}

/** E.g. "180 created, 4 updated, 8 deleted". Deleted is written last, so it's easy to find. */
function countsText(counts: ActionCounts): string {
  return (['created', 'updated', 'renamed', 'deleted'] as const)
    .filter((action) => counts[action] > 0)
    .map((action) => `${number(counts[action])} ${action}`)
    .join(', ');
}

const number = (value: number): string => value.toLocaleString('en');
const capitalize = (text: string): string =>
  text[0].toUpperCase() + text.slice(1);
