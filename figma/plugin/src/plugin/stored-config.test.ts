import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFigma } from '../test/fake-figma';
import { readStoredConfig, storeConfig } from './stored-config';

beforeEach(() => {
  vi.stubGlobal('figma', createFakeFigma().api);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the config kept in the file', () => {
  it('is the last one imported, with its themes and when', () => {
    expect(readStoredConfig()).toBeUndefined();
    const config = JSON.stringify({
      themes: { digdir: {}, altinn: {} },
    });

    storeConfig(config);

    expect(readStoredConfig()).toEqual({
      config,
      themes: ['digdir', 'altinn'],
      importedAt: expect.any(String),
    });
  });

  it('is measured in bytes, so a config with letters like “ø” is kept only when it fits', () => {
    // 40,000 letters, but 80,000 bytes: kept.
    storeConfig(
      JSON.stringify({ themes: { t: { notes: 'ø'.repeat(40_000) } } }),
    );
    expect(readStoredConfig()).toBeDefined();

    // 50,000 letters, but 100,000 bytes: not kept, and the last one, which the file no longer has, is cleared.
    storeConfig(
      JSON.stringify({ themes: { u: { notes: 'ø'.repeat(50_000) } } }),
    );
    expect(readStoredConfig()).toBeUndefined();
  });

  it('isn’t kept when it’s too large for the file, and the import goes on', () => {
    storeConfig(
      JSON.stringify({ themes: { big: { notes: 'x'.repeat(100_000) } } }),
    );

    expect(readStoredConfig()).toBeUndefined();
  });

  it('isn’t kept when it can’t be read, and the import goes on', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => storeConfig('{ not json')).not.toThrow();
    expect(readStoredConfig()).toBeUndefined();
    error.mockRestore();
  });

  it('is ignored when what the file holds isn’t one', () => {
    figma.root.setPluginData('lastImport', '{"config": 1}');

    expect(readStoredConfig()).toBeUndefined();
  });
});
