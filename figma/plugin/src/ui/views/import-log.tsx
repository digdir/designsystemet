import {
  Alert,
  Button,
  Details,
  Heading,
  Paragraph,
  Table,
} from '@digdir/designsystemet-react';
import { useEffect, useState } from 'react';
import type { ImportChange, Notification } from '../../types';
import { copyText } from '../clipboard';
import {
  ACTIONS,
  type ActionCounts,
  countImportChanges,
  formatImportLog,
  groupImportChanges,
  type ImportAction,
  type ImportChangeGroup,
  type ImportChangeRow,
  kindName,
} from '../import-changes';
import { Value, ValueChange } from '../value';

const ACTION_NAMES: Record<ImportAction, string> = {
  deleted: 'Deleted',
  renamed: 'Renamed',
  moved: 'Moved',
  updated: 'Updated',
  created: 'Created',
};

// Errors and warnings first, then what the import changed, by collection and style type, then the timings.
// CopyLogButton in the footer copies it as text, without the timings.
export function ImportLogView({
  notifications,
  changes,
  failed = false,
  title = 'Import log',
}: {
  notifications: Notification[];
  changes: ImportChange[];
  /** Whether the import stopped with an error, so the log may not have everything it changed. */
  failed?: boolean;
  /** Null when the view is under a heading of its own, e.g. a part of the wizard's preview. */
  title?: string | null;
}): React.JSX.Element {
  const alerts = notifications.filter((n) => n.kind !== 'info');
  const logs = notifications.filter((n) => n.kind === 'info');

  return (
    <div className='import-log-view'>
      {title && (
        <Heading level={2} data-size='sm'>
          {title}
        </Heading>
      )}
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
            <ul className='detail-list'>
              {notification.details.map((line, lineIndex) => (
                <li key={lineIndex}>{line}</li>
              ))}
            </ul>
          )}
        </Alert>
      ))}
      <ImportChanges changes={changes} failed={failed} />
      {logs.map((notification, index) => (
        <Details key={index}>
          <Details.Summary>{notification.text}</Details.Summary>
          <Details.Content>
            <ul className='detail-list'>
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

/**
 * Copies the log as text, e.g. for a bug report. Says "Copied" for a moment, or "Could not copy" until clicked
 * again.
 */
export function CopyLogButton({
  notifications,
  changes,
}: {
  notifications: Notification[];
  changes: ImportChange[];
}): React.JSX.Element {
  // Null before copying, then whether it was copied.
  const [copied, setCopied] = useState<boolean | null>(null);
  // While copying, the button shows a spinner and ignores clicks.
  const [copying, setCopying] = useState(false);
  const copy = async () => {
    if (copying) return;
    setCopying(true);
    try {
      setCopied(await copyText(formatImportLog(notifications, changes)));
    } finally {
      setCopying(false);
    }
  };
  useEffect(() => {
    if (copied !== true) return;
    const timeout = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  return (
    <Button
      variant='secondary'
      data-color='accent'
      data-size='sm'
      aria-busy={copying || undefined}
      onClick={copy}
    >
      {copied === true
        ? 'Copied'
        : copied === false
          ? 'Could not copy'
          : 'Copy log'}
    </Button>
  );
}

function ImportChanges({
  changes,
  failed,
}: {
  changes: ImportChange[];
  failed: boolean;
}): React.JSX.Element {
  // Hidden variables aren't logged, so a failed import can have changed some without logging anything.
  if (changes.length === 0) {
    return (
      <Paragraph>
        {failed
          ? 'Nothing was logged before the import stopped, but some variables may have changed.'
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
  const deleted = changes.some((c) => c.action === 'deleted');
  const variables = changes.some((c) => c.kind === 'variable');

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
                  <Table.Cell key={action}>
                    {number(forKind[action])}
                  </Table.Cell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
        {variables && (
          <Paragraph data-size='sm'>
            Variables are shown with the value they end up with in each mode.
            Colors are listed under Color, by color, and not again under
            Semantic. Variables hidden from Figma’s pickers, which only connect
            the modes, aren’t listed.
          </Paragraph>
        )}
        {deleted && (
          <Paragraph data-size='sm'>
            Deleted ones were made by an earlier import and aren’t in the config
            any more.
          </Paragraph>
        )}
        {failed && (
          <Paragraph data-size='sm'>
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
          // Groups with deletions or renames open, as those are the changes to check. A short log opens all.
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
  // A first import logs thousands of variables, so rows render only once the group is opened, and stay after.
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
        <span className='text-subtle'> · {countsText(group.counts)}</span>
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
              <ul
                className='import-rows'
                data-paths={rows.some((row) => row.label) || undefined}
              >
                {rows.map((row, index) => (
                  <li key={index}>
                    {row.label && (
                      <span className='import-row-label'>{row.label}</span>
                    )}
                    {row.items ? (
                      <ImportValues items={row.items} action={action} />
                    ) : (
                      <span className='import-row-names'>{row.names}</span>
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

/** Each name in a row with its values: from → to when updated, the values it got when created. */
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
                <span className='import-value-field'>{value.field}</span>
                <span className='import-value-change'>
                  {action === 'updated' ? (
                    <ValueChange from={value.from} to={value.to} />
                  ) : (
                    <Value value={value.to} />
                  )}
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/** E.g. "180 created, 4 updated, 8 deleted", in the order of ACTIONS, like the group's sections. */
function countsText(counts: ActionCounts): string {
  return ACTIONS.filter((action) => counts[action] > 0)
    .map((action) => `${number(counts[action])} ${action}`)
    .join(', ');
}

const number = (value: number): string => value.toLocaleString('en');
const capitalize = (text: string): string =>
  text[0].toUpperCase() + text.slice(1);
