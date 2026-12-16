import { existsSync, readFileSync, statSync } from 'node:fs';
import { extractExportedFunctions } from './extract-stories.server';
import { resolveContentPath } from './files.server';
import { addStoryHtml } from './render-story.server';

export const getStories = async ({ path }: { path: string }) => {
  const storyPath = resolveContentPath(path);

  /* check if file exists (and is inside the content directory) */
  if (!storyPath || !existsSync(storyPath)) return null;
  const stats = statSync(storyPath);

  try {
    if (!stats.isFile()) {
      return null;
    }

    if (stats.isDirectory()) {
      return null;
    }

    const storyContent = readFileSync(storyPath, 'utf-8');

    return addStoryHtml(extractExportedFunctions(storyContent));
  } catch (_error) {
    console.error(`Error reading content from story: ${path}`);
    return null;
  }
};
