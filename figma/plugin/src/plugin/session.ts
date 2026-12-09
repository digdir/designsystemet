// The plan the UI is looking at. `plan` makes one without changing anything; `apply` applies it, by its ID, so what
// is applied is what was planned. Before applying, the file is checked: if it has changed since the plan was made,
// nothing is changed, and the UI gets a new plan to look at.
//
// Requests carry an ID that goes up with each one. The UI only uses the result of its latest request, and the
// plugin only keeps the plan of its latest `plan` request.

import { postMessage } from '../common';
import type { FigmaMessages, MigrationSummary } from '../types';
import type { Decisions } from './engine/questions';
import { StaleError } from './engine/stale';
import { createTokenModel } from './import/create-token-model';
import { fileFingerprint, readFileState } from './import/file-state';
import type { ImportPlan } from './import/import-plan';
import { planImport, previewImport } from './import/import-plan';
import {
  APPLY_STEPS,
  applyImport,
  MAY_FREEZE_NOTE,
  type OnStep,
  PLAN_STEPS,
  planImportInFile,
} from './import/import-to-figma';
import { createImportLog } from './import/log';
import { createPause } from './import/pause';
import type { TokenModel } from './import/types';
import { plannedVariables } from './migrate/planned-variables';
import {
  applyPreparedRebind,
  createVariableIndex,
  isPreparedCurrent,
  type PreparedRebind,
  variablesBound,
} from './migrate/rebind';
import {
  recordSummaries,
  runMigrations,
  saveVersionBeforeMigrations,
  startRecording,
} from './migrate/run-migrations';
import { savedVersionText, saveVersion } from './save-version';
import { clearUnfinished, markApplying } from './unfinished';

/** The config's themes, for the saved version's description. None if the config can't be read. */
const themesOf = (config: string): string[] => {
  try {
    return Object.keys(
      (JSON.parse(config) as { themes?: Record<string, unknown> }).themes ?? {},
    );
  } catch {
    return [];
  }
};

type PlanMessage = Extract<FigmaMessages, { type: 'plan' }>;
type ApplyMessage = Extract<FigmaMessages, { type: 'apply' }>;

/** The steps of an import: validating, creating tokens and preparing it, then planning, saving a version, applying. */
const IMPORT_TOTAL = 3 + PLAN_STEPS + 1 + APPLY_STEPS;
/** The steps of an import, and with UI kit updates, the step that applies them after it. */
const importTotal = (withUpdates: boolean) =>
  IMPORT_TOTAL + (withUpdates ? 1 : 0);

type Session =
  | {
      kind: 'import';
      planId: string;
      /** The config as the user gave it, to keep in the file. */
      config: string;
      model: TokenModel;
      decisions: Decisions;
      plan: ImportPlan;
      /** The file as read for the plan. */
      fingerprint: string;
      /** UI kit updates planned with the import, against the variables it will leave, to apply after it. */
      migrations?: {
        summaries: MigrationSummary[];
        prepared: PreparedRebind[];
      };
    }
  | {
      kind: 'migrations';
      planId: string;
      ids: string[];
      decisions: Record<string, string[]>;
      /** Each migration's plan, by ID. */
      fingerprints: Record<string, string>;
    };

let session: Session | null = null;
let latestPlanRequest = 0;

export async function handlePlan(msg: PlanMessage): Promise<void> {
  const { requestId } = msg;
  latestPlanRequest = Math.max(latestPlanRequest, requestId);
  const planId = String(requestId);
  const progress = createProgress(
    requestId,
    0,
    importTotal(
      typeof msg.config === 'string' &&
        Array.isArray(msg.migrationIds) &&
        msg.migrationIds.length > 0,
    ),
  );
  const decisions = isDecisions(msg.decisions) ? msg.decisions : {};
  try {
    if (typeof msg.config === 'string') {
      const model = await createTokenModel(
        msg.config,
        progress.onStep,
        progress.onDetail,
      );
      const plan = await planImportInFile(
        model,
        progress.onStep,
        createPause(progress.onDetail),
        decisions,
      );
      // UI kit updates with the import are planned against the variables it will leave, so they can use the ones
      // it adds. They're applied after it, as planned.
      const migrationIds = Array.isArray(msg.migrationIds)
        ? msg.migrationIds
        : [];
      let migrations: Extract<Session, { kind: 'import' }>['migrations'];
      if (migrationIds.length > 0 && plan.blockers.length === 0) {
        const prepared: PreparedRebind[] = [];
        const summaries = await runMigrations(migrationIds, true, undefined, {
          decisions,
          variables: plannedVariables(
            plan.variables.after,
            await createVariableIndex(),
          ),
          onPrepared: (_id, rebind) => prepared.push(rebind),
        });
        migrations = { summaries, prepared };
      }
      const next: Session = {
        kind: 'import',
        planId,
        config: msg.config,
        model,
        decisions,
        plan,
        fingerprint: fileFingerprint(plan.file),
        migrations,
      };
      if (requestId === latestPlanRequest) session = next;
      // What the import will change, as its log will list it.
      const preview = createImportLog();
      preview.warnings.push(...model.warnings);
      if (plan.blockers.length === 0) {
        await previewImport(plan, preview, createPause(progress.onDetail));
      }
      postMessage('plan-result', {
        requestId,
        status: 'success',
        planId,
        blockers: plan.blockers,
        warnings: preview.warnings,
        changes: preview.changes,
        questions: plan.questions,
        migrations: migrations?.summaries,
      });
      return;
    }

    const ids = Array.isArray(msg.migrationIds) ? msg.migrationIds : [];
    const fingerprints: Record<string, string> = {};
    const summaries = await runMigrations(ids, true, undefined, {
      decisions,
      onPlanned: (id, fingerprint) => {
        fingerprints[id] = fingerprint;
      },
    });
    if (requestId === latestPlanRequest) {
      session = {
        kind: 'migrations',
        planId,
        ids,
        decisions,
        fingerprints,
      };
    }
    postMessage('plan-result', {
      requestId,
      status: 'success',
      planId,
      migrations: summaries,
    });
  } catch (error) {
    postMessage('plan-result', {
      requestId,
      status: 'error',
      message: `${progress.label ? `${progress.label} failed: ` : ''}${errorMessage(error)}`,
    });
    console.error('Error planning:', error);
  }
}

