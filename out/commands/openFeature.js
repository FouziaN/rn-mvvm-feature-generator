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
exports.runOpenFeatureCommand = runOpenFeatureCommand;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs/promises"));
const workspace_1 = require("../utils/workspace");
const logger_1 = require("../utils/logger");
/**
 * Scans the workspace for MVVM feature folders (any folder containing a *View.tsx/jsx)
 * and shows a quick pick so the user can jump straight to a feature's View file.
 */
async function runOpenFeatureCommand() {
    const workspaceFolder = await (0, workspace_1.pickWorkspaceFolder)();
    if (!workspaceFolder) {
        return;
    }
    const config = vscode.workspace.getConfiguration('rnMvvm');
    const baseRelative = config.get('defaultBaseFolder', 'src/features');
    const baseFolder = path.join(workspaceFolder.uri.fsPath, baseRelative);
    const features = await discoverFeatures(baseFolder);
    if (features.length === 0) {
        vscode.window.showInformationMessage(`No MVVM features found in "${baseRelative}". Create one first with RN MVVM: Create Feature.`);
        return;
    }
    const items = features.map((f) => ({
        label: f.name,
        description: path.relative(workspaceFolder.uri.fsPath, f.folder),
        detail: path.basename(f.viewPath),
        feature: f,
    }));
    const pick = await vscode.window.showQuickPick(items, {
        title: 'Open Feature',
        placeHolder: 'Select a feature to open its View',
        matchOnDescription: true,
    });
    if (!pick) {
        return;
    }
    try {
        const doc = await vscode.workspace.openTextDocument(pick.feature.viewPath);
        await vscode.window.showTextDocument(doc);
        logger_1.logger.info(`Opened feature: ${pick.feature.name}`);
    }
    catch (err) {
        logger_1.logger.error(`Failed to open feature ${pick.feature.name}`, err);
    }
}
async function discoverFeatures(baseFolder) {
    const features = [];
    try {
        const entries = await fs.readdir(baseFolder, { withFileTypes: true });
        for (const entry of entries) {
            if (!entry.isDirectory()) {
                continue;
            }
            const featureDir = path.join(baseFolder, entry.name);
            const files = await fs.readdir(featureDir);
            const viewFile = files.find((f) => /View\.(tsx|jsx)$/.test(f));
            if (viewFile) {
                features.push({
                    name: entry.name,
                    viewPath: path.join(featureDir, viewFile),
                    folder: featureDir,
                });
            }
        }
    }
    catch {
        // base folder doesn't exist yet — return empty
    }
    return features.sort((a, b) => a.name.localeCompare(b.name));
}
//# sourceMappingURL=openFeature.js.map