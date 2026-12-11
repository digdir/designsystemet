import { Card, Link as DsLink } from '@digdir/designsystemet-react';
import { Link } from 'react-router';
import classes from './component-card.module.css';

type ComponentCardProps = {
  title: string;
  image: string;
  url: string;
};

export const ComponentCard = ({ title, image, url }: ComponentCardProps) => {
  return (
    <Card asChild>
      <Link to={url}>
        <Card.Block>
          <img
            src={'/img/component-previews/' + image}
            alt={title}
            className={classes.image}
            aria-hidden='true'
          />
        </Card.Block>
        <DsLink asChild>
          <Card.Block data-size='lg'>{title}</Card.Block>
        </DsLink>
      </Link>
    </Card>
  );
};
