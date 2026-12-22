import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { findLintFiles, formatLint, isLintOk, lintFiles } from './lint.ts';

const workspace = path.resolve(import.meta.dirname, '../../tests/manifest/workspace');
const manifest = path.join(workspace, 'designsystemet.manifest.json');
// A project of its own, as the files in it are wrong on purpose
const project = fs.mkdtempSync(path.join(os.tmpdir(), 'designsystemet-lint-'));
const write = (name: string, text: string) => {
  const file = path.join(project, name);

  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return file;
};

const wrong = write(
  'src/wrong.html',
  '<main>\n  <a class="ds-button" data-variant="big"\n     data-wide>Save</a>\n</main>\n',
);
const right = write('src/right.tsx', 'export const A = () => <a className="ds-button" data-variant="primary" />;\n');
const old = write('src/pages/old.vue', '<template><a class="ds-button" data-wide /></template>\n');
write('src/styles.css', 'a { color: red }');
write('node_modules/pkg/index.html', '<a class="ds-button" data-variant="big">');
write('dist/index.html', '<a class="ds-button" data-variant="big">');
write('.cache/index.html', '<a class="ds-button" data-variant="big">');

afterAll(() => fs.rmSync(project, { recursive: true, force: true }));

describe('findLintFiles', () => {
  it('finds the files of a folder that can have HTML, but not in folders for installed or built files', () => {
    expect(findLintFiles(['.'], project)).toEqual([old, right, wrong]);
    expect(findLintFiles(['src/pages'], project)).toEqual([old]);
  });

  it('takes files and globs as they are given, but nothing in node_modules', () => {
    expect(findLintFiles(['src/styles.css', 'src/right.tsx'], project)).toEqual([
      right,
      path.join(project, 'src', 'styles.css'),
    ]);
    expect(findLintFiles(['src/**/*.{vue,html}'], project)).toEqual([old, wrong]);
    // A glob does not go into folders that start with a dot
    expect(findLintFiles(['**/index.html'], project)).toEqual([path.join(project, 'dist', 'index.html')]);
    expect(findLintFiles(['src', 'src/wrong.html', 'nothing/*.html'], project)).toEqual([old, right, wrong]);
  });
});

describe('lintFiles', () => {
  it('finds what does not follow the manifest, with where it is', () => {
    const result = lintFiles([right, wrong], { manifest });

    expect(result).toEqual({
      withoutManifest: [],
      files: [
        { file: right, messages: [] },
        {
          file: wrong,
          messages: [
            {
              kind: 'value',
              message: 'data-variant can not be "big". Use "primary", "secondary" or "tertiary".',
              line: 2,
              column: 38,
              endLine: 2,
              endColumn: 41,
            },
            {
              kind: 'deprecated',
              message: 'data-wide is deprecated. Use `data-fullwidth` instead.',
              line: 3,
              column: 6,
              endLine: 3,
              endColumn: 15,
            },
          ],
        },
      ],
    });
    expect(isLintOk(result)).toBe(false);
  });

  it('accepts deprecated attributes, as they still work', () => {
    const result = lintFiles([old, right], { manifest });

    expect(result.files[0].messages.length).toBe(1);
    expect(isLintOk(result)).toBe(true);
  });

  it('uses the closest manifest of each file, and says which files have none', () => {
    const page = path.join(workspace, 'src', 'page.html');
    const result = lintFiles([page, wrong]);

    expect(result.files).toEqual([{ file: page, messages: [] }]);
    expect(result.withoutManifest).toEqual([wrong]);
    expect(isLintOk(result)).toBe(false);
  });
});

describe('formatLint', () => {
  it('lists what was found by file, and counts it', () => {
    expect(formatLint(lintFiles([old, right, wrong], { manifest }), project)).toBe(
      [
        path.join('src', 'pages', 'old.vue'),
        '  1:32  deprecated  data-wide is deprecated. Use `data-fullwidth` instead.',
        '',
        path.join('src', 'wrong.html'),
        '  2:38  warning     data-variant can not be "big". Use "primary", "secondary" or "tertiary".',
        '  3:6   deprecated  data-wide is deprecated. Use `data-fullwidth` instead.',
        '',
        'Checked 3 files: 1 warning, 2 deprecated.',
      ].join('\n'),
    );
  });

  it('says when nothing is wrong, and when files could not be checked', () => {
    expect(formatLint(lintFiles([right], { manifest }), project)).toBe('Checked 1 file: 0 warnings, 0 deprecated.');
    expect(formatLint(lintFiles([wrong]), project)).toBe(
      [
        'Found no manifest for 1 file, so it was not checked. Create one with "designsystemet manifest", install @digdir/designsystemet-css, or give one with --manifest:',
        `  ${path.join('src', 'wrong.html')}`,
        '',
        'Checked 0 files: 0 warnings, 0 deprecated.',
      ].join('\n'),
    );
  });
});
