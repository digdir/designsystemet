import { redirect } from 'react-router';

export const designsystemetRedirects = (pathname: string) => {
  const redirectUrl = redirects.find(
    (r) =>
      r.from === pathname.toLowerCase() ||
      r.from + '/' === pathname.toLowerCase(),
  );
  if (redirectUrl) {
    return redirect(redirectUrl.to, {
      status: 301,
    });
  }
  return null;
};

type Redirect = {
  from: string;
  to: string;
};

const redirects: Redirect[] = [
  /* The changelogs of the code packages and of Figma are now one page, filtered by package */
  { from: '/changelog', to: '/no/changelog' },
  { from: '/no/components/changelog', to: '/no/changelog' },
  { from: '/en/components/changelog', to: '/en/changelog' },
  {
    from: '/no/fundamentals/figma/changelog',
    to: '/no/changelog?package=figma-ui-kit&package=figma-plugin',
  },
  {
    from: '/en/fundamentals/figma/changelog',
    to: '/en/changelog?package=figma-ui-kit&package=figma-plugin',
  },
  {
    from: '/komponenter',
    to: '/no/components',
  },
  {
    from: '/bloggen',
    to: '/no/blog',
  },
  {
    from: '/god-praksis',
    to: '/no/best-practices',
  },
  {
    from: '/monstre',
    to: '/no/patterns',
  },
  {
    from: '/grunnleggende',
    to: '/no/fundamentals',
  },
  {
    from: '/no/fundamentals/introduction/values',
    to: '/no/intro/collaboration#values',
  },
  {
    from: '/no/fundamentals/design-tokens/variables',
    to: '/no/fundamentals/design-elements/variables',
  },
  {
    from: '/en/fundamentals/design-tokens/variables',
    to: '/en/fundamentals/design-elements/variables',
  },
  {
    from: '/no/fundamentals/design-tokens/colors',
    to: '/no/fundamentals/design-elements/colors',
  },
  {
    from: '/en/fundamentals/design-tokens/colors',
    to: '/en/fundamentals/design-elements/colors',
  },
  {
    from: '/no/fundamentals/design-tokens/sizes-and-spacing',
    to: '/no/fundamentals/theme/sizes-and-spacing',
  },
  {
    from: '/en/fundamentals/design-tokens/sizes-and-spacing',
    to: '/en/fundamentals/theme/sizes-and-spacing',
  },
  {
    from: '/no/fundamentals/design-elements/sizes-and-spacing',
    to: '/no/fundamentals/theme/sizes-and-spacing',
  },
  {
    from: '/en/fundamentals/design-elements/sizes-and-spacing',
    to: '/en/fundamentals/theme/sizes-and-spacing',
  },
  {
    from: '/no/fundamentals/design-tokens/typography',
    to: '/no/fundamentals/design-elements/typography',
  },
  {
    from: '/en/fundamentals/design-tokens/typography',
    to: '/en/fundamentals/design-elements/typography',
  },
  {
    from: '/no/fundamentals/design-tokens/shadows',
    to: '/no/fundamentals/design-elements/shadows',
  },
  {
    from: '/en/fundamentals/design-tokens/shadows',
    to: '/en/fundamentals/design-elements/shadows',
  },
  {
    from: '/no/fundamentals/resources/icons',
    to: '/no/fundamentals/design-elements/icons',
  },
  {
    from: '/en/fundamentals/resources/icons',
    to: '/en/fundamentals/design-elements/icons',
  },
  {
    from: '/en/fundamentals/themebuilder/own-theme',
    to: '/en/fundamentals/start-here/own-theme',
  },
  {
    from: '/no/fundamentals/themebuilder/own-theme',
    to: '/no/fundamentals/start-here/own-theme',
  },

  {
    from: '/en/fundamentals/introduction/get-started',
    to: '/en/fundamentals',
  },
  {
    from: '/no/fundamentals/introduction/get-started',
    to: '/no/fundamentals',
  },

  {
    from: '/en/fundamentals/introduction/about-the-design-system',
    to: '/en/intro/about-the-design-system',
  },
  {
    from: '/no/fundamentals/introduction/about-the-design-system',
    to: '/no/intro/about-the-design-system',
  },

  {
    from: '/en/fundamentals/introduction/collaboration',
    to: '/en/intro/collaboration',
  },
  {
    from: '/no/fundamentals/introduction/collaboration',
    to: '/no/intro/collaboration',
  },

  {
    from: '/en/fundamentals/introduction/accessibility',
    to: '/en/components/accessibility',
  },
  {
    from: '/no/fundamentals/introduction/accessibility',
    to: '/no/components/accessibility',
  },
  {
    from: '/en/intro/accessibility',
    to: '/en/components/accessibility',
  },
  {
    from: '/no/intro/accessibility',
    to: '/no/components/accessibility',
  },

  {
    from: '/en/fundamentals/design-elements/colors',
    to: '/en/fundamentals/theme/colors',
  },
  {
    from: '/no/fundamentals/design-elements/colors',
    to: '/no/fundamentals/theme/colors',
  },

  {
    from: '/en/fundamentals/design-elements/sizes-and-spacing',
    to: '/en/fundamentals/theme/sizes-and-spacing',
  },
  {
    from: '/no/fundamentals/design-elements/sizes-and-spacing',
    to: '/no/fundamentals/theme/sizes-and-spacing',
  },

  {
    from: '/en/fundamentals/design-elements/typography',
    to: '/en/fundamentals/theme/typography',
  },
  {
    from: '/no/fundamentals/design-elements/typography',
    to: '/no/fundamentals/theme/typography',
  },

  {
    from: '/en/fundamentals/design-elements/shadows',
    to: '/en/fundamentals/theme/shadows',
  },
  {
    from: '/no/fundamentals/design-elements/shadows',
    to: '/no/fundamentals/theme/shadows',
  },

  {
    from: '/en/fundamentals/design-elements/icons',
    to: '/en/fundamentals/theme/icons',
  },
  {
    from: '/no/fundamentals/design-elements/icons',
    to: '/no/fundamentals/theme/icons',
  },

  {
    from: '/en/fundamentals/figma/get-started',
    to: '/en/fundamentals/start-here/preparations#figma',
  },
  {
    from: '/no/fundamentals/figma/get-started',
    to: '/no/fundamentals/start-here/preparations#figma',
  },
  {
    from: '/en/fundamentals/figma/new-component',
    to: '/en/fundamentals/figma/variables-in-figma',
  },
  {
    from: '/no/fundamentals/figma/new-component',
    to: '/no/fundamentals/figma/variables-in-figma',
  },

  {
    from: '/en/fundamentals/figma/get-started',
    to: '/en/fundamentals/start-here/preparations#figma',
  },
  {
    from: '/no/fundamentals/figma/get-started',
    to: '/no/fundamentals/start-here/preparations#figma',
  },
  {
    from: '/no/fundamentals/code/react',
    to: '/no/fundamentals/code/setup',
  },
  {
    from: '/no/fundamentals/code/other-frameworks',
    to: '/no/fundamentals/code/setup',
  },
  {
    from: '/en/fundamentals/code/react',
    to: '/en/fundamentals/code/setup',
  },
  {
    from: '/en/fundamentals/code/other-frameworks',
    to: '/en/fundamentals/code/setup',
  },
  /* Removed in v2 */
  {
    from: '/no/components/docs/search',
    to: '/no/blog/search-is-being-removed-what-should-you-do',
  },
  {
    from: '/no/components/docs/search/overview',
    to: '/no/blog/search-is-being-removed-what-should-you-do',
  },
  {
    from: '/no/components/docs/search/code',
    to: '/no/blog/search-is-being-removed-what-should-you-do',
  },
  {
    from: '/no/components/docs/search/accessibility',
    to: '/no/blog/search-is-being-removed-what-should-you-do',
  },
  {
    from: '/no/components/utilities/roving-focus',
    to: '/no/components/utilities/focusgroup',
  },
  {
    from: '/no/components/utilities/use-synchronized-animation',
    to: '/no/blog/v2-preparing#usesynchronizedanimation',
  },
  /* Removed in v2 */
  {
    from: '/en/components/docs/search',
    to: '/en/blog/search-is-being-removed-what-should-you-do',
  },
  {
    from: '/en/components/docs/search/overview',
    to: '/en/blog/search-is-being-removed-what-should-you-do',
  },
  {
    from: '/en/components/docs/search/code',
    to: '/en/blog/search-is-being-removed-what-should-you-do',
  },
  {
    from: '/en/components/docs/search/accessibility',
    to: '/en/blog/search-is-being-removed-what-should-you-do',
  },
  {
    from: '/en/components/utilities/roving-focus',
    to: '/en/components/utilities/focusgroup',
  },
  {
    from: '/en/components/utilities/use-synchronized-animation',
    to: '/en/blog/v2-preparing#usesynchronizedanimation',
  },
];
