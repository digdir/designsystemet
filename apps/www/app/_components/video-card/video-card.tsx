import { Card, Heading, Paragraph } from '@digdir/designsystemet-react';
import { RRLink } from '@internal/components';
import { VideoplayerIcon } from '@navikt/aksel-icons';
import { useTranslation } from 'react-i18next';
import classes from './video-card.module.css';

export type VideoCardProps = {
  title: string;
  description: string;
  imageUrl: string;
  videoUrl: string;
  /**
   * @default 2
   */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
};

export const VideoCard = ({
  title = 'The default title',
  description = 'The default description',
  imageUrl = '/img/city.webp',
  videoUrl = 'vimeo.com',
  headingLevel = 2,
}: VideoCardProps) => {
  const { t } = useTranslation();

  return (
    <Card className={classes['video-card']}>
      <Card.Block
        className={classes.image}
        style={{
          backgroundImage: `url(${imageUrl})`,
        }}
      />
      <Card.Block>
        <Heading level={headingLevel}>{title}</Heading>
        <Paragraph>{description}</Paragraph>
        <RRLink to={videoUrl}>
          <VideoplayerIcon aria-hidden />
          <span>
            {t('video.watch-video', {
              url: getVideoUrl(videoUrl),
            })}
          </span>
        </RRLink>
      </Card.Block>
    </Card>
  );
};

const getVideoUrl = (videoUrl: string) => {
  const url = new URL(videoUrl);
  return url.hostname;
};
