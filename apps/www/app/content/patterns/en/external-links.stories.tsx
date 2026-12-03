import { Card, Link, Paragraph } from '@digdir/designsystemet-react';
import { FileIcon } from '@navikt/aksel-icons';

export const DownloadLinks = () => {
  return (
    <Card data-color='info' variant='tinted'>
      <Paragraph>
        Download your answers and receipt for the application
      </Paragraph>
      <div style={{ display: 'grid', gap: 'var(--ds-size-3)' }}>
        <Link href='/files/your-answers.pdf' download='your-answers.pdf'>
          <FileIcon aria-hidden height='1.5rem' width='1.5rem' />
          <span>Your answers (PDF, 2.1 MB)</span>
        </Link>
        <Link href='/files/receipt.pdf' download='receipt.pdf'>
          <FileIcon aria-hidden height='1.5rem' width='1.5rem' />
          <span>Receipt (PDF, 2.1 MB)</span>
        </Link>
      </div>
    </Card>
  );
};
