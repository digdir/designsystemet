import { useTranslation } from 'react-i18next';
import { ExampleFigure } from '~/_components/example-figure/example-figure';
import classes from './color-name-anatomy.module.css';

const PARTS = [
  { key: 'name', value: 'success' },
  { key: 'group', value: 'border' },
  { key: 'variant', value: 'default' },
] as const;

type ColorNameAnatomyProps = {
  caption?: string;
};

/**
 * The parts of a color name, shown on `success-border-default`,
 * with a swatch of the color from the site's theme.
 */
export const ColorNameAnatomy = ({ caption }: ColorNameAnatomyProps) => {
  const { t } = useTranslation();
  const [color, group, variant] = PARTS.map(({ value }) => value);

  return (
    <ExampleFigure caption={caption} className={classes.card}>
      <div className={classes.anatomy} data-color='neutral' aria-hidden>
        <span
          className={classes.swatch}
          data-color={color}
          style={{ background: `var(--ds-color-${group}-${variant})` }}
        />
        <code className={classes.name}>
          {PARTS.map(({ key, value }, index) => (
            <span key={key}>
              {index > 0 && <span className={classes.separator}>-</span>}
              <span className={classes.value}>
                {value}
                <span className={classes.label}>
                  {t(`color-name-anatomy.${key}`)}
                </span>
              </span>
            </span>
          ))}
        </code>
      </div>
      <p className='ds-sr-only'>
        <code>{`${color}-${group}-${variant}`}</code>:{' '}
        {PARTS.map(
          ({ key, value }) => `${t(`color-name-anatomy.${key}`)} ${value}`,
        ).join(', ')}
      </p>
    </ExampleFigure>
  );
};
