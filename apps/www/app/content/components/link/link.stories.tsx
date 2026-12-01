import { Link, Paragraph } from '@digdir/designsystemet-react';
import { Chat2Icon } from '@navikt/aksel-icons';

export const Preview = () => {
  return (
    <Link href={'/no/patterns/external-links/'}>Merking av lenker</Link>
  );
};

export const PreviewEn = () => {
  return (
    <Link href={'/en/patterns/external-links/'}>Labelling links</Link>
  );
};

export const InText = () => {

  return (
    <Paragraph>
      Vi bruker komponenter fra{' '}
      <Link href={'https://designsystemet.no?'
      }>
        designsystemet.no
      </Link>
      .
    </Paragraph>
  );
};

export const InTextEn = () => {

  return (
    <Paragraph>
      We use components from{' '}
      <Link href={'https://designsystemet.no?'}>
        designsystemet.no
      </Link>
      .
    </Paragraph>
  );
};

export const WithIcon = () => {
  return (
    <Link href='https://designsystemet.no/slack'>
      <Chat2Icon aria-hidden height={'1.5rem'} width={'1.5rem'} />
      <span>Snakk med oss på Slack</span>
    </Link>
  );
};

export const WithIconEn = () => {
  return (
    <Link href='https://designsystemet.no/slack'>
      <Chat2Icon aria-hidden height={'1.5rem'} width={'1.5rem'} />
      <span>Talk to us on Slack</span>
    </Link>
  );
};

export const Neutral = () => {
  return (
    <Link href={'/no/intro/privacy-policy'} data-color='neutral'>
      Personvernerklæring
    </Link>
  );
};

export const NeutralEn = () => {
  return (
    <Link href={'/en/intro/privacy-policy'} data-color='neutral'>
      Privacy Policy
    </Link>
  );
};
