import colorMetadata from './en/color-metadata';
import type no from './no';

export default {
  footer: {
    about: 'About designsystemet.no',
    privacy: 'Privacy policy',
    accessibility: 'Accessibility statement',
    cookies: 'Manage cookie preferences',
    slack: 'Join us on Slack',
    description:
      'Designsystemet.no is a shared toolbox of basic UI components, guidelines, and patterns that you can use when developing digital solutions. It is open and free for everyone.',
    'about-site': 'About this site',
    'contact-us': 'Get in touch with us',
    copyright: 'Designsystemet.no',
    'dpg-aria-label': 'Digital Public Goods designsystemet.no page',
  },
  header: {
    'home-link': 'Designsystemet.no home page',
    'open-menu': 'Open menu',
    'close-menu': 'Close menu',
    'theme-toggle': 'Switch to {{theme}} mode',
    'theme-toggle-aria': 'Switch to {{theme}} mode',
    light: 'light',
    dark: 'dark',
    'language-toggle': 'Switch language',
    'back-to-home': 'Go back to the home page',
    search: 'Search',
  },
  meta: {
    'meta-cover': "Designsystemet.no's logo",
  },
  'clipboard-button': {
    copy: 'Copy',
    copied: 'Copied',
  },
  'code-block': {
    'enable-wrap': 'Enable line wrapping',
    'disable-wrap': 'Disable line wrapping',
  },
  'color-metadata': colorMetadata,
  'token-preview': {
    size: {
      'select-label': 'Select size',
      caption: 'Size variables',
    },
    color: {
      caption: 'Color variables',
    },
    'border-radius': {
      caption: 'Border-radius variables',
    },
    opacity: {
      caption: 'Opacity variables',
    },
    shadow: {
      caption: 'Shadow variables',
    },
    'border-width': {
      caption: 'Border-width variables',
    },
    typography: {
      caption: 'Typography variables',
    },
    'search-in-design-tokens': 'Search in design tokens',
    'search-input-aria-label':
      'Search for variable names in CSS for design tokens',
    colors: 'Colors',
    'no-results': 'No results found',
    table: {
      name: 'Variable name',
      figma: 'Figma',
      preview: 'Preview',
      value: 'Value',
    },
  },
} satisfies typeof no;
