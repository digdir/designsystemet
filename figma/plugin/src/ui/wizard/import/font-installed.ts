/**
 * Whether a font is installed on the computer, so the plugin can draw it. The plugin has no network access, and Figma
 * has fonts that aren't installed. Compared by width, as `document.fonts.check` also says yes to fonts it doesn't know.
 */
export function isFontInstalled(fontFamily: string): boolean {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return false;
  const width = (font: string) => {
    context.font = `40px ${font}`;
    return context.measureText('mmMwWlLi019&').width;
  };
  // Two, as the font can be the one the browser falls back to.
  return ['monospace', 'serif'].some(
    (fallback) => width(`"${fontFamily}", ${fallback}`) !== width(fallback),
  );
}
