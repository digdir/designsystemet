// What the import log shows above and below its changes: errors and warnings as alerts, the rest folded.

import type { Notification } from '../../../types';
import type { Result } from '../types';

export const warningNotifications = (warnings: string[]): Notification[] =>
  warnings.length > 0
    ? [
        {
          kind: 'warning',
          text: `${warnings.length} ${warnings.length === 1 ? 'warning' : 'warnings'}:`,
          details: warnings,
        },
      ]
    : [];

/**
 * What the import kept of the user's own, though it isn't in the config. Information, not a warning, as keeping
 * them is what it should do; shown folded under the changes.
 */
export const keptNotification = (kept: string[]): Notification[] =>
  kept.length > 0
    ? [
        {
          kind: 'info',
          text: `Kept, as you made them (${kept.length})`,
          details: kept,
        },
      ]
    : [];

/** The result's error, warnings, what was kept, and the timings when they're shown. */
export function notifications(
  result: Result,
  showTimings: boolean,
): Notification[] {
  return [
    ...(result.failed
      ? [{ kind: 'error' as const, text: result.message }]
      : []),
    ...warningNotifications(result.warnings),
    ...keptNotification(result.kept),
    ...(showTimings && result.timings.length > 0
      ? [
          {
            kind: 'info' as const,
            text: 'Timings, for debugging',
            details: result.timings,
          },
        ]
      : []),
  ];
}
