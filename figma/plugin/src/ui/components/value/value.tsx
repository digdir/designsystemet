import type { ImportValue } from '../../../types';
import classes from './value.module.css';

/** A value, with a swatch when it has a color. Used by the import log and the UI kit update. */
export function Value({ value }: { value?: ImportValue }): React.JSX.Element {
  if (!value) {
    return <span className={classes.none}>none</span>;
  }
  return (
    <span className={classes.value}>
      {value.color && (
        <span
          className={classes.swatch}
          // Neutral, so the border isn't red or green inside a change line.
          data-color='neutral'
          aria-hidden='true'
          style={{ '--swatch': value.color } as React.CSSProperties}
        />
      )}
      {value.text}
    </span>
  );
}

/** A list of `ChangeLine`s, a line each. */
export function ChangeLines({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return <ul className={classes.lines}>{children}</ul>;
}

/**
 * One line of a change: what goes after a minus, struck through and red, what comes after a plus, green. The marks
 * and the line through tell them apart, not only the colors. Without `change`, a plain line, e.g. a renamed mode.
 * `label` is for screen readers, e.g. "Before:", when the heading above doesn't say it. Goes in `ChangeLines`.
 */
export function ChangeLine({
  change,
  label,
  children,
}: {
  change?: 'before' | 'after';
  label?: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const before = change === 'before';
  return (
    <li
      className={classes.line}
      data-change={change}
      data-color={change && (before ? 'danger' : 'success')}
    >
      {change && (
        <span className={classes.mark} aria-hidden='true'>
          {before ? '−' : '+'}
        </span>
      )}
      {label && <span className='ds-sr-only'>{label} </span>}
      <span className={classes.text}>{children}</span>
    </li>
  );
}

/** From and to, a line each: the old value struck through, then the new one. */
export function ValueChange({
  from,
  to,
}: {
  from?: ImportValue;
  to?: ImportValue;
}): React.JSX.Element {
  return (
    <ChangeLines>
      <ChangeLine change='before' label='Before:'>
        <Value value={from} />
      </ChangeLine>
      <ChangeLine change='after' label='After:'>
        <Value value={to} />
      </ChangeLine>
    </ChangeLines>
  );
}
