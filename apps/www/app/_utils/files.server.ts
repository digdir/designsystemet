import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { cwd } from 'node:process';

const dirname = cwd();
const contentDir = join(dirname, './app/content');

/**
 * Resolve a path inside `app/content`. Returns `null` when the path would end
 * up outside the content directory (e.g. `..` segments from a route param), so
 * request input can never be used to read or list files elsewhere on disk.
 */
export const resolveContentPath = (...segments: string[]): string | null => {
  const resolved = join(contentDir, ...segments);

  if (resolved === contentDir || resolved.startsWith(contentDir + sep)) {
    return resolved;
  }

  return null;
};

export const safeReadDir = (path: string): string[] => {
  try {
    return readdirSync(path);
  } catch (_error) {
    console.warn(`Could not read directory: ${path}`);
    return [];
  }
};

const safeReadFile = (path: string): string => {
  try {
    return readFileSync(path, 'utf-8');
  } catch (_error) {
    console.error(`Error reading file: ${path}`);
    return '';
  }
};

export const getFilesFromContentDir = (
  path: string,
  currentRelativePath = '',
) => {
  const currentPath = resolveContentPath(path, currentRelativePath);
  if (!currentPath) return [];

  try {
    const entries = safeReadDir(currentPath);
    let results: Array<{ path: string; relativePath: string }> = [];

    for (const entry of entries) {
      const entryPath = join(currentPath, entry);
      const entryRelativePath = currentRelativePath
        ? join(currentRelativePath, entry)
        : entry;

      try {
        const stats = statSync(entryPath);
        if (stats.isDirectory()) {
          results = results.concat(
            getFilesFromContentDir(path, entryRelativePath),
          );
        } else if (entry.endsWith('.mdx')) {
          results.push({
            path: entryPath,
            relativePath: entryRelativePath,
          });
        }
      } catch (_error) {
        console.warn(`Could not stat entry: ${entryPath}`);
      }
    }

    return results;
  } catch (_error) {
    console.warn(`Could not read content directory: ${currentPath}`);
    return [];
  }
};

export const getFileFromContentDir = (path: string) => {
  const filePath = resolveContentPath(path);
  if (!filePath) return '';

  try {
    return safeReadFile(filePath);
  } catch (_error) {
    console.error(`Error reading file from content directory: ${path}`);
    return '';
  }
};

export const getFoldersInContentDir = (path: string) => {
  const folderPath = resolveContentPath(path);
  if (!folderPath) return [];

  try {
    const entries = safeReadDir(folderPath);
    return entries.filter((entry) => {
      const entryPath = join(folderPath, entry);
      return statSync(entryPath).isDirectory();
    });
  } catch (_error) {
    console.error(`Error reading folders from content directory: ${path}`);
    return [];
  }
};
