import {
  Button,
  Card,
  Divider,
  Field,
  Heading,
  Input,
  Label,
  Paragraph,
  ValidationMessage,
} from '@digdir/designsystemet-react';
import { SparklesIcon } from '@navikt/aksel-icons';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ExampleFigure } from '~/_components/example-figure/example-figure';
import type no from '~/locales/no';
import classes from './color-usage-example.module.css';

type Note = {
  /** The color step, as in the CSS variable `--ds-color-<name>` */
  name: string;
  /** The color scale, when it isn't the one set with `data-color` on the form */
  color?: 'danger';
  /** The `data-note` of the element the line points at */
  target: string;
  /** What the color is used on, as a key in `color-usage.parts`, shown in the list under the example */
  part: keyof (typeof no)['color-usage']['parts'];
  /**
   * `left`: a straight line into the element's left edge, with the label at the same height.
   * `above`/`below`: the label sits above or below, and the line turns down or up into the element.
   * `icon`: a straight line into the icon of a validation message.
   * `gap`: a short line into the empty space above the element.
   */
  side: 'left' | 'above' | 'below' | 'icon' | 'gap';
  /** Where on the element's width an `above`/`below` line meets it, from 0 to 1 */
  at?: number;
  /** How far the label sits from the point it points at, in px */
  offset?: number;
  /** Put the numbered marker above this element instead, at `at` of its width, when the usual spot would cover what it points at */
  markerAbove?: { target: string; at: number };
};

/**
 * Every color the example shows, top to bottom.
 * The colors are the ones the components use in `@digdir/designsystemet-css`, so check them there when the CSS changes.
 */
const NOTES: Note[] = [
  {
    name: 'surface-active',
    target: 'ai-icon',
    part: 'ai-icon',
    side: 'above',
    at: 0.5,
    offset: -26,
  },
  {
    name: 'surface-tinted',
    target: 'card',
    part: 'card',
    side: 'left',
    offset: 18,
  },
  { name: 'text-muted', target: 'eyebrow', part: 'eyebrow', side: 'left' },
  { name: 'text-default', target: 'title', part: 'title', side: 'left' },
  { name: 'border-muted', target: 'username', part: 'username', side: 'left' },
  {
    name: 'background-default',
    target: 'password-field',
    part: 'page',
    side: 'gap',
  },
  {
    name: 'text-subtle',
    color: 'danger',
    target: 'password',
    part: 'password',
    side: 'left',
  },
  {
    name: 'text-subtle',
    color: 'danger',
    target: 'error',
    part: 'error-text',
    side: 'icon',
  },
  {
    name: 'surface-tinted',
    color: 'danger',
    target: 'error',
    part: 'error-background',
    side: 'below',
    at: 0.6,
    offset: 20,
  },
  {
    name: 'border-muted',
    target: 'divider',
    part: 'divider',
    side: 'above',
    at: 0.1,
    offset: -28,
  },
  {
    name: 'border-strong',
    target: 'cancel',
    part: 'cancel',
    side: 'above',
    at: 0.5,
    offset: -46,
  },
  {
    name: 'base-default',
    target: 'create',
    part: 'create',
    side: 'above',
    at: 0.15,
    offset: -18,
  },
  {
    name: 'base-contrast-default',
    target: 'create-text',
    part: 'create-text',
    side: 'left',
    // Left of the text is on the button, where the marker would touch the first letter
    markerAbove: { target: 'create', at: 0.75 },
  },
];

/** E.g. `text-subtle`, or `text-subtle (danger)` for a color from another color scale */
const noteName = ({ name, color }: Note) =>
  color ? `${name} (${color})` : name;

type Placement = {
  /** Where the label goes, when there is room for labels and lines */
  labelY: number;
  /** The line from the label to the element */
  path: string;
  /** Where the numbered marker goes on narrow screens: next to the element, where the line would end */
  marker: { x: number; y: number };
};

/** How far a marker's center sits from the element, so it covers as little of it as possible */
const MARKER_GAP = 12;

