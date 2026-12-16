import { Alert, Card, Heading, Paragraph } from '@digdir/designsystemet-react';
import { CheckmarkCircleFillIcon } from '@navikt/aksel-icons';
import type { MigrationInfo } from '../../../types';
import { ProgressView } from '../progress/progress';
import { formatDate, updateStatus } from '../steps';
import classes from './choose.module.css';

/** Choose a migration: what a migration is, then the migrations, or why they couldn't be listed. */
export function ChooseStep({
  available,
  listError,
  onChoose,
}: {
  /** Null until the plugin has listed them. */
  available: MigrationInfo[] | null;
  listError?: string;
  onChoose: (migration: MigrationInfo) => void;
}): React.JSX.Element {
  return (
    <>
      <Paragraph>
        A migration changes which variables the UI kit’s components use, to
        match a release of the UI kit. You see what changes before anything is
        applied.
      </Paragraph>
      {listError ? (
        <Alert data-color='danger'>
          Couldn’t list the migrations: {listError}
        </Alert>
      ) : !available ? (
        <ProgressView title='Loading migrations' level={3} progress={null} />
      ) : available.length > 0 ? (
        <MigrationList available={available} onChoose={onChoose} />
      ) : (
        <Paragraph>There are no migrations yet.</Paragraph>
      )}
    </>
  );
}

/** The UI kit updates as cards, oldest first, each with its status in this file. Choosing one goes on with it. */
function MigrationList({
  available,
  onChoose,
}: {
  available: MigrationInfo[];
  onChoose: (migration: MigrationInfo) => void;
}): React.JSX.Element {
  return (
    <div className={classes.list}>
      {available.map((migration) => (
        <Card key={migration.id} asChild className={classes.card}>
          <button type='button' onClick={() => onChoose(migration)}>
            <Heading level={3} data-size='xs'>
              {migration.title}
            </Heading>
            <Paragraph data-size='sm'>{migration.description}</Paragraph>
            {migration.appliedAt ? (
              <Paragraph
                data-size='sm'
                data-color='success'
                className={classes.applied}
              >
                <CheckmarkCircleFillIcon aria-hidden />
                {updateStatus(migration, formatDate)}
              </Paragraph>
            ) : (
              <Paragraph data-size='sm' className={classes.status}>
                {updateStatus(migration, formatDate)}
              </Paragraph>
            )}
          </button>
        </Card>
      ))}
    </div>
  );
}
