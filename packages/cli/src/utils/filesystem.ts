import { type BigIntStats, type CopyOptions, constants as fsConstants, type PathLike } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import pc from 'picocolors';
import type { OutputFile } from '../tokens/types.ts';
import { entriesOnTheWay, fileId, isNotFound, statId } from './paths.ts';

/** `file` itself on disk, not following a symlink, or `undefined` when it doesn't exist. */
const lstatEntry = async (file: string): Promise<{ id: string; isDirectory: boolean } | undefined> => {
  try {
    const stats = await fs.lstat(file, { bigint: true });
    return { id: fileId(stats), isDirectory: stats.isDirectory() };
  } catch (error) {
    if (isNotFound(error)) return undefined;
    throw error;
  }
};

/** A directory to clean, and the directories in it to keep. */
export type CleanDir = { dir: string; keep: string[] };

/**
 * Deletes everything in each `dir` except the directories in its `keep`, and the directories they are in, which are
 * cleaned the same way. Symlinks are deleted and never followed, so nothing outside `dir` is deleted.
 *
 * Everything to delete in every directory is found first, including everything in the directories that are deleted,
 * and nothing is deleted until that has succeeded. So when something can't be read or deleted, e.g. without
 * permission, cleaning stops before deleting anything. Only changes made to the files by something else while the
 * CLI runs can still stop it halfway.
 *
 * Directories are matched by what they are on disk, not by their paths. So a kept directory is found however its
 * path is written: with other letter case on case-insensitive file systems such as on Windows and macOS, or through
 * symlinks outside `dir`. Kept directories that aren't in `dir`, or don't exist, are ignored.
 *
 * `dir` can't be a symlink, and a kept directory can't be reached through a symlink in `dir`, since that symlink
 * would be deleted. The CLI checks both before cleaning, and stops with an error instead.
 */
export async function cleanDirs(dirs: CleanDir[]): Promise<void> {
  const toDelete = await Promise.all(dirs.map(({ dir, keep }) => findToDelete(dir, keep)));
  // One directory at a time, since one can be inside another, and its files are then already deleted.
  for (const paths of toDelete) {
    await Promise.all(paths.map((file) => fs.rm(file, { recursive: true, force: true })));
  }
}

/** Deletes everything in `dir` except the directories in `keep`. See `cleanDirs`. */
export const removeAllExcept = (dir: string, keep: string[]): Promise<void> => cleanDirs([{ dir, keep }]);

/** The files, directories and symlinks that cleaning `dir` deletes, without deleting anything. */
export async function findToDelete(dir: string, keep: string[]): Promise<string[]> {
  const keptIds = new Set<string>();
  const containingIds = new Set<string>();
  for (const kept of keep) {
    const id = await statId(kept);
    if (!id) continue;
    keptIds.add(id);
    // The directories on the way to the kept directory, so the ones in `dir` are cleaned instead of deleted.
    // Symlinks on the way are left out, so they are deleted and never followed.
    for (const entry of await entriesOnTheWay(kept)) {
      const found = await lstatEntry(entry);
      if (found?.isDirectory) containingIds.add(found.id);
    }
  }

  let stats: BigIntStats;
  try {
    stats = await fs.lstat(dir, { bigint: true });
  } catch (error) {
    if (isNotFound(error)) return [];
    throw error;
  }
  if (!stats.isDirectory()) throw new Error(`Can't clean ${dir}, since it isn't a directory.`);
  if (keptIds.has(fileId(stats))) return [];

  return findEntriesToDelete(dir, keptIds, containingIds);
}

async function findEntriesToDelete(dir: string, keptIds: Set<string>, containingIds: Set<string>): Promise<string[]> {
  const entries = await Promise.all(
    (await fs.readdir(dir)).map(async (name) => {
      const entry = path.join(dir, name);
      return { entry, ...(await lstatEntry(entry)) };
    }),
  );

  // Only directories are kept or cleaned. A symlink is not a directory itself, so it is deleted and never followed.
  const isKept = ({ id, isDirectory }: { id?: string; isDirectory?: boolean }) =>
    isDirectory === true && id !== undefined && keptIds.has(id);
  const isContaining = ({ id, isDirectory }: { id?: string; isDirectory?: boolean }) =>
    isDirectory === true && id !== undefined && containingIds.has(id);

  const below = await Promise.all(
    entries.flatMap((entry) =>
      isContaining(entry) && !isKept(entry) ? [findEntriesToDelete(entry.entry, keptIds, containingIds)] : [],
    ),
  );
  const here = entries.filter((entry) => !isKept(entry) && !isContaining(entry));
  if (here.length > 0) await assertCanChange(dir);
  await Promise.all(here.flatMap((entry) => (entry.isDirectory ? [assertCanDeleteAll(entry.entry)] : [])));

  return [...here.map(({ entry }) => entry), ...below.flat()];
}

/** Throws when what is in `dir` can't be deleted, e.g. without permission to change it. */
const assertCanChange = (dir: string) => fs.access(dir, fsConstants.W_OK | fsConstants.X_OK);

/**
 * Throws when something in `dir`, which is deleted with everything in it, can't be deleted: when a directory in it
 * can't be read or changed. Symlinks are not followed.
 */
async function assertCanDeleteAll(dir: string): Promise<void> {
  await assertCanChange(dir);
  const entries = await fs.readdir(dir, { withFileTypes: true });
  await Promise.all(
    entries.flatMap((entry) => (entry.isDirectory() ? [assertCanDeleteAll(path.join(dir, entry.name))] : [])),
  );
}

