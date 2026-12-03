import { Card, Link, Paragraph } from '@digdir/designsystemet-react';
import { FileIcon } from '@navikt/aksel-icons';

export const DownloadLinks = () => {
  return (
    <Card data-color='info' variant='tinted'>
      <Paragraph>Last ned svarene dine og kvitteringen for søknaden</Paragraph>
      <div style={{ display: 'grid', gap: 'var(--ds-size-3)' }}>
        <Link href='/filer/dine-svar.pdf' download='dine-svar.pdf'>
          <FileIcon aria-hidden height='1.5rem' width='1.5rem' />
          <span>Dine svar (PDF, 2.1 MB)</span>
        </Link>
        <Link href='/filer/kvittering.pdf' download='kvittering.pdf'>
          <FileIcon aria-hidden height='1.5rem' width='1.5rem' />
          <span>Kvittering (PDF, 2.1 MB)</span>
        </Link>
      </div>
    </Card>
  );
};
