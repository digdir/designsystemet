import { describe, expect, it } from 'vitest';
import type { MigrationInfo } from '../types';
import {
  fileNeeds,
  initialScope,
  previousStep,
  sortUpdates,
  updateStatus,
  wizardSteps,
} from './wizard-steps';

const migration = (
  id: string,
  extra: Partial<MigrationInfo> = {},
): MigrationInfo => ({
  id,
  title: id,
  description: '',
  inFile: true,
  ...extra,
});

const date = (iso: string) => iso.slice(0, 10);

describe('wizardSteps', () => {
  it('has every step when updating the whole file needs both parts and decisions', () => {
    expect(
      wizardSteps({
        mode: 'file',
        scope: { import: true, update: true },
        hasQuestions: true,
      }),
    ).toEqual([
      'check',
      'import',
      'updates',
      'decisions',
      'preview',
      'applying',
      'done',
    ]);
  });

  it('leaves out the parts not in scope, and decisions until a plan asks any', () => {
    expect(
      wizardSteps({
        mode: 'file',
        scope: { import: false, update: true },
        hasQuestions: false,
      }),
    ).toEqual(['check', 'updates', 'preview', 'applying', 'done']);
  });

  it('starts with the part a utility was opened for, without the check', () => {
    expect(
      wizardSteps({
        mode: 'import',
        scope: initialScope('import'),
        hasQuestions: false,
      }),
    ).toEqual(['import', 'preview', 'applying', 'done']);
    expect(
      wizardSteps({
        mode: 'update',
        scope: initialScope('update'),
        hasQuestions: true,
      }),
    ).toEqual(['updates', 'decisions', 'preview', 'applying', 'done']);
  });
});

describe('previousStep', () => {
  it('is the step before, or none for the first', () => {
    const steps = wizardSteps({
      mode: 'file',
      scope: { import: true, update: false },
      hasQuestions: false,
    });
    expect(previousStep(steps, 'preview')).toBe('import');
    expect(previousStep(steps, 'check')).toBeUndefined();
  });
});

describe('sortUpdates', () => {
  it('lists the updates the file needs first, each group in release order', () => {
    const sorted = sortUpdates([
      migration('a', { appliedAt: '2026-11-01' }),
      migration('b'),
      migration('c', { appliedAt: '2026-11-02' }),
      migration('d'),
      migration('e', { inFile: false }),
    ]);
    expect(sorted.map(({ id }) => id)).toEqual(['b', 'd', 'a', 'c', 'e']);
  });
});

describe('updateStatus', () => {
  it('says whether an update is applied, and what it left out, or not applied yet', () => {
    expect(
      updateStatus(migration('a', { appliedAt: '2026-11-01' }), date),
    ).toBe('Applied 2026-11-01.');
    expect(
      updateStatus(
        migration('a', {
          appliedAt: '2026-11-01',
          skipped: { pages: ['Dialog'], components: ['Card/_Header'] },
        }),
        date,
      ),
    ).toBe(
      'Applied 2026-11-01. Not updated: the Dialog page, _Header on the Card page.',
    );
    expect(updateStatus(migration('a'), date)).toBe(
      'Not applied to this file yet.',
    );
  });
});

describe('fileNeeds', () => {
  const lastImport = {
    config: '{}',
    themes: ['balder'],
    importedAt: '2026-12-03T10:00:00Z',
  };

  it('needs an import when the file has no theme', () => {
    expect(
      fileNeeds({
        hasTheme: false,
        themeCheck: { kind: 'none' },
        available: [],
      }).import,
    ).toEqual({ needed: true, text: 'This file has no theme yet.' });
  });

  it('needs an import when importing the kept config again would change something', () => {
    expect(
      fileNeeds({
        hasTheme: true,
        lastImport,
        themeCheck: { kind: 'planned', changes: 12 },
        available: [],
      }).import,
    ).toEqual({
      needed: true,
      text: 'Your theme differs from the config from your last import. Importing it again makes 12 changes, e.g. from a new version of the plugin.',
    });
  });

  it('doesn’t need an import when the theme matches the kept config', () => {
    expect(
      fileNeeds({
        hasTheme: true,
        lastImport,
        themeCheck: { kind: 'planned', changes: 0 },
        available: [],
      }).import.needed,
    ).toBe(false);
  });

  it('needs an import when the theme couldn’t be checked, or the config isn’t known', () => {
    const needs = (themeCheck: Parameters<typeof fileNeeds>[0]['themeCheck']) =>
      fileNeeds({
        hasTheme: true,
        lastImport,
        themeCheck,
        available: [],
      }).import.needed;
    expect(needs({ kind: 'failed', message: 'A font is missing.' })).toBe(true);
    expect(
      fileNeeds({
        hasTheme: true,
        themeCheck: { kind: 'none' },
        available: [],
      }).import.needed,
    ).toBe(true);
  });

  it('needs UI kit updates the file hasn’t had, and names them', () => {
    expect(
      fileNeeds({
        hasTheme: true,
        lastImport,
        themeCheck: { kind: 'planned', changes: 0 },
        available: [
          migration('muted', { title: 'Muted colors' }),
          migration('old', { appliedAt: '2026-11-01' }),
        ],
      }).update,
    ).toEqual({
      needed: true,
      text: '1 update not applied: Muted colors.',
    });
  });

  it('doesn’t need UI kit updates in a file that isn’t a copy of the UI kit', () => {
    expect(
      fileNeeds({
        hasTheme: true,
        themeCheck: { kind: 'none' },
        available: [migration('muted', { inFile: false })],
      }).update,
    ).toEqual({
      needed: false,
      text: 'This file doesn’t look like a copy of the UI kit.',
    });
  });
});
