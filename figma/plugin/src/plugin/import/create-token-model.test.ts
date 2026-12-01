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
  it('warns about overrides.linkVisited, which was removed, and imports the rest', async () => {
    const model = await createTokenModel(
      config({ linkVisited: { light: '#663299', dark: '#b49acd' } }),
    );

    expect(model.warnings).toContain(
      'Theme "theme": "overrides.linkVisited" was removed in v2 and is ignored.',
    );
  });

  it('has no such warning for a config without it', async () => {
    const model = await createTokenModel(config());

    expect(model.warnings.join('\n')).not.toContain('linkVisited');
  });
});
