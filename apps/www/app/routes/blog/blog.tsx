import {
  Field,
  Input,
  Label,
  Link,
  EXPERIMENTAL_Suggestion as Suggestion,
} from '@digdir/designsystemet-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BlogCard } from '~/_components/blog-card/blog-card';
import { getBlogPosts } from '~/_utils/config/get-blog-posts';
import { generateMetadata } from '~/_utils/metadata';
import i18nConf from '~/i18n';
import type { Route } from './+types/blog';
import classes from './blog.module.css';

export const loader = async ({ params: { lang } }: Route.LoaderArgs) => {
  if (!lang) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  if (!i18nConf.supportedLngs.includes(lang)) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  return getBlogPosts(lang);
};

export const meta: Route.MetaFunction = ({ loaderData, location }) => {
  if (!loaderData) return [{ title: 'Designsystemet' }];
  return generateMetadata({
    ...loaderData.metadata,
    pathname: location.pathname,
  });
};

export const links: Route.LinksFunction = () => [
  ...i18nConf.supportedLngs.flatMap((lang) => [
    {
      rel: 'alternate',
      type: 'application/rss+xml',
      title: `RSS - ${lang}`,
      href: `/${lang}/blog/feed.rss`,
      hrefLang: lang,
    },
    {
      rel: 'alternate',
      type: 'application/atom+xml',
      title: `Atom - ${lang}`,
      href: `/${lang}/blog/feed.atom`,
      hrefLang: lang,
    },
  ]),
];

export default function Blog({
  loaderData: { lang, posts },
}: Route.ComponentProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const results = term
    ? posts.filter(({ title, description, author, searchTerms }) =>
        [title, description, author, ...searchTerms].some((value) =>
          value.toLowerCase().includes(term),
        ),
      )
    : posts;

  return (
    <>
      <div className={classes.toolbar} data-color='neutral'>
        <search>
          <Field data-size='sm' className={classes.filter}>
            <Label>{t('blog.search')}</Label>
            <Suggestion>
              <Input
                type='search'
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <Suggestion.Clear onClick={() => setQuery('')} />
            </Suggestion>
          </Field>
        </search>
        <div className={classes.feeds} data-color='accent'>
          {t('blog.subscribe')}
          <Link href={`/${lang}/blog/feed.rss`}>RSS</Link>
          <Link href={`/${lang}/blog/feed.atom`}>Atom</Link>
        </div>
      </div>
      <div role='status' className={classes.status}>
        {term &&
          (results.length
            ? t('blog.matches', { count: results.length })
            : t('blog.empty'))}
      </div>
      <div className={classes.posts}>
        {results.map((post, index) => {
          return (
            <BlogCard
              key={post.url}
              title={post.title}
              desc={post.description}
              author={post.author}
              date={post.date}
              image={post.image.src}
              href={post.url}
              featured={!term && index === 0}
              level={2}
            />
          );
        })}
      </div>
    </>
  );
}
