import { Heading, Paragraph } from '@digdir/designsystemet-react';
import { PaletteIcon, RocketIcon } from '@navikt/aksel-icons';
import { useId } from 'react';
import classes from './part.module.css';

/** The parts of the work, as on the start view: the same name and icon, so each part is easy to find. */
const PARTS = {
  import: { title: 'Import', icon: <PaletteIcon /> },
  update: { title: 'Migrations', icon: <RocketIcon /> },
} as const;

/**
 * One part of the work in the preview and the log: the import, or the migrations. A line above, and a heading with
 * the part's icon, set the parts apart, as each can be long. The import's total is under its heading; each migration
 * has its own on its card.
 */
export function WizardPart({
  kind,
  summary,
  children,
}: {
  kind: keyof typeof PARTS;
  summary?: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const headingId = useId();
  const { title, icon } = PARTS[kind];
  return (
    <section className={classes.part} aria-labelledby={headingId}>
      <div className={classes.header}>
        <span aria-hidden className={classes.icon} data-color='accent'>
          {icon}
        </span>
        <div className={classes.title}>
          <Heading id={headingId} level={3} data-size='xs'>
            {title}
          </Heading>
          {summary && (
            <Paragraph data-size='sm' className={classes.summary}>
              {summary}
            </Paragraph>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}
