import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseConfig } from '../schemas/helpers.ts';
import type { ConfigSchemaInput } from '../schemas/schema.ts';

const packageDir = path.resolve(import.meta.dirname, '../..');
const repoDir = path.resolve(packageDir, '../..');
// The Node compatibility check in CI sets this to run the built CLI, see `designsystemet` in package.json.
const cli = path.resolve(packageDir, process.env.DESIGNSYSTEMET_BIN ?? './bin/designsystemet.ts');

const TIMEOUT = 60_000;

type Files = Record<string, string>;

let tempDir: string;

beforeAll(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'designsystemet-generated-css-'));
});

afterAll(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

const readConfig = async (file: string) => parseConfig<ConfigSchemaInput>(await fs.readFile(file, 'utf-8'));

/** The files in a directory by name. The CLI version is left out, so a release doesn't change the result. */
const readFiles = async (dir: string): Promise<Files> => {
  const names = (await fs.readdir(dir)).sort();
  const contents = await Promise.all(names.map((name) => fs.readFile(path.join(dir, name), 'utf-8')));
  return Object.fromEntries(
    names.map((name, i) => [name, contents[i].replace(/build: v[\w.+-]+/, 'build: <version>')]),
  );
};

/** Runs the CLI with a config, like a user would, and returns the directory the config's `dir`s are relative to. */
const runCli = async (config: ConfigSchemaInput): Promise<string> => {
  const dir = await fs.mkdtemp(path.join(tempDir, 'run-'));
  const configFile = path.join(dir, 'designsystemet.config.json');
  await fs.writeFile(configFile, JSON.stringify(config));
  await promisify(execFile)(process.execPath, [cli, '--config', configFile, '--skip-check']);
  return dir;
};

/**
 * The themes this repository publishes and uses are committed, so they show what a change to the CLI does to the CSS.
 * These fail when the CSS changes without the committed files being updated.
 */
describe.each(['designsystemet.config.json', 'internal/digdir/digdir.config.json'])('CSS for %s', (configFile) => {
  it(
    'is the same as the committed files',
    async () => {
      const config = await readConfig(path.join(repoDir, configFile));
      const outputs = (config.output ?? []).filter((output) => typeof output === 'object');
      const [committedDir, ...otherDirs] = new Set(outputs.map((output) => output.dir));
      // Every output of these configs is in one directory, so that is what this compares.
      expect(otherDirs).toEqual([]);

      const dir = await runCli({ ...config, output: outputs.map((output) => ({ ...output, dir: 'out' })) });

      const generated = await readFiles(path.join(dir, 'out'));
      const committed = await readFiles(path.resolve(repoDir, path.dirname(configFile), String(committedDir)));
      expect(generated, 'If the change is intended, run `pnpm update:theme` and commit the result').toEqual(committed);
    },
    TIMEOUT,
  );
});

/**
 * Two themes that together use every kind of option in the public config. The files in `tests/config/build` are
 * snapshots: if a change to them is intended, run `pnpm --filter @digdir/designsystemet test:unit -u` and commit
 * the result.
 */
describe('CSS for the test config', () => {
  let fromThemes: Files;
  let tailwindV4: Files;
  let fromTokens: Files;

  beforeAll(async () => {
    const { themes } = await readConfig(path.join(packageDir, 'tests/test-tokens.config.jsonc'));

    const [themesDir, tokensDir] = await Promise.all([
      runCli({
        themes,
        output: [
          { type: 'css', dir: 'v3', tailwind: 'v3' },
          { type: 'types', dir: 'v3' },
          { type: 'css', dir: 'v4', tailwind: 'v4' },
        ],
      }),
      runCli({
        themes,
        output: [
          { type: 'design-tokens', dir: 'design-tokens' },
          { type: 'css', dir: 'v3', tailwind: 'v3' },
          { type: 'types', dir: 'v3' },
        ],
      }),
    ]);

    fromThemes = await readFiles(path.join(themesDir, 'v3'));
    tailwindV4 = await readFiles(path.join(themesDir, 'v4'));
    fromTokens = await readFiles(path.join(tokensDir, 'v3'));
  }, TIMEOUT);

  const snapshot = (name: string) => path.join(packageDir, 'tests/config/build', name);

  const files = [
    'colors.d.ts',
    'other-org.css',
    'other-org.tailwind.css',
    'some-org.css',
    'some-org.tailwind.css',
    'types.d.ts',
  ];

  it('is one CSS and one Tailwind file per theme, and the types', () => {
    expect(Object.keys(fromThemes)).toEqual(files);
  });

  it.each(files)('%s has not changed', async (name) => {
    await expect(fromThemes[name]).toMatchFileSnapshot(snapshot(name));
  });

  it('some-org.tailwind.css for Tailwind v4 has not changed', async () => {
    await expect(tailwindV4['some-org.tailwind.css']).toMatchFileSnapshot(snapshot('some-org.tailwind-v4.css'));
  });

  it('is the same when it is built from design tokens on disk', () => {
    const withoutTokensVersion = Object.fromEntries(
      Object.entries(fromTokens).map(([name, content]) => [name, content.replace(/^design-tokens: v.*\n/m, '')]),
    );
    expect(withoutTokensVersion).toEqual(fromThemes);
  });
});
