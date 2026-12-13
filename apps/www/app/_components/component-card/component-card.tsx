import { ArrowRightIcon } from '@navikt/aksel-icons';
import cl from 'clsx/lite';

import { Link } from 'react-router';
import classes from './component-card.module.css';

type ComponentCardProps = {
  title: string;
  image: string;
  url: string;
};

const ComponentCard = ({ title, image, url }: ComponentCardProps) => {
  return (
    <Link
      to={url}
      className={cl(classes.card, 'ds-focus')}
      data-color='neutral'
    >
      <img
        src={'/img/component-previews/' + image}
        alt=''
        className={classes.image}
        loading='lazy'
      />
      <div className={classes.title}>
        {title} <ArrowRightIcon aria-hidden />
      </div>
    </Link>
  );
};

export { ComponentCard };
