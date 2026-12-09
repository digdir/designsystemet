import { describe, expect, it } from 'vitest';
import { configSummary } from './views/import';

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

  it('calls a pasted config “Your config”', () => {
    expect(configSummary(JSON.stringify({ themes: { balder: {} } }))).toBe(
      'Your config, with the theme “balder”.',
    );
  });

  it('says so when the text isn’t JSON, or has no themes', () => {
    expect(configSummary('{ not json', 'broken.json')).toBe(
      'broken.json isn’t valid JSON. Fix it in the text field below, or upload another file.',
    );
    expect(configSummary('{}')).toBe('Your config, with no themes.');
  });

  it('is empty without a config', () => {
    expect(configSummary('  ')).toBe('');
  });
});
