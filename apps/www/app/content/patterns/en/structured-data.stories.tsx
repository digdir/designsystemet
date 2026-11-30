import { Table } from '@digdir/designsystemet-react';
import { useId } from 'react';

export const CompareFewOptions = () => {
  return (
    <Table data-size='sm'>
      <caption>Resident parking in zone 3</caption>
      <Table.Head>
        <Table.Row>
          <Table.Cell />
          <Table.HeaderCell scope='col'>Month</Table.HeaderCell>
          <Table.HeaderCell scope='col'>Year</Table.HeaderCell>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        <Table.Row>
          <Table.HeaderCell scope='row'>Price</Table.HeaderCell>
          <Table.Cell>NOK 450</Table.Cell>
          <Table.Cell>NOK 4,200</Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.HeaderCell scope='row'>Per month</Table.HeaderCell>
          <Table.Cell>NOK 450</Table.Cell>
          <Table.Cell>NOK 350</Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.HeaderCell scope='row'>Renews automatically</Table.HeaderCell>
          <Table.Cell>Yes</Table.Cell>
          <Table.Cell>No</Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.HeaderCell scope='row'>Refund if you move</Table.HeaderCell>
          <Table.Cell>No</Table.Cell>
          <Table.Cell>Full months</Table.Cell>
        </Table.Row>
      </Table.Body>
    </Table>
  );
};

export const WideComparison = () => {
  const captionId = useId();
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const places = [
    {
      name: 'Oslo',
      values: [
        -2.3, -2.0, 1.4, 6.2, 11.3, 15.4, 17.7, 16.4, 12.0, 6.6, 2.1, -1.7,
      ],
    },
    {
      name: 'Bergen',
      values: [2.2, 2.0, 3.6, 6.6, 10.1, 13.0, 15.2, 15.0, 12.2, 8.6, 5.2, 2.8],
    },
    {
      name: 'Trondheim',
      values: [
        -1.2, -0.9, 1.2, 5.0, 9.1, 12.4, 15.1, 14.5, 10.9, 6.1, 2.2, -0.4,
      ],
    },
    {
      name: 'Tromsø',
      values: [
        -3.7, -3.9, -2.8, 0.4, 4.4, 8.8, 12.3, 11.3, 7.3, 2.8, -0.7, -2.6,
      ],
    },
    {
      name: 'Bodø',
      values: [
        -1.6, -1.8, -0.6, 2.6, 6.5, 10.0, 12.9, 12.4, 9.1, 4.9, 1.5, -0.6,
      ],
    },
  ];
  const format = new Intl.NumberFormat('en-GB', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return (
    <>
      <style>{`
        .wide-comparison {
          width: 100%;
          overflow-x: auto;
          container-type: inline-size;
          /* Shadow at the right edge while there is more content to scroll to */
          background:
            linear-gradient(to left, var(--ds-color-neutral-surface-default) 30%, transparent) right / 3rem 100% no-repeat local,
            radial-gradient(farthest-side at 100% 50%, color-mix(in srgb, var(--ds-color-neutral-text-default) 25%, transparent), transparent) right / 1rem 100% no-repeat scroll,
            var(--ds-color-neutral-surface-default);
        }
        /* Keep the caption visible and wrapping while the table scrolls */
        .wide-comparison caption {
          position: sticky;
          left: 0;
          width: 100cqi;
          white-space: normal;
          text-align: start;
        }
        .wide-comparison tr > :first-child {
          position: sticky;
          left: 0;
          z-index: 1;
          background: var(--ds-color-neutral-surface-default);
          border-right: var(--ds-border-width-default) solid var(--ds-color-neutral-border-subtle);
        }
        .wide-comparison :is(td, th:not(:first-child)) {
          text-align: right;
          font-variant-numeric: tabular-nums;
        }
      `}</style>
      <section
        className='wide-comparison ds-focus'
        aria-labelledby={captionId}
        tabIndex={0}
      >
        <Table data-size='sm' style={{ whiteSpace: 'nowrap' }}>
          <caption id={captionId}>
            Average temperature per month, in degrees Celsius
          </caption>
          <Table.Head>
            <Table.Row>
              <Table.HeaderCell scope='col'>Place</Table.HeaderCell>
              {months.map((month) => (
                <Table.HeaderCell key={month} scope='col'>
                  {month}
                </Table.HeaderCell>
              ))}
            </Table.Row>
          </Table.Head>
          <Table.Body>
            {places.map((place) => (
              <Table.Row key={place.name}>
                <Table.HeaderCell scope='row'>{place.name}</Table.HeaderCell>
                {place.values.map((value, index) => (
                  <Table.Cell key={months[index]}>
                    {format.format(value)}
                  </Table.Cell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      </section>
    </>
  );
};
