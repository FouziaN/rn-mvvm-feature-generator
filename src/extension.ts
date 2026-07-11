import * as vscode from 'vscode';
import { runCreateFeatureCommand } from './commands/createFeature';
import { logger } from './utils/logger';

/**
 * Called by VS Code the first time one of the extension's commands is
 * invoked (see `activationEvents` / `contributes.commands` in package.json).
 *
 * Keep this lean: wire up commands, register disposables, and return. All
 * real work lives in command handlers so activation stays fast.
 */
export function activate(context: vscode.ExtensionContext): void {
  logger.init(context);
  logger.info(`React Native MVVM Generator activated (v${readVersion(context)}).`);

  const createFeature = vscode.commands.registerCommand(
    'rnMvvm.createFeature',
    () => runCreateFeatureCommand(),
  );

  const createFeatureHere = vscode.commands.registerCommand(
    'rnMvvm.createFeatureHere',
    (folderUri?: vscode.Uri) => runCreateFeatureCommand(folderUri),
  );

  context.subscriptions.push(createFeature, createFeatureHere);
}

export function deactivate(): void {
  logger.info('React Native MVVM Generator deactivated.');
}

function readVersion(context: vscode.ExtensionContext): string {
  try {
    const pkg = context.extension.packageJSON as { version?: string };
    return pkg.version ?? 'unknown';
  } catch {
    return 'unknown';
  }
}
