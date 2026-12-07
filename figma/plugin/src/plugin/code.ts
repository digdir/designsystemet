import { FIGMA_COLLECTION } from '@digdir/designsystemet/internal';
import { postMessage } from '../common';
import type { FigmaMessages } from '../types';
import { listMigrations } from './migrate/run-migrations';
import { handleApply, handlePlan } from './session';
import { countStampedPages, stampUiKit } from './stamps/stamps';
import { readStoredConfig } from './stored-config';
import { clearUnfinished, readUnfinished } from './unfinished';

if (figma.editorType === 'figma') {
  figma.showUI(__html__, {
    width: 750,
    height: 700,
    title: 'Designsystemet',
    themeColors: true,
  });
}

figma.ui.onmessage = async (msg: FigmaMessages) => {
  if (msg.type === 'open-external') {
    // Only open web pages, so the UI can't be used to open other kinds of URLs.
    if (msg.url.startsWith('https://')) {
      figma.openExternal(msg.url);
    }
    return;
  }

  if (msg.type === 'stamp-ui-kit') {
    try {
      const { pages, components, kept } = await stampUiKit();
      const count = (n: number, word: string) =>
        `${n} ${word}${n === 1 ? '' : 's'}`;
      figma.notify(
        `Stamped ${count(pages, 'page')} and ${count(components, 'component')}. ${kept} already had a stamp and kept it.`,
      );
    } catch (error) {
      figma.notify(
        `Could not stamp the UI kit: ${error instanceof Error ? error.message : String(error)}`,
        { error: true },
      );
      console.error('Error stamping the UI kit:', error);
    }
    postMessage('stamp-status', { stampedPages: countStampedPages() });
    return;
  }

  if (msg.type === 'get-stamp-status') {
    postMessage('stamp-status', { stampedPages: countStampedPages() });
    return;
  }

  if (msg.type === 'show-node') {
    await showNode(msg.id);
    return;
  }

  if (msg.type === 'dismiss-unfinished') {
    await clearUnfinished();
    return;
  }

  if (msg.type === 'list-migrations') {
    await sendMigrationsList();
    return;
  }

  if (msg.type === 'plan') {
    await handlePlan(msg);
    return;
  }

  if (msg.type === 'apply') {
    await handleApply(msg);
  }
};

/** Goes to the node's page, selects it and zooms to it, or says it's gone, e.g. deleted since the preview. */
async function showNode(id: unknown): Promise<void> {
  const node = typeof id === 'string' ? await figma.getNodeByIdAsync(id) : null;
  let page: BaseNode | null = node;
  while (page && page.type !== 'PAGE') page = page.parent;
  if (!node || !page || node.type === 'DOCUMENT' || node.type === 'PAGE') {
    figma.notify('Couldn’t find it in this file. It may have been deleted.');
    return;
  }
  await figma.setCurrentPageAsync(page as PageNode);
  figma.currentPage.selection = [node];
  figma.viewport.scrollAndZoomIntoView([node]);
}

/** Tells the UI the file's UI kit updates, and what the wizard's start shows about the file. */
async function sendMigrationsList(): Promise<void> {
  // Whether the file has the theme's collections, from an import or from the UI kit, for the wizard's start.
  const names: string[] = Object.values(FIGMA_COLLECTION);
  const hasTheme = (
    await figma.variables.getLocalVariableCollectionsAsync()
  ).some((collection) => names.includes(collection.name));
  postMessage('migrations-list', {
    migrations: listMigrations(),
    hasTheme,
    unfinished: await readUnfinished(),
    lastImport: readStoredConfig(),
  });
}
