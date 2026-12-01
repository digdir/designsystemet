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
        Søknad om boligtilpasning
      </Heading>
      <Divider />
      <Fieldset>
        <Fieldset.Legend data-size='md'>
          Hvilken bolig gjelder søknaden?
        </Fieldset.Legend>
        <Card data-color='neutral' variant='tinted'>
          <Paragraph>Vi har registrert at du bor på:</Paragraph>
          <Paragraph>
            <strong>Storgata 10</strong>
            <br />
            4006 Stavanger
          </Paragraph>
          <Paragraph data-size='sm'>
            Er adressen feil, bør du endre den i{' '}
            <Link href='https://www.skatteetaten.no/person/folkeregister/flytte/'>
              Folkeregisteret (Skatteetaten)
            </Link>
          </Paragraph>
        </Card>
        <Radio
          label='Søknaden gjelder Storgata 10'
          name='bolig'
          value='registrert'
        />
        <Radio
          label='Søknaden gjelder en annen bolig'
          name='bolig'
          value='annen'
        />
      </Fieldset>
      <div>
        <Button>Gå videre</Button>
      </div>
    </div>
  );
};

export const Receipt = () => {
  return (
    <div style={{ display: 'grid', gap: 'var(--ds-size-6)' }}>
      <Heading level={2} data-size='lg'>
        Søknad om boligtilpasning (RT26-43)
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
            Kvittering
          </Heading>
          <Paragraph>
            Søknaden ble sendt inn 14. oktober kl. 13:39 til Nav-kontoret i
            Fjellfjord kommune. Den har fått saksnummer <strong>RT26-43</strong>
            . Vi har sendt deg en bekreftelse på e-post.
          </Paragraph>
        </Card.Block>
        <Details>
          <Details.Summary>Se innsendt informasjon</Details.Summary>
          <Details.Content>
            <div style={{ display: 'grid', gap: 'var(--ds-size-4)' }}>
              <Paragraph>
                <strong>Bolig</strong>
                <br />
                Storgata 10, 4006 Stavanger
              </Paragraph>
              <Paragraph>
                <strong>Hva søker du om?</strong>
                <br />
                Trappeheis til andre etasje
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
          Hva skjer nå?
        </Heading>
        <Paragraph>
          Du kan følge saken på denne siden. Du finner den ved å logge inn på
          fjellfjord.kommune.no og velge «Aktive saker», eller ved å ta vare på
          nettadressen du er på nå. Hvis du blir bedt om å gi mer informasjon,
          gjør du det på denne siden.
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
            Under behandling
          </Heading>
          <Paragraph>
            Søknaden er under behandling. Du kan forvente et svar innen 22.
            oktober.
          </Paragraph>
        </Card>
      </div>
      <Divider />
      <div
        style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ds-size-4)' }}
      >
        <Button variant='secondary'>Endre søknad</Button>
        <Button variant='tertiary' data-color='danger'>
          <TrashIcon aria-hidden />
          Trekk søknad
        </Button>
      </div>
    </div>
  );
};