export async function handleApply(msg: ApplyMessage): Promise<void> {
  const { requestId } = msg;
  const current = session;
  if (!current || current.planId !== msg.planId) {
    postMessage('apply-result', {
      requestId,
      status: 'error',
      message: 'This preview is out of date. Go back and try again.',
    });
    return;
  }
  if (current.kind === 'import') {
    await applyImportSession(requestId, current);
  } else {
    await applyMigrationsSession(requestId, current);
  }
}

async function applyImportSession(
  requestId: number,
  current: Extract<Session, { kind: 'import' }>,
): Promise<void> {
  // Applying continues the import's steps from where planning ended.
  const progress = createProgress(
    requestId,
    3 + PLAN_STEPS,
    importTotal(Boolean(current.migrations)),
  );
  const pause = createPause(progress.onDetail);
  const log = createImportLog();
  log.warnings.push(...current.model.warnings);
  let savedVersion: string | undefined;
  try {
    // A restore point, saved once the file is known not to have changed since the plan, before it changes.
    await progress.onStep('Saving a version of the file');
    const file = await readFileState(() => pause());
    if (
      current.migrations &&
      (fileFingerprint(file) !== current.fingerprint ||
        !current.migrations.prepared.every(isPreparedCurrent))
    ) {
      // The updates were planned against this import's plan, so both are planned again.
      session = null;
      postMessage('apply-result', {
        requestId,
        status: 'stale',
        message:
          'The file has changed since the preview, so nothing was changed. Check what will change now, and apply again.',
      });
      return;
    }
    if (fileFingerprint(file) !== current.fingerprint) {
      const plan = planImport(current.model, file, current.decisions);
      session = { ...current, plan, fingerprint: fileFingerprint(file) };
      postMessage('apply-result', {
        requestId,
        status: 'stale',
        planId: current.planId,
        message:
          'The file has changed since the preview, so nothing was changed. Check what will change now, and apply again.',
      });
      return;
    }
    const updates = current.migrations?.summaries
      .filter((summary) => !summary.error)
      .map((summary) => summary.title);
    savedVersion = await saveVersion(
      updates?.length
        ? 'Before theme import and UI kit update'
        : 'Before theme import',
      { themes: themesOf(current.config), updates },
    );
    await markApplying(savedVersion);

    const { variableId } = await applyImport(
      current.plan,
      log,
      progress.onStep,
      pause,
    );
    if (current.migrations) {
      await progress.onStep(
        'Updating the UI kit’s components',
        MAY_FREEZE_NOTE,
      );
      await applyPlannedMigrations(current.migrations, variableId);
    }
    session = null;
    postMessage('apply-result', {
      requestId,
      status: 'success',
      // The UI says what was done, from the changes, and how to go back, from savedVersion.
      message: '',
      changes: log.changes,
      warnings: log.warnings,
      timings: progress.finish(log.timings),
      savedVersion,
      migrations: current.migrations?.summaries,
    });
    await clearUnfinished();
  } catch (error) {
    session = null;
    // The user sees the error, with the version to restore, so it isn't shown again next time.
    await clearUnfinished();
    postMessage('apply-result', {
      requestId,
      status: 'error',
      message: `${progress.label ? `${progress.label} failed: ` : ''}${errorMessage(error)}${
        savedVersion ? ` ${savedVersionText(savedVersion)}` : ''
      }`,
      changes: log.changes,
      warnings: log.warnings,
      timings: progress.finish(log.timings),
      savedVersion,
    });
    console.error('Error importing config:', error);
  }
}

