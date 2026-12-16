import {
  Alert,
  Details,
  Heading,
  Link,
  Paragraph,
} from '@digdir/designsystemet-react';
import type { MigrationChangeSummary, MigrationSummary } from '../../types';
import { postToPlugin } from '../plugin-messages';
import { ValueChange } from '../value';

// How a UI kit update's changes are shown, in the wizard's preview and log.

/** What the migrations didn't find, e.g. a page or a variable, without duplicates. */
export function notFound(summaries: MigrationSummary[]): string[] {
  return [
    ...new Set(
      summaries.flatMap(({ warnings, error }) => (error ? [] : warnings)),
    ),
  ];
}

/** What the migrations didn't find, under their summaries. */
export function NotFound({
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

/**
 * Says which color scheme the swatches are in: the Color scheme collection's default mode, which needn't be Light.
 * A change to which variable a layer uses applies in every mode.
 */
export function colorsCaption(modes: string[], done: boolean): string {
  const [shown, ...others] = modes;
  if (!shown) return 'Colors are shown in each collection’s default mode.';
  if (others.length === 0) return `Colors are shown in ${shown} mode.`;
  const all =
    modes.length === 2
      ? `Both ${shown} and ${others[0]}`
      : `All of ${modes.slice(0, -1).join(', ')} and ${modes.at(-1)}`;
  return `Colors are shown in ${shown} mode. ${all} ${done ? 'were' : 'will be'} updated.`;
}

export function MigrationSummaryView({
  summary,
  done,
}: {
  summary: MigrationSummary;
  done: boolean;
}): React.JSX.Element {
  const { title, description, pages, total, error } = summary;
  const components = pages.reduce((n, page) => n + page.components.length, 0);
  // Listed under the components, in `NotFound`.
  const missing = notFound([summary]).length;

  return (
    <section className='migration-summary'>
      <div className='migration-overview'>
        <Heading level={4} data-size='xs'>
          {title}
        </Heading>
        {!done && <Paragraph data-size='sm'>{description}</Paragraph>}
        {error ? (
          <Alert data-color='danger'>{error}</Alert>
        ) : total === 0 ? (
          <Paragraph>
            {done ? 'Nothing was changed.' : 'Nothing to change.'}{' '}
            {missing > 0
              ? `The components found are already up to date. ${number(missing)} not found.`
              : 'The components in this file are already up to date.'}
          </Paragraph>
        ) : (
          <Paragraph className='migration-total'>
            {done ? 'Made' : 'Will make'} {plural(total, 'change')} to{' '}
            {plural(components, 'component')} on {plural(pages.length, 'page')}
            {missing > 0 && `, ${number(missing)} not found`}
          </Paragraph>
        )}
      </div>
      {pages.length > 0 && (
        <>
          <Heading level={5} data-size='2xs' className='group-list-heading'>
            {done ? 'This changed' : 'This will change'}
          </Heading>
          <Paragraph data-size='sm'>
            {colorsCaption(summary.colorSchemes ?? [], done)}
          </Paragraph>
        </>
      )}
      {pages.length > 0 && (
        <div className='details-stack'>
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
                    <Heading level={6} data-size='2xs'>
                      {/* Goes to the component in Figma: its page, selected and zoomed to */}
                      {component.id ? (
                        <Link asChild data-color='accent'>
                          <button
                            type='button'
                            title='Go to the component in Figma'
                            onClick={() =>
                              postToPlugin('show-node', { id: component.id })
                            }
                          >
                            {component.name}
                          </button>
                        </Link>
                      ) : (
                        component.name
                      )}
                    </Heading>
                    <ChangeList changes={component.changes} />
                  </section>
                ))}
              </Details.Content>
            </Details>
          ))}
        </div>
      )}
    </section>
  );
}

/** A component's changes: what changed and on how many layers, then the old value and the new one, a line each. */
function ChangeList({
  changes,
}: {
  changes: MigrationChangeSummary[];
}): React.JSX.Element {
  return (
    <ul className='migration-changes'>
      {changes.map((change, index) => (
        <li key={index}>
          <div className='migration-change-header'>
            <span className='migration-change-what'>{change.what}</span>
            <span className='migration-change-count'>
              {plural(change.count, 'layer')}
            </span>
          </div>
          <ValueChange
            from={{ text: change.from, color: change.fromColor }}
            to={{ text: change.to, color: change.toColor }}
          />
        </li>
      ))}
    </ul>
  );
}

/** A count with thousands separators, e.g. `1,055`. */
const number = (count: number): string => count.toLocaleString('en');

const plural = (count: number, word: string): string =>
  `${number(count)} ${word}${count === 1 ? '' : 's'}`;

/** What the applied migrations did, for the finished view's card, e.g. `1,045 changes to 55 components on 27 pages`. */
export function resultSummary(summaries: MigrationSummary[]): string {
  const done = summaries.filter((summary) => !summary.error);
  const total = done.reduce((n, summary) => n + summary.total, 0);
  const pages = done.flatMap((summary) => summary.pages);
  const components = pages.reduce((n, page) => n + page.components.length, 0);
  const missing = notFound(summaries).length;
  const failed = summaries.length - done.length;
  return [
    total === 0
      ? 'Nothing was changed'
      : `${plural(total, 'change')} to ${plural(components, 'component')} on ${plural(pages.length, 'page')}`,
    missing > 0 && `${number(missing)} not found`,
    failed > 0 && `${number(failed)} couldn’t run`,
  ]
    .filter(Boolean)
    .join(', ');
}
