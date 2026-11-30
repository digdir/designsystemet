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
      title: 'Housing allowance application',
      submitted: '3 November 2026',
      status: 'Documentation missing',
      color: 'warning',
      note: 'Send your payslip by 10 December.',
    },
    {
      id: '2026/45102',
      title: 'Start-up loan application',
      submitted: '21 October 2026',
      status: 'In progress',
      color: 'info',
      note: 'Expected answer by 15 January 2027.',
    },
    {
      id: '2026/39877',
      title: 'Resident parking application',
      submitted: '2 October 2026',
      status: 'Approved',
      color: 'success',
      note: 'Decision sent 14 October 2026.',
    },
    {
      id: '2026/31540',
      title: 'Reduced kindergarten fee application',
      submitted: '28 August 2026',
      status: 'Rejected',
      color: 'neutral',
      note: 'Decision sent 9 September 2026.',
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
              Submitted {application.submitted}, case number {application.id}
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
      title: 'Housing allowance application',
      submitted: '03/11/2026',
      officer: 'Kari Nordmann',
      status: 'Documentation missing',
    },
    {
      id: '2026/45102',
      title: 'Start-up loan application',
      submitted: '21/10/2026',
      officer: 'Ola Nordmann',
      status: 'In progress',
    },
    {
      id: '2026/39877',
      title: 'Resident parking application',
      submitted: '02/10/2026',
      officer: 'Per Hansen',
      status: 'Approved',
    },
    {
      id: '2026/31540',
      title: 'Reduced kindergarten fee application',
      submitted: '28/08/2026',
      officer: 'Kari Nordmann',
      status: 'Rejected',
    },
  ];

  return (
    <div style={{ overflowX: 'auto', width: '100%' }}>
      <Table style={{ whiteSpace: 'nowrap' }}>
        <caption>My applications</caption>
        <Table.Head>
          <Table.Row>
            <Table.HeaderCell>Case number</Table.HeaderCell>
            <Table.HeaderCell>Application</Table.HeaderCell>
            <Table.HeaderCell>Submitted</Table.HeaderCell>
            <Table.HeaderCell>Case officer</Table.HeaderCell>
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
