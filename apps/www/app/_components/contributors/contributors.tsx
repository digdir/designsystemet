import { Card, Heading, List } from '@digdir/designsystemet-react';
import { useTranslation } from 'react-i18next';

import classes from './contributors.module.css';

type ContributorsProps = {
  authors: string[];
  headingLevel?: 2 | 3 | 4;
};

export const Contributors = ({
  authors,
  headingLevel = 3,
}: ContributorsProps) => {
  const { t } = useTranslation();
  return (
    <Card asChild data-color='neutral' className={classes.container}>
      <section>
        <img
          src='/img/diamond-logo.svg'
          alt='Designsystemet logo'
          className={classes.logo}
        />

        <div>
          <Heading level={headingLevel} data-size='2xs'>
            {t('contributors')}
          </Heading>
          <List.Unordered data-size='sm' className={classes.meta}>
            {authors?.map((author, index) => (
              <List.Item key={index}>{author}</List.Item>
            ))}
          </List.Unordered>
        </div>
      </section>
    </Card>
  );
};
