import '@digdir/designsystemet-css/theme';
import '@digdir/designsystemet-css';
import { Button, Heading, Paragraph } from '@digdir/designsystemet-react';
import { useEffect, useReducer, useState } from 'react';
import { version } from '../../package.json';
import type {
  FigmaMessages,
  ImportChange,
  MigrationInfo,
  MigrationSummary,
  Notification,
} from '../types';
import './app.css';
import { onPluginMessage, postToPlugin } from './plugin-messages';
import { AboutView } from './views/about';
import { FinishedView, importSummary } from './views/finished';
import { HomeView } from './views/home';
import { ImportView } from './views/import';
import { CopyLogButton, ImportLogView } from './views/import-log';
import { ImportingView, type Progress } from './views/importing';
import {
  type MigrationsState,
  MigrationsView,
  pagesChanged,
} from './views/migrations';

// One view is shown at a time, each replacing the main area.
type View =
  | 'home'
  | 'import'
  | 'about'
  | 'importing'
  | 'finished'
  | 'import-log'
  | 'migrations';

type UiState = {
  view: View;
  progress: Progress | null;
  /** The last import's outcome, shown in the finished view. */
  result: { status: 'success' | 'error'; message: string } | null;
  /** The last import's errors, warnings and timings. */
  notifications: Notification[];
  /** What the last import changed, for the import log. */
  changes: ImportChange[];
  /** Choosing, previewing and applying migrations, in the migrations view. */
  migrations: MigrationsState;
};

const START_VIEW: View = 'home';
// Dev flags, on in the watch build (`pnpm watch`, development mode) and off in the release build. By mode, as
// `vite build` makes `import.meta.env.DEV` false in every mode.
const DEV_MODE = import.meta.env.MODE === 'development';
// The import log shows how long each step took.
const SHOW_TIMINGS = DEV_MODE;
// Stamping the UI kit's source file for migrations, for maintainers before a release; see plugin/stamps/stamps.ts.
const FEAT_STAMP_UI_KIT = DEV_MODE;

const initialState: UiState = {
  view: START_VIEW,
  progress: null,
  result: null,
  notifications: [],
  changes: [],
  migrations: {
    available: null,
    selected: [],
    pageIds: [],
    ticked: [],
    status: 'select',
    summaries: [],
  },
};

type Action =
  | { type: 'import-started' }
  | { type: 'import-progress'; progress: Progress }
  | {
      type: 'import-finished';
      result: NonNullable<UiState['result']>;
      notifications: Notification[];
      changes: ImportChange[];
    }
  | { type: 'show-import' }
  | { type: 'show-import-log' }
  | { type: 'show-about' }
  | { type: 'show-migrations' }
  | { type: 'migrations-listed'; available: MigrationInfo[] }
  | {
      type: 'migrations-started';
      ids: string[];
      dryRun: boolean;
      pageIds: string[];
    }
  | { type: 'migrations-ticked'; pageIds: string[] }
  | { type: 'show-migrations-log' }
  | {
      type: 'migrations-finished';
      dryRun: boolean;
      summaries: MigrationSummary[];
      savedVersion?: string;
      error?: string;
    }
  | { type: 'go-back' };

function reducer(state: UiState, action: Action): UiState {
  switch (action.type) {
    case 'import-started':
      return {
        ...state,
        view: 'importing',
        progress: null,
        result: null,
        notifications: [],
        changes: [],
      };
    case 'import-progress':
      return { ...state, progress: action.progress };
    case 'import-finished':
      return {
        ...state,
        // A failed import has nothing to show in the finished view, so go straight to what went wrong.
        view: action.result.status === 'success' ? 'finished' : 'import-log',
        progress: null,
        result: action.result,
        notifications: action.notifications,
        changes: action.changes,
      };
    case 'show-import':
      return { ...state, view: 'import' };
    case 'show-import-log':
      return { ...state, view: 'import-log' };
    case 'show-about':
      return { ...state, view: 'about' };
    case 'show-migrations':
      return {
        ...state,
        view: 'migrations',
        migrations: initialState.migrations,
      };
    case 'migrations-listed':
      return {
        ...state,
        migrations: {
          ...state.migrations,
          available: action.available,
        },
      };
    case 'migrations-started':
      return {
        ...state,
        migrations: {
          ...state.migrations,
          selected: action.ids,
          pageIds: action.pageIds,
          ticked: action.pageIds,
          status: action.dryRun ? 'previewing' : 'running',
          error: undefined,
        },
      };
    case 'migrations-ticked':
      return {
        ...state,
        migrations: { ...state.migrations, ticked: action.pageIds },
      };
    case 'show-migrations-log':
      return {
        ...state,
        migrations: { ...state.migrations, status: 'log' },
      };
    case 'migrations-finished':
      return {
        ...state,
        migrations: {
          ...state.migrations,
          // A failure goes back to choosing, with the error shown there.
          status: action.error ? 'select' : action.dryRun ? 'preview' : 'done',
          summaries: action.summaries,
          savedVersion: action.savedVersion,
          error: action.error,
        },
      };
    case 'go-back':
      // From the preview, go back to choosing migrations, and from what they changed, to that they're done, as
      // from an import's log. From that, go back to the start.
      if (state.view === 'migrations') {
        const { status } = state.migrations;
        if (status === 'preview' || status === 'log') {
          return {
            ...state,
            migrations: {
              ...state.migrations,
              status: status === 'preview' ? 'select' : 'done',
            },
          };
        }
      }
      return { ...state, view: previousView(state) };
  }
}

