import {
  Button,
  Field,
  Link,
  Textarea,
  ValidationMessage,
} from '@digdir/designsystemet-react';
import { UploadIcon } from '@navikt/aksel-icons';
import {
  type ChangeEvent,
  type ClipboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { postToPlugin } from '../plugin-messages';

const THEME_BUILDER_URL = 'https://theme.designsystemet.no';
// Configs are far smaller. Anything larger is refused, as reading and importing it could make Figma stop responding.
const MAX_SIZE = 1_000_000;
const MAX_SIZE_LABEL = '1 MB';

type ImportViewProps = {
  value: string;
  onChange: (value: string) => void;
};

// Where the config in the textarea came from, when it was uploaded.
type Source =
  | { status: 'loaded' }
  // Shown with what it's about, the file upload or the text, so that field links it and is marked invalid.
  | { status: 'error'; field: 'file' | 'text'; message: string }
  | null;

// The initial view: upload designsystemet.config.json or paste it into the textarea.
// An uploaded file ends up in the textarea, so it can be checked and edited before importing.
export function ImportView({
  value,
  onChange,
}: ImportViewProps): React.JSX.Element {
  const [source, setSource] = useState<Source>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Once a file is loaded, focus moves to its text, so it can be checked and the import is a Tab away. The cursor
  // goes to the start, so the config is shown from the top. Runs after the text is rendered, for every file loaded.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (source?.status !== 'loaded' || !textarea) return;
    textarea.focus();
    textarea.setSelectionRange(0, 0);
    textarea.scrollTop = 0;
  }, [source]);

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
      setSource({ status: 'loaded' });
    } catch {
      setSource({
        status: 'error',
        field: 'file',
        message:
          'Could not read the file. Try again, or paste the config below.',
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
          , upload the file or paste it below, and click "Import".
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
            Upload file
          </label>
        </Button>
        {/* Field links it to the input. */}
        <Field.Description>JSON file, up to {MAX_SIZE_LABEL}</Field.Description>
        {source?.status === 'error' && source.field === 'file' && (
          <ValidationMessage>{source.message}</ValidationMessage>
        )}
      </Field>
      <Field className='import-field'>
        <Textarea
          ref={textareaRef}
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
