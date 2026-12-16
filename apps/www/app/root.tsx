import {
  data,
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  redirect,
  Scripts,
  ScrollRestoration,
  useLocation,
  useMatches,
  useRouteLoaderData,
} from 'react-router';
import type { Route } from './+types/root';
import '@internal/digdir/themes/digdir.css';
import '@digdir/designsystemet-css';
import './app.css';
import { Error404 } from '@internal/components';
import { useTranslation } from 'react-i18next';
import { SiteimproveScript } from './_components/siteimprove-script';
import { useChangeLanguage } from './_hooks/use-change-language';
import { designsystemetRedirects } from './_utils/redirects.server';

export const links = () => {
  return [
    {
      rel: 'stylesheet',
      href: 'https://altinncdn.no/fonts/inter/v4.1/inter-latin.css',
      integrity:
        'sha384-dMo4FR/05iqPHBhxdybPejGKOwjCpktk6XnfJDAOP4AyMh7JFC7cCWsnOKLv7tJF',
      crossOrigin: 'anonymous',
    },
  ];
};

export const meta = () => {
  return [
    {
      title: 'Designsystemet',
    },
    { description: 'En digital verktøykasse' },
  ];
};

export const loader = async ({ params, request }: Route.LoaderArgs) => {
  const url = new URL(request?.url || '');

  /* if the url is slack, then redirect to slack */
  if (url.pathname === '/slack') {
    return redirect(
      process.env.SLACK_INVITE_URL ?? 'https://designsystemet.no',
    );
  }

  const hasRedirect = designsystemetRedirects(url.pathname);

  const lang = params.lang === 'no' ? 'no' : params.lang === 'en' ? 'en' : 'no';

  // RR v8 prerenders HTML by requesting each route WITH a trailing slash. Skip
  // this canonicalizing redirect during prerender (IS_RR_BUILD_REQUEST), so those
  // requests render the page instead of a redirect stub pointing at the localhost
  // preview-server origin. The redirect still applies to real runtime requests.
  if (
    process.env.IS_RR_BUILD_REQUEST !== 'yes' &&
    url.pathname.match('/.*/$')
  ) {
    /* do this to make sure we keep params */
    url.pathname = url.pathname.replace(/\/+$/, '');
    return redirect(url.toString());
  }

  if (hasRedirect) {
    return hasRedirect;
  }

  const centerLinks = [
    {
      text: 'footer.about',
      url: `${lang}/intro/about-the-design-system`,
    },
    {
      text: 'changelog.title',
      url: `/${lang}/changelog`,
    },
    {
      text: 'footer.privacy',
      url: `${lang}/intro/privacy-policy`,
    },
    {
      text: 'footer.accessibility',
      url: 'https://uustatus.no/nb/erklaringer/publisert/faeb324d-9b3f-40b0-b715-92cac356a916',
    },
  ];

  const menu = [
    {
      name: 'navigation.intro',
      href: `/${lang}/intro`,
    },
    {
      name: 'navigation.fundamentals',
      href: `/${lang}/fundamentals`,
    },
    {
      name: 'navigation.components',
      href: `/${lang}/components`,
    },
    {
      name: 'navigation.patterns',
      href: `/${lang}/patterns`,
    },
    {
      name: 'navigation.best-practices',
      href: `/${lang}/best-practices`,
    },
    {
      name: 'navigation.blog',
      href: `/${lang}/blog`,
    },
    {
      name: 'navigation.theme-builder',
      href: `https://theme.designsystemet.no/${lang}`,
    },
  ];

  return data({
    lang: params.lang || 'no',
    documentationVersion: process.env.DOCUMENTATION_VERSION?.trim() || null,
    menu,
    centerLinks,
  });
};

type DocumentProps = {
  children: React.ReactNode;
};

function Document({ children }: DocumentProps) {
  const { i18n } = useTranslation();
  const { pathname } = useLocation();
  /* Archived documentation is served from its own host, where the pages differ from the ones on designsystemet.no */
  const isArchived =
    !!useRouteLoaderData<typeof loader>('root')?.documentationVersion;
  const path = pathname.replace(/\/+$/, '');
  /* Every page is also served as Markdown at its URL with `.md` added */
  const isNotFound = !!useMatches().at(-1)?.id.includes('not-found');
  const hasMarkdown =
    !!path && !path.split('/').pop()?.includes('.') && !isNotFound;

  return (
    <html
      lang={
        i18n.language !== 'no' && i18n.language !== 'en' ? 'no' : i18n.language
      }
      dir={i18n.dir(i18n.language)}
      data-color-scheme='auto'
    >
      <head>
        <meta charSet='utf-8' />
        <meta name='viewport' content='width=device-width, initial-scale=1' />
        <meta name='text-scale' content='scale' />
        <Links />
        {/* Without the query string, so that for example `?redirected-from=` is not seen as a page of its own */}
        {!isArchived && (
          <link rel='canonical' href={`https://designsystemet.no${path}`} />
        )}
        {hasMarkdown && (
          <link rel='alternate' type='text/markdown' href={`${path}.md`} />
        )}
        {!isArchived && (
          <link rel='describedby' type='text/plain' href='/llms.txt' />
        )}
        <Meta />
      </head>
      <body>
        <noscript>
          You need to enable JavaScript to run this app. If you are using a
          browser extension to block JavaScript, please disable it for this
          site.
        </noscript>
        {children}
        {/* This uses sessionStorage, but we deem it necessary to make navigation work as expected */}
        <ScrollRestoration />
        <Scripts />
        <SiteimproveScript />
      </body>
    </html>
  );
}

export default function App({ loaderData: { lang } }: Route.ComponentProps) {
  useChangeLanguage(lang);

  return (
    <Document>
      <Outlet />
    </Document>
  );
}

export function ErrorBoundary({ error, loaderData }: Route.ErrorBoundaryProps) {
  const { t } = useTranslation();
  const message = t('errors.default.title');
  let details = t('errors.default.details');
  let stack: string | undefined;

  if (!loaderData) {
    return <Error404 />;
  }

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      return <Error404 />;
    }
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <Document>
      <main id='main'>
        <h1>{message}</h1>
        <p>{details}</p>
        {stack && (
          <pre>
            <code>{stack}</code>
          </pre>
        )}
      </main>
    </Document>
  );
}
