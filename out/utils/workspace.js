"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.pickWorkspaceFolder = pickWorkspaceFolder;
exports.resolveInsideWorkspace = resolveInsideWorkspace;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
/**
 * Resolves which workspace folder to operate in. If multiple folders are
 * open, prompts the user to pick one.
 */
async function pickWorkspaceFolder() {
    const folders = vscode.workspace.workspaceFolders ?? [];
    if (folders.length === 0) {
        await vscode.window.showErrorMessage('React Native MVVM: open a folder or workspace before generating a feature.');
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
function resolveInsideWorkspace(folder, relative) {
    const root = folder.uri.fsPath;
    const abs = path.resolve(root, relative);
    if (!abs.startsWith(root)) {
        throw new Error('Resolved path is outside the workspace.');
    }
    return abs;
}
//# sourceMappingURL=workspace.js.map