/**
 * Applies UI kit updates planned with an import, once the import is applied. A variable the import added has a
 * planned ID in the updates' plans; `variableId` gives the one Figma gave it.
 */
async function applyPlannedMigrations(
  migrations: NonNullable<Extract<Session, { kind: 'import' }>['migrations']>,
  variableId: (planned: string) => string,
): Promise<void> {
  startRecording();
  for (const prepared of migrations.prepared) {
    const variables = new Map<string, Variable>();
    for (const id of variablesBound(prepared)) {
      const variable = await figma.variables.getVariableByIdAsync(
        variableId(id),
      );
      if (variable) variables.set(id, variable);
    }
    await applyPreparedRebind(prepared, (id) => variables.get(id));
  }
  recordSummaries(migrations.summaries);
}

async function applyMigrationsSession(
  requestId: number,
  current: Extract<Session, { kind: 'migrations' }>,
): Promise<void> {
  // A restore point, saved right before the first change, once the file is known not to have changed since the
  // preview, and only if there's something to change.
  let savedVersion: string | undefined;
  let saved = false;
  try {
    const summaries = await runMigrations(current.ids, false, undefined, {
      decisions: current.decisions,
      expect: current.fingerprints,
      beforeWrite: async () => {
        if (saved) return;
        saved = true;
        savedVersion = await saveVersionBeforeMigrations(current.ids);
        await markApplying(savedVersion);
      },
    });
    session = null;
    postMessage('apply-result', {
      requestId,
      status: 'success',
      migrations: summaries,
      savedVersion,
      message: '',
    });
    await clearUnfinished();
  } catch (error) {
    // A stale plan changed nothing; any other error is shown, with the version to restore.
    await clearUnfinished();
    if (error instanceof StaleError) {
      // Nothing was changed. Preview again, so the user sees what would change now.
      const fingerprints: Record<string, string> = {};
      const summaries = await runMigrations(current.ids, true, undefined, {
        decisions: current.decisions,
        onPlanned: (id, fingerprint) => {
          fingerprints[id] = fingerprint;
        },
      });
      session = { ...current, planId: String(requestId), fingerprints };
      postMessage('apply-result', {
        requestId,
        status: 'stale',
        planId: session.planId,
        migrations: summaries,
        message:
          'The file has changed since the preview, so nothing was changed. Check what will change now, and apply again.',
      });
      return;
    }
    session = null;
    postMessage('apply-result', {
      requestId,
      status: 'error',
      message: `${errorMessage(error)}${
        savedVersion ? ` ${savedVersionText(savedVersion)}` : ''
      }`,
      savedVersion,
    });
    console.error('Error running migrations:', error);
  }
}

/**
 * Reports the steps of planning or applying to the UI, and times them. `first` is the number of steps before these.
 */
function createProgress(requestId: number, first: number, total: number) {
  let step = first;
  let note: string | undefined;
  const timings: Array<{ step: string; ms: number }> = [];
  let timedStep = '';
  let started = 0;
  const endTiming = () => {
    if (timedStep) {
      timings.push({ step: timedStep, ms: Date.now() - started });
      timedStep = '';
    }
  };
  const progress = {
    label: '',
    report: () =>
      postMessage('progress', {
        requestId,
        step,
        total,
        label: progress.label,
        note,
      }),
    onStep: (async (label, stepNote) => {
      endTiming();
      step += 1;
      progress.label = label;
      note = stepNote;
      progress.report();
      // Most steps run synchronous Figma API calls that block Figma until they finish. Wait a moment so the UI
      // receives and renders the step (and its note) before that happens.
      await new Promise((resolve) => setTimeout(resolve, 50));
      timedStep = label;
      started = Date.now();
    }) as OnStep,
    onDetail: (detail: string) => {
      progress.label = detail;
      progress.report();
    },
    /** Ends the last step's timing, and returns the steps' timings, their total, and the details logged. */
    finish: (details: string[]): string[] => {
      endTiming();
      const sum = timings.reduce((total, timing) => total + timing.ms, 0);
      const all = [
        ...timings.map((timing) => `${timing.step}: ${timing.ms} ms`),
        `Total: ${sum} ms`,
        ...details,
      ];
      console.log(['Import timings:', ...all].join('\n  '));
      return all;
    },
  };
  return progress;
}

const isDecisions = (value: unknown): value is Record<string, string[]> =>
  typeof value === 'object' &&
  value !== null &&
  Object.values(value).every(
    (answer) =>
      Array.isArray(answer) && answer.every((item) => typeof item === 'string'),
  );

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
