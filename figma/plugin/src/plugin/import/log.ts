import type { ImportChange, ImportValueChange } from '../../types';
import { describeValue } from '../engine/describe-value';

// The import log has three channels: `changes` for what was done (created, renamed, deleted, ...),
// `warnings` for what was skipped or could not be applied, and `timings` for how long parts of the
// import took, for debugging slow imports. The UI shows warnings after an otherwise successful
// import; all are posted so a hard failure still carries the partial log.

export type ImportLog = {
  changes: ImportChange[];
  warnings: string[];
  /** What the user made that the import kept, though it isn't in the config. Information, not warnings. */
  kept: string[];
  timings: string[];
};

export const createImportLog = (): ImportLog => ({
  changes: [],
  warnings: [],
  kept: [],
  timings: [],
});

// Names of the fields that differ between two snapshots of the same Figma object, taken before
// and after the import writes to it. Both come from Figma, so unchanged values compare equal.
export function changedFields(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): string[] {
  const names = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...names].filter(
    (name) => JSON.stringify(before[name]) !== JSON.stringify(after[name]),
  );
}

// The fields that differ between two snapshots, with both values as the log shows them.
export function changedValues(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): ImportValueChange[] {
  return changedFields(before, after).map((field) => ({
    field,
    from: describeValue(before[field]),
    to: describeValue(after[field]),
  }));
}
