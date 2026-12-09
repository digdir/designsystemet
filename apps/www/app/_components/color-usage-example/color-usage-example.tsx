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
import cl from 'clsx/lite';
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
  },
];

/** E.g. `text-subtle`, or `text-subtle (danger)` for a color from another color scale */
const noteName = ({ name, color }: Note) =>
  color ? `${name} (${color})` : name;

type Placement = {
  /** Where the label goes */
  labelY: number;
  /** The line from the label to the element */
  path: string;
};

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
      };
    }
    let x = r.x;
    let y = r.y + r.h / 2;
    if (side === 'icon') {
      // The icon is drawn in the message's start padding: spacing, icon, gap (the same as the spacing).
      // It is centered on the first line of text, which matters when the message wraps.
      const style = getComputedStyle(r.element);
      const spacing = Number.parseFloat(style.paddingTop);
      const icon = Number.parseFloat(style.paddingInlineStart) - spacing * 2;
      const lineHeight = Number.parseFloat(style.lineHeight);
      x = r.x + spacing + icon / 2;
      if (!Number.isNaN(lineHeight)) y = r.y + spacing + lineHeight / 2;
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
    };
  };

  return NOTES.map(place);
};

type ColorUsageExampleProps = {
  caption?: string;
};

/**
 * A small form built with the components, with a line from the name of each color to where it is used.
 * When the figure is too narrow, it scrolls sideways.
 * Follows the page's light or dark mode.
 */
export const ColorUsageExample = ({ caption }: ColorUsageExampleProps) => {
  const { t } = useTranslation();
  const scrollerRef = useRef<HTMLElement>(null);
  const drawingRef = useRef<HTMLDivElement>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const drawing = drawingRef.current;
    if (!scroller || !drawing) return;
    const update = () => {
      setPlacements(measure(drawing));
      setScrolls(scroller.scrollWidth > scroller.clientWidth);
    };
    // The observer also reports the size when it starts observing.
    // Both are observed, as the drawing keeps its width when the figure gets narrower than it.
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    observer.observe(drawing);
    // Text moves when the web font loads
    document.fonts?.ready.then(update);
    return () => observer.disconnect();
  }, []);

  return (
    <ExampleFigure caption={caption} className={classes.card}>
      {/* Focusable when it scrolls, so it can be scrolled with the keyboard */}
      <section
        ref={scrollerRef}
        className={cl(classes.scroller, 'ds-focus')}
        aria-label={t('color-usage.label')}
        tabIndex={scrolls ? 0 : undefined}
      >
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
            {placements.map(({ path }, index) => (
              <path key={NOTES[index].part} d={path} />
            ))}
          </svg>
        </div>
        {/* For screen readers, as the drawing is hidden from them */}
        <ul className='ds-sr-only'>
          {NOTES.map((note) => (
            <li key={note.part}>
              <code>{noteName(note)}</code>:{' '}
              {t(`color-usage.parts.${note.part}`)}
            </li>
          ))}
        </ul>
      </section>
    </ExampleFigure>
  );
};
