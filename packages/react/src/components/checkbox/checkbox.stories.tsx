import { FloppydiskIcon, PencilIcon } from '@navikt/aksel-icons';
import { useMemo, useState } from 'react';
import preview from '../../../../../apps/storybook/.storybook/preview';
import {
  Button,
  Checkbox,
  Chip,
  Divider,
  Fieldset,
  Pagination,
  Paragraph,
  Table,
  ValidationMessage,
} from '../../';
import {
  type UseCheckboxGroupProps,
  useCheckboxGroup,
  usePagination,
} from '../../utilities';

const meta = preview.meta({
  title: 'Komponenter/Checkbox',
  component: Checkbox,
  args: {
    label: '', // Set a default aria-label to avoid Storybook warnings about missing required props when using useCheckboxGroup
  },
});

export const Preview = meta.story({
  args: {
    label: 'Checkbox label',
    description: 'Description',
    disabled: false,
    readOnly: false,
    value: 'value',
  },
});

export const AriaLabel = meta.story({
  args: {
    value: 'value',
    // @ts-ignore: aria-label is required for accessibility when label is not provided
    'aria-label': 'Checkbox',
  },
});

export const Group = meta.story({
  render: (args) => {
    const { getCheckboxProps, validationMessageProps } = useCheckboxGroup({
      value: ['epost'],
      ...(args as UseCheckboxGroupProps),
    });

    return (
      <Fieldset>
        <Fieldset.Legend>
          Hvordan vil du helst at vi skal kontakte deg?
        </Fieldset.Legend>
        <Fieldset.Description>
          Velg alle alternativene som er relevante for deg.
        </Fieldset.Description>
        <Checkbox {...getCheckboxProps('epost')} label='E-post' />
        <Checkbox {...getCheckboxProps('telefon')} label='Telefon' />
        <Checkbox {...getCheckboxProps('sms')} label='SMS' />
        <ValidationMessage {...validationMessageProps} />
      </Fieldset>
    );
  },

  args: {
    name: 'my-group',
    disabled: false,
    error: '',
  },
});

export const OneOption = meta.story(() => (
  <Fieldset>
    <Fieldset.Legend>Bekreft at du er over 18 år</Fieldset.Legend>
    <Fieldset.Description>
      For at vi skal kunne sende deg opplysningen du ber om, må du bekrefte at
      du er myndig.
    </Fieldset.Description>
    <Checkbox label='Jeg bekrefter at jeg er over 18 år' value='samtykke' />
  </Fieldset>
));

export const WithError = meta.story({
  render: (args) => {
    const { getCheckboxProps, validationMessageProps } = useCheckboxGroup({
      value: ['epost'],
      ...(args as UseCheckboxGroupProps),
    });

    return (
      <Fieldset>
        <Fieldset.Legend>
          Hvordan vil du helst at vi skal kontakte deg?
        </Fieldset.Legend>
        <Fieldset.Description>
          Velg alle alternativene som er relevante for deg.
        </Fieldset.Description>
        <Checkbox {...getCheckboxProps('epost')} label='E-post' />
        <Checkbox {...getCheckboxProps('telefon')} label='Telefon' />
        <Checkbox {...getCheckboxProps('sms')} label='SMS' />
        <ValidationMessage {...validationMessageProps} />
      </Fieldset>
    );
  },
  args: {
    disabled: false,
    name: 'my-error',
    error: 'Du må velge minst to kontaktalternativ',
  },
});
type Choices = {
  [key: string]: {
    label: string;
  };
};

