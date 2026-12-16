import { describe, expect, it } from 'vitest';
import type { MigrationInfo } from '../types';
import {
  countedSteps,
  initialScope,
  previousStep,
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
  needsImport: false,
  ...extra,
});

const date = (iso: string) => iso.slice(0, 10);

describe('wizardSteps', () => {
  it('imports, then previews, when importing the theme', () => {
    expect(
      wizardSteps({
        mode: 'import',
        scope: initialScope('import'),
      }),
    ).toEqual(['import', 'preview', 'applying', 'done']);
  });

  it('chooses a migration first, then imports only when it needs a newer config', () => {
    expect(
      wizardSteps({
        mode: 'update',
        scope: initialScope('update'),
      }),
    ).toEqual(['updates', 'preview', 'applying', 'done']);
    expect(
      wizardSteps({
        mode: 'update',
        scope: { import: true, update: true },
      }),
    ).toEqual(['updates', 'import', 'preview', 'applying', 'done']);
  });

  it('leaves out choosing when the only migration due was chosen for the user', () => {
    expect(
      wizardSteps({
        mode: 'update',
        scope: { import: true, update: true },
        choose: false,
      }),
    ).toEqual(['import', 'preview', 'applying', 'done']);
  });
});

describe('countedSteps', () => {
  it('counts only the steps the user takes, not updating the file or done', () => {
    expect(
      countedSteps(
        wizardSteps({
          mode: 'update',
          scope: { import: true, update: true },
        }),
      ),
    ).toEqual(['updates', 'import', 'preview']);
  });
});

describe('previousStep', () => {
  it('is the step before, or none for the first', () => {
    const steps = wizardSteps({
      mode: 'update',
      scope: { import: true, update: true },
    });
    expect(previousStep(steps, 'preview')).toBe('import');
    expect(previousStep(steps, 'import')).toBe('updates');
    expect(previousStep(steps, 'updates')).toBeUndefined();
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
          skipped: {
            pages: ['Dialog'],
            components: [{ page: 'Card', name: '_Header' }],
          },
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
