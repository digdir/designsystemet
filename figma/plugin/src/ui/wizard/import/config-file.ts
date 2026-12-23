// Configs are far smaller. Anything larger is refused, as reading and importing it could make Figma stop responding.
export const MAX_SIZE = 1_000_000;
export const MAX_SIZE_LABEL = '1 MB';

/** For the file input. It only filters the file picker, so dropped files are checked when they're read. */
export const ACCEPT = '.json,application/json';

/** The file's text, or why it can't be uploaded. */
export async function readConfigFile(
  file: File,
): Promise<{ text: string } | { error: string }> {
  if (!isAcceptedFile(file)) {
    return { error: 'Only JSON files can be uploaded.' };
  }
  if (file.size > MAX_SIZE) {
    return {
      error: `${file.name} is larger than ${MAX_SIZE_LABEL}, which is too big for a config.`,
    };
  }
  try {
    return { text: await file.text() };
  } catch {
    return { error: 'Could not read the file. Try uploading it again.' };
  }
}

/** The extension counts as well as the MIME type, as some systems report no type for .json files. */
function isAcceptedFile(file: File): boolean {
  return (
    file.type === 'application/json' ||
    file.name.toLowerCase().endsWith('.json')
  );
}
