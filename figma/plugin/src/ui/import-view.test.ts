import { describe, expect, it } from 'vitest';
import { configSummary } from './views/import';
import { themesText } from './views/kept-config';

describe('the line about the config', () => {
  it('names the uploaded file and its themes', () => {
    expect(
      configSummary(
        JSON.stringify({ themes: { digdir: {} } }),
        'designsystemet.config.json',
      ),
    ).toBe('designsystemet.config.json, with the theme “digdir”.');
    expect(
      configSummary(
        JSON.stringify({ themes: { digdir: {}, altinn: {}, uutilsynet: {} } }),
        'theme.json',
      ),
    ).toBe('theme.json, with the themes “digdir”, “altinn” and “uutilsynet”.');
  });

  it('says where a config that wasn’t uploaded is from', () => {
    expect(
      configSummary(
        JSON.stringify({ themes: { balder: {} } }),
        'The config from the last import on 3 Dec',
      ),
    ).toBe(
      'The config from the last import on 3 Dec, with the theme “balder”.',
    );
    expect(configSummary(JSON.stringify({ themes: { balder: {} } }))).toBe(
      'Your config, with the theme “balder”.',
    );
  });

  it('says so when the text isn’t JSON, or has no themes', () => {
    expect(configSummary('{ not json', 'broken.json')).toBe(
      'broken.json isn’t valid JSON. Open “Paste or edit the config” to fix it, or upload another file.',
    );
    expect(configSummary('{}')).toBe('Your config, with no themes.');
  });

  it('is empty without a config', () => {
    expect(configSummary('  ')).toBe('');
  });
});

describe('the themes on the card for the config from the last import', () => {
  it('names one theme, or several', () => {
    expect(themesText(['digdir'])).toBe('Theme “digdir”');
    expect(themesText(['digdir', 'altinn', 'uutilsynet'])).toBe(
      'Themes “digdir”, “altinn” and “uutilsynet”',
    );
    expect(themesText([])).toBe('No themes');
  });
});
