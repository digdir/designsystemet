import {
  Card,
  Heading,
  Link,
  Paragraph,
  Table,
  Tag,
} from '@digdir/designsystemet-react';

export const DoApplicationList = () => {
  const applications = [
    {
      id: '2026/48213',
      title: 'Søknad om bostøtte',
      submitted: '3. november 2026',
      status: 'Mangler dokumentasjon',
      color: 'warning',
      note: 'Send inn lønnsslipp innen 10. desember.',
    },
    {
      id: '2026/45102',
      title: 'Søknad om startlån',
      submitted: '21. oktober 2026',
      status: 'Under behandling',
      color: 'info',
      note: 'Forventet svar innen 15. januar 2027.',
    },
    {
      id: '2026/39877',
      title: 'Søknad om beboerparkering',
      submitted: '2. oktober 2026',
      status: 'Innvilget',
      color: 'success',
      note: 'Vedtak sendt 14. oktober 2026.',
    },
    {
      id: '2026/31540',
      title: 'Søknad om redusert foreldrebetaling',
      submitted: '28. august 2026',
      status: 'Avslått',
      color: 'neutral',
      note: 'Vedtak sendt 9. september 2026.',
    },
  ] as const;

  return (
    <ul
      style={{
        display: 'grid',
        gap: 'var(--ds-size-3)',
        width: '100%',
        margin: 0,
        padding: 0,
        listStyle: 'none',
      }}
    >
      {applications.map((application) => (
        <li key={application.id}>
          <Card data-color='neutral'>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 'var(--ds-size-2)',
              }}
            >
              <Heading level={3} data-size='xs'>
                <Link href='#' onClick={(event) => event.preventDefault()}>
                  {application.title}
                </Link>
              </Heading>
              <Tag data-color={application.color}>{application.status}</Tag>
            </div>
            <Paragraph data-size='sm'>
              Innsendt {application.submitted}, saksnummer {application.id}
            </Paragraph>
            <Paragraph data-size='sm'>{application.note}</Paragraph>
          </Card>
        </li>
      ))}
    </ul>
  );
};

export const DontApplicationTable = () => {
  const applications = [
    {
      id: '2026/48213',
      title: 'Søknad om bostøtte',
      submitted: '03.11.2026',
      officer: 'Kari Nordmann',
      status: 'Mangler dokumentasjon',
    },
    {
      id: '2026/45102',
      title: 'Søknad om startlån',
      submitted: '21.10.2026',
      officer: 'Ola Nordmann',
      status: 'Under behandling',
    },
    {
      id: '2026/39877',
      title: 'Søknad om beboerparkering',
      submitted: '02.10.2026',
      officer: 'Per Hansen',
      status: 'Innvilget',
    },
    {
      id: '2026/31540',
      title: 'Søknad om redusert foreldrebetaling',
      submitted: '28.08.2026',
      officer: 'Kari Nordmann',
      status: 'Avslått',
    },
  ];

  return (
    <div style={{ overflowX: 'auto', width: '100%' }}>
      <Table style={{ whiteSpace: 'nowrap' }}>
        <caption>Mine søknader</caption>
        <Table.Head>
          <Table.Row>
            <Table.HeaderCell>Saksnummer</Table.HeaderCell>
            <Table.HeaderCell>Søknad</Table.HeaderCell>
            <Table.HeaderCell>Innsendt</Table.HeaderCell>
            <Table.HeaderCell>Saksbehandler</Table.HeaderCell>
            <Table.HeaderCell>Status</Table.HeaderCell>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {applications.map((application) => (
            <Table.Row key={application.id}>
              <Table.Cell>{application.id}</Table.Cell>
              <Table.Cell>{application.title}</Table.Cell>
              <Table.Cell>{application.submitted}</Table.Cell>
              <Table.Cell>{application.officer}</Table.Cell>
              <Table.Cell>{application.status}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </div>
  );
};