/** Where each label, line and marker goes, measured from where the components end up */
const measure = (drawing: HTMLElement): Placement[] => {
  const box = drawing.getBoundingClientRect();
  const rect = (target: string) => {
    const element = drawing.querySelector(`[data-note="${target}"]`);
    if (!element)
      throw new Error(`ColorUsageExample: no element for ${target}`);
    const r = element.getBoundingClientRect();
    return {
      element,
      x: r.left - box.left,
      y: r.top - box.top,
      w: r.width,
      h: r.height,
    };
  };
  const labels = drawing.querySelector('[data-labels]');
  const start = labels
    ? labels.getBoundingClientRect().right - box.left + 8
    : 0;

  const place = ({ target, side, at = 0, offset = 0 }: Note): Placement => {
    const r = rect(target);
    if (side === 'above' || side === 'below') {
      const x = r.x + r.w * at;
      const y = side === 'above' ? r.y : r.y + r.h;
      return {
        labelY: y + offset,
        path: `M${start},${y + offset} H${x} V${y}`,
        marker: { x, y: side === 'above' ? y - MARKER_GAP : y + MARKER_GAP },
      };
    }
    let x = r.x;
    let y = r.y + r.h / 2;
    if (side === 'icon') {
      // The icon is drawn in the message's start padding: spacing, icon, gap (the same as the spacing)
      const style = getComputedStyle(r.element);
      const spacing = Number.parseFloat(style.paddingTop);
      const icon = Number.parseFloat(style.paddingInlineStart) - spacing * 2;
      x = r.x + spacing + icon / 2;
    }
    if (side === 'gap') {
      x = r.x - 10;
      y =
        r.y -
        Number.parseFloat(
          getComputedStyle(r.element.parentElement ?? r.element).rowGap || '0',
        ) /
          2;
    }
    return {
      labelY: y + offset,
      path: `M${start},${y + offset} H${x}`,
      // Left of the element, so it doesn't cover the start of a text or the message's icon
      marker: { x: r.x - MARKER_GAP, y },
    };
  };

  return NOTES.map((note) => {
    const placement = place(note);
    if (!note.markerAbove) return placement;
    const m = rect(note.markerAbove.target);
    return {
      ...placement,
      marker: { x: m.x + m.w * note.markerAbove.at, y: m.y - MARKER_GAP },
    };
  });
};

type ColorUsageExampleProps = {
  caption?: string;
};

/**
 * A small form built with the components, with a line from the name of each color to where it is used.
 * When the figure is too narrow for the labels, the parts get numbered markers, listed under the form.
 * Follows the page's light or dark mode.
 */
export const ColorUsageExample = ({ caption }: ColorUsageExampleProps) => {
  const { t } = useTranslation();
  const drawingRef = useRef<HTMLDivElement>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);

  useEffect(() => {
    const drawing = drawingRef.current;
    if (!drawing) return;
    const update = () => setPlacements(measure(drawing));
    // The observer also reports the size when it starts observing
    const observer = new ResizeObserver(update);
    observer.observe(drawing);
    // Text moves when the web font loads
    document.fonts?.ready.then(update);
    return () => observer.disconnect();
  }, []);

  return (
    <ExampleFigure caption={caption} className={classes.card}>
      <div
        className={classes.drawing}
        ref={drawingRef}
        data-color='neutral'
        aria-hidden
      >
        <div className={classes.labels} data-labels>
          {placements.map(({ labelY }, index) => (
            <span
              key={NOTES[index].part}
              className={classes.label}
              style={{ top: labelY }}
            >
              {noteName(NOTES[index])}
            </span>
          ))}
        </div>
        <div className={classes.ui} data-color='accent' data-size='sm' inert>
          <Card variant='tinted' className={classes.ai} data-note='card'>
            <span className={classes.aiIcon} data-note='ai-icon'>
              <SparklesIcon />
            </span>
            <Paragraph>{t('color-usage.ai')}</Paragraph>
          </Card>
          <Paragraph className={classes.eyebrow} data-note='eyebrow'>
            {t('color-usage.eyebrow')}
          </Paragraph>
          <Heading
            level={3}
            data-size='sm'
            className={classes.title}
            data-note='title'
          >
            {t('color-usage.title')}
          </Heading>
          <div className={classes.fields}>
            <Field>
              <Label>{t('color-usage.username')}</Label>
              <Input defaultValue='Ola Normann' data-note='username' />
            </Field>
            <Field data-note='password-field'>
              <Label>{t('color-usage.password')}</Label>
              <Input
                type='password'
                defaultValue='1234'
                aria-invalid
                data-note='password'
              />
              <ValidationMessage data-note='error'>
                {t('color-usage.error')}
              </ValidationMessage>
            </Field>
          </div>
          <div className={classes.footer}>
            <Divider data-note='divider' />
            <div className={classes.buttons}>
              <Button data-note='create'>
                <span data-note='create-text'>{t('color-usage.create')}</span>
              </Button>
              <Button variant='secondary' data-note='cancel'>
                {t('color-usage.cancel')}
              </Button>
            </div>
          </div>
        </div>
        <svg className={classes.lines} aria-hidden>
          {placements.map(({ path }) => (
            <path key={path} d={path} />
          ))}
        </svg>
        {placements.map(({ marker }, index) => (
          <span
            key={NOTES[index].part}
            className={classes.marker}
            style={{ left: marker.x, top: marker.y }}
          >
            {index + 1}
          </span>
        ))}
      </div>
      {/* Shown with the markers on narrow screens, and only to screen readers next to the labels */}
      <ol className={classes.legend} data-color='neutral'>
        {NOTES.map((note, index) => (
          <li key={note.part}>
            <span className={classes.marker} aria-hidden>
              {index + 1}
            </span>
            <span
              className={classes.swatch}
              data-color={note.color ?? 'accent'}
              style={{ background: `var(--ds-color-${note.name})` }}
              aria-hidden
            />
            <span>
              <code>{noteName(note)}</code>:{' '}
              {t(`color-usage.parts.${note.part}`)}
            </span>
          </li>
        ))}
      </ol>
    </ExampleFigure>
  );
};