export const Controlled = meta.story({
  render: (args, context) => {
    const choices: Choices = {
      barnehage: { label: 'Barnehage' },
      grunnskole: { label: 'Grunnskole' },
      videregaende: { label: 'Videregående' },
    };
    const { getCheckboxProps, validationMessageProps, value, setValue } =
      useCheckboxGroup({
        name: 'my-controlled',
        value: ['barnehage', 'videregaende'],
        ...(args as UseCheckboxGroupProps),
      });

    const toggle = (haystack: string[], needle: string) =>
      haystack.includes(needle)
        ? haystack.filter((value) => value !== needle)
        : haystack.concat(needle);

    const isFiltered = value.length > 0;
    return (
      <>
        <Fieldset>
          <Fieldset.Legend>Utdanningsnivå</Fieldset.Legend>
          {Object.entries(choices).map(([value, { label }]) => (
            <Checkbox
              {...getCheckboxProps(value)}
              key={value}
              id={`${context.id}-${value}`}
              label={label}
            />
          ))}
        </Fieldset>
        <ValidationMessage {...validationMessageProps} />
        <Divider />
        <Paragraph>(Annet innhold)</Paragraph>
        <Divider />
        <div style={{ display: 'flex', gap: 'var(--ds-size-2)' }}>
          <Paragraph>
            {isFiltered ? 'Viser innhold for:' : 'Viser alt innhold'}
          </Paragraph>
          {isFiltered &&
            value.map((v) => (
              <Chip.Removable
                key={v}
                aria-label={`Slett ${choices[v].label}`}
                onClick={() => setValue(toggle(value, v))}
              >
                {choices[v].label}
              </Chip.Removable>
            ))}
        </div>
        {isFiltered && (
          <Button
            style={{ width: 'fit-content' }}
            variant='secondary'
            onClick={() => setValue([])}
          >
            Tøm filtre
          </Button>
        )}
      </>
    );
  },

  parameters: {
    layout: 'padded',
    customStyles: {
      display: 'flex',
      gap: 'var(--ds-size-4)',
      flexDirection: 'column',
    },
  },
});

export const ReadOnly = meta.story({
  render: (args) => {
    const { getCheckboxProps, validationMessageProps } = useCheckboxGroup({
      value: ['epost'],
      ...(args as UseCheckboxGroupProps),
    });

    return (
      <Fieldset>
        <Fieldset.Legend>
          Hvordan vil du helst at vi skal kontakte deg?
        </Fieldset.Legend>
        <Fieldset.Description>
          Velg alle alternativene som er relevante for deg.
        </Fieldset.Description>
        <Checkbox {...getCheckboxProps('epost')} label='E-post' />
        <Checkbox {...getCheckboxProps('telefon')} label='Telefon' />
        <Checkbox {...getCheckboxProps('sms')} label='SMS' />
        <ValidationMessage {...validationMessageProps} />
      </Fieldset>
    );
  },
  args: {
    name: 'my-readonly',
    readOnly: true,
  },
});

export const Disabled = meta.story({
  render: (args) => {
    const { getCheckboxProps, validationMessageProps } = useCheckboxGroup({
      value: ['epost'],
      ...(args as UseCheckboxGroupProps),
    });

    return (
      <Fieldset>
        <Fieldset.Legend>
          Hvordan vil du helst at vi skal kontakte deg?
        </Fieldset.Legend>
        <Fieldset.Description>
          Velg alle alternativene som er relevante for deg.
        </Fieldset.Description>
        <Checkbox {...getCheckboxProps('epost')} label='E-post' />
        <Checkbox {...getCheckboxProps('telefon')} label='Telefon' />
        <Checkbox {...getCheckboxProps('sms')} label='SMS' />
        <ValidationMessage {...validationMessageProps} />
      </Fieldset>
    );
  },
  args: {
    name: 'my-disabled',
    disabled: true,
  },
});

const tableData = [
  {
    id: 1,
    navn: 'Lise Nordmann',
    epost: 'lise@nordmann.no',
    telefon: '68051156',
  },
  {
    id: 2,
    navn: 'Kari Nordmann',
    epost: 'kari@nordmann.no',
    telefon: '68059679',
  },
  {
    id: 3,
    navn: 'Ola Nordmann',
    epost: 'ola@nordmann.no',
    telefon: '68055731',
  },
  {
    id: 4,
    navn: 'Per Nordmann',
    epost: 'per@nordmann.no',
    telefon: '68059631',
  },
];

