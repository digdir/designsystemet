import { Switch } from '@digdir/designsystemet-react';
import { CheckmarkIcon } from '@navikt/aksel-icons';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classes from './theme-preview.module.css';

const palettes = ['fjord', 'forest', 'heather', 'sunset'] as const;

export function ThemePreview() {
  const { t } = useTranslation();
  const name = useId();
  const [palette, setPalette] = useState<(typeof palettes)[number]>('fjord');
  const [night, setNight] = useState(false);

  return (
    <div className={classes.canvas} data-palette={palette}>
      <div className={classes.frame} aria-hidden>
        <Fjord night={night} />
      </div>
      <span className={classes.type} aria-hidden>
        Aa
      </span>
      <fieldset
        className={classes.controls}
        aria-label={t('frontpage.preview.label')}
      >
        <Switch
          className={classes.night}
          data-color='accent'
          data-size='sm'
          label={t('frontpage.preview.night')}
          checked={night}
          onChange={(event) => setNight(event.target.checked)}
        />
        <div className={classes.swatches}>
          {palettes.map((color) => (
            <label key={color} data-palette={color}>
              <input
                type='radio'
                name={name}
                value={color}
                aria-label={t(`frontpage.preview.${color}`)}
                checked={palette === color}
                onChange={() => setPalette(color)}
              />
              <CheckmarkIcon aria-hidden />
            </label>
          ))}
        </div>
      </fieldset>
      <span className={classes.cursor} aria-hidden>
        <svg viewBox='0 0 36 38' aria-hidden>
          <path
            d='M2 2 34 18 19 21 13 36Z'
            fill='currentColor'
            stroke='white'
            strokeWidth='3'
            strokeLinejoin='round'
          />
        </svg>
        {t(`frontpage.preview.${palette}`)}
      </span>
    </div>
  );
}

function Fjord({ night }: { night: boolean }) {
  return (
    <svg
      className={classes.fjord}
      viewBox='0 0 500 320'
      data-night={night}
      aria-hidden
    >
      <path fill='var(--sky)' d='M0 0H500V320H0Z' />
      {night ? (
        <g fill='#fff5ce'>
          <path d='M289 37a44 44 0 1 0 39 67 49 49 0 0 1-39-67Z' />
          <path d='m193 45 3 9 9 3-9 3-3 9-3-9-9-3 9-3Zm158 18 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm-215-50 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z' />
          <circle cx='219' cy='22' r='2' />
          <circle cx='315' cy='68' r='2.5' />
          <circle cx='172' cy='93' r='2' />
          <circle cx='391' cy='28' r='2' />
        </g>
      ) : (
        <>
          <circle fill='#ffbd37' cx='275' cy='101' r='58' />
          <path
            fill='white'
            d='M100 64a16 16 0 0 1 18-16 28 28 0 0 1 53 1 17 17 0 0 1 22 15ZM310 99a14 14 0 0 1 17-14 22 22 0 0 1 42 0 14 14 0 0 1 17 14Z'
          />
          <path
            fill='none'
            stroke='var(--ink)'
            strokeWidth='3'
            strokeLinecap='round'
            d='M184 91q8-1 13 6 3-9 12-11m-2-14q6 0 9 5 3-7 9-8'
          />
        </>
      )}
      <path
        fill='var(--mist)'
        d='m95 194 81-75 25 17 28-25 41 40 36-29 86 72Z'
      />
      <path
        fill='var(--ridge)'
        d='M0 82 70 32l66 65 24-8 113 111H0Zm229 118 90-71 20 4 78-85 83 66v86Z'
      />
      <path
        fill='var(--mountain)'
        d='m0 82 70-50-14 64 44 42-3 18 67 44H0Zm285 118 82-57 50-95 83 66v86Z'
      />
      <path
        fill='var(--snow)'
        d='m28 62 42-30 55 54-37-13-17 7-13-24Zm344 35 45-49 48 38-43-11-19 20-5-13Z'
      />
      <path
        fill='var(--deep)'
        d='m0 111 69 34 36 27 89 26H0Zm312 87 88-49 33-36 67-25v110Z'
      />
      <path fill='var(--water)' d='M0 198h500v122H0Z' />
      <path
        fill='var(--ridge)'
        d='M0 198h183l-88 18h32L0 261Zm500 0H331l41 12h-29l157 52Z'
      />
      <path
        fill='var(--glow)'
        d='M236 198h72l-19 4h-37Zm21 9h46v3h-46Zm-17 9h42v3h-42Zm27 12h32v3h-32Zm-16 13h22v3h-22Z'
      />
      <path
        fill='var(--snow)'
        d='M158 237h32v3h-32Zm49-38v33h-21Zm4 8 16 25h-16Z'
      />
      <path fill='var(--ink)' d='M181 235h51l-9 8h-34Z' />
      <path
        fill='var(--deep)'
        d='M500 211 381 222l-91 33 210 17ZM0 167l54 14 39 25H0Z'
      />
      <path
        fill='var(--ink)'
        d='m0 231 89 10 65 35 97 44H0Zm500 32-118-14-118 71h236Z'
      />
      <path
        fill='var(--mountain)'
        d='m500 236-95-11-115 30 75 6-52 18 187 4Z'
      />
      <path
        fill='var(--ink)'
        d='m449 119-20 46h9l-18 38h11l-20 38h76l-19-38h10l-18-38h9Zm-123 47-12 28h6l-12 25h7l-11 22h44l-12-22h7l-12-25h6ZM49 126l-23 52h10L13 227h72l-23-49h10Zm57 62-13 29h6l-14 30h42l-14-30h6Z'
      />
      <path fill='#aa3442' d='M341 201h77v38h-77Z' />
      <path fill='#f55747' d='m341 201 22-22 22 22v38h-44Z' />
      <path fill='var(--ink)' d='M392 171h9v20h-9Zm-29 6h36l23 26h-37Z' />
      <path
        fill='none'
        stroke='#fff6e6'
        strokeWidth='4'
        d='m338 204 25-25 25 25m-45-4v39m40-39v39'
      />
      <path fill='var(--ink)' d='M364 215h12v24h-12Z' />
      <path
        fill={night ? '#ffcb49' : '#fff6e6'}
        d='M350 215h9v11h-9Zm43-2h7v11h-7Zm13 0h7v11h-7Z'
      />
      <path
        fill='var(--deep)'
        d='M0 258q48-20 116 8t121 54H0Zm500 8-96 27-57 27h153Z'
      />
    </svg>
  );
}
