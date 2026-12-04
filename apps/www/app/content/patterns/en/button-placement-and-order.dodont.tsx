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
      <Button>Primary button</Button>
      <Button variant='secondary'>Secondary button</Button>
      <Button variant='tertiary'>Tertiary button</Button>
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
      <Button variant='tertiary'>Tertiary button</Button>
      <Button variant='secondary'>Secondary button</Button>
      <Button>Primary button</Button>
    </div>
  );
};

export const DontUnclearButtonText = () => {
  return (
    <Card data-color='neutral'>
      <Heading level={2} data-size='xs'>
        Are you sure you want to cancel?
      </Heading>
      <Paragraph>
        You will lose all the changes you have made. This cannot be undone.
      </Paragraph>
      <div
        data-color='accent'
        style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ds-size-4)' }}
      >
        <Button>OK</Button>
        <Button variant='secondary'>Cancel</Button>
      </div>
    </Card>
  );
};

export const DoClearButtonText = () => {
  return (
    <Card data-color='neutral'>
      <Heading level={2} data-size='xs'>
        Are you sure you want to exit without saving?
      </Heading>
      <Paragraph>
        You will lose all the changes you have made. This cannot be undone.
      </Paragraph>
      <div
        data-color='accent'
        style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ds-size-4)' }}
      >
        <Button data-color='danger'>
          <TrashIcon aria-hidden />
          Exit without saving
        </Button>
        <Button variant='secondary'>Continue editing</Button>
      </div>
    </Card>
  );
};
