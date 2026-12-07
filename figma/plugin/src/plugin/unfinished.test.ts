import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeFigma, type FakeFigma } from '../test/fake-figma';
import { clearUnfinished, markApplying, readUnfinished } from './unfinished';

let fake: FakeFigma;
beforeEach(() => {
  fake = createFakeFigma();
  vi.stubGlobal('figma', fake.api);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('an Apply that didn’t finish', () => {
  it('is remembered from when it starts until it’s cleared', async () => {
    expect(await readUnfinished()).toBeUndefined();

    await markApplying('Before theme import');

    expect(await readUnfinished()).toEqual({
      startedAt: expect.any(String),
      savedVersion: 'Before theme import',
    });

    await clearUnfinished();

    expect(await readUnfinished()).toBeUndefined();
    expect(fake.storage.size).toBe(0);
  });

  it('is kept on this device, keyed by an ID in the file, so another file doesn’t see it', async () => {
    await markApplying('Before theme import');

    expect(fake.api.root.getPluginData('fileId')).not.toBe('');
    fake.api.root.setPluginData('fileId', 'another-file');

    expect(await readUnfinished()).toBeUndefined();
  });

  it('isn’t shown when the file has lost its ID, e.g. by Undo', async () => {
    await markApplying();
    fake.api.root.setPluginData('fileId', '');

    expect(await readUnfinished()).toBeUndefined();
  });

  it('doesn’t stop the Apply when the storage fails', async () => {
    const broken = async () => {
      throw new Error('Storage is broken');
    };
    vi.stubGlobal('figma', {
      ...fake.api,
      clientStorage: {
        setAsync: broken,
        getAsync: broken,
        deleteAsync: broken,
      },
    });
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(markApplying()).resolves.toBeUndefined();
    await expect(clearUnfinished()).resolves.toBeUndefined();
    expect(await readUnfinished()).toBeUndefined();
    error.mockRestore();
  });
});
