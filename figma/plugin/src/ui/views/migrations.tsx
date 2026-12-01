import {
  Alert,
  Button,
  Card,
  Checkbox,
  Details,
  Fieldset,
  Heading,
  Paragraph,
  Spinner,
} from '@digdir/designsystemet-react';
import { CheckmarkCircleFillIcon } from '@navikt/aksel-icons';
import type {
  MigrationChangeSummary,
  MigrationInfo,
  MigrationPage,
  MigrationSummary,
} from '../../types';

export type MigrationsState = {
  /** The migrations, oldest first, or null until the plugin has listed them. */
  available: MigrationInfo[] | null;
  /** The IDs of the migrations being previewed or applied. */
  selected: string[];
  /** The IDs of the pages the user chose to include in the preview, and so in what is applied. */
  pageIds: string[];
  /**
   * The IDs of the pages ticked in the preview. They are only included once the preview is updated, so until
   * they match `pageIds`, the changes can't be applied.
   */
  ticked: string[];
  /**
   * select: choosing migrations. previewing: finding what they would change. preview: showing it, before
   * applying. running: applying them. done: showing what they changed.
   */
  status: 'select' | 'previewing' | 'preview' | 'running' | 'done';
  summaries: MigrationSummary[];
  /** The name of the version saved to the version history before the last run, if one was. */
  savedVersion?: string;
  /** Why the last preview or run failed. */
  error?: string;
};

/** Whether pages were ticked or unticked since the preview, so it doesn't show what would be applied. */
export const pagesChanged = ({ ticked, pageIds }: MigrationsState): boolean =>
  ticked.length !== pageIds.length ||
  ticked.some((id) => !pageIds.includes(id));

// Updates the layers in a copy of the UI kit when a release changes the variables its components use.
// The user clicks an update to see what it would change, and then applies it.
export function MigrationsView({
  state,
  onChoose,
  onTick,
  onChoosePages,
}: {
  state: MigrationsState;
  /** Previews a migration. */
  onChoose: (id: string) => void;
  /** Ticks or unticks pages, without updating the preview. */
  onTick: (pageIds: string[]) => void;
  /** Previews the migration again, with these pages included. */
  onChoosePages: (pageIds: string[]) => void;
}): React.JSX.Element {
  const { available, status, summaries, savedVersion, error } = state;

  if (!available || status === 'previewing' || status === 'running') {
    return (
      <div className='status-view' role='status'>
        <Spinner data-color='accent' aria-hidden data-size='lg' />
        <Heading level={2} data-size='sm'>
          {status === 'running'
            ? 'Updating components'
            : status === 'previewing'
              ? 'Finding what will change'
              : 'Loading updates'}
        </Heading>
        {status !== 'select' && (
          <Paragraph>This can take a little while in a large file.</Paragraph>
        )}
      </div>
    );
  }

  if (status === 'preview' || status === 'done') {
    const done = status === 'done';
    const changed = summaries.some((s) => !s.error && s.total > 0);
    const sameLook = summaries.some((s) => countChanges(s).sameLook > 0);
    return (
      <div className='migrations-view'>
        {done ? (
          <>
            <Alert data-color={changed ? 'success' : 'info'}>
              <Heading level={2} data-size='xs'>
                {changed ? 'Done' : 'Nothing was changed'}
              </Heading>
              <Paragraph>
                {changed
                  ? `You can undo all of it at once with Undo in Figma.${
                      savedVersion
                        ? ` The file as it was before is saved in its version history, as "${savedVersion}".`
                        : ''
                    }`
                  : 'The components were already up to date.'}
              </Paragraph>
            </Alert>
            {changed && (
              <section className='migration-summary'>
                <Heading level={3} data-size='xs'>
                  What to check
                </Heading>
                <ul className='notification-details'>
                  <li>
                    Open the pages below, and check the components that look
                    different.
                  </li>
                  {sameLook && (
                    <li>
                      Set a Color mode on an instance of one of them. It now
                      follows that color.
                    </li>
                  )}
                  <li>
                    If this file is a library, publish it, so the files that use
                    it get the changes.
                  </li>
                </ul>
              </section>
            )}
          </>
        ) : (
          <>
            <Heading level={2} data-size='sm'>
              What will change
            </Heading>
            <Paragraph data-size='sm' className='migration-muted'>
              Nothing has changed yet. Afterwards, Undo in Figma takes back the
              whole update.
            </Paragraph>
          </>
        )}
        {summaries.map((summary) => (
          <MigrationSummaryView
            key={summary.id}
            summary={summary}
            done={done}
          />
        ))}
        {!done && (
          <OtherPages
            pages={otherPages(summaries)}
            missing={missingPages(summaries)}
            state={state}
            onTick={onTick}
            onChoosePages={onChoosePages}
          />
        )}
      </div>
    );
  }

  return (
    <div className='migrations-view'>
      <Paragraph>
        Updates change the components in your copy of the UI kit to match a new
        release. Import your new config first.
      </Paragraph>
      <Paragraph>
        Only the UI kit's own components are changed, including layers you added
        inside them. Your own components and layers are left as they are, unless
        you choose a page for the update yourself. Instances of the UI kit's
        components follow the change, unless you changed their colors yourself.
      </Paragraph>
      {error && <Alert data-color='danger'>{error}</Alert>}
      <Heading level={2} data-size='xs'>
        Choose an update
      </Heading>
      <Paragraph>You can see what changes before you apply it.</Paragraph>
      {available.map((migration) => (
        <Card key={migration.id} asChild>
          <button type='button' onClick={() => onChoose(migration.id)}>
            <Heading level={3} data-size='xs'>
              {migration.title}
            </Heading>
            <Paragraph>{migration.description}</Paragraph>
            <MigrationStatus appliedAt={migration.appliedAt} />
          </button>
        </Card>
      ))}
    </div>
  );
}

