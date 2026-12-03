import { Button, Card, Heading, Paragraph } from '@digdir/designsystemet-react';
import { TrashIcon } from '@navikt/aksel-icons';

export const DoButtonsLeft = () => {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--ds-size-4)',
        width: '100%',
      }}
    >
      <Button>Primærknapp</Button>
      <Button variant='secondary'>Sekundærknapp</Button>
      <Button variant='tertiary'>Tertiærknapp</Button>
    </div>
  );
};

export const DontButtonsRight = () => {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'flex-end',
        gap: 'var(--ds-size-4)',
        width: '100%',
      }}
    >
      <Button variant='tertiary'>Tertiærknapp</Button>
      <Button variant='secondary'>Sekundærknapp</Button>
      <Button>Primærknapp</Button>
    </div>
  );
};

export const DontUnclearButtonText = () => {
  return (
    <Card data-color='neutral'>
      <Heading level={2} data-size='xs'>
        Er du sikker på at du vil avbryte?
      </Heading>
      <Paragraph>
        Du vil miste alle endringene du har gjort. Dette kan ikke angres.
      </Paragraph>
      <div
        data-color='accent'
        style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ds-size-4)' }}
      >
        <Button>Ok</Button>
        <Button variant='secondary'>Avbryt</Button>
      </div>
    </Card>
  );
};

export const DoClearButtonText = () => {
  return (
    <Card data-color='neutral'>
      <Heading level={2} data-size='xs'>
        Er du sikker på at du vil avslutte uten å lagre?
      </Heading>
      <Paragraph>
        Du vil miste alle endringene du har gjort. Dette kan ikke angres.
      </Paragraph>
      <div
        data-color='accent'
        style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ds-size-4)' }}
      >
        <Button data-color='danger'>
          <TrashIcon aria-hidden />
          Avslutt uten å lagre
        </Button>
        <Button variant='secondary'>Fortsett redigering</Button>
      </div>
    </Card>
  );
};
