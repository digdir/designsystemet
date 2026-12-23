import '@digdir/designsystemet-css/theme';
import '@digdir/designsystemet-css';
import { Button, Heading, Paragraph } from '@digdir/designsystemet-react';
import { useEffect, useState } from 'react';
import { version } from '../../package.json';
import type { MigrationInfo, Unfinished } from '../types';
import './app.css';
import { AboutView } from './about/about';
import { HomeView } from './home/home';
import layout from './layout.module.css';
import { onPluginMessage, postToPlugin } from './lib/plugin-messages';
import { ImportView } from './wizard/import/import';
import { UploadView } from './wizard/import/upload';
import { isNeeded, type WizardMode } from './wizard/steps';
import { Wizard } from './wizard/wizard';

const WIZARD_TITLES: Record<WizardMode, string> = {
  import: 'Import',
  update: 'Migrate',
};

type View = 'home' | 'about';

// Dev-only features: on in `pnpm watch` (development mode), off in the release build. Checks MODE, not DEV, as
// `vite build` sets DEV to false in every mode.
const DEV_MODE = import.meta.env.MODE === 'development';
const SHOW_TIMINGS = DEV_MODE;
// The Stamp UI kit card, for maintainers before a release; see plugin/stamps/stamps.ts.
const FEAT_STAMP_UI_KIT = DEV_MODE;
// A card to switch the import step to one with only a file upload, to test the two on users.
const FEAT_UPLOAD_ONLY = DEV_MODE;

function App() {
  const [view, setView] = useState<View>('home');
  const [config, setConfig] = useState<{ text: string; fileName?: string }>({
    text: '',
  });
  const [uploadOnly, setUploadOnly] = useState(true);
  // Oldest first, or null until the plugin has listed them.
  const [available, setAvailable] = useState<MigrationInfo[] | null>(null);
  const [listError, setListError] = useState<string>();
  const [unfinished, setUnfinished] = useState<Unfinished | undefined>();
  // The plugin shows the result with figma.notify.
  const [stamping, setStamping] = useState(false);
  // Null until the plugin says.
  const [stampedPages, setStampedPages] = useState<number | null>(null);
  // A new key starts the wizard over.
  const [wizard, setWizard] = useState<{
    mode: WizardMode;
    key: number;
  } | null>(null);
  const openWizard = (mode: WizardMode) => setWizard({ mode, key: Date.now() });

  useEffect(() => {
    const stopListening = onPluginMessage((msg) => {
      switch (msg.type) {
        case 'stamp-status':
          setStamping(false);
          setStampedPages(msg.stampedPages);
          return;
        case 'migrations-list':
          setAvailable(msg.migrations);
          setListError(msg.error);
          setUnfinished(msg.unfinished);
          return;
      }
    });
    // The list of migrations, for the start view's status, is asked for when the start view shows; see below.
    if (FEAT_STAMP_UI_KIT) postToPlugin('get-stamp-status');

    return stopListening;
  }, []);

  // Undo in Figma can take an update back, and Figma doesn't tell the plugin. So the list, with when each update was
  // applied, is asked for again on the start view, and when the user comes back to the plugin from the canvas.
  const onStart = view === 'home' && !wizard;
  useEffect(() => {
    if (onStart) postToPlugin('list-migrations');
  }, [onStart]);
  useEffect(() => {
    const refresh = () => postToPlugin('list-migrations');
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  // Without the config, so a test of one view doesn't start with what was added in the other.
  const switchImportView = () => {
    setUploadOnly(!uploadOnly);
    setConfig({ text: '' });
  };

  const stampUiKit = () => {
    if (stamping) return;
    setStamping(true);
    postToPlugin('stamp-ui-kit');
  };

  // Only updates whose UI kit pages are in this file, and not applied.
  const pendingMigrations = available?.filter(isNeeded).length ?? 0;

  if (wizard) {
    return (
      <div className={layout.app}>
        <header>
          <Heading>{WIZARD_TITLES[wizard.mode]}</Heading>
        </header>
        <Wizard
          key={wizard.key}
          mode={wizard.mode}
          available={available}
          listError={listError}
          unfinished={unfinished}
          onDismissUnfinished={() => {
            postToPlugin('dismiss-unfinished');
            setUnfinished(undefined);
          }}
          importView={FEAT_UPLOAD_ONLY && uploadOnly ? UploadView : ImportView}
          config={config.text}
          fileName={config.fileName}
          onConfigChange={(text, fileName) => setConfig({ text, fileName })}
          onExit={() => setWizard(null)}
          showTimings={SHOW_TIMINGS}
        />
      </div>
    );
  }

  if (view === 'about') {
    return (
      <div className={layout.app}>
        <header>
          <Heading>How it works</Heading>
        </header>
        <main>
          <AboutView />
        </main>
        <footer>
          <Button
            data-color='accent'
            onClick={() => setView('home')}
            variant='tertiary'
          >
            Go back
          </Button>
        </footer>
      </div>
    );
  }

  return (
    <div className={layout.app}>
      {/* The start view has its own title. */}
      <span></span>
      <main>
        <HomeView
          onImport={() => openWizard('import')}
          onUpdateKit={() => openWizard('update')}
          pendingMigrations={pendingMigrations}
          onStampUiKit={FEAT_STAMP_UI_KIT ? stampUiKit : undefined}
          stamping={stamping}
          stampedPages={stampedPages}
          uploadOnly={uploadOnly}
          onSwitchImportView={FEAT_UPLOAD_ONLY ? switchImportView : undefined}
        />
      </main>
      <footer>
        <Button
          data-color='accent'
          variant='tertiary'
          onClick={() => setView('about')}
        >
          How it works?
        </Button>
        <Paragraph data-size='sm' className={layout.version}>
          Version {version}
        </Paragraph>
      </footer>
    </div>
  );
}

export default App;