/** The pages the user can choose to include, from all previewed migrations, without duplicates. */
function otherPages(summaries: MigrationSummary[]): MigrationPage[] {
  const pages = new Map<string, MigrationPage>();
  for (const { otherPages = [], error } of summaries) {
    if (error) continue;
    for (const page of otherPages) pages.set(page.id, page);
  }
  return [...pages.values()];
}

/** The UI kit pages the previewed migrations didn't find, without duplicates. */
function missingPages(summaries: MigrationSummary[]): string[] {
  return [
    ...new Set(
      summaries.flatMap(({ missingPages = [], error }) =>
        error ? [] : missingPages,
      ),
    ),
  ];
}

// For UI kit pages the migration didn't find, e.g. renamed ones: the user ticks pages, and the preview runs
// again with every component on them included. Until it has, "Apply changes" is turned off, so ticked pages are
// never silently left out.
function OtherPages({
  pages,
  missing,
  state,
  onTick,
  onChoosePages,
}: {
  pages: MigrationPage[];
  /** The UI kit pages that weren't found. */
  missing: string[];
  state: MigrationsState;
  onTick: (pageIds: string[]) => void;
  onChoosePages: (pageIds: string[]) => void;
}): React.JSX.Element | null {
  if (pages.length === 0) return null;
  const { ticked } = state;
  const changed = pagesChanged(state);

  return (
    <Details defaultOpen={state.pageIds.length > 0}>
      <Details.Summary>Did you rename a UI kit page?</Details.Summary>
      <Details.Content className='migration-pages'>
        {missing.length > 0 && (
          <Paragraph>
            The update didn't find{' '}
            {missing.length === 1 ? 'the page' : 'these pages'}{' '}
            {listOf(missing)}.{' '}
            {missing.length === 1
              ? 'If you renamed it, choose it below and update the preview.'
              : 'If you renamed one, choose it below and update the preview.'}
          </Paragraph>
        )}
        <Paragraph>
          Every component on a page you choose is changed, also your own. A
          component the update doesn't know gets the general change, which may
          differ a little from the UI kit.
        </Paragraph>
        <Fieldset>
          <Fieldset.Legend data-size='sm'>
            Pages with components
          </Fieldset.Legend>
          {pages.map((page) => (
            <Checkbox
              key={page.id}
              data-size='sm'
              label={page.name}
              value={page.id}
              checked={ticked.includes(page.id)}
              onChange={(event) =>
                onTick(
                  event.target.checked
                    ? [...ticked, page.id]
                    : ticked.filter((id) => id !== page.id),
                )
              }
            />
          ))}
        </Fieldset>
        {changed && (
          <Paragraph data-size='sm' role='status'>
            Update the preview to see what changes on the pages you chose. Until
            then, "Apply changes" is turned off.
          </Paragraph>
        )}
        {/* Accent while it's the next step, as "Apply changes" waits for it */}
        <Button
          variant='secondary'
          data-color={changed ? 'accent' : undefined}
          data-size='sm'
          disabled={!changed}
          onClick={() => onChoosePages(ticked)}
        >
          Update preview
        </Button>
      </Details.Content>
    </Details>
  );
}

// Whether the migration has been applied to this file, and when: green with a checkmark once it has.
function MigrationStatus({
  appliedAt,
}: {
  appliedAt?: string;
}): React.JSX.Element {
  if (!appliedAt) {
    return (
      <Paragraph data-size='sm' className='migration-status'>
        Not applied to this file yet
      </Paragraph>
    );
  }
  return (
    <Paragraph
      data-size='sm'
      data-color='success'
      className='migration-status migration-status--applied'
    >
      <CheckmarkCircleFillIcon aria-hidden />
      Applied to this file on {new Date(appliedAt).toLocaleDateString()}
    </Paragraph>
  );
}

