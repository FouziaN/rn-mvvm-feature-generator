import * as path from 'path';
import * as vscode from 'vscode';
import { FeatureNames } from '../utils/naming';
import { pathExists, writeFileSafe, WriteResult } from '../utils/fs';
import { logger } from '../utils/logger';
import { Language, StyleStrategy, GeneratedFile, TemplateContext } from '../templates/types';
import { viewTemplate } from '../templates/viewTemplate';
import { viewModelTemplate } from '../templates/viewModelTemplate';
import { serviceTemplate } from '../templates/serviceTemplate';
import { typesTemplate } from '../templates/typesTemplate';
import { indexTemplate } from '../templates/indexTemplate';

export type OverwritePolicy = 'prompt' | 'skip' | 'overwrite';

export interface GenerateFeatureOptions {
  /** Absolute path to the parent folder where <FeatureName>/ will be created. */
  baseFolder: string;
  names: FeatureNames;
  language: Language;
  styleStrategy: StyleStrategy;
  includeIndex: boolean;
  overwritePolicy: OverwritePolicy;
}

export interface GenerateFeatureResult {
  featureFolder: string;
  files: WriteResult[];
}

/**
 * Generates the complete MVVM feature folder.
 *
 * The shape is:
 *   <baseFolder>/<FeatureName>/
 *     <FeatureName>View.tsx
 *     use<FeatureName>ViewModel.ts
 *     <featureName>Service.ts
 *     <featureName>Types.ts
 *     index.ts (optional)
 */
export async function generateFeature(
  opts: GenerateFeatureOptions,
): Promise<GenerateFeatureResult> {
  const featureFolder = path.join(opts.baseFolder, opts.names.pascal);
  logger.info(`Generating feature "${opts.names.pascal}" at ${featureFolder}`);

  const ctx: TemplateContext = {
    names: opts.names,
    language: opts.language,
    styleStrategy: opts.styleStrategy,
  };

  const files: GeneratedFile[] = [
    viewTemplate(ctx),
    viewModelTemplate(ctx),
    serviceTemplate(ctx),
    typesTemplate(ctx),
  ];
  if (opts.includeIndex) {
    files.push(indexTemplate(ctx));
  }

  const overwrite = await resolveOverwrite(featureFolder, files, opts.overwritePolicy);

  const results: WriteResult[] = [];
  for (const file of files) {
    const absPath = path.join(featureFolder, file.relativePath);
    const result = await writeFileSafe(absPath, file.contents, { overwrite });
    results.push(result);
  }

  return { featureFolder, files: results };
}

/**
 * Decide whether to overwrite based on user config + prompt. Returns true
 * if writes should overwrite existing files, false to skip them.
 */
async function resolveOverwrite(
  featureFolder: string,
  files: GeneratedFile[],
  policy: OverwritePolicy,
): Promise<boolean> {
  const folderExists = await pathExists(featureFolder);
  if (!folderExists) {
    return true; // nothing to overwrite, writes will simply create.
  }

  // Check if any target file actually exists — a pre-existing empty folder
  // is not a conflict.
  const conflicts: string[] = [];
  for (const f of files) {
    const p = path.join(featureFolder, f.relativePath);
    if (await pathExists(p)) {
      conflicts.push(f.relativePath);
    }
  }
  if (conflicts.length === 0) {
    return true;
  }

  switch (policy) {
    case 'overwrite':
      logger.warn(`Overwriting ${conflicts.length} existing file(s) per config.`);
      return true;
    case 'skip':
      logger.warn(`Skipping ${conflicts.length} existing file(s) per config.`);
      return false;
    case 'prompt':
    default: {
      const choice = await vscode.window.showWarningMessage(
        `Feature "${path.basename(featureFolder)}" already has ${conflicts.length} file(s): ${conflicts.join(', ')}. What should I do?`,
        { modal: true },
        'Overwrite',
        'Skip existing',
      );
      if (choice === 'Overwrite') {
        return true;
      }
      if (choice === 'Skip existing') {
        return false;
      }
      throw new GenerationCancelledError();
    }
  }
}

export class GenerationCancelledError extends Error {
  constructor() {
    super('Feature generation was cancelled.');
    this.name = 'GenerationCancelledError';
  }
}
