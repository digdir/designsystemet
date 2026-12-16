// How an Apply went, for the done step and the screen-reader status.

import type { Result } from '../types';

/** The migrations that stopped with an error when applied, e.g. a page that was deleted. The rest were applied. */
export const couldntRun = (result: Result | null): string[] =>
  (result?.migrations ?? []).flatMap(({ title, error }) =>
    error ? [title] : [],
  );

/** The done step's title: updated, partly updated, or not updated when every migration stopped. */
export function doneTitle(result: Result | null, imported: boolean): string {
  const failed = couldntRun(result);
  if (failed.length === 0) return 'Your file is updated';
  return imported || failed.length < (result?.migrations.length ?? 0)
    ? 'Your file is partly updated'
    : 'Your file wasn’t updated';
}
