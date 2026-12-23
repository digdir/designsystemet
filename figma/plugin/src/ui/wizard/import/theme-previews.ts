import { isSeverityColor } from '@digdir/designsystemet/internal';
import { readConfig } from '../../../read-config';

/** What a theme's card shows. */
export type ThemePreview = {
  name: string;
  /** The theme's own colors, in the config's order. Every theme has the severity colors, so they aren't listed. */
  colors: { name: string; hex: string }[];
  fontFamily: string;
  borderRadius: number;
};

/** The themes in a config, with the defaults for what they leave out. Throws an error to show if it can't be used. */
export function themePreviews(configText: string): ThemePreview[] {
  return Object.entries(readConfig(configText).themes).map(([name, theme]) => {
    const { fonts } = theme.typography;
    return {
      name,
      colors: Object.entries(theme.colors)
        .filter(([color]) => !isSeverityColor(color))
        .map(([color, hex]) => ({ name: color, hex })),
      fontFamily: (fonts.primary ?? Object.values(fonts)[0]).fontFamily,
      borderRadius: theme.borderRadius.base,
    };
  });
}
