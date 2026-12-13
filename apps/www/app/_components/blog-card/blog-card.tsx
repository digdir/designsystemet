import {
  Card,
  CardBlock,
  type CardProps,
  Heading,
  Paragraph,
  Tag,
} from '@digdir/designsystemet-react';
import cl from 'clsx/lite';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AvatarStack } from '~/_components/avatar-stack/avatar-stack';
import { formatDate } from '~/_utils/date';
import classes from './blog-card.module.css';

type BlogCardProps = {
  title: string;
  desc: string;
  author?: string;
  date: string;
  image: string;
  href: string;
  featured?: boolean;
  level?: 2 | 3;
} & Omit<CardProps, 'color' | 'children'>;

export const BlogCard = ({
  title,
  desc,
  author,
  image,
  href,
  date,
  featured = false,
  className,
  level = 3,
  ...props
}: BlogCardProps) => {
  const { t, i18n } = useTranslation();
  return (
    <Card
      data-featured={featured}
      className={cl(classes.card, className)}
      data-color='neutral'
      asChild
      {...props}
    >
      <article>
        <CardBlock>
          <img
            src={image}
            alt=''
            className={classes.image}
            loading={featured ? 'eager' : 'lazy'}
          />
        </CardBlock>
        <CardBlock>
          <div className={classes.byline}>
            {featured && (
              <Tag data-color='accent' data-size='sm'>
                {t('blog.latest')}
              </Tag>
            )}
            <time dateTime={new Date(date).toISOString()}>
              {formatDate(date, i18n.language)}
            </time>
          </div>
          <Heading
            className={classes.heading}
            level={level}
            data-size={featured ? 'md' : 'sm'}
          >
            <Link to={href}>{title}</Link>
          </Heading>
          <Paragraph data-size={featured ? 'md' : 'sm'}>{desc}</Paragraph>
          {author && (
            <div className={classes.meta}>
              <AvatarStack authors={author} />
              {author}
            </div>
          )}
        </CardBlock>
      </article>
    </Card>
  );
};
