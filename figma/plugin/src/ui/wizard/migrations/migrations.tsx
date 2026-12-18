import {
  Alert,
  Details,
  Heading,
  Link,
  Paragraph,
} from '@digdir/designsystemet-react';
import type { MigrationChangeSummary, MigrationSummary } from '../../../types';
import shared from '../../components/shared.module.css';
import { ValueChange } from '../../components/value/value';
import { postToPlugin } from '../../lib/plugin-messages';
import classes from './migrations.module.css';
import { NOT_FOUND_INTRO, notFoundList, PAGE_SYMBOLS_NOTE } from './not-found';

/** What the migrations didn't find, under one reason, a line per page; see `notFoundList`. */
export function NotFound({
  summaries,
}: {
  summaries: MigrationSummary[];
}): React.JSX.Element | null {
  const { lines, pages } = notFoundList(summaries);
  if (lines.length === 0) return null;
  return (
    <Alert data-color='info' className={classes.notFound}>
      <span className={shared.alertTitle}>Not found</span>
      <Paragraph data-size='sm'>{NOT_FOUND_INTRO}</Paragraph>
      <ul className={classes.notFoundList}>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {pages && <Paragraph data-size='sm'>{PAGE_SYMBOLS_NOTE}</Paragraph>}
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
  const missing = notFoundList([summary]).count;

  return (
    <section className={classes.summary}>
      <div className={`${shared.overview} ${classes.overview}`}>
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
          <Paragraph className={classes.total}>
            {done ? 'Made' : 'Will make'} {plural(total, 'change')} to{' '}
            {plural(components, 'component')} on {plural(pages.length, 'page')}
            {missing > 0 && `, ${number(missing)} not found`}
          </Paragraph>
        )}
      </div>
      {pages.length > 0 && (
        <>
          <Heading
            level={5}
            data-size='2xs'
            className={shared.groupListHeading}
          >
            {done ? 'This changed' : 'This will change'}
          </Heading>
          <Paragraph data-size='sm'>
            {colorsCaption(summary.colorSchemes ?? [], done)}
          </Paragraph>
        </>
      )}
      {pages.length > 0 && (
        <div className={shared.detailsStack}>
          {pages.map((page) => (
            <Details key={page.name}>
              <Details.Summary>
                {page.name}{' '}
                <span className={shared.subtle}>
                  {plural(page.components.length, 'component')}
                </span>
              </Details.Summary>
              <Details.Content className={classes.page}>
                {page.components.map((component) => (
                  <section
                    // Two copies of a page have components with the same name.
                    key={component.id ?? component.name}
                    className={classes.component}
                  >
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

function ChangeList({
  changes,
}: {
  changes: MigrationChangeSummary[];
}): React.JSX.Element {
  return (
    <ul className={classes.changes}>
      {changes.map((change, index) => (
        <li key={index}>
          <div className={classes.changeHeader}>
            <span className={classes.changeWhat}>{change.what}</span>
            <span className={classes.changeCount}>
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
  const missing = notFoundList(summaries).count;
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
