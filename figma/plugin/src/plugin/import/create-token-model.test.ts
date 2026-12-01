import { describe, expect, it } from 'vitest';
import { createTokenModel } from './create-token-model';

const config = (overrides?: object) =>
  JSON.stringify({
    themes: {
      theme: {
        colors: { accent: '#0062BA' },
        typography: { fontFamily: 'Arial' },
        borderRadius: 4,
        overrides,
      },
    },
  });

describe('createTokenModel', () => {
  const linkVisited = { light: '#663299', dark: '#B49ACD' };
  const focus = { inner: { light: '#FF0000' } };

  it('warns about overrides.linkVisited, which was removed, and imports the rest', async () => {
    const model = await createTokenModel(config({ linkVisited, focus }));

    expect(model.warnings).toContain(
      'Theme "theme": "overrides.linkVisited" was removed in v2 and is ignored. To style visited links, style .ds-link:visited.',
    );
    // No variable is created for the visited link color
    expect(
      model.flatTokens.filter(({ path }) => path.includes('visited')),
    ).toEqual([]);
    // The other overrides still apply
    expect(
      model.flatTokens.find(
        ({ tokenSet, path }) =>
          tokenSet.includes('color-scheme/light') &&
          path.endsWith('focus.inner'),
      )?.value,
    ).toBe('#FF0000');
  });

  it('has no such warning for a config without it', async () => {
    const model = await createTokenModel(config());

    expect(model.warnings.join('\n')).not.toContain('linkVisited');
  });
});
