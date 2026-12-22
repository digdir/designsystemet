import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createManifestLoader, findManifestFile } from './load.ts';

const workspace = path.resolve(import.meta.dirname, '../../tests/manifest/workspace');
const manifestFile = path.join(workspace, 'designsystemet.manifest.json');
// A folder with no manifest in or above it, and no packages installed
const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'designsystemet-empty-'));

afterAll(() => fs.rmSync(empty, { recursive: true, force: true }));

describe('findManifestFile', () => {
  it('finds the closest manifest in or above a folder', () => {
    expect(findManifestFile(workspace)).toBe(manifestFile);
    expect(findManifestFile(path.join(workspace, 'src'))).toBe(manifestFile);
    expect(findManifestFile(empty)).toBeUndefined();
  });

  it('finds the manifest of the installed CSS package, also when only the React package can reach it', () => {
    const store = path.join(empty, 'project', 'node_modules', '.pnpm', 'react', 'node_modules', '@digdir');
    const css = path.join(store, 'designsystemet-css');
    const linked = path.join(empty, 'project', 'node_modules', '@digdir');
    const src = path.join(empty, 'project', 'src');

    fs.mkdirSync(path.join(css, 'out'), { recursive: true });
    fs.mkdirSync(path.join(store, 'designsystemet-react'), { recursive: true });
    fs.mkdirSync(linked, { recursive: true });
    fs.mkdirSync(src);
    fs.symlinkSync(path.join(store, 'designsystemet-react'), path.join(linked, 'designsystemet-react'));
    fs.writeFileSync(path.join(css, 'package.json'), '{ "exports": { "./manifest.json": "./out/manifest.json" } }');
    expect(findManifestFile(src)).toBeUndefined(); // A version of the package without a manifest

    fs.writeFileSync(path.join(css, 'out', 'manifest.json'), '{}');
    expect(findManifestFile(src)).toBe(fs.realpathSync(path.join(css, 'out', 'manifest.json')));

    fs.symlinkSync(css, path.join(linked, 'designsystemet-css'));
    expect(findManifestFile(src)).toBe(path.join(linked, 'designsystemet-css', 'out', 'manifest.json'));
  });
});

describe('createManifestLoader', () => {
  it('uses the fallback only where no manifest is found', () => {
    const loaded: string[] = [];
    const fallback = path.join(empty, 'fallback.json');
    const load = createManifestLoader({
      fallback,
      onLoad: (file) => loaded.push(file),
    });

    fs.writeFileSync(fallback, JSON.stringify({ properties: { components: { properties: {} } } }));

    expect(load(empty)?.components).toEqual([]);
    expect(load(workspace)?.components.length).toBe(4);
    expect(load(workspace)?.components.length).toBe(4);
    expect(loaded).toEqual([fallback, manifestFile]);
    expect(createManifestLoader()(empty)).toBeUndefined();
  });

  it('uses the given manifest for every folder', () => {
    const load = createManifestLoader({ file: manifestFile });

    expect(load(empty)?.components.length).toBe(4);
  });

  it('keeps the last manifest when the file can not be read', () => {
    const file = path.join(empty, 'broken.json');
    const errors: unknown[] = [];
    const load = createManifestLoader({
      file,
      onLoad: (_, error) => error && errors.push(error),
    });

    fs.copyFileSync(manifestFile, file);
    expect(load(empty)?.components.length).toBe(4);

    fs.writeFileSync(file, '{ "properties": ');
    fs.utimesSync(file, new Date(), new Date(Date.now() + 5000));
    expect(load(empty)?.components.length).toBe(4);
    expect(errors.length).toBe(1);
  });
});
