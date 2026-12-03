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
          aria-hidden='true'
          style={{ '--swatch': value.color } as React.CSSProperties}
        />
      )}
      {value.text}
    </span>
  );
}

/** From → to, with "to" for screen readers instead of the arrow. */
export function ValueChange({
  from,
  to,
}: {
  from?: ImportValue;
  to?: ImportValue;
}): React.JSX.Element {
  return (
    <>
      <Value value={from} />
      <span aria-hidden='true'>→</span>
      <span className='ds-sr-only'>to</span>
      <Value value={to} />
    </>
  );
}
