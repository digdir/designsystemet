import { describe, expect, it } from 'vitest';
import { themePreviews } from './theme-previews';

const config = (themes: Record<string, unknown>) => JSON.stringify({ themes });

describe('the themes shown as cards', () => {
  it('have their own colors, font and border radius', () => {
    expect(
      themePreviews(
        config({
          digdir: {
            colors: { accent: '#0062BA', neutral: '#1E2B3C' },
            typography: { fontFamily: 'Georgia' },
            borderRadius: 12,
          },
        }),
      ),
    ).toEqual([
      {
        name: 'digdir',
        colors: [
          { name: 'accent', hex: '#0062BA' },
          { name: 'neutral', hex: '#1E2B3C' },
        ],
        fontFamily: 'Georgia',
        borderRadius: 12,
      },
    ]);
  });

  it('have the defaults for what the config leaves out, and no severity colors', () => {
    const [theme] = themePreviews(
      config({
        digdir: {
          colors: { accent: '#0062BA', danger: '#C01B1B', neutral: '#1E2B3C' },
        },
      }),
    );

    expect(theme).toMatchObject({ fontFamily: 'Inter', borderRadius: 4 });
    expect(theme.colors.map(({ name }) => name)).toEqual(['accent', 'neutral']);
  });

  it('are read from configs from before the colors became one list', () => {
    const [theme] = themePreviews(
      config({
        digdir: {
          colors: {
            main: { accent: '#0062BA' },
            support: { brand1: '#F45F63' },
            neutral: '#1E2B3C',
          },
        },
      }),
    );

    expect(theme.colors.map(({ name }) => name)).toEqual([
      'accent',
      'brand1',
      'neutral',
    ]);
  });

  it.each([
    ['isn’t JSON', '{ nope'],
    ['has no themes', '{}'],
    [
      'has a color that isn’t one',
      config({ x: { colors: { accent: 'blue' } } }),
    ],
  ])('throws if the config %s', (_, text) => {
    expect(() => themePreviews(text)).toThrow();
  });
});
