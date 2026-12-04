import {
  Button,
  Card,
  Details,
  Divider,
  Fieldset,
  Heading,
  Link,
  Paragraph,
  Radio,
} from '@digdir/designsystemet-react';
import { CheckmarkCircleFillIcon, TrashIcon } from '@navikt/aksel-icons';

export const Prefill = () => {
  return (
    <div style={{ display: 'grid', gap: 'var(--ds-size-6)' }}>
      <Heading level={2} data-size='lg'>
        Application for home adaptation
      </Heading>
      <Divider />
      <Fieldset>
        <Fieldset.Legend data-size='md'>
          Which home is the application for?
        </Fieldset.Legend>
        <Card data-color='neutral' variant='tinted'>
          <Paragraph>We have registered that you live at:</Paragraph>
          <Paragraph>
            <strong>Storgata 10</strong>
            <br />
            4006 Stavanger
          </Paragraph>
          <Paragraph data-size='sm'>
            If the address is wrong, you should change it in the{' '}
            <Link href='https://www.skatteetaten.no/en/person/national-registry/moving/'>
              National Population Register (Norwegian Tax Administration)
            </Link>
          </Paragraph>
        </Card>
        <Radio
          label='The application is for Storgata 10'
          name='home'
          value='registered'
        />
        <Radio
          label='The application is for another home'
          name='home'
          value='other'
        />
      </Fieldset>
      <div>
        <Button>Continue</Button>
      </div>
    </div>
  );
};

export const Receipt = () => {
  return (
    <div style={{ display: 'grid', gap: 'var(--ds-size-6)' }}>
      <Heading level={2} data-size='lg'>
        Application for home adaptation (RT26-43)
      </Heading>
      <Card data-color='success' variant='tinted'>
        <Card.Block>
          <Heading
            level={3}
            data-size='sm'
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--ds-size-2)',
            }}
          >
            <CheckmarkCircleFillIcon aria-hidden />
            Receipt
          </Heading>
          <Paragraph>
            The application was submitted on 14 October at 13:39 to the Nav
            office in Fjellfjord municipality. It has case number{' '}
            <strong>RT26-43</strong>. We have sent you a confirmation by email.
          </Paragraph>
        </Card.Block>
        <Details>
          <Details.Summary>See submitted information</Details.Summary>
          <Details.Content>
            <div style={{ display: 'grid', gap: 'var(--ds-size-4)' }}>
              <Paragraph>
                <strong>Home</strong>
                <br />
                Storgata 10, 4006 Stavanger
              </Paragraph>
              <Paragraph>
                <strong>What are you applying for?</strong>
                <br />
                Stairlift to the second floor
              </Paragraph>
            </div>
          </Details.Content>
        </Details>
      </Card>
      <div>
        <Heading
          level={3}
          data-size='sm'
          style={{ marginBottom: 'var(--ds-size-3)' }}
        >
          What happens now?
        </Heading>
        <Paragraph>
          You can follow the case on this page. You find it by logging in at
          fjellfjord.kommune.no and choosing “Active cases”, or by saving the
          address of the page you are on now. If you are asked to provide more
          information, you do so on this page.
        </Paragraph>
      </div>
      <Divider />
      <div>
        <Heading
          level={3}
          data-size='sm'
          style={{ marginBottom: 'var(--ds-size-3)' }}
        >
          Status
        </Heading>
        <Card data-color='info' variant='tinted'>
          <Heading level={4} data-size='xs'>
            In progress
          </Heading>
          <Paragraph>
            The application is being processed. You can expect an answer by 22
            October.
          </Paragraph>
        </Card>
      </div>
      <Divider />
      <div
        style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ds-size-4)' }}
      >
        <Button variant='secondary'>Change application</Button>
        <Button variant='tertiary' data-color='danger'>
          <TrashIcon aria-hidden />
          Withdraw application
        </Button>
      </div>
    </div>
  );
};
