import * as vscode from 'vscode';
import * as path from 'path';

/**
 * Resolves which workspace folder to operate in. If multiple folders are
 * open, prompts the user to pick one.
 */
export async function pickWorkspaceFolder(): Promise<vscode.WorkspaceFolder | undefined> {
  const folders = vscode.workspace.workspaceFolders ?? [];
  if (folders.length === 0) {
    await vscode.window.showErrorMessage(
      'React Native MVVM: open a folder or workspace before generating a feature.',
    );
    return undefined;
  }
  if (folders.length === 1) {
    return folders[0];
  }
  const picked = await vscode.window.showWorkspaceFolderPick({
    placeHolder: 'Select the workspace folder to generate the feature in',
  });
  return picked;
}

/** Resolve an absolute path against a workspace folder, staying inside it. */
export function resolveInsideWorkspace(folder: vscode.WorkspaceFolder, relative: string): string {
  const root = folder.uri.fsPath;
  const abs = path.resolve(root, relative);
  const rel = path.relative(root, abs);
  if (rel === '' ) {
    return abs;
  }
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('Resolved path is outside the workspace.');
  }
  return abs;
}
