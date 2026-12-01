import { describe, expect, it } from 'vitest';
import { extractColors, toConfigTokensDir } from './generate-config.ts';

describe('toConfigTokensDir', () => {
  it('returns the tokens directory relative to the config directory', () => {
    expect(toConfigTokensDir('/project/design-tokens', '/project')).toBe('design-tokens');
    expect(toConfigTokensDir('/project/tokens', '/project/configs')).toBe('../tokens');
    expect(toConfigTokensDir('/project/src/design-tokens', '/project')).toBe('src/design-tokens');
  });

  it('allows a sibling directory whose name starts with the tokens directory name', () => {
    expect(toConfigTokensDir('/project/tokens', '/project/tokens-config')).toBe('../tokens');
  });

  // `cleanDir` is `false` by default, so the generated config doesn't delete the design tokens next to it.
  it('allows a config file in the tokens directory or below it', () => {
    expect(toConfigTokensDir('/project/design-tokens', '/project/design-tokens')).toBe('.');
    expect(toConfigTokensDir('/project/design-tokens', '/project/design-tokens/configs')).toBe('..');
  });
});

describe('extractColors', () => {
  const scale = (base: string) => ({
    '11': { $type: 'color', $value: '#000000' },
    '12': { $type: 'color', $value: base },
  });

  it('keeps a color named link', () => {
    const colors = extractColors({ theme: { accent: scale('#0062ba'), link: scale('#663299') } }, 'theme');

    expect(colors).toEqual({ accent: '#0062ba', link: '#663299' });
  });

  it('skips the link.visited token of tokens made before v2', () => {
    const colors = extractColors(
      { theme: { accent: scale('#0062ba'), link: { visited: { $type: 'color', $value: '#663299' } } } },
      'theme',
    );

    expect(colors).toEqual({ accent: '#0062ba' });
  });
});
