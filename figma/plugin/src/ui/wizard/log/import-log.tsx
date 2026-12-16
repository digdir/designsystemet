import {
  Alert,
  Button,
  Details,
  Heading,
  Paragraph,
  Table,
} from '@digdir/designsystemet-react';
import { useEffect, useState } from 'react';
import type { ImportChange, Notification } from '../../../types';
import shared from '../../components/shared.module.css';
import {
  ChangeLine,
  ChangeLines,
  Value,
  ValueChange,
} from '../../components/value/value';
import { copyText } from '../../lib/clipboard';
import {
  ACTIONS,
  type ActionCounts,
  type CreatedNames,
  countImportChanges,
  groupImportChanges,
  type ImportAction,
  type ImportChangeGroup,
  type ImportChangeRow,
  kindName,
} from './import-changes';
import classes from './import-log.module.css';

const ACTION_NAMES: Record<ImportAction, string> = {
  deleted: 'Deleted',
  renamed: 'Renamed',
  moved: 'Moved',
  updated: 'Updated',
  created: 'Created',
};

// Errors and warnings first, then what the import changed, by collection and style type, then the timings.
// CopyLogButton in the footer copies it as Markdown, with the migrations and without the timings.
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
    <div className={classes.view}>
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
          <span className={shared.alertTitle}>{notification.text}</span>
          {notification.details && notification.details.length > 0 && (
            <ul className={shared.detailList}>
              {notification.details.map((line, lineIndex) => (
                <li key={lineIndex}>{line}</li>
              ))}
            </ul>
          )}
        </Alert>
      ))}
      <ImportChanges changes={changes} failed={failed} />
      {logs.length > 0 && (
        <div className={shared.detailsStack}>
          {logs.map((notification, index) => (
            <Details key={index}>
              <Details.Summary>{notification.text}</Details.Summary>
              <Details.Content>
                <ul className={shared.detailList}>
                  {notification.details?.map((line, lineIndex) => (
                    <li key={lineIndex}>{line}</li>
                  ))}
                </ul>
              </Details.Content>
            </Details>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Copies the log, as Markdown for an issue; see `formatLog`. Says "Copied" for a moment, or "Could not copy" until
 * clicked again.
 */
export function CopyLogButton({
  log,
}: {
  /** Made when clicked, as a long log takes a moment. */
  log: () => string;
}): React.JSX.Element {
  // Null before copying, then whether it was copied.
  const [copied, setCopied] = useState<boolean | null>(null);
  // While copying, the button shows a spinner and ignores clicks.
  const [copying, setCopying] = useState(false);
  const copy = async () => {
    if (copying) return;
    setCopying(true);
    try {
      setCopied(await copyText(log()));
    } catch (error) {
      // E.g. the log couldn't be made. Says so, instead of doing nothing.
      console.error('Could not copy the log', error);
      setCopied(false);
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
      <section
        className={`${shared.overview} ${classes.overview}`}
        aria-labelledby='import-total'
      >
        <Heading level={3} data-size='xs' id='import-total'>
          {number(changes.length)} {changes.length === 1 ? 'change' : 'changes'}
        </Heading>
        <Table data-size='sm' className={classes.counts}>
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

      <Heading level={3} data-size='2xs' className={shared.groupListHeading}>
        Changes by collection
      </Heading>
      <div className={shared.detailsStack}>
        {groups.map((group) => (
          <ImportChangeGroupView key={group.id} group={group} />
        ))}
      </div>
    </>
  );
}

/** A collection's changes, closed at first. */
function ImportChangeGroupView({
  group,
}: {
  group: ImportChangeGroup;
}): React.JSX.Element {
  // A first import logs thousands of variables, so rows render only once the group is opened, and stay after.
  const [opened, setOpened] = useState(false);
  return (
    <Details
      onToggle={(event) => {
        if ((event.currentTarget as HTMLDetailsElement | null)?.open) {
          setOpened(true);
        }
      }}
    >
      <Details.Summary>
        {group.title}
        <span className={shared.subtle}>
          {' '}
          · {countsText(group.counts, group.created)}
        </span>
      </Details.Summary>
      <Details.Content className={classes.group}>
        {opened &&
          group.sections.map(({ action, rows }) => (
            <section key={action}>
              <Heading
                level={4}
                data-size='2xs'
                className={classes.action}
                data-action={action}
              >
                {ACTION_NAMES[action]}
              </Heading>
              <ul
                className={classes.rows}
                data-paths={rows.some((row) => row.label) || undefined}
              >
                {rows.map((row, index) => (
                  <li key={index}>
                    {row.label && (
                      <span className={classes.rowLabel}>{row.label}</span>
                    )}
                    {row.items ? (
                      <ImportValues items={row.items} action={action} />
                    ) : (
                      <ImportNames names={row.names} action={action} />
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

/**
 * The names in a row, a line each. Created ones get a plus and deleted ones a minus, struck through, as the values
 * do; the section's heading says which, so screen readers aren't told again.
 */
function ImportNames({
  names,
  action,
}: {
  names: string[];
  action: ImportAction;
}): React.JSX.Element {
  const change =
    action === 'created'
      ? 'after'
      : action === 'deleted'
        ? 'before'
        : undefined;
  return (
    <ChangeLines>
      {names.map((name, index) => (
        <ChangeLine key={index} change={change}>
          {name}
        </ChangeLine>
      ))}
    </ChangeLines>
  );
}

/**
 * Each name in a row, then its values, a line per mode or field: the old value and the new one when updated, the
 * value it got when created.
 */
function ImportValues({
  items,
  action,
}: {
  items: NonNullable<ImportChangeRow['items']>;
  action: ImportAction;
}): React.JSX.Element {
  return (
    <ul className={classes.values}>
      {items.map((item) => (
        <li key={item.name}>
          <span className={classes.valueName}>{item.name}</span>
          <ul className={classes.valueFields}>
            {item.values.map((value) => (
              <li key={value.field}>
                <span className={classes.valueField}>{value.field}</span>
                <span className={classes.valueChange}>
                  {action === 'updated' ? (
                    <ValueChange from={value.from} to={value.to} />
                  ) : action === 'created' ? (
                    <ChangeLines>
                      <ChangeLine change='after'>
                        <Value value={value.to} />
                      </ChangeLine>
                    </ChangeLines>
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

/** E.g. "8 created (surface-muted), 2 updated", or "26 created in color/brand4". */
function countsText(counts: ActionCounts, created?: CreatedNames): string {
  return ACTIONS.filter((action) => counts[action] > 0)
    .map((action) => {
      const count = `${number(counts[action])} ${action}`;
      if (action !== 'created' || !created) return count;
      return 'names' in created
        ? `${count} (${created.names.join(', ')})`
        : `${count} in ${created.paths.join(', ')}`;
    })
    .join(', ');
}

const number = (value: number): string => value.toLocaleString('en');
const capitalize = (text: string): string =>
  text[0].toUpperCase() + text.slice(1);