export const InTable = meta.story({
  render: (args, context) => {
    const { getCheckboxProps } = useCheckboxGroup({
      name: context.id,
      value: ['2', '3'],
      ...(args as UseCheckboxGroupProps),
    });

    return (
      <Table>
        <colgroup>
          {/* ensure the first column only takes up the necessary space */}
          <col style={{ width: '1px' }} />
          <col />
          <col />
        </colgroup>
        <Table.Head>
          <Table.Row>
            <Table.HeaderCell>
              <Checkbox
                aria-label='Velg alle'
                {...getCheckboxProps({
                  allowIndeterminate: true,
                  value: 'all',
                })}
              />
            </Table.HeaderCell>
            <Table.HeaderCell>Navn</Table.HeaderCell>
            <Table.HeaderCell>E-post</Table.HeaderCell>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {tableData.map((person) => (
            <Table.Row key={person.id}>
              <Table.Cell>
                <Checkbox
                  aria-labelledby={`${context.id}-${person.id}-name`}
                  {...getCheckboxProps(person.id.toString())}
                />
              </Table.Cell>
              <Table.Cell id={`${context.id}-${person.id}-name`}>
                {person.navn}
              </Table.Cell>
              <Table.Cell>{person.epost}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    );
  },
});

export const Conditional = meta.story({
  render: (args) => {
    const { getCheckboxProps, validationMessageProps, value } =
      useCheckboxGroup({
        value: ['epost'],
        ...(args as UseCheckboxGroupProps),
      });
    const [open, setOpen] = useState(false);

    return (
      <>
        Dine kommunikasjonskanaler: {value.join(', ')}
        {open ? (
          <>
            <Button onClick={() => setOpen(false)}>
              <FloppydiskIcon aria-hidden /> Lagre
            </Button>
            <Fieldset>
              <Fieldset.Legend>
                Hvordan vil du helst at vi skal kontakte deg?
              </Fieldset.Legend>
              <Fieldset.Description>
                Velg alle alternativene som er relevante for deg.
              </Fieldset.Description>
              <Checkbox {...getCheckboxProps('epost')} label='E-post' />
              <Checkbox {...getCheckboxProps('telefon')} label='Telefon' />
              <Checkbox {...getCheckboxProps('sms')} label='SMS' />
              <ValidationMessage {...validationMessageProps} />
            </Fieldset>
          </>
        ) : (
          <Button onClick={() => setOpen(true)} variant='secondary'>
            <PencilIcon aria-hidden /> Rediger
          </Button>
        )}
      </>
    );
  },
});

export const InTableWithPagination = meta.story({
  render: (args) => {
    const itemsPerPage = 3;
    const [currentPage, setCurrentPage] = useState(1);

    const { getCheckboxProps } = useCheckboxGroup(
      args as UseCheckboxGroupProps,
    );

    const totalPages = Math.ceil(tableData.length / itemsPerPage);

    const pagination = usePagination({
      currentPage,
      setCurrentPage,
      totalPages,
      showPages: totalPages,
    });

    // Compute the slice of users to display on the current page
    const currentData = useMemo(() => {
      const startIndex = (currentPage - 1) * itemsPerPage;
      return tableData.slice(startIndex, startIndex + itemsPerPage);
    }, [currentPage]);

    return (
      <div>
        <Table>
          <Table.Head>
            <Table.Row>
              <Table.HeaderCell>
                <Checkbox
                  aria-label='Select all'
                  {...getCheckboxProps({
                    allowIndeterminate: true,
                    value: 'all',
                  })}
                />
              </Table.HeaderCell>
              <Table.HeaderCell>Navn</Table.HeaderCell>
              <Table.HeaderCell>Epost</Table.HeaderCell>
              <Table.HeaderCell>Telefon</Table.HeaderCell>
            </Table.Row>
          </Table.Head>
          <Table.Body>
            {currentData.map((user) => (
              <Table.Row key={user.id}>
                <Table.Cell>
                  <Checkbox
                    aria-label={'Check ' + user.id}
                    {...getCheckboxProps({
                      value: user.id.toString(),
                    })}
                  />
                </Table.Cell>
                <Table.Cell>{user.navn}</Table.Cell>
                <Table.Cell>{user.epost}</Table.Cell>
                <Table.Cell>{user.telefon}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
        <Pagination>
          <Pagination.List>
            <Pagination.Item>
              <Pagination.Button {...pagination.prevButtonProps}>
                Forrige
              </Pagination.Button>
            </Pagination.Item>
            {pagination.pages.map(({ itemKey, buttonProps, page }) => (
              <Pagination.Item key={itemKey}>
                {typeof page === 'number' && (
                  <Pagination.Button
                    {...buttonProps}
                    aria-label={`Side ${page}`}
                  >
                    {page}
                  </Pagination.Button>
                )}
              </Pagination.Item>
            ))}
            <Pagination.Item>
              <Pagination.Button {...pagination.nextButtonProps}>
                Neste
              </Pagination.Button>
            </Pagination.Item>
          </Pagination.List>
        </Pagination>
      </div>
    );
  },
});

export const ContentEx1 = meta.story(() => (
  <Fieldset>
    <Fieldset.Legend>
      Hvor lenge har du jobbet i det offentlige?
    </Fieldset.Legend>
    <Checkbox label='I under ett år' value='0-3' />
    <Checkbox label='Fra 1-3 år' value='1-3' />
    <Checkbox label='Mer enn 3 år' value='3+' />
  </Fieldset>
));

export const ContentEx2 = meta.story(() => (
  <Fieldset>
    <Fieldset.Legend>Hva liker du best med jobben din?</Fieldset.Legend>
    <Checkbox
      label='Jeg liker å jobbe med selvstendige oppgaver'
      value='selvstendige'
    />
    <Checkbox label='Jeg elsker møter' value='moter' />
    <Checkbox label='Lunsjen er best' value='lunsj' />
    <Checkbox label='Jeg liker å møte kolleger' value='kolleger' />
  </Fieldset>
));

export const ContentEx3 = meta.story(() => (
  <Fieldset>
    <Fieldset.Legend>Hva liker du best med jobben din?</Fieldset.Legend>
    <Checkbox label='Selvstendige oppgaver' value='selvstendige' />
    <Checkbox label='Møter' value='moter' />
    <Checkbox label='Lunsj' value='lunsj' />
    <Checkbox label='Kolleger' value='kolleger' />
  </Fieldset>
));

export const hiddenLegend = meta.story(() => (
  <Fieldset>
    <Fieldset.Legend className='ds-sr-only'>
      Tekst for skjermleser
    </Fieldset.Legend>
    <Checkbox label='Test av skjermleser legend' value='selvstendige' />
  </Fieldset>
));

export const Outline = meta.story(() => (
  <>
    <Fieldset>
      <Fieldset.Legend>Using variant="outline"</Fieldset.Legend>
      <Checkbox
        variant='outline'
        label='with description'
        description='description text'
        value='description'
      />
      <Checkbox
        variant='outline'
        label='Checked'
        value='checked'
        defaultChecked
      />
      <Checkbox
        variant='outline'
        label='with error state'
        value='error'
        error='the error message'
      />
      <Checkbox
        variant='outline'
        disabled
        label='disabled not checked'
        value='disabled'
      />
      <Checkbox
        variant='outline'
        disabled
        label='disabled'
        value='disabled'
        defaultChecked
      />
      <Checkbox
        variant='outline'
        readOnly
        label='readonly not checked'
        value='readonly2'
      />
      <Checkbox
        variant='outline'
        readOnly
        label='readonly checked'
        value='readonly'
        defaultChecked
      />
    </Fieldset>
  </>
));

export const End = meta.story({
  render: (args) => {
    const { getCheckboxProps, validationMessageProps } = useCheckboxGroup({
      value: ['epost'],
      ...(args as UseCheckboxGroupProps),
    });

    return (
      <Fieldset>
        <Fieldset.Legend>
          Hvordan vil du helst at vi skal kontakte deg?
        </Fieldset.Legend>
        <Fieldset.Description>
          Velg alle alternativene som er relevante for deg.
        </Fieldset.Description>
        <Checkbox
          {...getCheckboxProps('epost')}
          position='end'
          label='E-post'
        />
        <Checkbox
          {...getCheckboxProps('telefon')}
          position='end'
          label='Telefon'
        />
        <Checkbox {...getCheckboxProps('sms')} position='end' label='SMS' />
        <ValidationMessage {...validationMessageProps} />
      </Fieldset>
    );
  },
});
