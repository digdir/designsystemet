import { Card } from '@digdir/designsystemet-react';
import { isFontInstalled } from './font-installed';
import classes from './theme-cards.module.css';
import type { ThemePreview } from './theme-previews';

const MAX_COLORS = 6;
/** What the theme builder calls “Full”. */
const FULL_RADIUS = 9999;

/** The themes in the config, each with its colors, font and border radius. Only to look at. */
export function ThemeCards({
  themes,
}: {
  themes: ThemePreview[];
}): React.JSX.Element {
  return (
    <ul className={classes.list}>
      {themes.map(({ name, colors, fontFamily, borderRadius }) => (
        <Card key={name} asChild className={classes.card}>
          <li>
            <span className={classes.name}>{name}</span>
            <Colors colors={colors} />
            <dl className={classes.details}>
              <div>
                <dt className='ds-sr-only'>Font</dt>
                <dd>
                  {isFontInstalled(fontFamily) && (
                    <span
                      aria-hidden
                      className={classes.fontSample}
                      style={{ fontFamily: `"${fontFamily}"` }}
                    >
                      Aa
                    </span>
                  )}
                  {fontFamily}
                </dd>
              </div>
              <div>
                <dt className='ds-sr-only'>Border radius</dt>
                <dd>
                  {borderRadius >= FULL_RADIUS ? (
                    <>
                      <span aria-hidden className={classes.fullRadius} />
                      Full
                    </>
                  ) : (
                    <>
                      <span
                        aria-hidden
                        className={classes.radius}
                        style={{ borderStartStartRadius: borderRadius }}
                      />
                      {borderRadius}
                    </>
                  )}
                </dd>
              </div>
            </dl>
          </li>
        </Card>
      ))}
    </ul>
  );
}

function Colors({
  colors,
}: {
  colors: ThemePreview['colors'];
}): React.JSX.Element {
  const more = colors.length - MAX_COLORS;
  return (
    <span className={classes.colors}>
      <span className='ds-sr-only'>
        Colors: {colors.map(({ name }) => name).join(', ')}
      </span>
      {colors.slice(0, MAX_COLORS).map(({ name, hex }) => (
        <span
          key={name}
          aria-hidden
          className={classes.color}
          style={{ background: hex }}
        />
      ))}
      {more > 0 && (
        <span aria-hidden className={classes.more}>
          +{more}
        </span>
      )}
    </span>
  );
}
