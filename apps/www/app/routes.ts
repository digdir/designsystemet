import {
  index,
  layout,
  prefix,
  type RouteConfig,
  route,
} from '@react-router/dev/routes';

export default [
  route('/slack', 'routes/slack.tsx', {
    id: 'slack-redirect',
  }),
  route('/api/search', 'routes/search.tsx', {
    id: 'api-search',
  }),
  route('/api/consent', 'routes/consent.tsx', {
    id: 'consent-action',
  }),
  ...prefix('/schemas', [
    route('/config/:version', 'routes/config-schema.tsx', {
      id: 'schemas-config',
    }),
    /* redirects to /schemas/config/:version */
    route('/cli/:version', 'routes/cli-schema.tsx', {
      id: 'schemas-cli',
    }),
  ]),
  layout('./layouts/root/layout.tsx', [
    ...prefix('/:lang', [
      index('routes/home/home.tsx', {
        id: 'home',
      }),
      ...prefix('/patterns', [
        layout('./layouts/patterns/layout.tsx', [
          route('', 'routes/patterns/patterns.tsx', {
            id: 'patterns-index',
          }),
          route('/:file', 'routes/patterns/page.tsx', {
            id: 'patterns-page',
          }),
        ]),
      ]),
      ...prefix('/blog', [
        layout('./layouts/blog/layout.tsx', [
          route('/', 'routes/blog/blog.tsx'),
        ]),
        layout('./layouts/blog/page.tsx', [
          route('/:file', 'routes/blog/page.tsx'),
        ]),
      ]),
      ...prefix('/fundamentals', [
        layout('./layouts/fundamentals/layout.tsx', [
          route('/', 'routes/fundamentals/fundamentals.tsx', {
            id: 'fundamentals-index',
          }),
          route('/*', 'routes/fundamentals/page.tsx', {
            id: 'fundamentals-page',
          }),
        ]),
      ]),
      ...prefix('/intro', [
        layout('./layouts/intro/layout.tsx', [
          route('/', 'routes/intro/intro.tsx', {
            id: 'intro-index',
          }),
          route('/*', 'routes/intro/page.tsx', {
            id: 'intro-page',
          }),
        ]),
      ]),
      ...prefix('/best-practices', [
        layout('./layouts/best-practices/layout.tsx', [
          route('/', 'routes/best-practices/best-practices.tsx', {
            id: 'best-practices-index',
          }),
          route('/*', 'routes/best-practices/page.tsx', {
            id: 'best-practices-page',
          }),
        ]),
      ]),
      layout('./layouts/components/layout.tsx', [
        route('/components', 'routes/components/components.tsx', {
          id: 'components',
        }),
        ...prefix('/components', [
          ...prefix('/docs/:component', [
            route('/*', 'routes/components/component.tsx', {
              id: 'components-page',
            }),
          ]),
          route('/*', 'routes/components/text.tsx', {
            id: 'component-text-page',
          }),
        ]),
      ]),
      ...prefix('/releases', [
        route('', 'routes/releases/releases.tsx', {
          id: 'releases',
        }),
        route('/:version', 'routes/releases/release.tsx', {
          id: 'release',
        }),
      ]),
      route('*', 'routes/not-found.tsx', {
        id: 'not-found-lang',
      }),
    ]),
    index('routes/not-found.tsx'),
    route('*', 'routes/not-found.tsx', {
      id: 'not-found',
    }),
  ]),
] satisfies RouteConfig;
