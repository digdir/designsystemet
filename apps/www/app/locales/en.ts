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
    heading: 'Designsystemet helps you build better digital services',
    'get-started': {
      title: 'Get started',
      description: 'Learn how to get started with Designsystemet',
    },
    patterns: {
      title: 'Patterns',
      description:
        'Understand how shared patterns contribute to consistent user experiences',
    },
    components: {
      title: 'Components',
      description: 'See the overview of framework-independent UI components.',
    },
    toolbox: {
      title: 'A common design system',
      description:
        'Designsystemet is a shared toolkit of framework-independent UI components and guidelines for developing digital services. You can use the full toolkit, or pick the parts that add value in your solution. It is free to use, designed to work with an organisation’s own visual identity, and supports efficient product development and coherent user experiences.',
      link: 'Read more about Designsystemet',
    },
    'components-section': {
      title: 'Accessible and flexible components',
      description:
        'By creating the most basic components once in a common design system, we ensure high quality. Each component is thoroughly tested and meets accessibility requirements. Components are available for Figma, CSS, a framework-independent web package and React. Use the components that add value in your solution, and build on top of them when you need to.',
      link: 'Read more about accessibility',
      fallbackImgAlt:
        'Design sketch of a mobile phone containing components from Designsystemet.',
    },
    'theme-section': {
      title: 'Use your own themes',
      description:
        'With theming, Designsystemet makes it possible to support different visual identities. You can use the Theme Builder to get started, and build on the theme so it fits your own profile and solution. This means everyone can build on the same design system foundation, while adapting it to different sender identities.',
      link: 'Build your theme',
      fallbackImgAlt:
        'Design sketch of a website showing how Designsystemet can be adapted to different identities.',
    },
    'latest-news': {
      title: 'Latest news from Designsystemet',
      seeAllPosts: 'See all blog posts',
    },
    'join-section': {
      title: 'Join us in developing Designsystemet!',
      description:
        'By collaborating on Designsystemet, we can create more recognizable behavior in components and interaction patterns across the public sector. Designsystemet is meant to be a shared home for reusable components, best practices, user dialogue, insights, and more. Want to learn more or get involved? Get in touch!',
      buttons: {
        slack: 'Join us on Slack',
        github: 'Contribute on GitHub',
        email: 'Send an email',
      },
    },
    'collaborators-section': {
      title: 'Created across services',
      description:
        'A joint effort to improve user experiences across public services. Together we develop a common foundation for good, accessible and holistic digital solutions.',
    },
    meta: {
      title: 'A common digital toolbox',
      description:
        'Designsystemet is a shared toolbox of core UI components, guidelines, and patterns for developing digital services. It supports efficient product development and helps create consistent and recognizable user experiences.',
    },
  },
  blog: {
    tag: 'Blog',
    title: 'Blog',
    description:
      'Here you will find stories, experiences, and updates from Designsystemet. A place to learn from each other and stay up to date. You can subscribe to this blog through <0>RSS</0> or <1>Atom</1>',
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
  'color-name-anatomy': {
    name: 'Name',
    group: 'Group',
    variant: 'Variant',
  },
  'color-usage': {
    label: 'Example of where the colors are used',
    ai: 'This service was made with the help of AI',
    eyebrow: 'Form 1',
    title: 'Create new user',
    username: 'Username',
    password: 'Password',
    error: 'The password must have at least 12 characters',
    create: 'Create user',
    cancel: 'Cancel',
    parts: {
      'ai-icon': 'the circle behind the AI icon',
      card: 'the box with the AI notice',
      eyebrow: 'the text “Form 1”',
      title: 'the heading',
      username: 'the border of the Username field',
      page: 'the background behind the form',
      password: 'the border of the Password field, which has an error',
      'error-text': 'the text and icon of the error message',
      'error-background': 'the background of the error message',
      divider: 'the divider above the buttons',
      cancel: 'the border of the Cancel button',
      create: 'the background of the Create user button',
      'create-text': 'the text on the Create user button',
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
