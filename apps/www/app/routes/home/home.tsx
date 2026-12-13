import { join } from 'node:path';
import {
  Button,
  Card,
  Heading,
  Link,
  Paragraph,
} from '@digdir/designsystemet-react';
import {
  ArrowRightIcon,
  BranchingIcon,
  CodeIcon,
  ComponentIcon,
  EnvelopeClosedIcon,
  ExternalLinkIcon,
  PaletteIcon,
  PersonChatIcon,
} from '@navikt/aksel-icons';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { BlogCard } from '~/_components/blog-card/blog-card';
import { Bronnoysund } from '~/_components/logos/bronnoysund';
import { Digdir } from '~/_components/logos/digdir';
import { Figma } from '~/_components/logos/figma';
import { KsDigital } from '~/_components/logos/ks-digital';
import { Mattilsynet } from '~/_components/logos/mattilsynet';
import { Udir } from '~/_components/logos/udir';
import {
  getFileFromContentDir,
  getFilesFromContentDir,
} from '~/_utils/files.server';
import { generateMetadata } from '~/_utils/metadata';
import i18nConf from '~/i18n';
import i18n from '~/i18next.server';
import type { Route } from './+types/home';
import classes from './home.module.css';
import { ThemePreview } from './theme-preview';

export const loader = async ({ params: { lang } }: Route.LoaderArgs) => {
  if (!i18nConf.supportedLngs.includes(lang)) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  /* Get all files in /content/blog for the lang we have selected */
  const files = getFilesFromContentDir(join('blog', lang));

  /* Filter out files that are not .mdx */
  const mdxFiles = files.filter((file) => file.relativePath.endsWith('.mdx'));

  /* Get titles and URLs for all files */
  const posts: {
    title: string;
    author: string;
    description: string;
    url: string;
    date: string;
    image: {
      src: string;
      alt: string;
    };
  }[] = [];

  /* Map over files to extract frontmatter without full MDX compilation */
  for (const file of mdxFiles) {
    const fileContent = getFileFromContentDir(
      join('blog', lang, file.relativePath),
    );

    // Parse frontmatter directly — much faster than bundleMDX.
    const fmMatch = fileContent.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const frontmatter: Record<string, string> = {};
    if (fmMatch) {
      for (const line of fmMatch[1].split('\n')) {
        const colonIdx = line.indexOf(':');
        if (colonIdx > 0) {
          const key = line.slice(0, colonIdx).trim();
          const val = line
            .slice(colonIdx + 1)
            .trim()
            .replace(/^['"]|['"]$/g, '');
          frontmatter[key] = val;
        }
      }
    }

    const title = frontmatter.title || file.relativePath.replace('.mdx', '');
    const url = file.relativePath.replace('.mdx', '');
    posts.push({
      title,
      author: frontmatter.author || 'Unknown Author',
      description: frontmatter.description || 'No description available',
      url,
      date: frontmatter.date || '2000-01-01',
      image: {
        src: frontmatter.imageSrc || '',
        alt: frontmatter.imageAlt || '',
      },
    });
  }

  /* Sort posts by date */
  posts.sort((a, b) => {
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  /* Get last 3 posts */
  posts.splice(3);

  const t = await i18n.getFixedT(lang);

  return {
    lang,
    posts,
    metadata: generateMetadata({
      title: t('frontpage.meta.title'),
      description: t('frontpage.meta.description'),
    }),
  };
};

export const meta: Route.MetaFunction = ({ loaderData }: Route.MetaArgs) => {
  if (!loaderData) {
    return [
      {
        title: 'Designsystemet',
      },
    ];
  }
  return loaderData.metadata;
};

export default function Home({
  loaderData: { lang, posts },
}: Route.ComponentProps) {
  const { t } = useTranslation();
  const resources = [
    {
      title: t('frontpage.figma.title'),
      description: t('frontpage.figma.description'),
      href: 'https://www.figma.com/community/file/1322138390374166141/designsystemet-core-ui-kit',
      color: 'brand1',
      icon: Figma,
    },
    {
      title: t('frontpage.code.title'),
      description: t('frontpage.code.description'),
      href: `/${lang}/fundamentals/code/setup`,
      color: 'brand3',
      icon: CodeIcon,
    },
    {
      title: t('frontpage.theme.title'),
      description: t('frontpage.theme.description'),
      href: `https://theme.designsystemet.no/${lang}`,
      color: 'brand2',
      icon: PaletteIcon,
    },
  ] as const;

  return (
    <div className='l-content-container' id='main' data-color='accent'>
      <div className={classes.hero} data-color='neutral'>
        <div>
          <Heading level={1} className={classes.title}>
            {t('frontpage.heading')}{' '}
            <span data-color='accent'>{t('frontpage.emphasis')}</span>
          </Heading>
          <Paragraph data-size='lg'>{t('frontpage.description')}</Paragraph>
          <div className={classes.actions} data-color='accent'>
            <Button asChild>
              <RouterLink to='fundamentals'>
                {t('frontpage.start')} <ArrowRightIcon aria-hidden />
              </RouterLink>
            </Button>
            <Button asChild variant='secondary'>
              <RouterLink to='components'>
                <ComponentIcon aria-hidden /> {t('frontpage.components')}
              </RouterLink>
            </Button>
          </div>
        </div>
        <ThemePreview />
      </div>

      <div className={classes.grid}>
        {resources.map(({ title, description, href, color, icon: Icon }) => (
          <Card
            key={href}
            asChild
            data-color='neutral'
            className={classes.resource}
          >
            <article>
              <Icon aria-hidden data-color={color} />
              <Heading level={2} data-size='sm'>
                <RouterLink to={href}>
                  {title}
                  {href.startsWith('https:') ? (
                    <ExternalLinkIcon aria-hidden />
                  ) : (
                    <ArrowRightIcon aria-hidden />
                  )}
                </RouterLink>
              </Heading>
              <Paragraph data-size='sm'>{description}</Paragraph>
            </article>
          </Card>
        ))}
      </div>

      <section className={classes.guides} data-color='neutral'>
        <div>
          <Heading level={2} data-size='md'>
            {t('frontpage.guides.title')}
          </Heading>
          <Paragraph>{t('frontpage.guides.description')}</Paragraph>
        </div>
        <div>
          {[
            ['patterns', t('frontpage.guides.patterns')],
            ['components/accessibility', t('frontpage.guides.accessibility')],
            ['best-practices', t('frontpage.guides.practices')],
          ].map(([url, title]) => (
            <Link key={url} asChild data-color='accent'>
              <RouterLink to={url}>
                {title}
                <ArrowRightIcon aria-hidden />
              </RouterLink>
            </Link>
          ))}
        </div>
      </section>

      <section className={classes.news}>
        <div className={classes.newsHeader}>
          <Heading level={2} data-size='md' data-color='neutral'>
            {t('frontpage.latest-news.title')}
          </Heading>
          <Link asChild>
            <RouterLink to='blog'>
              {t('frontpage.latest-news.seeAllPosts')}{' '}
              <ArrowRightIcon aria-hidden />
            </RouterLink>
          </Link>
        </div>
        <div className={classes.grid}>
          {posts.map((post) => (
            <BlogCard
              key={post.url}
              title={post.title}
              desc={post.description}
              author={post.author}
              href={`blog/${post.url}`}
              image={post.image.src}
              date={post.date}
            />
          ))}
        </div>
      </section>
      <section className={classes.community} data-color='neutral'>
        <Heading level={2} data-size='md'>
          {t('frontpage.community.title')}
        </Heading>
        <Paragraph>
          {t('frontpage.community.description')}{' '}
          <Link asChild data-color='accent'>
            <RouterLink to='intro/about-the-design-system'>
              {t('frontpage.community.about')}
            </RouterLink>
          </Link>
        </Paragraph>
        <div className={classes.logos}>
          <Digdir role='img' aria-label='Digitaliseringsdirektoratet' />
          <Mattilsynet role='img' aria-label='Mattilsynet' />
          <KsDigital role='img' aria-label='KS Digital' />
          <Udir role='img' aria-label='Utdanningsdirektoratet' />
          <Bronnoysund role='img' aria-label='Brønnøysundregistrene' />
        </div>
        <div className={classes.actions} data-color='accent'>
          <Link href='/slack'>
            <PersonChatIcon aria-hidden />
            {t('frontpage.community.slack')}
          </Link>
          <Link href='https://github.com/digdir/designsystemet'>
            <BranchingIcon aria-hidden />
            {t('frontpage.community.github')}
          </Link>
          <Link href='mailto:designsystem@digdir.no'>
            <EnvelopeClosedIcon aria-hidden />
            {t('frontpage.community.email')}
          </Link>
        </div>
      </section>
    </div>
  );
}
