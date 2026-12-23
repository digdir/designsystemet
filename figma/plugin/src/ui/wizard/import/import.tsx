import {
  Button,
  Field,
  Label,
  Paragraph,
  Textarea,
  ValidationMessage,
} from '@digdir/designsystemet-react';
import { UploadIcon } from '@navikt/aksel-icons';
import { type ChangeEvent, type ClipboardEvent, useState } from 'react';
import { ExternalLink } from '../../lib/external-link';
import {
  ACCEPT,
  MAX_SIZE,
  MAX_SIZE_LABEL,
  readConfigFile,
} from './config-file';
import classes from './import.module.css';

export const THEME_BUILDER_URL = 'https://theme.designsystemet.no';

export type ImportViewProps = {
  value: string;
  /** The file the config was uploaded from, until the text is edited. */
  fileName?: string;
  onChange: (value: string, fileName?: string) => void;
  /** A new config was uploaded, so the last error is no longer about it. */
  onUpload: () => void;
};

type Source =
  | { status: 'loaded'; name: string }
  // `field` is where the message is shown, so that field links it and is marked invalid.
  | { status: 'error'; field: 'file' | 'text'; message: string }
  | null;

// An uploaded file ends up in the same text, so it can be checked and edited there before importing.
export function ImportView({
  value,
  onChange,
  onUpload,
}: ImportViewProps): React.JSX.Element {
  const [source, setSource] = useState<Source>(null);
  const summary = configSummary(
    value,
    source?.status === 'loaded' ? source.name : undefined,
  );

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const result = await readConfigFile(file);
    if ('error' in result) {
      setSource({ status: 'error', field: 'file', message: result.error });
    } else {
      onChange(result.text, file.name);
      setSource({ status: 'loaded', name: file.name });
      onUpload();
    }
    // Clear the input so choosing the same file again reads it again.
    input.value = '';
  };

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
    <div className={classes.view}>
      <Field className={classes.upload}>
        <Field.Description className={classes.intro}>
          Get your config from{' '}
          <ExternalLink href={THEME_BUILDER_URL}>
            theme.designsystemet.no
          </ExternalLink>
          , and upload the file.
        </Field.Description>
        {/* A label styled as a button opens the file picker, and shows focus when the hidden input has it. */}
        <Button data-color='accent' variant='secondary' asChild>
          <label className='ds-focus--within'>
            <input
              type='file'
              accept={ACCEPT}
              onChange={readFile}
              className='ds-sr-only'
            />
            <UploadIcon aria-hidden />
            Upload file
          </label>
        </Button>
        {/* Field links this description to the input. */}
        <Field.Description>JSON file, up to {MAX_SIZE_LABEL}</Field.Description>
        {source?.status === 'error' && source.field === 'file' && (
          <ValidationMessage>{source.message}</ValidationMessage>
        )}
      </Field>
      {/* Says what's in the config, also when it was pasted, and announces an upload. */}
      <Paragraph data-size='sm' aria-live='polite' className={classes.summary}>
        {summary}
      </Paragraph>
      <Field className={classes.field}>
        <Label>Paste or edit the config</Label>
        <Textarea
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
    return `${name} isn’t valid JSON. Fix it in the text field below, or upload another file.`;
  }
  if (themes.length === 0) return `${name}, with no themes.`;
  const quoted = themes.map((theme) => `“${theme}”`);
  return themes.length === 1
    ? `${name}, with the theme ${quoted[0]}.`
    : `${name}, with the themes ${quoted.slice(0, -1).join(', ')} and ${quoted.at(-1)}.`;
}
