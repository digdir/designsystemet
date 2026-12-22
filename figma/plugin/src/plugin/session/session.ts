// The plan the UI is looking at. `plan` makes one without changing anything; `apply` applies it, by its ID, so what
// is applied is what was planned. Before applying, the file is checked: if it has changed since the plan was made,
// nothing is changed, and the UI gets a new plan to look at.
//
// Requests carry an ID that goes up with each one. The UI only uses the result of its latest request, and the
// plugin only keeps the plan of its latest `plan` request.

import type { FigmaMessages, MigrationSummary } from '../../types';
import { createPause } from '../engine/pause';
import type { OnStep } from '../engine/progress';
import type { Decisions } from '../engine/questions';
import { StaleError } from '../engine/stale';
import { fileFingerprint, readFileState } from '../import/file/file-state';
import type { ImportPlan } from '../import/import-plan';
import { previewImport } from '../import/import-plan';
import {
  APPLY_STEPS,
  applyImport,
  MAY_FREEZE_NOTE,
  PLAN_STEPS,
  planImportInFile,
} from '../import/import-to-figma';
import { createImportLog } from '../import/log';
import { createTokenModel } from '../import/tokens/create-token-model';
import type { TokenModel } from '../import/tokens/types';
import { plannedVariables } from '../migrate/planned-variables';
import {
  applyPreparedRebind,
  createVariableIndex,
  type PreparedRebind,
  variablesBound,
} from '../migrate/rebind';
import {
  recordSummaries,
  runMigrations,
  saveVersionBeforeMigrations,
  startRecording,
} from '../migrate/run-migrations';
import { postMessage } from '../post-message';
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
      migrations?: PlannedMigrations;
    }
  | {
      kind: 'migrations';
      planId: string;
      ids: string[];
      decisions: Record<string, string[]>;
      /** Each migration's plan fingerprint, by ID, to check on Apply that the plan is unchanged. */
      fingerprints: Record<string, string>;
    };

type PlannedMigrations = {
  ids: string[];
  summaries: MigrationSummary[];
  /** The planned rebinds, with the ID of the migration that planned each. */
  prepared: Array<{ id: string; rebind: PreparedRebind }>;
  /** Each migration's plan fingerprint, by ID, to check on Apply that the plan is unchanged. */
  fingerprints: Record<string, string>;
};

let session: Session | null = null;
let latestPlanRequest = 0;

/** Plans UI kit updates against the variables an import will leave, so they can use the ones it adds. */
async function planMigrationsWithImport(
  ids: string[],
  decisions: Decisions,
  plan: ImportPlan,
  onDetail?: (detail: string) => void,
): Promise<PlannedMigrations> {
  const prepared: PlannedMigrations['prepared'] = [];
  const fingerprints: Record<string, string> = {};
  const summaries = await runMigrations(ids, true, onDetail, {
    decisions,
    variables: plannedVariables(
      plan.variables.after,
      await createVariableIndex(),
    ),
    onPrepared: (id, rebind) => prepared.push({ id, rebind }),
    onPlanned: (id, fingerprint) => {
      fingerprints[id] = fingerprint;
    },
  });
  return { ids, summaries, prepared, fingerprints };
}

