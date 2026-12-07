import { Card, Heading, Paragraph } from '@digdir/designsystemet-react';
import { ClockDashedIcon } from '@navikt/aksel-icons';
import { useId } from 'react';
import type { LastImport } from '../../types';
import { formatDate } from '../wizard-steps';

/**
 * The config the plugin kept in the file from its last import, as a card, so it's clear what the wizard works
 * from when it wasn't uploaded: its themes, when it was imported, and what it's used for here.
 */
export function KeptConfigCard({
  lastImport,
  children,
}: {
  lastImport: LastImport;
  /** What the config is used for on this step, e.g. that the check compares the theme with it. */
  children: React.ReactNode;
}): React.JSX.Element {
  const headingId = useId();
  return (
    <Card asChild variant='tinted' data-color='neutral' className='kept-config'>
      <section aria-labelledby={headingId}>
        <span aria-hidden className='kept-config-icon'>
          <ClockDashedIcon />
        </span>
        <div className='kept-config-text'>
          <Heading id={headingId} level={3} data-size='2xs'>
            Config from your last import
          </Heading>
          <Paragraph data-size='sm'>
            {themesText(lastImport.themes)} · Imported{' '}
            {formatDate(lastImport.importedAt, true)}
          </Paragraph>
          <Paragraph data-size='sm' className='kept-config-use'>
            {children}
          </Paragraph>
        </div>
      </section>
    </Card>
  );
}

/** E.g. `Theme “digdir”`, or `Themes “digdir” and “altinn”`. */
export function themesText(themes: string[]): string {
  const quoted = themes.map((theme) => `“${theme}”`);
  if (quoted.length === 0) return 'No themes';
  if (quoted.length === 1) return `Theme ${quoted[0]}`;
  return `Themes ${quoted.slice(0, -1).join(', ')} and ${quoted.at(-1)}`;
}
