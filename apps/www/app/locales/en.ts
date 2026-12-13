import en from '@internal/components/src/_locales/en';
import type no from './no';

export default {
  ...en,
  'version-banner': {
    message:
      'This documentation covers Designsystemet {{version}}, which is an older version. For the latest version, see',
  },
  'redirect-banner': {
    message:
      'You got here through an old link ({{from}}) that stops working on {{date}}. Please update your link or bookmark to the address of this page.',
  },
  frontpage: {
    heading: 'Build services',
    emphasis: 'for everyone',
    description:
      'Build digital services with accessible components, patterns and guidance from designsystemet.no. Use what you need and apply your own visual identity.',
    start: 'Get started',
    components: 'Browse components',
    preview: {
      label: 'Try a theme on the illustration',
      night: 'Night',
      fjord: 'Fjord blue',
      forest: 'Forest green',
      heather: 'Heather purple',
      sunset: 'Sunset red',
    },
    figma: {
      title: 'Design in Figma',
      description: 'Get components and variables from our shared Figma UI kit.',
    },
    code: {
      title: 'Start coding',
      description: 'Set up your project with CSS, web components or React.',
    },
    theme: {
      title: 'Build your theme',
      description: 'Choose colours, typography and shapes that fit your brand.',
    },
    guides: {
      title: 'Putting it all together',
      description:
        'What makes a form easy to complete? Learn how to combine components and guide people through a service.',
      patterns: 'Explore patterns',
      accessibility: 'Read about accessibility',
      practices: 'Browse best practices',
    },
    'latest-news': {
      title: 'Latest from the blog',
      seeAllPosts: 'See all blog posts',
    },
    community: {
      title: 'Join the community',
      description:
        'Teams across the Norwegian public sector build designsystemet.no together. Share your experience, ask questions or contribute code.',
      about: 'About the collaboration',
      slack: 'Join us on Slack',
      github: 'Contribute on GitHub',
      email: 'Send an email',
    },
    meta: {
      title: 'A shared digital toolkit',
      description:
        'Explore accessible components for Figma and code, shared patterns and guidance for building digital services with your own visual identity.',
    },
  },
  blog: {
    tag: 'Blog',
    title: 'Blog',
    description:
      'Stories from teams building public services and news from designsystemet.no.',
    search: 'Search posts',
    subscribe: 'Subscribe via',
    matches_one: '{{count}} post',
    matches_other: '{{count}} posts',
    empty: 'No posts found. Try another title, author or topic.',
    latest: 'Latest post',
    write: {
      title: 'Want to write for the blog?',
      description:
        'Do you have something you want to share with others in the community? Contact us on ',
      slack: 'Slack',
      or: 'or by',
      email: 'email',
    },
  },
  changelog: {
    title: 'Changelog',
    description:
      'What has changed in each version of the code packages, the Figma file and the documentation.',
    search: 'Search the changelog',
    packages: 'Show changes in',
    documentation: 'Documentation',
    version: 'Version',
    matches_one: '{{count}} matching change',
    matches_other: '{{count}} matching changes',
    results_one: '{{count}} version',
    results_other: '{{count}} versions',
    reset: 'Reset filters',
    empty:
      'No changes match the filters. Try other words or packages, or reset the filters.',
    released: 'Released',
    'figma-published': 'Published in Figma',
    'no-changes': 'No changes in this version.',
    'no-changes-in-packages': 'No changes in the selected packages.',
    'packages-label': 'Packages:',
    pagination: 'Changelog pages',
    'previous-page': 'Previous page',
    'next-page': 'Next page',
    page: 'Page {{page}}',
    'page-of': 'page {{page}} of {{total}}',
  },
  sidebar: {
    Components: 'Components',
    Blogg: 'Blog',
    Tokens: 'Tokens',
    categories: {
      'Getting Started': 'Getting Started',
      'Design Principles': 'Design Principles',
      Figma: 'Figma',
      Code: 'Code',
      About: 'About',
      components: 'Components',
      getStarted: 'Getting Started',
      typography: 'Typography',
      utilities: 'Utilities',
      utilitiesReact: 'Utilities for React',
    },
    items: {
      Introduction: 'Introduction',
      Installation: 'Installation',
      Typography: 'Typography',
      Colors: 'Colors',
      Layout: 'Layout',
      Accessibility: 'Accessibility',
      Contribution: 'Contribution',
    },
    show: 'Show',
    hide: 'Hide',
    sidebar: 'sidebar',
    search: {
      label: 'Search in sidebar',
      noResults: 'No results',
    },
  },
  navigation: {
    intro: 'Intro',
    fundamentals: 'Get Started',
    'best-practices': 'Best Practices',
    patterns: 'Patterns',
    blog: 'Blog',
    components: 'Components',
    'theme-builder': 'Theme Builder',
  },
  accessibility: {
    'skip-link': 'Skip to main content',
  },
  'consent-banner': {
    heading: 'Can we collect information about how the website is used?',
    approve: 'Yes',
    decline: 'No',
    'desc-start':
      'If you answer yes, we store and analyse information that helps us improve the website.',
    'desc-end':
      'You can change your choice at any time at the bottom of the page.',
    'desc-link': 'More about what we store and why.',
    'necessary-info-link': 'We also store necessary information',
    'necessary-info-end':
      'that cannot be opted out of. This makes the website work and keeps it secure.',
  },
  errors: {
    default: {
      title: 'Oops!',
      details: 'An unexpected error occurred.',
    },
    '404': {
      title: '404 - Page Not Found',
      details: 'It might have been removed or moved.',
    },
    generic: {
      title: 'Error',
      'go-to-homepage': 'Go to homepage',
    },
  },
  components: {
    title: 'Components',
    description:
      'Designsystemet contains basic components that can be used independently of framework, and combined in many different ways and in various patterns.',
    accessibility: {
      title: 'Accessibility',
    },
    'css-variables': {
      caption: 'CSS Variables',
      name: 'Name',
      value: 'Value',
    },
    'no-relevant-data-attributes': 'No relevant data attributes found.',
    'no-relevant-css-variables': 'No relevant css variables found.',
    'data-attributes': 'Data Attributes',
  },
  component: {
    overview: 'Overview',
    code: 'Code',
    accessibility: 'Accessibility',
  },
  patterns: {
    meta: {
      title: 'Patterns',
      description: 'Design patterns for reusable interface solutions',
    },
    title: 'Patterns',
    description:
      'Patterns are guidelines and recommendations for solving interactions and recurring user tasks. When the same patterns are used across services, they help create recognition and familiarity in the user experience.',
  },
  fundamentals: {
    title: 'Getting started',
    description:
      'Learn more about Designsystemet, the basic design elements, and how to get started as a designer or developer.',
  },
  intro: {
    title: 'Introduction',
    description:
      'Designsystemet solves shared challenges in developing digital services through reuse, collaboration, and accessibility support.',
  },
  'best-practices': {
    title: 'Best practices',
    description:
      'Here we share best practices with each other. Advice and guidance that can help create better services are gathered here.',
    back: 'Back',
    'breadcrumbs-label': 'You are here:',
  },
  mdx: {
    error: {
      loading: 'Could not load content',
    },
  },
  video: {
    'watch-video': 'Watch video on {{url}}',
  },
  image: {
    'enlarged-text': 'Click the image or press Escape to close',
    'aria-label': {
      enlarged: 'Click to minimize image.',
      normal: 'Click to enlarge image.',
    },
  },
  'color-examples': {
    colors: {
      red: 'Red',
      orange: 'Orange',
      yellow: 'Yellow',
      green: 'Green',
      teal: 'Teal',
      blue: 'Blue',
      purple: 'Purple',
    },
  },
  'size-examples': {
    button: 'Button',
    'font-size': '{{size}} font',
    height: 'Height',
    'medium-title': 'Example with Medium components',
    input: 'Input text',
    device: 'Device',
    desktop: 'Desktop',
    mobile: 'Mobile',
    search: 'Search',
    'new-user': 'New user',
    'log-in': 'Log in',
  },
  'color-info-table': {
    name: 'Name',
    usage: 'Usage',
    contrast: 'Minimum contrast',
    'contrast-against': '{{ratio}}:1 against',
    'all-in-group': 'all {{group}} colors',
  },
  'image-banner': {
    'play-video': 'Play video',
    'pause-video': 'Pause video',
  },
  'live-component': {
    'edit-code': 'Edit React code',
    code: 'Code',
    'code-error': 'The code has an error. It is shown under the example.',
    'invert-color-scheme': 'invert color scheme',
    language: 'Code language',
    copy: 'Copy',
    copied: 'Copied',
    reset: 'Reset',
  },
  toc: {
    title: 'On this page',
    feedback: {
      link: 'Feedback on GitHub',
      page: 'Do you have any feedback for this page?',
      component: 'Do you have any feedback for this component?',
    },
  },
  search: {
    title: 'What are you looking for?',
    placeholder: 'Search components, guidelines, and more...',
    label: 'Search the documentation',
    'no-results': 'No results found for',
    'suggestions-title': 'Try searching for…',
    close: 'Close search',
    results: 'Search results',
    srA: 'found',
    srB: 'results for',
    type: {
      intro: 'Intro',
      component: 'Component',
      blog: 'Blog',
      fundamentals: 'Get started',
      'best-practices': 'Best practices',
      patterns: 'Patterns',
    },
    suggestions: {
      '1': 'External links',
      '2': 'Web components',
    },
  },
  do: 'Do',
  dont: "Don't",
  contributors: 'Contributors',
  editOnGithub: 'Edit this page on github.com (opens in a new tab)',
  updated: 'Updated',
  'roi-calculator': {
    title: 'What can your organisation save?',
    description:
      'Use the calculator to estimate how many hours your organisation can save by using Designsystemet in new solutions.',
    radios: {
      direct: 'We will use it directly in solutions',
      build: 'We will build our own design system on top of Designsystemet',
    },
    inputs: {
      newSolutions: {
        label: 'Number of new solutions per year',
        suffix: 'new solutions per year',
      },
      numberOfDevs: {
        label: 'Number of developers/designers per solution',
        suffix: 'man-years per solution',
      },
    },
    savedHours:
      'The organisation frees up {{hours}} hours per year ({{years}} full-time equivalents).',
    usageLegend: 'How will you use Designsystemet?',
  },
} satisfies typeof no;
