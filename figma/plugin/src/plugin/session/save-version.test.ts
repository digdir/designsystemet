import { afterEach, describe, expect, it, vi } from 'vitest';
import pkg from '../../../package.json';
import { saveVersion, versionDescription } from './save-version';

describe('saveVersion', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('saves a version with the name, and returns the name', async () => {
    const saveVersionHistoryAsync = vi.fn(async () => ({ id: '1' }));
    vi.stubGlobal('figma', { saveVersionHistoryAsync });

    expect(await saveVersion('Before import')).toBe('Before import');
    expect(saveVersionHistoryAsync).toHaveBeenCalledWith(
      'Before import',
      expect.any(String),
    );
  });

  it('describes the plugin, then each detail on its own line', () => {
    expect(versionDescription({})).toBe(`Designsystemet plugin ${pkg.version}`);
    expect(
      versionDescription({
        themes: ['digdir', 'altinn'],
        migrations: ['Muted colors'],
      }),
    ).toBe(
      `Designsystemet plugin ${pkg.version}\nThemes: digdir, altinn\nMigration: Muted colors`,
    );
  });

  it.each([
    ['returns nothing', async () => null],
    [
      'fails',
      async () => {
        throw new Error('No access');
      },
    ],
  ])('returns undefined when Figma %s', async (_, save) => {
    vi.stubGlobal('figma', { saveVersionHistoryAsync: save });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await saveVersion('Before import')).toBeUndefined();
  });
});
