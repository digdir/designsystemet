import { Heading, Paragraph } from '@digdir/designsystemet-react';
import { PaletteIcon, RocketIcon } from '@navikt/aksel-icons';
import { useId } from 'react';
import classes from './part.module.css';

/** The same name and icon as on the start view, so each part is easy to find. */
const PARTS = {
  import: { title: 'Import', icon: <PaletteIcon /> },
  update: { title: 'Migrations', icon: <RocketIcon /> },
} as const;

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