class FileSystem {
  private isInitialized = false;
  private dry = false;
  private verbose = false;
  /** Default working directory is where the process was started */
  workingDir = process.cwd();
  outDir = this.workingDir;

  /** Initialize the file system */
  init({ dry, outdir, verbose }: { dry?: boolean; outdir?: string; verbose?: boolean }) {
    if (this.isInitialized) {
      console.warn(pc.yellow('FileSystem is already initialized. Ignoring subsequent init call.'));
      return;
    }

    if (dry) {
      console.log(pc.blue('Initializing FileSystem in dry-run mode. No files will be written.'));
    }

    this.dry = dry ?? false;
    this.verbose = verbose ?? false;
    // If a config file path is provided, set the working directory to the config file's directory. This allows relative paths in the config file to be resolved correctly. If no config file path is provided, use the current working directory.
    // this.workingDir = configFilePath ? path.dirname(configFilePath) : this.workingDir;
    // If an output directory is provided, resolve it relative to the working directory. Otherwise, use the working directory as the output directory.
    this.outDir = outdir ? (path.isAbsolute(outdir) ? outdir : path.join(this.workingDir, outdir)) : this.workingDir;
    if (this.verbose) {
      console.log(
        `FileSystem initialized with workingDir: ${pc.green(this.workingDir)}, outDir: ${pc.green(this.outDir)}`,
      );
    }
    this.isInitialized = true;
  }

  /**
   * Creates a directory if it does not already exist.
   *
   * @param dir - The path of the directory to create.
   *
   * @returns A promise that resolves when the operation is complete.
   * If the directory already exists or `dry` is `true`, the promise resolves immediately.
   */
  mkdir = async (dir: PathLike) => {
    if (this.dry) {
      console.log(`${pc.blue('mkdir')} ${dir}`);
      return Promise.resolve();
    }

    const exists = await fs
      .access(dir, fs.constants.F_OK)
      .then(() => true)
      .catch(() => false);

    if (exists) {
      return Promise.resolve();
    }

    return fs.mkdir(dir, { recursive: true });
  };

  writeFile = async (path: PathLike, data: string) => {
    if (this.dry) {
      console.log(`${pc.blue('writeFile')} ${path}`);
      return Promise.resolve();
    }

    return fs.writeFile(path, data, { encoding: 'utf-8' }).catch((error) => {
      console.error(pc.red(`Error writing file: ${path}`));
      console.error(pc.red(error));
      throw error;
    });
  };

  cp = async (src: string, dest: string, filter?: CopyOptions['filter']) => {
    if (this.dry) {
      console.log(`${pc.blue('cp')} ${src} ${dest}`);
      return Promise.resolve();
    }

    return fs.cp(src, dest, { recursive: true, filter });
  };

  copyFile = async (src: PathLike, dest: PathLike) => {
    if (this.dry) {
      console.log(`${pc.blue('copyFile')} ${src} to ${dest}`);
      return Promise.resolve();
    }

    return fs.copyFile(src, dest);
  };

  cleanDir = async (dir: string) => {
    if (this.dry) {
      console.log(`${pc.blue('cleanDir')} ${dir}`);
      return Promise.resolve();
    }

    console.log(`\n🔥 Cleaning dir ${pc.red(`${dir.trim()}`)} `);

    return fs.rm(dir, { recursive: true, force: true });
  };

  /**
   * Deletes what's in each `dir`, except the directories in its `keep`. Nothing is deleted until everything to delete
   * has been found, also in a dry run, so that a dry run stops with the same errors. See `cleanDirs`.
   */
  cleanDirs = async (dirs: CleanDir[]) => {
    for (const { dir, keep } of dirs) {
      const keeping = keep.length > 0 ? `, keeping ${keep.map((kept) => pc.blue(kept)).join(', ')}` : '';
      console.log(
        this.dry ? `${pc.blue('cleanDir')} ${dir}${keeping}` : `\n🔥 Cleaning dir ${pc.red(dir.trim())}${keeping}`,
      );
    }

    if (this.dry) {
      await Promise.all(dirs.map(({ dir, keep }) => findToDelete(dir, keep)));
      return;
    }

    return cleanDirs(dirs);
  };

  readFile = async (path: PathLike, allowFileNotFound?: boolean) => {
    if (this.dry) {
      console.log(`${pc.blue('readFile')} ${path}`);
    }

    try {
      return await fs.readFile(path, 'utf-8');
    } catch (error) {
      if (allowFileNotFound && (error as NodeJS.ErrnoException).code === 'ENOENT') {
        return '';
      }
      throw error;
    }
  };
  readdir = async (path: PathLike) => {
    if (this.dry) {
      console.log(`${pc.blue('readdir')} ${path}`);
    }

    try {
      return await fs.readdir(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  };
  writeFiles = async (files: OutputFile[], outDir: string, log?: boolean) => {
    for (const { destination: filename, output } of files) {
      if (filename) {
        const filePath = path.join(outDir, filename);
        const fileDir = path.dirname(filePath);

        if (log) {
          console.log(filename);
        }

        await this.mkdir(fileDir);
        await this.writeFile(filePath, output);
      }
    }
  };
}

/**
 * An abstraction of Node's file system API and helper functions for designsystemet.no CLI interaction with the file system.
 *
 * Allows dry-running destructive operations, logging and store relevant file system state.
 */
export const dsfs = new FileSystem();
