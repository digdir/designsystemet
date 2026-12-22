import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createManifest } from './create.ts';

const file = path.resolve(import.meta.dirname, '../../tests/manifest/manifest.ts');

describe('createManifest', () => {
  it('describes components and attributes with what their JSDoc says', async () => {
    const manifest = await createManifest({ file, type: 'Manifest' });
    const { button, chip } = manifest.properties?.components.properties ?? {};

    expect(chip.properties?.class.const).toBe('ds-chip');
    expect(button.description).toBe('A button.');
    expect(button.properties?.['data-variant']).toEqual({
      type: 'string',
      enum: ['primary', 'secondary'],
      description: 'The visual weight of the button.',
      default: 'primary',
    });
    expect(button.properties?.['data-wide'].deprecated).toBe('Use `data-fullwidth` instead.');
    // What every element takes is also part of each component
    expect(button.properties?.['data-size']).toEqual(manifest.properties?.attributes.properties?.['data-size']);
  });

  it('follows types that replace and remove parts of another', async () => {
    const manifest = await createManifest({ file, type: 'MyManifest' });
    const components = manifest.properties?.components.properties ?? {};

    expect(Object.keys(components)).toEqual(['button']);
    expect(components.button.description).toBe('Our button.');
    expect(components.button.properties?.class.const).toBe('my-button');
    expect(components.button.properties?.['data-variant'].enum).toEqual(['primary', 'ghost']);
    expect(components.button.properties?.['data-wide'].description).toBe('Makes the button wide.');
    expect(manifest.properties?.attributes.properties).toHaveProperty('data-size');
  });

  it('stops when a property can not be matched by anything', async () => {
    // TypeScript makes the whole button `never` when its class has two values
    await expect(createManifest({ file, type: 'Impossible' })).rejects.toThrow(
      /Nothing can match components\.button in Impossible.*Use Override<A, B>/,
    );
    await expect(createManifest({ file, type: 'ImpossibleAttribute' })).rejects.toThrow(
      /Nothing can match components\.button/,
    );
  });

  it('says what is wrong when the type or the file is not there', async () => {
    await expect(createManifest({ file, type: 'Missing' })).rejects.toThrow(/Missing/);
    await expect(createManifest({ file: 'nothing.ts', type: 'Manifest' })).rejects.toThrow(
      /Found no file at .*nothing\.ts/,
    );
  });
});