/** Whether two plans of the same updates would make the same changes. */
const sameMigrationPlans = (a: PlannedMigrations, b: PlannedMigrations) =>
  a.ids.every((id) => a.fingerprints[id] === b.fingerprints[id]);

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
      const migrations =
        migrationIds.length > 0 && plan.blockers.length === 0
          ? await planMigrationsWithImport(migrationIds, decisions, plan)
          : undefined;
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
        kept: preview.kept,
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
  // A plan with blockers can't be applied. Checked before the version is saved, as nothing will change.
  if (current.plan.blockers.length > 0) {
    session = null;
    postMessage('apply-result', {
      requestId,
      status: 'error',
      message: current.plan.blockers.map(({ message }) => message).join('\n'),
      warnings: log.warnings,
    });
    return;
  }
  let savedVersion: string | undefined;
  // The updates, planned again right before applying, and applied as planned then.
  let migrations: PlannedMigrations | undefined;
  // Once the updates are being applied, and which one, so the log can say where they stopped.
  let applyingMigrations = false;
  let applying: string | undefined;
  try {
    // A restore point, saved once the file is known not to have changed since the plan, before it changes.
    await progress.onStep('Saving a version of the file');
    const file = await readFileState(() => pause());
    const unchanged = fileFingerprint(file) === current.fingerprint;
    // The updates' layers aren't in the file's fingerprint: they're planned again, as when applied alone, so layers
    // added or changed since the preview are found. The variables are unchanged, so the import's plan still holds.
    if (unchanged && current.migrations) {
      migrations = await planMigrationsWithImport(
        current.migrations.ids,
        current.decisions,
        current.plan,
        progress.onDetail,
      );
    }
    if (
      !unchanged ||
      (current.migrations &&
        migrations &&
        !sameMigrationPlans(current.migrations, migrations))
    ) {
      // Nothing is changed. The UI plans again and shows what would change now; until then there's nothing to
      // apply, so a plan the user hasn't seen can't be applied.
      session = null;
      postMessage('apply-result', {
        requestId,
        status: 'stale',
        message:
          'The file has changed since the preview, so nothing was changed. Check what will change now, and apply again.',
      });
      return;
    }
    const titles = migrations?.summaries
      .filter((summary) => !summary.error)
      .map((summary) => summary.title);
    savedVersion = await saveVersion(
      titles?.length ? 'Before import and migration' : 'Before import',
      { themes: themesOf(current.config), migrations: titles },
    );
    await markApplying(savedVersion);

    const { variableId } = await applyImport(
      current.plan,
      log,
      progress.onStep,
      pause,
    );
    if (migrations) {
      await progress.onStep(
        'Updating the UI kit’s components',
        MAY_FREEZE_NOTE,
      );
      applyingMigrations = true;
      const stopped = await applyPlannedMigrations(
        migrations,
        variableId,
        (id) => {
          applying = id;
        },
      );
      if (stopped) {
        migrations = {
          ...migrations,
          summaries: failedSummaries(
            migrations,
            stopped,
            CHANGED_DURING_IMPORT,
          ),
        };
      }
      recordSummaries(migrations.summaries);
    }
    session = null;
    // Before the result, as the UI then asks for the migrations, which reads the marker.
    await clearUnfinished();
    postMessage('apply-result', {
      requestId,
      status: 'success',
      // The UI says what was done, from the changes, and how to go back, from savedVersion.
      message: '',
      changes: log.changes,
      warnings: log.warnings,
      kept: log.kept,
      timings: progress.finish(log.timings),
      savedVersion,
      migrations: migrations?.summaries,
    });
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
      kept: log.kept,
      timings: progress.finish(log.timings),
      savedVersion,
      // Once the import is applied, the log says which update stopped, and that the ones after it didn't run.
      migrations:
        applyingMigrations && migrations
          ? failedSummaries(migrations, applying, errorMessage(error))
          : undefined,
    });
    console.error('Error importing config:', error);
  }
}

/**
 * Applies UI kit updates planned with an import, once the import is applied. A variable the import added has a
 * planned ID in the updates' plans; `variableId` gives the one Figma gave it. Returns the ID of the update that
 * stopped, as its layers changed while the import ran, if one did.
 */
async function applyPlannedMigrations(
  migrations: PlannedMigrations,
  variableId: (planned: string) => string,
  /** Called with each update's ID before it's applied. */
  onMigration: (id: string) => void,
): Promise<string | undefined> {
  startRecording();
  for (const { id, rebind } of migrations.prepared) {
    onMigration(id);
    const variables = new Map<string, Variable>();
    for (const planned of variablesBound(rebind)) {
      const variable = await figma.variables.getVariableByIdAsync(
        variableId(planned),
      );
      if (variable) variables.set(planned, variable);
    }
    try {
      await applyPreparedRebind(rebind, (planned) => variables.get(planned));
    } catch (error) {
      // Its layers changed while the import ran. It changed nothing, and the import is done, so it's run again alone.
      if (error instanceof StaleError) return id;
      throw error;
    }
  }
  return undefined;
}

/** Why an update planned with an import wasn't applied, when its layers changed while the import ran. */
const CHANGED_DURING_IMPORT =
  'Not applied, as its components changed while the import ran. Nothing in them was changed. Run it again from Migrate.';

/**
 * The summaries of updates whose applying stopped with `message` at `stopped`: that one gets the message, the ones
 * after it say they didn't run. Ones applied before it, and ones that couldn't run anyway, are as they were.
 */
function failedSummaries(
  migrations: PlannedMigrations,
  stopped: string | undefined,
  message: string,
): MigrationSummary[] {
  const at = Math.max(
    0,
    migrations.summaries.findIndex(({ id }) => id === stopped),
  );
  return migrations.summaries.map((summary, index) =>
    summary.error || index < at
      ? summary
      : {
          ...summary,
          error:
            index === at
              ? message
              : 'Not applied, as an update before it stopped.',
        },
  );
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
    // Before the result, as the UI then asks for the migrations, which reads the marker.
    await clearUnfinished();
    postMessage('apply-result', {
      requestId,
      status: 'success',
      migrations: summaries,
      savedVersion,
      message: '',
    });
  } catch (error) {
    // A stale plan changed nothing; any other error is shown, with the version to restore.
    await clearUnfinished();
    session = null;
    if (error instanceof StaleError) {
      postMessage('apply-result', {
        requestId,
        status: 'stale',
        message:
          'The file has changed since the preview, so nothing was changed. Check what will change now, and apply again.',
      });
      return;
    }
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
