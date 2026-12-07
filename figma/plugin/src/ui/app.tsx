import '@digdir/designsystemet-css/theme';
import '@digdir/designsystemet-css';
import { Button, Heading, Paragraph } from '@digdir/designsystemet-react';
import { useEffect, useState } from 'react';
import { version } from '../../package.json';
import type { LastImport, MigrationInfo, Unfinished } from '../types';
import './app.css';
import { onPluginMessage, postToPlugin } from './plugin-messages';
import { AboutView } from './views/about';
import { HomeView } from './views/home';
import { Wizard } from './views/wizard';
import { isNeeded, type WizardMode } from './wizard-steps';

// The wizard's title, by what it was opened for.
const WIZARD_TITLES: Record<WizardMode, string> = {
  file: 'Update file',
  import: 'Import theme',
  update: 'Update UI kit',
};

// The start view, How it works, or the wizard that updates the file.
type View = 'home' | 'about';

// Dev-only features: on in `pnpm watch` (development mode), off in the release build. Checks MODE, not DEV, as
// `vite build` sets DEV to false in every mode.
const DEV_MODE = import.meta.env.MODE === 'development';
// The import log shows how long each step took.
const SHOW_TIMINGS = DEV_MODE;
// The Stamp UI kit card, for maintainers before a release; see plugin/stamps/stamps.ts.
const FEAT_STAMP_UI_KIT = DEV_MODE;

function App() {
  const [view, setView] = useState<View>('home');
  const [configText, setConfigText] = useState('');
  // The UI kit updates, oldest first, or null until the plugin has listed them.
  const [available, setAvailable] = useState<MigrationInfo[] | null>(null);
  // Whether the file has a theme's variables, for the wizard's start. Null until the plugin says.
  const [hasTheme, setHasTheme] = useState<boolean | null>(null);
  // An Apply in this file that didn't finish, from the plugin.
  const [unfinished, setUnfinished] = useState<Unfinished | undefined>();
  // The last import's config, kept in the file.
  const [lastImport, setLastImport] = useState<LastImport | undefined>();
  // For the spinner on the Stamp UI kit card. The plugin shows the result with figma.notify.
  const [stamping, setStamping] = useState(false);
  // Stamped pages in this file, for the Stamp UI kit card. Null until the plugin says.
  const [stampedPages, setStampedPages] = useState<number | null>(null);
  // The flow that updates the file, while it's open. A new key starts it over.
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
          setHasTheme(msg.hasTheme);
          setUnfinished(msg.unfinished);
          setLastImport(msg.lastImport);
          return;
      }
    });
    // The list of migrations, for the start view's badge, is asked for when the start view shows; see below.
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

  const stampUiKit = () => {
    if (stamping) return;
    setStamping(true);
    postToPlugin('stamp-ui-kit');
  };

  // For the badges. Only migrations whose UI kit pages are in this file, and not applied.
  const pendingMigrations = available?.filter(isNeeded).length ?? 0;

  if (wizard) {
    return (
      <div className='app'>
        <header>
          <Heading>{WIZARD_TITLES[wizard.mode]}</Heading>
        </header>
        <Wizard
          key={wizard.key}
          mode={wizard.mode}
          available={available}
          hasTheme={hasTheme}
          unfinished={unfinished}
          lastImport={lastImport}
          onDismissUnfinished={() => {
            postToPlugin('dismiss-unfinished');
            setUnfinished(undefined);
          }}
          config={configText}
          onConfigChange={setConfigText}
          onExit={() => setWizard(null)}
          showTimings={SHOW_TIMINGS}
        />
      </div>
    );
  }

  if (view === 'about') {
    return (
      <div className='app'>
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
    <div className='app'>
      {/* The start view has its own title. */}
      <span></span>
      <main>
        <HomeView
          onUpdateFile={() => openWizard('file')}
          onImport={() => openWizard('import')}
          onUpdateKit={() => openWizard('update')}
          pendingMigrations={pendingMigrations}
          onStampUiKit={FEAT_STAMP_UI_KIT ? stampUiKit : undefined}
          stamping={stamping}
          stampedPages={stampedPages}
        />
      </main>
      {/* How it works on the left, the version on the right. */}
      <footer>
        <Button
          data-color='accent'
          variant='tertiary'
          onClick={() => setView('about')}
        >
          How it works
        </Button>
        <Paragraph data-size='sm' className='footer-version'>
          Version {version}
        </Paragraph>
      </footer>
    </div>
  );
}

export default App;
