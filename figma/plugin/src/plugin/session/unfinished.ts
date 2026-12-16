// Remembers an Apply while it runs, so if it doesn't finish, e.g. because Figma was closed while it stopped
// responding, the plugin can say so next time, with the version to restore.
//
// The marker is kept in the plugin's storage on this device, not in the file, as Undo in Figma would take back a
// marker cleared in the file and bring the warning back after an Apply that finished. It's keyed by an ID kept in the
// file's plugin data. If that ID is lost, e.g. by Undo, the warning isn't shown: it's never shown by mistake.

import type { Unfinished } from '../../types';

const FILE_ID = 'fileId';
const key = (fileId: string) => `unfinished:${fileId}`;

// The warning is a help, not part of the Apply: if the storage fails, the Apply goes on without it.

/** Marks an Apply as started. Call it once the version is saved, before anything in the file changes. */
export async function markApplying(savedVersion?: string): Promise<void> {
  try {
    await mark(savedVersion);
  } catch (error) {
    console.error('Could not remember the Apply:', error);
  }
}

async function mark(savedVersion?: string): Promise<void> {
  let fileId = figma.root.getPluginData(FILE_ID);
  if (!fileId) {
    fileId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    figma.root.setPluginData(FILE_ID, fileId);
  }
  const marker: Unfinished = {
    startedAt: new Date().toISOString(),
    ...(savedVersion && { savedVersion }),
  };
  await figma.clientStorage.setAsync(key(fileId), marker);
}

/** Clears the marker, once the Apply has finished or stopped with an error the user has seen. */
export async function clearUnfinished(): Promise<void> {
  try {
    const fileId = figma.root.getPluginData(FILE_ID);
    if (fileId) await figma.clientStorage.deleteAsync(key(fileId));
  } catch (error) {
    console.error('Could not clear the Apply:', error);
  }
}

/** The Apply in this file that didn't finish, if any. Doesn't change the file. */
export async function readUnfinished(): Promise<Unfinished | undefined> {
  try {
    const fileId = figma.root.getPluginData(FILE_ID);
    if (!fileId) return undefined;
    const marker: unknown = await figma.clientStorage.getAsync(key(fileId));
    return isUnfinished(marker) ? marker : undefined;
  } catch {
    return undefined;
  }
}

const isUnfinished = (value: unknown): value is Unfinished =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Unfinished).startedAt === 'string';
