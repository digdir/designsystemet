// Runs tests/suite.cjs inside VS Code, with the extension loaded.
// Uses the VS Code at VSCODE_PATH, and downloads one when that is not set.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runTests } from '@vscode/test-electron';

const root = path.resolve(import.meta.dirname, '..');
const fixtures = path.resolve(root, '../cli/tests/manifest/workspace');
// Its own folders, so the VS Code of whoever runs this is left as it is
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'designsystemet-vscode-'));
const workspace = path.join(temp, 'workspace');

fs.cpSync(fixtures, workspace, { recursive: true });

try {
  await runTests({
    vscodeExecutablePath: process.env.VSCODE_PATH,
    extensionDevelopmentPath: root,
    extensionTestsPath: path.join(root, 'tests', 'suite.cjs'),
    extensionTestsEnv: { DESIGNSYSTEMET_TEST_DIR: temp },
    launchArgs: [
      workspace,
      `--user-data-dir=${path.join(temp, 'user')}`,
      `--extensions-dir=${path.join(temp, 'extensions')}`,
      '--disable-workspace-trust',
      '--skip-welcome',
      '--skip-release-notes',
      '--disable-updates',
    ],
  });
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
