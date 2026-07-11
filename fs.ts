import * as fs from 'fs/promises';
import * as path from 'path';
import { logger } from './logger';

export async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

export async function ensureDir(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
}

export interface WriteFileOptions {
  /** If true, overwrite without checking. */
  overwrite: boolean;
}

export interface WriteResult {
  filePath: string;
  status: 'created' | 'overwritten' | 'skipped';
}

export async function writeFileSafe(
  filePath: string,
  contents: string,
  opts: WriteFileOptions,
): Promise<WriteResult> {
  const exists = await pathExists(filePath);
  if (exists && !opts.overwrite) {
    logger.warn(`Skipped existing file: ${filePath}`);
    return { filePath, status: 'skipped' };
  }

  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, contents, 'utf8');
  const status: WriteResult['status'] = exists ? 'overwritten' : 'created';
  logger.info(`${status === 'created' ? 'Created' : 'Overwrote'} file: ${filePath}`);
  return { filePath, status };
}
