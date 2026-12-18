import en from '@internal/components/src/_locales/en';
import colorStepDialog from './en/color-step-dialog';
import exportTheme from './en/export-theme';
import type no from './no';

export default {
  ...en,
  navigation: {
    intro: 'Intro',
    fundamentals: 'Get Started',
    'best-practices': 'Best Practices',
    patterns: 'Patterns',
    blog: 'Blog',
    components: 'Components',
    'theme-builder': 'Theme Builder',
  },
  errors: {
    default: {
      title: 'Sorry, something went wrong.',
      details: 'An unexpected error occurred. Please try again later.',
    },
    '404': {
      title: 'Page not found',
      details:
        "The page you are looking for can't be found. It may have been deleted or moved, or there may be an error in the link.",
    },
    generic: {
      'go-to-homepage': 'Go to homepage',
    },
  },
  accessibility: {
    'skip-link': 'Skip to main content',
  },
  common: {
    save: 'Save',
    cancel: 'Cancel',
  },
  meta: {
    title: 'Theme Builder',
    description: 'Build your own theme with Design System',
  },
  themeBuilder: {
    title: 'Theme Builder',
    'active-theme': 'Theme',
    'toggle-editor': 'Open or close theme editor',
    'documentation-link': 'Read the documentation about custom themes',
  },
  editThemes: {
    'edit-themes': 'Edit themes',
    'theme-names': 'Theme names',
    'remove-theme': 'Delete theme {{name}}',
    'add-theme': 'Add theme',
    'theme-name': 'Theme name',
    'invalid-theme-name':
      'Use only lowercase letters a-z and numbers, with single hyphens between them.',
    'duplicate-theme-name': 'A theme with this name already exists.',
  },
  shareTheme: {
    share: 'Share as link',
    description:
      'Create links that open your themes in the theme builder. The themes are then saved on our server, and your changes are saved as you work.',
    'two-links':
      'You get one link for viewing the themes, and one that also lets others change them.',
    linked:
      'Your changes are saved as you work. Share the view link to show your themes, or the edit link to let others change them.',
    create: 'Create links',
    creating: 'Creating links...',
    'view-link': 'Link for viewing',
    'view-link-description':
      'Opens your themes. Changes made from this link are not saved.',
    'edit-link': 'Link for editing',
    'edit-link-description': 'Anyone with this link can change your themes.',
    'copy-view': 'Copy view link',
    'copy-edit': 'Copy edit link',
    'copied-view': 'The view link is copied.',
    'copied-edit': 'The edit link is copied.',
    'copy-failed':
      'The link could not be copied. It is selected, so you can copy it yourself.',
    'copy-description':
      'Want to keep working without changing what others see on these links?',
    'create-copy': 'Create a copy with new links',
    'copy-created':
      'You are now working in a copy. Your changes are saved to the new links.',
    close: 'Close',
    'error-generic': 'The links could not be created. Please try again later.',
    'error-rate-limited':
      'You have created many links in a short time. Please wait a few minutes and try again.',
    'error-too-large':
      'There are too many themes or colours to share as a link.',
    synced: 'Synced',
    syncing: 'Syncing...',
    'sync-failed': 'Not synced. Trying again...',
    retry: 'Try now',
    'sync-too-large': 'Not synced. There are too many themes or colours.',
    'sync-rejected': 'Not synced. These changes cannot be saved.',
    'sync-gone': 'The link no longer exists. Your changes are not saved.',
    'view-only': 'View only. Your changes are not saved.',
  },
  importConfig: {
    title: 'Import from config file',
    description:
      'Already have a config file? Pick it or paste its content here to select and edit a theme. It replaces the themes you are working on now.',
    placeholder: 'Paste your designsystemet.config.json content here...',
    validate: 'Validate config',
    'select-theme': 'Select a theme to edit',
    'validation-error': 'Invalid config file',
    'validation-success': 'Config is valid! Select a theme below.',
    'no-themes': 'No themes found in config',
    'edit-theme': 'Edit theme',
    'import-config': 'Import config',
    upload: 'Pick file',
  },
  viewTabs: {
    label: 'View',
    examples: 'Examples',
    colorsystem: 'Colour system',
  },
  editorTabs: {
    colors: 'Colours',
    dimensions: 'Dimensions',
  },
  colorPreview: {
    title: 'See your colours in use',
    description:
      'Each colour selected with the tool gets its own card in the section on the right so you can see how the colours harmonise together.',
    note: 'Note that the contrast colour inside the button changes from white to black, depending on whether the selected colour is light or dark, to achieve the best possible contrast.',
    view: 'View:',
    'example-heading': 'Colours make life more colourful',
    checkbox: 'Checkbox',
    switch: 'Switch',
    primary: 'Primary',
    secondary: 'Secondary',
    grid: 'Grid',
    list: 'List',
  },
  examples: {
    'login-title': 'Log in to the portal',
    name: 'Name',
    password: 'Password',
    'forgot-password': 'Forgotten password?',
    login: 'Log in',
    mobile: 'Mobile',
    tablet: 'Tablet',
    computer: 'Computer',
    tv: 'TV',
    sports: 'Sports',
    news: 'News',
    'news-title': 'Travelled alone to the big city',
    'news-description': 'Mona Kvist wanted to find her dream in New York City',
    search: 'Search',
    'people-you-may-know': 'People you may know',
    follow: 'Follow',
    'all-users': 'All users',
    'select-action': 'Select action',
    duplicate: 'Duplicate',
    delete: 'Delete',
    update: 'Update',
    execute: 'Execute',
    'search-user': 'Search for user',
    email: 'Email',
    phone: 'Phone',
    settings: 'Settings',
    'admin-display': 'Here you can manage display',
    'display-mode': 'Display mode',
    'select-color': 'Choose colour',
  },
  colorStepDialog,
  exportTheme,
  colorEditor: {
    'confirm-add-title': 'Add a color to all themes?',
    'confirm-add-description':
      'This adds a color with the same starting value to all {{count}} themes. Each theme can then have its own color value.',
    'confirm-add': 'Add to all themes',
    'confirm-remove-title': 'Delete a color from all themes?',
    'confirm-remove-description':
      'This deletes "{{name}}" and its token overrides from all {{count}} themes. This cannot be undone.',
    'confirm-remove': 'Delete from all themes',
    'confirm-rename-title': 'Rename a color in all themes?',
    'confirm-rename-description':
      'This renames "{{from}}" to "{{to}}" in all {{count}} themes, including its token overrides. Existing color values are preserved.',
    'confirm-rename': 'Rename in all themes',
    'name-duplicate-error': 'A color with this name already exists',
    'add-color': 'Add Colour',
    'edit-color': 'Edit colour',
    'remove-color': 'Remove colour',
    'neutral-info': 'The neutral colour cannot be removed or renamed.',
    name: 'Name',
    'name-placeholder': 'Write the name here...',
    'name-description':
      'Use only lowercase letters a-z and numbers, with single hyphens between them',
    'name-invalid-error':
      'The name must start and end with a letter or number, with single hyphens between them',
    'name-empty-error': 'The colour name cannot be empty',
    'severity-info': 'Severity colours cannot be renamed.',
    'name-reserved-error': 'The colour cannot be named "neutral"',
    color: 'Colour',
  },
  appearanceToggle: {
    label: 'Appearance',
    light: 'Light',
    dark: 'Dark',
  },
  colorGroup: {
    'see-more': 'See more about {{namespace}} {{color}}',
  },
  colorPreviewTokens: {
    title: 'Color Tokens',
    description:
      'Here you can see which tokens have been used to create the cards in the section above.',
  },
  colorContrasts: {
    title: 'Contrasts between colours',
    description:
      'Here are the contrasts between the different steps in the colour scales, and whether the colours meet WCAG requirements.',
    'aaa-description':
      'Text and background must have a contrast of at least 7:1 to meet the WCAG AAA requirement.',
    'aa-description':
      'Text and background must have a contrast of at least 4.5:1 to meet the WCAG AA requirement.',
    'aa18-description':
      'Text and background must have a contrast of at least 3:1 and a font size of 18 px or larger to meet the WCAG AA requirement.',
    'deco-description':
      'Does not meet any WCAG contrast requirements and should only be used for decorative purposes.',
    'text-vs-background': 'Text and Border against Background and Surface',
    'text-vs-background-desc':
      'When you switch between the color scales, you will see that the contrasts between the colors in the section below are almost identical. This means you only need to consider the contrasts for one color scale to understand how all of them work. Since the contrasts are consistent, you can also combine different colors across the scales.',
    'base-colors': 'Base colours',
    'base-colors-description':
      'The colours selected in the tool get the Base Default token in each colour scale. This means it is important to choose a colour that has over 3:1 contrast against surface colours if it is to be used as an important, meaningful colour. The tool also creates two contrast colours that can be safely used on top of the base colours. These contrast colours become either light or dark depending on the base colour.',
    'select-color': 'Select colour to see contrasts',
    'min-contrast': 'Required: {{ratio}}:1',
    'min-contrast-failed': 'Below the required {{ratio}}:1',
    'min-contrast-description':
      'The minimum contrast these steps should have against each other in every colour scale, either 3:1 or 4.5:1. The requirements come from the colour specification.',
  },
  borderRadius: {
    label: 'Border radius',
    suggested: 'Suggested base border radius',
    manual: 'Manual base border radius',
    'define-value': 'Define the base value for border radius',
    none: 'None',
    small: 'Small',
    medium: 'Medium',
    large: 'Large',
    full: 'Full',
  },
  overrides: {
    open: 'Token overrides',
    heading: 'Color Overrides',
    'invalid-hex': 'Enter a valid hex colour, for example #0062BA.',
    'color-picker': 'colour picker',
    description:
      'Override specific token colors for light and dark modes. Make sure to check contrasts after changes.',
  },
} satisfies typeof no;