/** How many changes look different, and how many look the same or almost the same. */
function countChanges({ pages, error }: MigrationSummary): {
  looksDifferent: number;
  sameLook: number;
} {
  let looksDifferent = 0;
  let sameLook = 0;
  if (error) return { looksDifferent, sameLook };
  for (const page of pages) {
    for (const component of page.components) {
      for (const change of component.changes) {
        if (change.looksDifferent) looksDifferent += change.count;
        else sameLook += change.count;
      }
    }
  }
  return { looksDifferent, sameLook };
}

function MigrationSummaryView({
  summary,
  done,
}: {
  summary: MigrationSummary;
  done: boolean;
}): React.JSX.Element {
  const { title, description, pages, total, warnings, error } = summary;
  const components = pages.reduce((n, page) => n + page.components.length, 0);
  const { looksDifferent, sameLook } = countChanges(summary);
  const will = done ? '' : 'will ';

  return (
    <section className='migration-summary'>
      <div className='migration-overview'>
        <Heading level={3} data-size='xs'>
          {title}
        </Heading>
        {!done && (
          <Paragraph data-size='sm' className='migration-muted'>
            {description}
          </Paragraph>
        )}
        {error ? (
          <Alert data-color='danger'>{error}</Alert>
        ) : total === 0 ? (
          <Paragraph>
            {done ? 'Nothing was changed.' : 'Nothing to change.'} The
            components in this file are already up to date.
          </Paragraph>
        ) : (
          <>
            <Paragraph className='migration-total'>
              {done ? 'Made' : 'Will make'} {plural(total, 'change')} to{' '}
              {plural(components, 'component')} on{' '}
              {plural(pages.length, 'page')}
            </Paragraph>
            <ul className='migration-kinds'>
              {looksDifferent > 0 && (
                <li data-kind='different'>
                  <span>
                    <strong>{number(looksDifferent)}</strong> {will}look
                    different
                  </span>
                </li>
              )}
              {sameLook > 0 && (
                <li data-kind='same'>
                  <span>
                    <strong>{number(sameLook)}</strong> {will}look the same or
                    almost the same
                  </span>
                  <span className='migration-hint'>
                    They now use the component's own color instead of neutral,
                    so they follow the Color mode you set on an instance.
                  </span>
                </li>
              )}
            </ul>
          </>
        )}
      </div>
      {warnings.length > 0 && (
        <Alert data-color='warning'>
          {warnings.length === 1
            ? 'Not changed:'
            : `Not changed (${warnings.length}):`}
          <ul className='notification-details'>
            {warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </Alert>
      )}
      {pages.length > 0 && (
        <Heading level={4} data-size='2xs' className='migration-muted'>
          Changes by page
        </Heading>
      )}
      {pages.map((page) => (
        <Details key={page.name}>
          <Details.Summary>
            {page.name}{' '}
            <span className='migration-muted'>
              {plural(page.components.length, 'component')}
            </span>
          </Details.Summary>
          <Details.Content className='migration-page'>
            {page.components.map((component) => (
              <section key={component.name}>
                <Heading level={5} data-size='2xs'>
                  {component.name}
                </Heading>
                <ChangeList
                  label={done ? 'Looks different' : 'Will look different'}
                  changes={component.changes.filter((c) => c.looksDifferent)}
                />
                <ChangeList
                  label={
                    done
                      ? 'Looks the same or almost the same'
                      : 'Will look the same or almost the same'
                  }
                  changes={component.changes.filter((c) => !c.looksDifferent)}
                />
              </section>
            ))}
          </Details.Content>
        </Details>
      ))}
    </section>
  );
}

function ChangeList({
  label,
  changes,
}: {
  label: string;
  changes: MigrationChangeSummary[];
}): React.JSX.Element | null {
  if (changes.length === 0) return null;
  return (
    <>
      <Paragraph data-size='sm' className='migration-change-kind'>
        {label}
      </Paragraph>
      <ul className='notification-details'>
        {changes.map((change, index) => (
          <li key={index}>
            {change.what}: {change.from} → {change.to} (
            {plural(change.count, 'layer')})
          </li>
        ))}
      </ul>
    </>
  );
}

/** A count with thousands separators, e.g. `1,055`. */
const number = (count: number): string => count.toLocaleString('en');

const plural = (count: number, word: string): string =>
  `${number(count)} ${word}${count === 1 ? '' : 's'}`;

/** `A`, `A and B`, or `A, B and C`. */
const listOf = (items: string[]): string =>
  items.length < 2
    ? (items[0] ?? '')
    : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
