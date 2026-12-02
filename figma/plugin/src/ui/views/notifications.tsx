import {
  Alert,
  Details,
  Heading,
  Paragraph,
  Table,
  Textarea,
} from '@digdir/designsystemet-react';
import { useState } from 'react';
import type {
  ImportChange,
  ImportValue,
  ImportValueChange,
  Notification,
} from '../../types';
import {
  ACTIONS,
  type ActionCounts,
  countImportChanges,
  formatImportChange,
  groupImportChanges,
  type ImportAction,
  type ImportChangeGroup,
  type ImportChangeRow,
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
  failed = false,
}: {
  notifications: Notification[];
  changes: ImportChange[];
  /** Whether the import stopped with an error, so the log may not have everything it changed. */
  failed?: boolean;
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
          <span className='alert-title'>{notification.text}</span>
          {notification.details && notification.details.length > 0 && (
            <ul className='notification-details'>
              {notification.details.map((line, lineIndex) => (
                <li key={lineIndex}>{line}</li>
              ))}
            </ul>
          )}
        </Alert>
      ))}
      <ImportChanges changes={changes} failed={failed} />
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
  failed,
}: {
  changes: ImportChange[];
  failed: boolean;
}): React.JSX.Element {
  // Updated variables are only logged once all values are written, so a failed import can have changed
  // values that aren't in the log.
  if (changes.length === 0) {
    return (
      <Paragraph>
        {failed
          ? 'Nothing was logged before the import stopped, but some values may have changed already.'
          : 'Nothing was changed.'}
      </Paragraph>
    );
  }
  const counts = countImportChanges(changes);
  const groups = groupImportChanges(changes);
  // Columns only for what happened, e.g. no Renamed column when nothing was renamed.
  const actions = ACTIONS.filter((action) =>
    [...counts.values()].some((forKind) => forKind[action] > 0),
  );
  // A variable whose type changed is deleted and created again, so it's still in the config.
  const deleted = changes.filter((c) => c.action === 'deleted');
  const removed = deleted.filter((c) => !c.reason).length;
  const replaced = deleted.length - removed;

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
        {removed > 0 && (
          <Paragraph data-size='sm' className='migration-muted'>
            {replaced > 0
              ? 'Most deleted ones were made by an earlier import and aren’t in the config any more.'
              : 'Deleted ones were made by an earlier import and aren’t in the config any more.'}
          </Paragraph>
        )}
        {replaced > 0 && (
          <Paragraph data-size='sm' className='migration-muted'>
            {replaced === 1
              ? 'A variable whose type changed was deleted and created again.'
              : `${number(replaced)} variables whose type changed were deleted and created again.`}
          </Paragraph>
        )}
        {failed && (
          <Paragraph data-size='sm' className='migration-muted'>
            The import stopped before it finished, so this may not list
            everything it changed.
          </Paragraph>
        )}
      </section>

      <Heading level={3} data-size='2xs' className='group-list-heading'>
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
  // A first import logs thousands of variables with their values, so a group's rows are only rendered once it's
  // opened. They're kept when it's closed again.
  const [opened, setOpened] = useState(defaultOpen);
  return (
    <Details
      defaultOpen={defaultOpen}
      onToggle={(event) => {
        if ((event.currentTarget as HTMLDetailsElement | null)?.open) {
          setOpened(true);
        }
      }}
    >
      <Details.Summary>
        {group.title}
        <span className='migration-muted'> · {countsText(group.counts)}</span>
      </Details.Summary>
      <Details.Content className='import-group'>
        {opened &&
          group.sections.map(({ action, rows }) => (
            <section key={action}>
              <Heading
                level={4}
                data-size='2xs'
                className='import-action'
                data-action={action}
              >
                {ACTION_NAMES[action]}
              </Heading>
              <ul className='import-rows'>
                {rows.map((row, index) => (
                  <li key={index}>
                    <span className='import-row-label'>{row.label}</span>
                    {row.items ? (
                      <ImportValues items={row.items} action={action} />
                    ) : (
                      <span className='import-row-names'>
                        {row.names}
                        {row.note && (
                          <span className='import-row-note'> · {row.note}</span>
                        )}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </Details.Content>
    </Details>
  );
}

/** Each name in a row with its values: from → to when updated, and the values it got when created. */
function ImportValues({
  items,
  action,
}: {
  items: NonNullable<ImportChangeRow['items']>;
  action: ImportAction;
}): React.JSX.Element {
  return (
    <ul className='import-values'>
      {items.map((item) => (
        <li key={item.name}>
          <span className='import-value-name'>{item.name}</span>
          <ul>
            {item.values.map((value) => (
              <li key={value.field}>
                <span className='import-value-field'>{fieldName(value)}</span>
                <span className='import-value-change'>
                  {action === 'updated' && (
                    <>
                      <Value value={value.from} />
                      <span aria-hidden='true'>→</span>
                      <span className='ds-sr-only'>to</span>
                    </>
                  )}
                  <Value value={value.to} />
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/** A value, with a swatch for a color. An alias looks like a variable, as in Figma. */
function Value({ value }: { value?: ImportValue }): React.JSX.Element {
  if (!value) {
    return <span className='import-value import-value-none'>none</span>;
  }
  return (
    <span className='import-value' data-alias={value.alias || undefined}>
      {value.color && (
        <span
          className='import-swatch'
          aria-hidden='true'
          style={{ '--swatch': value.color } as React.CSSProperties}
        />
      )}
      {value.text}
    </span>
  );
}

/** The mode for a variable's value, e.g. "Light" for "value in Light", as the field is in a collection. */
const fieldName = ({ field }: ImportValueChange): string =>
  field.startsWith('value in ')
    ? field.slice('value in '.length)
    : capitalize(field);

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
