import {
  Button,
  Details,
  Field,
  Link,
  Paragraph,
  Textarea,
  ValidationMessage,
} from '@digdir/designsystemet-react';
import { UploadIcon } from '@navikt/aksel-icons';
import { type ChangeEvent, type ClipboardEvent, useState } from 'react';
import type { LastImport } from '../../types';
import { postToPlugin } from '../plugin-messages';
import { KeptConfigCard } from './kept-config';

const THEME_BUILDER_URL = 'https://theme.designsystemet.no';
// Configs are far smaller. Anything larger is refused, as reading and importing it could make Figma stop responding.
const MAX_SIZE = 1_000_000;
const MAX_SIZE_LABEL = '1 MB';

type ImportViewProps = {
  value: string;
  onChange: (value: string) => void;
  /** The config kept in the file from the last import. Shown in a card while it's the config to import. */
  lastImport?: LastImport;
};

// Where the config came from, when it was uploaded.
type Source =
  | { status: 'loaded'; name: string }
  // `field` is where the message is shown, so that field links it and is marked invalid.
  | { status: 'error'; field: 'file' | 'text'; message: string }
  | null;

// Upload designsystemet.config.json, or paste it under "Paste or edit the config". An uploaded file ends up in
// the same text, so it can be checked and edited there before importing.
export function ImportView({
  value,
  onChange,
  lastImport,
}: ImportViewProps): React.JSX.Element {
  const [source, setSource] = useState<Source>(null);
  // The card says what the kept config is, so the line about the config is only for one uploaded or pasted.
  const fromLastImport =
    lastImport !== undefined &&
    value === lastImport.config &&
    source?.status !== 'loaded';
  const summary = fromLastImport
    ? ''
    : configSummary(
        value,
        source?.status === 'loaded' ? source.name : undefined,
      );

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!isAcceptedFile(file)) {
      setSource({
        status: 'error',
        field: 'file',
        message: 'Only JSON files can be uploaded.',
      });
      input.value = '';
      return;
    }
    if (file.size > MAX_SIZE) {
      setSource({
        status: 'error',
        field: 'file',
        message: `${file.name} is larger than ${MAX_SIZE_LABEL}, which is too big for a config.`,
      });
      input.value = '';
      return;
    }
    try {
      onChange(await file.text());
      setSource({ status: 'loaded', name: file.name });
    } catch {
      setSource({
        status: 'error',
        field: 'file',
        message:
          'Could not read the file. Try again, or paste the config instead.',
      });
    }
    // Clear the input so choosing the same file again reads it again.
    input.value = '';
  };

  // A pasted config goes into the textarea as usual, unless it's too large.
  const checkPasteSize = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    if (event.clipboardData.getData('text').length > MAX_SIZE) {
      event.preventDefault();
      setSource({
        status: 'error',
        field: 'text',
        message: `The pasted text is larger than ${MAX_SIZE_LABEL}, which is too big for a config.`,
      });
    }
  };

  return (
    <div className='import-view'>
      {fromLastImport && (
        <KeptConfigCard lastImport={lastImport}>
          Filled in from the file. Import it again, or upload a new config
          below.
        </KeptConfigCard>
      )}
      <Field className='import-upload'>
        <Field.Description className='import-intro'>
          Get your config from{' '}
          <Link
            data-color='accent'
            href={THEME_BUILDER_URL}
            onClick={(event) => {
              // Links in the plugin UI can't open the browser, so the plugin opens it with figma.openExternal.
              event.preventDefault();
              postToPlugin('open-external', { url: THEME_BUILDER_URL });
            }}
          >
            theme.designsystemet.no
          </Link>
          , and upload the file.
        </Field.Description>
        {/* A label styled as a button opens the file picker, and shows focus when the hidden input has it. */}
        <Button data-color='accent' variant='secondary' asChild>
          <label className='ds-focus--within'>
            <input
              type='file'
              accept='.json,application/json'
              onChange={readFile}
              className='ds-sr-only'
            />
            <UploadIcon aria-hidden />
            {fromLastImport ? 'Upload another config' : 'Upload file'}
          </label>
        </Button>
        {/* Field links this description to the input. */}
        <Field.Description>JSON file, up to {MAX_SIZE_LABEL}</Field.Description>
        {source?.status === 'error' && source.field === 'file' && (
          <ValidationMessage>{source.message}</ValidationMessage>
        )}
      </Field>
      {/* Says what's in the config, also when it's from the last import or was pasted, and announces an upload. */}
      <Paragraph data-size='sm' aria-live='polite' className='import-summary'>
        {summary}
      </Paragraph>
      {lastImport && !fromLastImport && (
        <Button
          data-size='sm'
          variant='tertiary'
          data-color='accent'
          className='import-use-last'
          onClick={() => {
            onChange(lastImport.config);
            setSource(null);
          }}
        >
          Use the config from your last import
        </Button>
      )}
      <Details>
        <Details.Summary>Paste or edit the config</Details.Summary>
        <Details.Content>
          <Field className='import-field'>
            <Textarea
              aria-label='Config'
              value={value}
              onPaste={checkPasteSize}
              onChange={(e) => {
                // The whole text is checked, as several pastes or edits can add up to more than the limit.
                // The change is refused, so the textarea keeps the text it had.
                if (e.target.value.length > MAX_SIZE) {
                  setSource({
                    status: 'error',
                    field: 'text',
                    message: `The config would be larger than ${MAX_SIZE_LABEL}, which is too big to import.`,
                  });
                  return;
                }
                onChange(e.target.value);
                // Once edited, the text is no longer just what was loaded.
                setSource(null);
              }}
            />
            {source?.status === 'error' && source.field === 'text' && (
              <ValidationMessage>{source.message}</ValidationMessage>
            )}
          </Field>
        </Details.Content>
      </Details>
    </div>
  );
}

/**
 * Whether a file can be uploaded: a JSON config. The extension counts as well as the MIME type, as some systems
 * report no type (an empty string) for .json files.
 */
function isAcceptedFile(file: File): boolean {
  return (
    file.type === 'application/json' ||
    file.name.toLowerCase().endsWith('.json')
  );
}

/**
 * One line about the config: where it's from and its themes, e.g. `designsystemet.config.json, with the theme
 * “digdir”`. Empty when there's no config. Other problems in the config are reported when it's checked, on Continue.
 */
export function configSummary(text: string, fileName?: string): string {
  if (text.trim() === '') return '';
  const name = fileName ?? 'Your config';
  let themes: string[];
  try {
    const config = JSON.parse(text) as { themes?: unknown };
    themes =
      typeof config?.themes === 'object' && config.themes !== null
        ? Object.keys(config.themes)
        : [];
  } catch {
    return `${name} isn’t valid JSON. Open “Paste or edit the config” to fix it, or upload another file.`;
  }
  if (themes.length === 0) return `${name}, with no themes.`;
  const quoted = themes.map((theme) => `“${theme}”`);
  return themes.length === 1
    ? `${name}, with the theme ${quoted[0]}.`
    : `${name}, with the themes ${quoted.slice(0, -1).join(', ')} and ${quoted.at(-1)}.`;
}
