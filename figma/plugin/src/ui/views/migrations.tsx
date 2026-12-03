import {
  Alert,
  Button,
  Card,
  Checkbox,
  Details,
  Fieldset,
  Heading,
  List,
  Paragraph,
  Spinner,
} from '@digdir/designsystemet-react';
import { CheckmarkCircleFillIcon } from '@navikt/aksel-icons';
import { useLayoutEffect, useRef } from 'react';
import type {
  MigrationChangeSummary,
  MigrationInfo,
  MigrationPage,
  MigrationSummary,
} from '../../types';
import { ValueChange } from '../value';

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
  // The result is shown in the same scrolling view as the preview, so it would open where the preview was
  // scrolled to. It starts at the top instead, where it says what was done.
  const viewRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (status === 'done') viewRef.current?.scrollTo({ top: 0 });
  }, [status]);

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
    return (
      <div className='migrations-view' ref={viewRef}>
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
                <ul className='detail-list'>
                  <li>Open the pages below, and check the components.</li>
                  <li>
                    Set a Color mode on an instance of one of them. It now
                    follows that color.
                  </li>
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
            <Paragraph data-size='sm' className='text-subtle'>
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
        <NotFound warnings={notFound(summaries)} />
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
    <div className='migrations-view migrations-choose'>
      {/* Short, as How it works on the start view has the details. */}
      <div className='migrations-intro'>
        <Paragraph>
          Bring the components in your copy of the UI kit up to date with a new
          release.
        </Paragraph>
        <List.Unordered data-size='sm'>
          <List.Item>Import your new config first.</List.Item>
          <List.Item>
            You see what changes before anything is applied.
          </List.Item>
          <List.Item>
            Only the UI kit’s own components change. Your own components, and
            colors you changed on instances, are kept.
          </List.Item>
        </List.Unordered>
      </div>
      {error && <Alert data-color='danger'>{error}</Alert>}
      <Heading level={2} data-size='xs'>
        Choose an update
      </Heading>
      {available.map((migration) => (
        <Card key={migration.id} asChild className='migration-card'>
          <button type='button' onClick={() => onChoose(migration.id)}>
            <Heading level={3} data-size='xs'>
              {migration.title}
            </Heading>
            <Paragraph data-size='sm'>{migration.description}</Paragraph>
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

/** A name in quotes, e.g. a page's: “Icons”. */
const quoted = (name: string): string => `“${name}”`;

/** What the migrations didn't find, e.g. a page or a variable, without duplicates. */
function notFound(summaries: MigrationSummary[]): string[] {
  return [
    ...new Set(
      summaries.flatMap(({ warnings, error }) => (error ? [] : warnings)),
    ),
  ];
}

// After the pages, just above "Did you rename a UI kit page?", which is how to include a renamed page.
function NotFound({
  warnings,
}: {
  warnings: string[];
}): React.JSX.Element | null {
  if (warnings.length === 0) return null;
  return (
    <Alert data-color='info' className='migration-not-found'>
      <span className='alert-title'>
        {warnings.length === 1
          ? 'Not found:'
          : `Not found (${warnings.length}):`}
      </span>
      <ul className='detail-list'>
        {warnings.map((warning) => (
          <li key={warning}>{warning}</li>
        ))}
      </ul>
    </Alert>
  );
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
            {missing.length === 1
              ? `There’s no ${listOf(missing.map(quoted))} page in this file. If you renamed it, choose it below and click Update preview.`
              : `There are no ${listOf(missing.map(quoted))} pages in this file. If you renamed one of them, choose it below and click Update preview.`}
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

function MigrationSummaryView({
  summary,
  done,
}: {
  summary: MigrationSummary;
  done: boolean;
}): React.JSX.Element {
  const { title, description, pages, total, error } = summary;
  const components = pages.reduce((n, page) => n + page.components.length, 0);

  return (
    <section className='migration-summary'>
      <div className='migration-overview'>
        <Heading level={3} data-size='xs'>
          {title}
        </Heading>
        {!done && (
          <Paragraph data-size='sm' className='text-subtle'>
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
          <Paragraph className='migration-total'>
            {done ? 'Made' : 'Will make'} {plural(total, 'change')} to{' '}
            {plural(components, 'component')} on {plural(pages.length, 'page')}
          </Paragraph>
        )}
      </div>
      {pages.length > 0 && (
        <>
          <Heading level={4} data-size='2xs' className='group-list-heading'>
            Changes by page
          </Heading>
          <Paragraph data-size='sm' className='text-subtle'>
            Colors are shown in Light mode, and in your first color where the
            component uses its own color.
          </Paragraph>
        </>
      )}
      {pages.map((page) => (
        <Details key={page.name}>
          <Details.Summary>
            {page.name}{' '}
            <span className='text-subtle'>
              {plural(page.components.length, 'component')}
            </span>
          </Details.Summary>
          <Details.Content className='migration-page'>
            {page.components.map((component) => (
              <section key={component.name} className='migration-component'>
                <Heading level={5} data-size='2xs'>
                  {component.name}
                </Heading>
                <ChangeList changes={component.changes} />
              </section>
            ))}
          </Details.Content>
        </Details>
      ))}
    </section>
  );
}

/** A component's changes, one row each, in columns that line up: what changed, from and to, and how many layers. */
function ChangeList({
  changes,
}: {
  changes: MigrationChangeSummary[];
}): React.JSX.Element {
  return (
    <ul className='migration-changes'>
      {changes.map((change, index) => (
        <li key={index}>
          <span className='migration-change-what'>{change.what}</span>
          <span className='migration-change-values'>
            <ValueChange
              from={{ text: change.from, color: change.fromColor }}
              to={{ text: change.to, color: change.toColor }}
            />
          </span>
          <span className='migration-change-count'>
            {plural(change.count, 'layer')}
          </span>
        </li>
      ))}
    </ul>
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
