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
  /** The color step, e.g. `text-subtle` */
  name: string;
  /** The color scale, when it isn't the form's */
  color?: 'danger';
  /** `data-note` of the element the line points at */
  target: string;
  /** Key in `color-usage.parts`, read by screen readers */
  part: keyof (typeof no)['color-usage']['parts'];
  /**
   * `left`: straight into the left edge.
   * `above`/`below`: turns down or up into the element.
   * `icon`: straight into a validation message's icon.
   * `gap`: into the space above the element.
   */
  side: 'left' | 'above' | 'below' | 'icon' | 'gap';
  /** Where an `above`/`below` line meets the element, from 0 to 1 of its width */
  at?: number;
  /** Label offset from where the line ends, in px */
  offset?: number;
};

/** Top to bottom. Must match the colors in `@digdir/designsystemet-css`. */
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

/** E.g. `text-subtle (danger)` */
const noteName = ({ name, color }: Note) =>
  color ? `${name} (${color})` : name;

type Placement = { note: Note; labelY: number; path: string };

/** Measures where each label and line goes */
const measure = (drawing: HTMLElement): Placement[] => {
  const box = drawing.getBoundingClientRect();
  const rect = (target: string) => {
    const element = drawing.querySelector(`[data-note="${target}"]`);
    if (!element) return;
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

  // A note whose element is missing is skipped, so the rest still show
  const place = (note: Note): Placement[] => {
    const { target, side, at = 0, offset = 0 } = note;
    const r = rect(target);
    if (!r) {
      console.warn(`ColorUsageExample: no element for ${target}`);
      return [];
    }
    if (side === 'above' || side === 'below') {
      const x = r.x + r.w * at;
      const y = side === 'above' ? r.y : r.y + r.h;
      return [
        {
          note,
          labelY: y + offset,
          path: `M${start},${y + offset} H${x} V${y}`,
        },
      ];
    }
    let x = r.x;
    let y = r.y + r.h / 2;
    if (side === 'icon') {
      // The icon sits in the start padding (spacing, icon, gap = spacing), centered on the first line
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
        (Number.parseFloat(
          getComputedStyle(r.element.parentElement ?? r.element).rowGap,
        ) || 0) /
          2;
    }
    return [
      { note, labelY: y + offset, path: `M${start},${y + offset} H${x}` },
    ];
  };

  return NOTES.flatMap(place);
};

type ColorUsageExampleProps = {
  caption?: string;
};

/** A form built with the components, with lines from each color name to where it is used */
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
    let cancelled = false;
    const update = () => {
      if (cancelled) return;
      setPlacements(measure(drawing));
      setScrolls(scroller.scrollWidth > scroller.clientWidth);
    };
    // The drawing has a min-width, so the scroller can change size without it
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    observer.observe(drawing);
    // Text moves when the web font loads
    document.fonts?.ready.then(update);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  return (
    <ExampleFigure caption={caption} className={classes.card}>
      {/* Focusable when it scrolls, for keyboard scrolling */}
      <section
        ref={scrollerRef}
        className={cl(classes.scroller, 'ds-focus')}
        aria-label={t('color-usage.label')}
        tabIndex={scrolls ? 0 : undefined}
      >
        <div className={classes.drawing} ref={drawingRef} data-color='neutral'>
          <div className={classes.labels} data-labels aria-hidden>
            {placements.map(({ note, labelY }) => (
              <span
                key={note.part}
                className={classes.label}
                style={{ top: labelY }}
              >
                {noteName(note)}
              </span>
            ))}
          </div>
          <div className={classes.ui} data-color='accent' data-size='sm'>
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
                <Input
                  defaultValue='Ola Normann'
                  autoComplete='off'
                  data-note='username'
                />
              </Field>
              <Field data-note='password-field'>
                <Label>{t('color-usage.password')}</Label>
                <Input
                  type='password'
                  defaultValue='1234'
                  autoComplete='off'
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
            {placements.map(({ note, path }) => (
              <path key={note.part} d={path} />
            ))}
          </svg>
        </div>
        {/* The labels and lines are hidden from screen readers */}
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
