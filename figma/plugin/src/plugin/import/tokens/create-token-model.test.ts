import { describe, expect, it } from 'vitest';
import { createTokenModel } from './create-token-model';

const config = (colors: unknown, theme = 'test') =>
  JSON.stringify({ themes: { [theme]: { colors } } });

const MAIN = { accent: '#0062BA' };
const SUPPORT = { brand1: '#F45F63', brand2: '#E5AA20' };
const NEUTRAL = '#24272B';
const OLD_COLORS = { main: MAIN, support: SUPPORT, neutral: NEUTRAL };
const NEW_COLORS = { ...MAIN, ...SUPPORT, neutral: NEUTRAL };

describe('createTokenModel', () => {
  it('reads a config with the old main and support colors as one with a list of colors', async () => {
    expect(await createTokenModel(config(OLD_COLORS))).toEqual(
      await createTokenModel(config(NEW_COLORS)),
    );
  });

  it('reads old and new colors in the same config', async () => {
    const mixed = JSON.stringify({
      themes: { one: { colors: OLD_COLORS }, two: { colors: NEW_COLORS } },
    });
    const updated = JSON.stringify({
      themes: { one: { colors: NEW_COLORS }, two: { colors: NEW_COLORS } },
    });

    expect(await createTokenModel(mixed)).toEqual(
      await createTokenModel(updated),
    );
  });

  it('keeps colors that are named main and support', async () => {
    const colorsIn = async (colors: unknown) =>
      JSON.stringify(await createTokenModel(config(colors)));

    // Not the old structure, as main and support are colors here and not groups of colors.
    const model = await colorsIn({
      main: '#0062BA',
      support: '#F45F63',
      neutral: NEUTRAL,
    });

    expect(model).toContain('semantic/color/main');
    expect(model).toContain('semantic/color/support');
    expect(await colorsIn(OLD_COLORS)).not.toContain('semantic/color/main');
  });

  it.each([
    'null',
    '{}',
    '{ "themes": null }',
    '{ "themes": { "test": null } }',
  ])('still says what is wrong with %s', async (text) => {
    await expect(createTokenModel(text)).rejects.toThrow(
      /^Error in|at least one theme/,
    );
  });
});
