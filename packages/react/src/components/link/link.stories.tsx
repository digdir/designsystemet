import {
  BookIcon,
  ComponentIcon,
  EnvelopeClosedIcon,
  ExternalLinkIcon,
} from '@navikt/aksel-icons';
import preview from '../../../../../apps/storybook/.storybook/preview';
import { Paragraph } from '../';
import { Link } from './link';

const randomNum = Math.floor(Math.random() * 1000);
const designsystemetLink = 'https://designsystemet.no/?=' + randomNum;

const meta = preview.meta({
  title: 'Komponenter/Link',
  component: Link,
  parameters: {
    customStyles: { padding: 'var(--ds-size-6)' },
    status: {
      type: 'beta',
      url: 'http://www.url.com/status',
    },
  },
  args: {
    children: 'Gå til designsystemet.no',
    href: designsystemetLink,
  },
});

export const Normal = meta.story();

export const InText = meta.story({
  render: ({ children, ...args }) => (
    <>
      <Paragraph>
        Vi bruker komponenter fra{' '}
        <Link {...args} href={designsystemetLink}>
          designsystemet.no
        </Link>
        .
      </Paragraph>
    </>
  ),
});

export const WithIcon = meta.story({
  render: (args) => (
    <Link {...args} href='mailto:designsystem@digdir.no'>
      <EnvelopeClosedIcon aria-hidden height={'1.5rem'} width={'1.5rem'} />
      <span>Kontakt oss</span>
    </Link>
  ),
});

export const WithIconRight = meta.story({
  render: (args) => (
    <Link {...args} href='mailto:designsystem@digdir.no'>
      <span>Kontakt oss</span>
      <EnvelopeClosedIcon aria-hidden height={'1.5rem'} width={'1.5rem'} />
    </Link>
  ),
});

export const WithMultipleIcons = meta.story({
  render: (args) => (
    <Link {...args} href={designsystemetLink}>
      <ComponentIcon aria-hidden height={'1.5rem'} width={'1.5rem'} />
      <span>Komponenter og</span>
      <BookIcon aria-hidden height={'1.5rem'} width={'1.5rem'} />
      <span>dokumentasjon på designsystemet.no</span>
      <ExternalLinkIcon aria-hidden height={'1.5rem'} width={'1.5rem'} />
    </Link>
  ),
});

export const WithOnlyIcon = meta.story({
  render: (args) => (
    <Link {...args} href={designsystemetLink}>
      <ComponentIcon
        title='Designsystemet.no'
        height={'1.5rem'}
        width={'1.5rem'}
      />
    </Link>
  ),
});

export const LongLink = meta.story({
  render: (args) => (
    <Paragraph>
      <Link {...args} href={designsystemetLink}>
        Dette er en lenke som brekker over flere linjer
      </Link>
    </Paragraph>
  ),

  parameters: {
    customStyles: { width: '200px' },
  },
});

export const Neutral = meta.story({
  args: {
    children: 'Gå til designsystemet.no',
    href: designsystemetLink,
    'data-color': 'neutral',
  },
});

export const AsButton = meta.story({
  args: {
    children: <button type='button'>Gå til designsystemet.no</button>,
    href: designsystemetLink,
    asChild: true,
  },
});