function previousView(state: UiState): View {
  switch (state.view) {
    // The about view goes back to the start view, where it's opened from. The import views go back to the config,
    // except the log of a successful import, which goes back to its result.
    case 'about':
      return START_VIEW;
    // A finished import or migration goes back to the start.
    case 'finished':
    case 'migrations':
      return START_VIEW;
    case 'import-log':
      return state.result?.status === 'success' ? 'finished' : 'import';
    default:
      return 'home';
  }
}

/** The header title: the flow the current view is part of. */
function viewTitle(view: View): string {
  switch (view) {
    case 'home':
      return 'Designsystemet';
    case 'migrations':
      return 'Update UI kit';
    case 'about':
      return 'How it works';
    default:
      return 'Import';
  }
}

/**
 * Turns an import result into notifications: the error, the warnings, and the timings with SHOW_TIMINGS. The changes
 * are shown on their own.
 */
function toNotifications(
  msg: Extract<FigmaMessages, { type: 'import-result' }>,
): Notification[] {
  const warnings = msg.warnings ?? [];
  const timings = SHOW_TIMINGS ? (msg.timings ?? []) : [];
  return [
    ...(msg.status === 'error'
      ? [{ kind: 'error' as const, text: msg.message }]
      : []),
    ...(warnings.length > 0
      ? [
          {
            kind: 'warning' as const,
            text: `${warnings.length} ${warnings.length === 1 ? 'warning' : 'warnings'}:`,
            details: warnings,
          },
        ]
      : []),
    ...(timings.length > 0
      ? [
          {
            kind: 'info' as const,
            text: 'Timings, for debugging',
            details: timings,
          },
        ]
      : []),
  ];
}

