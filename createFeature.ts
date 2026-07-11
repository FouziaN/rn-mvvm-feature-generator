import * as path from 'path';
import * as vscode from 'vscode';
import {
  generateFeature,
  GenerationCancelledError,
  OverwritePolicy,
} from '../generators/featureGenerator';
import { Language, StyleStrategy } from '../templates/types';
import { logger } from '../utils/logger';
import { buildFeatureNames, validateFeatureName } from '../utils/naming';
import { pickWorkspaceFolder, resolveInsideWorkspace } from '../utils/workspace';
import type { WriteResult } from '../utils/fs';

/**
 * Entry point invoked by both commands. If `invokedFolderUri` is set (the
 * context-menu command), we use that as the base folder. Otherwise we fall
 * back to the `rnMvvm.defaultBaseFolder` setting and give the user a chance
 * to change it before generating.
 */
export async function runCreateFeatureCommand(
  invokedFolderUri?: vscode.Uri,
): Promise<void> {
  try {
    const workspaceFolder = await pickWorkspaceFolder();
    if (!workspaceFolder) {
      return;
    }

    const config = vscode.workspace.getConfiguration('rnMvvm');
    const defaultBaseRelative = config.get<string>('defaultBaseFolder', 'src/features');
    const configuredLanguage = config.get<Language>('language', 'typescript');
    const configuredStyle = config.get<StyleStrategy>('styleStrategy', 'stylesheet');
    const includeIndex = config.get<boolean>('useIndexFile', true);
    const overwritePolicy = config.get<OverwritePolicy>('overwritePolicy', 'prompt');

    // 1. Feature name
    const rawName = await vscode.window.showInputBox({
      title: 'Create MVVM Feature',
      prompt: 'Feature name (e.g. Profile, UserSettings, Checkout)',
      placeHolder: 'Profile',
      ignoreFocusOut: true,
      validateInput: (value: string) => validateFeatureName(value) ?? undefined,
    });
    if (!rawName) {
      logger.info('Feature creation cancelled at name prompt.');
      return;
    }
    const names = buildFeatureNames(rawName);

    // 2. Base folder
    const baseFolder = await resolveBaseFolder({
      workspaceFolder,
      invokedFolderUri,
      defaultBaseRelative,
    });
    if (!baseFolder) {
      return;
    }

    // 3. Language (pre-filled from settings, user can override per feature)
    const language = await pickLanguage(configuredLanguage);
    if (!language) {
      return;
    }

    // 4. Generate — with progress notification so it feels responsive even
    //    though disk writes are fast.
    const result = await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: `Creating MVVM feature "${names.pascal}"…`,
        cancellable: false,
      },
      () =>
        generateFeature({
          baseFolder,
          names,
          language,
          styleStrategy: configuredStyle,
          includeIndex,
          overwritePolicy,
        }),
    );

    const created = result.files.filter((f: WriteResult) => f.status === 'created').length;
    const overwritten = result.files.filter((f: WriteResult) => f.status === 'overwritten').length;
    const skipped = result.files.filter((f: WriteResult) => f.status === 'skipped').length;

    logger.info(
      `Done. ${created} created, ${overwritten} overwritten, ${skipped} skipped.`,
    );

    // 5. Offer to open the generated View so the user lands right in the code.
    const viewFile = result.files.find((f: WriteResult) => /View\.(tsx|jsx)$/.test(f.filePath));
    const summary = `MVVM feature "${names.pascal}" ready. (${created} created, ${overwritten} overwritten, ${skipped} skipped)`;
    const openAction = 'Open View';
    const outputAction = 'Show Log';
    const pick = await vscode.window.showInformationMessage(
      summary,
      ...(viewFile ? [openAction] : []),
      outputAction,
    );
    if (pick === openAction && viewFile) {
      const doc = await vscode.workspace.openTextDocument(viewFile.filePath);
      await vscode.window.showTextDocument(doc);
    } else if (pick === outputAction) {
      logger.show();
    }
  } catch (err) {
    if (err instanceof GenerationCancelledError) {
      logger.info('Feature generation cancelled by the user.');
      return;
    }
    const message = err instanceof Error ? err.message : String(err);
    logger.error('Feature generation failed.', err);
    const choice = await vscode.window.showErrorMessage(
      `React Native MVVM: ${message}`,
      'Show Log',
    );
    if (choice === 'Show Log') {
      logger.show();
    }
  }
}

interface ResolveBaseFolderArgs {
  workspaceFolder: vscode.WorkspaceFolder;
  invokedFolderUri: vscode.Uri | undefined;
  defaultBaseRelative: string;
}

/**
 * Produces the absolute parent folder for the new feature.
 *
 * Priority:
 *   1. If the user right-clicked a folder in the Explorer, use it directly
 *      (no prompt — their click *is* the answer).
 *   2. Otherwise, ask the user, pre-filled with the configured default.
 */
async function resolveBaseFolder(args: ResolveBaseFolderArgs): Promise<string | undefined> {
  if (args.invokedFolderUri) {
    return args.invokedFolderUri.fsPath;
  }

  const picked = await vscode.window.showInputBox({
    title: 'Base folder for new feature',
    prompt: 'Path relative to the workspace root where the feature folder will be created.',
    value: args.defaultBaseRelative,
    ignoreFocusOut: true,
    validateInput: (value: string) => {
      const trimmed = value.trim();
      if (!trimmed) {
        return 'Base folder cannot be empty.';
      }
      if (path.isAbsolute(trimmed)) {
        return 'Please use a path relative to the workspace root.';
      }
      if (trimmed.split(/[\\/]/).includes('..')) {
        return 'Base folder cannot contain "..".';
      }
      return undefined;
    },
  });
  if (!picked) {
    logger.info('Feature creation cancelled at base folder prompt.');
    return undefined;
  }

  try {
    return resolveInsideWorkspace(args.workspaceFolder, picked.trim());
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await vscode.window.showErrorMessage(`Invalid base folder: ${message}`);
    return undefined;
  }
}

async function pickLanguage(defaultLanguage: Language): Promise<Language | undefined> {
  const items: (vscode.QuickPickItem & { value: Language })[] = [
    {
      label: 'TypeScript',
      description: defaultLanguage === 'typescript' ? '(default)' : undefined,
      value: 'typescript',
    },
    {
      label: 'JavaScript',
      description: defaultLanguage === 'javascript' ? '(default)' : undefined,
      value: 'javascript',
    },
  ];
  // Put the configured default first so Enter accepts it immediately.
  items.sort((a, b) => {
    if (a.value === defaultLanguage) {
      return -1;
    }
    if (b.value === defaultLanguage) {
      return 1;
    }
    return 0;
  });

  const pick = await vscode.window.showQuickPick(items, {
    title: 'Language',
    placeHolder: 'Choose the language for generated files',
    ignoreFocusOut: true,
  });
  return pick?.value;
}
