import type { ImportValue } from '../types';

/** A value, with a swatch when it has a color. Used by the import log and the UI kit update. */
export function Value({ value }: { value?: ImportValue }): React.JSX.Element {
  if (!value) {
    return <span className='value value-none'>none</span>;
  }
  return (
    <span className='value'>
      {value.color && (
        <span
          className='swatch'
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

/**
 * One line of a change: what goes after a minus, struck through and red, what comes after a plus, green. The marks
 * and the line through tell them apart, not only the colors. `label` is for screen readers, e.g. "Before:", when the
 * heading above doesn't say it. Goes in a `change-lines` list.
 */
export function ChangeLine({
  change,
  label,
  children,
}: {
  change: 'before' | 'after';
  label?: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const before = change === 'before';
  return (
    <li
      className='change-line'
      data-change={change}
      data-color={before ? 'danger' : 'success'}
    >
      <span className='change-mark' aria-hidden='true'>
        {before ? '−' : '+'}
      </span>
      {label && <span className='ds-sr-only'>{label} </span>}
      <span className='change-text'>{children}</span>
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
    <ul className='change-lines'>
      <ChangeLine change='before' label='Before:'>
        <Value value={from} />
      </ChangeLine>
      <ChangeLine change='after' label='After:'>
        <Value value={to} />
      </ChangeLine>
    </ul>
  );
}