function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [configText, setConfigText] = useState('');
  // Whether the UI kit is being stamped, for the spinner on its card. The result is shown with figma.notify.
  const [stamping, setStamping] = useState(false);
  // How many pages in this file are stamped, shown on the Stamp UI kit card. Null until the plugin says.
  const [stampedPages, setStampedPages] = useState<number | null>(null);

  useEffect(() => {
    const stopListening = onPluginMessage((msg) => {
      switch (msg.type) {
        case 'import-progress':
          dispatch({
            type: 'import-progress',
            progress: {
              step: msg.step,
              total: msg.total,
              label: msg.label,
              note: msg.note,
            },
          });
          break;
        case 'import-result':
          dispatch({
            type: 'import-finished',
            result: { status: msg.status, message: msg.message },
            notifications: toNotifications(msg),
            changes: msg.changes ?? [],
          });
          break;
        case 'stamp-status':
          setStamping(false);
          setStampedPages(msg.stampedPages);
          break;
        case 'migrations-list':
          dispatch({ type: 'migrations-listed', available: msg.migrations });
          break;
        case 'migrations-result':
          dispatch({
            type: 'migrations-finished',
            dryRun: msg.dryRun,
            summaries: msg.summaries,
            savedVersion: msg.savedVersion,
            error:
              msg.status === 'error'
                ? `Could not ${msg.dryRun ? 'preview' : 'apply'} the update: ${msg.message ?? 'Unknown error'}`
                : undefined,
          });
          // Applied migrations are recorded in the file, so list them again to show when they were applied.
          if (!msg.dryRun && msg.status === 'success') {
            postToPlugin('list-migrations');
          }
          break;
      }
    });
    // For the home view's badge: how many migrations this file hasn't had yet.
    postToPlugin('list-migrations');
    if (FEAT_STAMP_UI_KIT) postToPlugin('get-stamp-status');

    return stopListening;
  }, []);

  const importConfig = () => {
    dispatch({ type: 'import-started' });
    postToPlugin('import-config', { config: configText });
  };

  const stampUiKit = () => {
    if (stamping) return;
    setStamping(true);
    postToPlugin('stamp-ui-kit');
  };

  const showMigrations = () => {
    dispatch({ type: 'show-migrations' });
    postToPlugin('list-migrations');
  };

  // Previews the chosen migrations, or applies the ones that were previewed.
  const runMigrations = (
    ids: string[],
    dryRun: boolean,
    pageIds: string[] = [],
  ) => {
    dispatch({ type: 'migrations-started', ids, dryRun, pageIds });
    postToPlugin('run-migrations', { ids, dryRun, pageIds });
  };

  // Something to apply: a previewed migration that can run and has changes, and no pages ticked or unticked
  // since the preview, as the preview is what is applied.
  const canApply =
    state.migrations.summaries.some(
      (summary) => !summary.error && summary.total > 0,
    ) && !pagesChanged(state.migrations);

  // Migrations not applied yet, for the badge on the Update UI kit card. Only in a file with the UI kit's pages.
  const pendingMigrations =
    state.migrations.available?.filter((m) => m.inFile && !m.appliedAt)
      .length ?? 0;

  // A finished import or applied migrations: the way back goes to the start view.
  const backToStart =
    state.view === 'finished' ||
    (state.view === 'migrations' && state.migrations.status === 'done');

  // Every view but the start view and a running import has a way back.
  const canGoBack =
    state.view !== START_VIEW &&
    state.view !== 'importing' &&
    !(
      state.view === 'migrations' &&
      (state.migrations.status === 'previewing' ||
        state.migrations.status === 'running')
    );

  // The number of warning entries. Not the number of affected items: some entries summarise several.
  const warningCount =
    state.notifications.find((n) => n.kind === 'warning')?.details?.length ?? 0;

  return (
    <div className='app'>
      {/* The home view has its own title. */}
      {START_VIEW === 'home' && state.view !== 'home' ? (
        <header>
          <Heading>{viewTitle(state.view)}</Heading>
        </header>
      ) : (
        <span></span> // to keep the layout consistent
      )}
      <main>
        {state.view === 'home' && (
          <HomeView
            onImport={() => dispatch({ type: 'show-import' })}
            onUpdateKit={showMigrations}
            pendingMigrations={pendingMigrations}
            onStampUiKit={FEAT_STAMP_UI_KIT ? stampUiKit : undefined}
            stamping={stamping}
            stampedPages={stampedPages}
          />
        )}
        {state.view === 'import' && (
          <ImportView value={configText} onChange={setConfigText} />
        )}
        {state.view === 'about' && <AboutView />}
        {state.view === 'importing' && (
          <ImportingView progress={state.progress} />
        )}
        {state.view === 'finished' && state.result && (
          <FinishedView
            title='Import finished'
            message={state.result.message}
            summary={importSummary(state.changes.length, warningCount)}
            warning={warningCount > 0}
            onShowLog={() => dispatch({ type: 'show-import-log' })}
          />
        )}
        {state.view === 'import-log' && (
          <ImportLogView
            notifications={state.notifications}
            changes={state.changes}
            failed={state.result?.status === 'error'}
          />
        )}
        {state.view === 'migrations' && (
          <MigrationsView
            state={state.migrations}
            onChoose={(id) => runMigrations([id], true)}
            onTick={(pageIds) =>
              dispatch({ type: 'migrations-ticked', pageIds })
            }
            onChoosePages={(pageIds) =>
              runMigrations(state.migrations.selected, true, pageIds)
            }
            onShowLog={() => dispatch({ type: 'show-migrations-log' })}
          />
        )}
      </main>
      {/* Stays mounted across views, so screen readers announce the outcome when the view changes. */}
      <div className='ds-sr-only' role='status'>
        {state.view === 'migrations'
          ? ['done', 'log'].includes(state.migrations.status) &&
            'Update finished.'
          : state.result &&
            `${state.result.status === 'success' ? 'Import finished' : 'Import failed'}. ${state.result.message}`}
      </div>
      {/* Go back is always on the left, the view's actions on the right. */}
      <footer>
        {/* The start view's footer: How it works on the left, the version on the right. */}
        {state.view === 'home' && (
          <>
            <Button
              data-color='accent'
              variant='tertiary'
              onClick={() => dispatch({ type: 'show-about' })}
            >
              How it works
            </Button>
            <Paragraph data-size='sm' className='footer-version'>
              Version {version}
            </Paragraph>
          </>
        )}
        {canGoBack && (
          <Button
            data-color='accent'
            onClick={() => dispatch({ type: 'go-back' })}
            variant='tertiary'
          >
            {backToStart ? 'Back to start' : 'Go back'}
          </Button>
        )}
        {state.view === 'import' && (
          <div className='footer-actions'>
            {START_VIEW === 'import' ? (
              <>
                <Button
                  data-color='accent'
                  onClick={importConfig}
                  disabled={!configText.trim()}
                >
                  Import
                </Button>
                <Button
                  variant='tertiary'
                  onClick={() => dispatch({ type: 'show-about' })}
                >
                  What does importing do?
                </Button>
                <Button variant='tertiary' onClick={showMigrations}>
                  Update UI kit
                </Button>
              </>
            ) : (
              <Button
                data-color='accent'
                onClick={importConfig}
                disabled={!configText.trim()}
              >
                Import
              </Button>
            )}
          </div>
        )}
        {state.view === 'import-log' && (
          <CopyLogButton
            notifications={state.notifications}
            changes={state.changes}
          />
        )}
        {state.view === 'migrations' &&
          state.migrations.status === 'preview' && (
            <Button
              data-color='accent'
              onClick={() =>
                runMigrations(
                  state.migrations.selected,
                  false,
                  state.migrations.pageIds,
                )
              }
              disabled={!canApply}
            >
              Apply changes
            </Button>
          )}
      </footer>
    </div>
  );
}

export default App;
