import { join } from 'node:path';
import { Card, Heading, Paragraph } from '@digdir/designsystemet-react';
import { RRLink } from '@internal/components';
import cl from 'clsx';
import { useTranslation } from 'react-i18next';
import { AvatarStack } from '~/_components/avatar-stack/avatar-stack';
import { Image } from '~/_components/image/image';
import { MDXComponents } from '~/_components/mdx-components/mdx-components';
import { formatDate } from '~/_utils/date';
import { getFileFromContentDir } from '~/_utils/files.server';
import { generateFromMdx } from '~/_utils/generate-from-mdx';
import { getStories } from '~/_utils/get-stories.server';
import { generateMetadata } from '~/_utils/metadata';
import type { Route } from './+types/page';
import classes from './page.module.css';

export const loader = async ({ params }: Route.LoaderArgs) => {
  const file = params.file;

  if (!file) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  // Read the file content
  const fileContent = getFileFromContentDir(
    join('blog', params.lang, `${file}.mdx`),
  );

  if (!fileContent) {
    throw new Response('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
  }

  const stories = await getStories({
    path: join('blog', params.lang, `${file}.stories.tsx`),
  });

  // Generate the MDX content
  const result = await generateFromMdx(fileContent);

  return {
    name: params.file,
    code: result.code,
    frontmatter: result.frontmatter,
    lang: params.lang,
    stories,
  };
};

export const meta = ({ loaderData }: Route.MetaArgs) => {
  if (!loaderData)
    return [
      {
        title: 'Designsystemet',
      },
    ];
  const {
    frontmatter: { title, description, imageSrc },
  } = loaderData;
  return generateMetadata({
    title,
    description,
    image: imageSrc,
  });
};

export default function Blog({
  loaderData: {
    frontmatter: {
      title,
      author,
      date,
      description,
      imageSrc,
      imageAlt,
      imageCaption,
    },
    code,
    lang,
  },
}: Route.ComponentProps) {
  const { t } = useTranslation();

  return (
    <div className={cl('l-breakout-grid u-rich-text', classes.content)}>
      <img
        draggable='false'
        className={classes.decoration}
        src='/img/figures/third.svg'
        alt=''
        data-variant='1'
      />
      <img
        draggable='false'
        className={classes.decoration}
        src='/img/figures/third.svg'
        alt=''
        data-variant='2'
      />
      <div className={classes.intro}>
        <Heading level={1} data-size='lg'>
          {title}
        </Heading>
        <Paragraph className={classes.ingress} data-size='lg' variant='long'>
          {description}
        </Paragraph>
        <div data-size='sm' className={classes.meta}>
          <AvatarStack aria-label={t('contributors')} authors={author} />
          <span className={classes.authors}>{author}</span>
          <span className={classes.date}>{formatDate(date, lang)}</span>
        </div>
      </div>
      <Image
        className={classes.featuredImage}
        src={imageSrc}
        alt={imageAlt}
        caption={imageCaption}
        boxShadow={false}
      />

      <MDXComponents code={code} />
      <img
        draggable='false'
        className={classes.decoration}
        src='/img/figures/third.svg'
        alt=''
        data-variant='3'
      />
      <img
        draggable='false'
        className={classes.decoration}
        src='/img/figures/third.svg'
        alt=''
        data-variant='4'
      />
      <Card
        variant='tinted'
        data-color='brand1'
        className={classes.wantToWrite}
      >
        <Heading level={3} data-size='xs'>
          {t('blog.write.title')}
        </Heading>
        <Paragraph data-size='sm'>
          {t('blog.write.description')}
          <RRLink to='https://designsystemet.no/slack' target='_blank'>
            {t('blog.write.slack')}
          </RRLink>{' '}
          {t('blog.write.or')}{' '}
          <RRLink to='mailto:designsystem@digdir.no' target='_blank'>
            {t('blog.write.email')}
          </RRLink>
        </Paragraph>
      </Card>
    </div>
  );
}
