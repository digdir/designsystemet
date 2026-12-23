import {
  Button,
  Field,
  EXPERIMENTAL_FileUpload as FileUpload,
  Heading,
  ValidationMessage,
} from '@digdir/designsystemet-react';
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink } from '../../lib/external-link';
import { ACCEPT, MAX_SIZE_LABEL, readConfigFile } from './config-file';
import { type ImportViewProps, THEME_BUILDER_URL } from './import';
import { ThemeCards } from './theme-cards';
import { themePreviews } from './theme-previews';
import classes from './upload.module.css';
import { useWindowUpload } from './use-window-upload';

type UploadError = {
  error: string;
  /** What's wrong in the config, a line for each. */
  details?: string;
};

/**
 * The import step with only a file upload, and the config's themes as cards. In development builds, to test on users
 * against `ImportView`, which has a text field.
 *
 * A file that can't be used also removes the last config, so what's shown is what's imported, and `value` is always a
 * valid config or empty.
 */
export function UploadView({
  value,
  fileName,
  onChange,
  onUpload,
}: ImportViewProps): React.JSX.Element {
  const input = useRef<HTMLInputElement>(null);
  const themes = useMemo(() => (value ? themePreviews(value) : []), [value]);
  const added = themes.length > 0;
  // Not once the themes are shown, as a click there is more likely to be from someone looking at them.
  const dragging = useWindowUpload(input, { clickAnywhere: !added });
  const [error, setError] = useState<UploadError>();
  // Counts the uploads. As a key, it makes screen readers announce the result again when it's the same as the last.
  const [uploads, setUploads] = useState(0);
  // The upload being read. An older one that takes longer, or one that's done after the user has left, is dropped.
  const latest = useRef(0);
  useEffect(
    () => () => {
      latest.current += 1;
    },
    [],
  );

  const readFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const [file, ...others] = event.currentTarget.files ?? [];
    if (!file) return;
    latest.current += 1;
    const upload = latest.current;
    const result =
      others.length > 0
        ? { error: 'Add one file at a time.' }
        : await readValidConfig(file);
    if (upload !== latest.current) return;
    setUploads(upload);
    setError('error' in result ? result : undefined);
    onChange('text' in result ? result.text : '', file.name);
    onUpload();
  };

  const chooseLabel = added ? 'Choose another file' : 'Choose file';

  return (
    <div className={classes.view}>
      <Field className={added ? undefined : classes.fill}>
        <Field.Description className={classes.intro}>
          Download your config from{' '}
          <ExternalLink href={THEME_BUILDER_URL}>
            theme.designsystemet.no
          </ExternalLink>
          , and add the file here.
        </Field.Description>
        <FileUpload
          data-dragging={dragging || undefined}
          className={added ? classes.replace : classes.add}
        >
          <Field.Description>
            {added
              ? 'Drop a file anywhere to replace it'
              : 'Drop your config here, or click anywhere to choose it'}
          </Field.Description>
          {!added && (
            <Field.Description>
              JSON file, up to {MAX_SIZE_LABEL}
            </Field.Description>
          )}
          <Button asChild data-color='accent' variant='secondary'>
            <span>{chooseLabel}</span>
          </Button>
          <input
            ref={input}
            type='file'
            accept={ACCEPT}
            aria-label={chooseLabel}
            // Browsers ignore a drop of several files without it. Not in the file picker, as only one can be added.
            multiple={dragging}
            // Without it, browsers show the file's name, or “No file chosen”, as a tooltip.
            title=''
            // Cleared so choosing the same file again reads it again, e.g. after fixing it. Not when it's read, as
            // screen readers would say that no file is chosen.
            onClick={(event) => {
              event.currentTarget.value = '';
            }}
            onChange={readFiles}
          />
        </FileUpload>
        {error && (
          <ValidationMessage
            key={uploads}
            role='alert'
            className={classes.error}
          >
            {error.error}
            {error.details && (
              <span className={classes.errorDetails}>{error.details}</span>
            )}
          </ValidationMessage>
        )}
      </Field>
      {/* Always there, so screen readers announce the themes when they're added. */}
      <div aria-live='polite'>
        {added && (
          <Heading key={uploads} level={3} data-size='2xs'>
            {themes.length === 1 ? '1 theme' : `${themes.length} themes`} in{' '}
            {fileName ?? 'your config'}
          </Heading>
        )}
      </div>
      {added && <ThemeCards themes={themes} />}
      {dragging && (
        <div aria-hidden className={classes.dropArea}>
          Drop the file to add it
        </div>
      )}
    </div>
  );
}

/** The file's text if it's a config that can be imported, or why it isn't. */
async function readValidConfig(
  file: File,
): Promise<{ text: string } | UploadError> {
  const result = await readConfigFile(file);
  if ('error' in result) return result;
  if (result.text.trim() === '') return { error: `${file.name} is empty.` };
  try {
    themePreviews(result.text);
    return result;
  } catch (error) {
    return {
      error: `${file.name} can’t be used. Fix it and add it again, or choose another file.`,
      details: error instanceof Error ? error.message : String(error),
    };
  }
}
