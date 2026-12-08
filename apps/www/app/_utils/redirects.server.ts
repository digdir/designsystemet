import { redirect } from 'react-router';
import { findRedirect, REDIRECT_PARAM } from './redirects';

const ONE_DAY = 60 * 60 * 24;

/** The old changelog page, which showed one version with `?version=` and filtered with these */
const CHANGELOG = /^\/(?:no|en)\/changelog$/;
const CHANGELOG_FILTERS = ['package', 'q'];

export const designsystemetRedirects = (
  pathname: string,
  /** Of the request. Only the old changelog page had any that are kept. */
  searchParams?: URLSearchParams,
) => {
  const match = findRedirect(pathname);
  if (!match) return null;

  const [destination, hash] = match.to.split('#');
  let [path, query] = destination.split('?');
  const search = new URLSearchParams(query);
  if (searchParams && CHANGELOG.test(match.from)) {
    // Each version now has its own page. One that does not exist gives a 404 there.
    const version = searchParams.get('version');
    if (version && /^[\w.-]+$/.test(version)) path += `/${version}`;
    else
      for (const key of CHANGELOG_FILTERS)
        for (const value of searchParams.getAll(key)) search.append(key, value);
  }
  search.set(REDIRECT_PARAM, match.from);
  const secondsLeft = Math.floor(
    (new Date(match.expires).getTime() - Date.now()) / 1000,
  );

  return redirect(`${path}?${search}${hash ? `#${hash}` : ''}`, {
    status: 301,
    headers: {
      /* Browsers cache a 301 indefinitely by default, which would keep the redirect alive past its expiry */
      'Cache-Control': `max-age=${Math.min(ONE_DAY, secondsLeft)}`,
    },
  });
};
