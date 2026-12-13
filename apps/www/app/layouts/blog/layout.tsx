import { Heading, Paragraph } from '@digdir/designsystemet-react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import classes from './layout.module.css';

export { ErrorBoundary } from '~/root';

export default function Layout() {
  const { t } = useTranslation();

  return (
    <div className='l-content-container' id='main'>
      <div className={classes.header} data-color='neutral'>
        <div className='u-page-heading'>
          <Heading level={1}>{t('blog.title')}</Heading>
          <Paragraph>{t('blog.description')}</Paragraph>
        </div>
        <svg className={classes.postcards} viewBox='0 0 440 210' aria-hidden>
          <g transform='rotate(-12 145 104)' data-color='brand2'>
            <path
              d='M52 31h192v143H52z'
              stroke='currentColor'
              strokeWidth='12'
              strokeDasharray='6 6'
            />
            <path
              fill='var(--ds-color-surface-tinted)'
              d='M62 41h172v123H62z'
            />
            <circle cx='131' cy='100' r='42' />
            <path data-color='brand1' d='m62 164 62-59 41 35 38-44 31 33v35z' />
          </g>
          <g transform='rotate(10 275 110)' data-color='brand3'>
            <path
              d='M198 38h156v150H198z'
              stroke='currentColor'
              strokeWidth='12'
              strokeDasharray='6 6'
            />
            <path
              fill='var(--ds-color-text-default)'
              d='M208 48h136v130H208z'
            />
            <g fill='var(--ds-color-surface-tinted)'>
              <path d='M276 110C180 108 252 28 276 110ZM278 110C299 24 373 109 278 110ZM278 114C373 114 300 202 278 114ZM276 114C252 200 180 114 276 114Z' />
            </g>
            <circle cx='277' cy='112' r='15' data-color='brand1' />
          </g>
          <g fill='none' stroke='var(--ds-color-text-default)' strokeWidth='3'>
            <circle cx='338' cy='67' r='39' />
            <circle cx='338' cy='67' r='32' strokeDasharray='3 3' />
            <path d='M318 58q15-9 38 0t38 0 38 0m-114 10q15-9 38 0t38 0 38 0m-114 10q15-9 38 0t38 0 38 0' />
          </g>
        </svg>
      </div>
      <Outlet />
    </div>
  );
}
