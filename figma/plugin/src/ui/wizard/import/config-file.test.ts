import { describe, expect, it } from 'vitest';
import { MAX_SIZE, readConfigFile } from './config-file';

describe('reading an uploaded file', () => {
  it('gives its text, also when the system has no type for it', async () => {
    expect(await readConfigFile(new File(['{}'], 'Config.JSON'))).toEqual({
      text: '{}',
    });
    expect(
      await readConfigFile(
        new File(['{}'], 'config', { type: 'application/json' }),
      ),
    ).toEqual({ text: '{}' });
  });

  it('says why it can’t be uploaded', async () => {
    expect(await readConfigFile(new File([''], 'logo.png'))).toEqual({
      error: 'Only JSON files can be uploaded.',
    });
    expect(
      await readConfigFile(new File(['x'.repeat(MAX_SIZE + 1)], 'big.json')),
    ).toEqual({
      error: 'big.json is larger than 1 MB, which is too big for a config.',
    });
  });
});
