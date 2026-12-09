import {
  Button,
  Input,
  ToggleGroup,
  Tooltip,
} from '@digdir/designsystemet-react';
import { LaptopIcon, MobileSmallIcon } from '@navikt/aksel-icons';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ExampleFigure } from '~/_components/example-figure/example-figure';
import classes from './size-examples.module.css';

type Measurement = { height: string; fontSize: string };

/**
 * Reads the rendered height and font size of an element.
 * The sizes are calculated in CSS from the theme, so the browser is the only place that knows them.
 */
const useMeasurement = (ref: RefObject<HTMLElement | null>) => {
  const [measurement, setMeasurement] = useState<Measurement>();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      const height = `${Math.round(element.getBoundingClientRect().height)}px`;
      const fontSize = `${Math.round(Number.parseFloat(getComputedStyle(element).fontSize))}px`;
      // Keep the same object when nothing changed, so React skips the render
      setMeasurement((previous) =>
        previous?.height === height && previous.fontSize === fontSize
          ? previous
          : { height, fontSize },
      );
    };

    // The observer also reports the size when it starts observing
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return measurement;
};

/** A bracket next to a component, with its measured height */
const HeightMarker = ({ height }: { height?: string }) => {
  const { t } = useTranslation();

  return (
    <div className={classes.heightMarker} data-color='brand2'>
      <span className={classes.bracket} aria-hidden />
      <span className={classes.measurement}>
        {height && (
          <>
            <span className='ds-sr-only'>{t('size-examples.height')} </span>
            {height}
          </>
        )}
      </span>
    </div>
  );
};

const sizes = { sm: 'Small', md: 'Medium', lg: 'Large' } as const;

/** The color of each size's dashed outline in ComponentSizeMix, and of its legend */
const markColors = { md: 'success', lg: 'brand2' } as const;

/** The dashed outline, as its own element so `data-color` doesn't change the components it surrounds */
const MarkOutline = ({ size }: { size: keyof typeof markColors }) => (
  <span
    className={classes.markOutline}
    data-color={markColors[size]}
    aria-hidden
  />
);
type Size = keyof typeof sizes;

const ButtonSize = ({ size }: { size: Size }) => {
  const { t } = useTranslation();
  const ref = useRef<HTMLButtonElement>(null);
  const measurement = useMeasurement(ref);

  return (
    <div className={classes.size}>
      <span>{sizes[size]}</span>
      <div className={classes.measured}>
        <Button ref={ref} data-size={size}>
          {t('size-examples.button')}
        </Button>
        <HeightMarker height={measurement?.height} />
      </div>
      <span className={classes.fontSize} data-color='neutral'>
        {measurement &&
          t('size-examples.font-size', { size: measurement.fontSize })}
      </span>
    </div>
  );
};

type SizeExampleProps = { caption?: string };

/** A button in each component size, with the height and font size it actually renders with */
export const ComponentSizes = ({ caption }: SizeExampleProps) => (
  <ExampleFigure caption={caption} className={classes.sizes}>
    {(Object.keys(sizes) as Size[]).map((size) => (
      <ButtonSize key={size} size={size} />
    ))}
  </ExampleFigure>
);

/** Medium components next to each other, to show that they share the same height */
export const ComponentSizeBalance = ({ caption }: SizeExampleProps) => {
  const { t } = useTranslation();
  const ref = useRef<HTMLButtonElement>(null);
  const measurement = useMeasurement(ref);

  return (
    <ExampleFigure caption={caption} className={classes.balance}>
      <span className={classes.title}>{t('size-examples.medium-title')}</span>
      <div className={classes.components} data-size='md'>
        <Input
          className={classes.input}
          aria-label={t('size-examples.input')}
          defaultValue={t('size-examples.input')}
        />
        <ToggleGroup
          aria-label={t('size-examples.device')}
          defaultValue='desktop'
        >
          <Tooltip content={t('size-examples.desktop')}>
            <ToggleGroup.Item value='desktop'>
              <LaptopIcon aria-hidden />
            </ToggleGroup.Item>
          </Tooltip>
          <Tooltip content={t('size-examples.mobile')}>
            <ToggleGroup.Item value='mobile'>
              <MobileSmallIcon aria-hidden />
            </ToggleGroup.Item>
          </Tooltip>
        </ToggleGroup>
        <Input
          className={classes.search}
          type='search'
          aria-label={t('size-examples.search')}
          placeholder={t('size-examples.search')}
        />
        {/* The marker stays with the button when the row wraps */}
        <div className={classes.measured}>
          <Button ref={ref}>{t('size-examples.button')}</Button>
          <HeightMarker height={measurement?.height} />
        </div>
      </div>
    </ExampleFigure>
  );
};

/**
 * A page where the search is Large and the header is Medium.
 * The page is an illustration, so it is `inert` to keep it out of the tab order.
 */
export const ComponentSizeMix = ({ caption }: SizeExampleProps) => {
  const { t } = useTranslation();

  return (
    <ExampleFigure caption={caption} className={classes.mix}>
      <div className={classes.page} inert>
        {/* Neutral on their own, so the components keep the page's color */}
        <span
          className={classes.pageBackground}
          data-color='neutral'
          aria-hidden
        />
        <div className={classes.pageHeader} data-size='md'>
          <span
            className={classes.placeholderAvatar}
            data-color='neutral'
            aria-hidden
          />
          <span
            className={classes.placeholderText}
            data-color='neutral'
            aria-hidden
          />
          <div className={classes.marked}>
            <MarkOutline size='md' />
            <Button>{t('size-examples.new-user')}</Button>
            <Button variant='secondary'>{t('size-examples.log-in')}</Button>
          </div>
        </div>
        <span
          className={classes.pageDivider}
          data-color='neutral'
          aria-hidden
        />
        <div className={classes.pageMain} data-size='lg'>
          <span
            className={classes.placeholderText}
            data-color='neutral'
            aria-hidden
          />
          <div className={classes.marked}>
            <MarkOutline size='lg' />
            <Input
              className={classes.search}
              type='search'
              aria-label={t('size-examples.search')}
            />
            <Button>{t('size-examples.search')}</Button>
          </div>
        </div>
      </div>
      <ul className={classes.legend}>
        {(['md', 'lg'] as const).map((size) => (
          <li key={size}>
            {/* The color on its own, so the text keeps the page's color */}
            <span
              className={classes.legendMark}
              data-color={markColors[size]}
            />
            {sizes[size]}
          </li>
        ))}
      </ul>
    </ExampleFigure>
  );
};
