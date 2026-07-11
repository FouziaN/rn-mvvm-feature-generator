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
exports.hasReactNavigation = hasReactNavigation;
exports.findNavigatorFile = findNavigatorFile;
exports.registerScreenInNavigator = registerScreenInNavigator;
exports.promptAndRegisterNavigation = promptAndRegisterNavigation;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const vscode = __importStar(require("vscode"));
const fs_1 = require("./fs");
const logger_1 = require("./logger");
/** Returns true if @react-navigation/* is in the project's dependencies. */
async function hasReactNavigation(workspaceRoot) {
    const pkgPath = path.join(workspaceRoot, 'package.json');
    if (!(await (0, fs_1.pathExists)(pkgPath))) {
        return false;
    }
    try {
        const raw = await fs.readFile(pkgPath, 'utf8');
        const pkg = JSON.parse(raw);
        const deps = { ...pkg.dependencies, ...pkg.devDependencies };
        return Object.keys(deps).some((k) => k.startsWith('@react-navigation/'));
    }
    catch {
        return false;
    }
}
/**
 * Scans common navigator file locations and returns the first one found.
 * Looks for Stack, Tab, and Drawer navigators.
 */
async function findNavigatorFile(workspaceRoot) {
    const candidates = [
        'src/navigation/AppNavigator.tsx',
        'src/navigation/AppNavigator.ts',
        'src/navigation/RootNavigator.tsx',
        'src/navigation/RootNavigator.ts',
        'src/navigation/MainNavigator.tsx',
        'src/navigation/Navigator.tsx',
        'src/navigation/index.tsx',
        'src/navigation/index.ts',
        'src/Navigator.tsx',
        'App.tsx',
    ];
    for (const rel of candidates) {
        const abs = path.join(workspaceRoot, rel);
        if (await (0, fs_1.pathExists)(abs)) {
            return abs;
        }
    }
    return undefined;
}
/**
 * Inserts a new screen registration into the navigator file.
 * Finds the last <Stack.Screen (or Tab.Screen / Drawer.Screen) and inserts after it.
 * Returns true if the file was modified.
 */
async function registerScreenInNavigator(navigatorPath, names, featureFolderRelative) {
    const contents = await fs.readFile(navigatorPath, 'utf8');
    // Build import line
    const importLine = `import { ${names.pascal}View } from '${featureFolderRelative}';`;
    // Don't add twice
    if (contents.includes(`${names.pascal}View`)) {
        logger_1.logger.info(`${names.pascal}View already registered in navigator.`);
        return false;
    }
    // Find where to inject the import (after last import statement)
    const lastImportIdx = contents.lastIndexOf('\nimport ');
    const importInsertPos = lastImportIdx !== -1
        ? contents.indexOf('\n', lastImportIdx + 1) + 1
        : 0;
    // Find where to inject the screen (after last <*.Screen)
    const screenPattern = /<(Stack|Tab|Drawer|Bottom|Top)\.Screen/g;
    let match;
    let lastScreenIdx = -1;
    while ((match = screenPattern.exec(contents)) !== null) {
        lastScreenIdx = match.index;
    }
    if (lastScreenIdx === -1) {
        logger_1.logger.warn('Could not find a Screen component to insert after. Skipping registration.');
        return false;
    }
    // Find end of that Screen tag (closing />)
    const closeIdx = contents.indexOf('/>', lastScreenIdx);
    if (closeIdx === -1) {
        return false;
    }
    const screenLine = `\n      <Stack.Screen name="${names.pascal}" component={${names.pascal}View} />`;
    // Inject screen first (higher index), then import
    let updated = contents.slice(0, closeIdx + 2) + screenLine + contents.slice(closeIdx + 2);
    updated = updated.slice(0, importInsertPos) + importLine + '\n' + updated.slice(importInsertPos);
    await fs.writeFile(navigatorPath, updated, 'utf8');
    logger_1.logger.info(`Registered ${names.pascal}View in ${navigatorPath}`);
    return true;
}
/** Prompt user to register the new screen and do it if they agree. */
async function promptAndRegisterNavigation(workspaceRoot, names, featureFolder) {
    if (!(await hasReactNavigation(workspaceRoot))) {
        return;
    }
    const navigatorFile = await findNavigatorFile(workspaceRoot);
    const pick = await vscode.window.showInformationMessage(`@react-navigation detected. Register "${names.pascal}" as a screen?`, 'Yes', 'No');
    if (pick !== 'Yes') {
        return;
    }
    let targetFile = navigatorFile;
    if (!targetFile) {
        const result = await vscode.window.showOpenDialog({
            canSelectMany: false,
            filters: { TypeScript: ['ts', 'tsx'], JavaScript: ['js', 'jsx'] },
            openLabel: 'Select navigator file',
        });
        if (!result || result.length === 0) {
            return;
        }
        targetFile = result[0].fsPath;
    }
    // Build a relative import path from the navigator to the feature folder
    const navigatorDir = path.dirname(targetFile);
    let rel = path.relative(navigatorDir, featureFolder).replace(/\\/g, '/');
    if (!rel.startsWith('.')) {
        rel = './' + rel;
    }
    const modified = await registerScreenInNavigator(targetFile, names, rel);
    if (modified) {
        vscode.window.showInformationMessage(`✓ ${names.pascal} registered in ${path.basename(targetFile)}`);
        const doc = await vscode.workspace.openTextDocument(targetFile);
        await vscode.window.showTextDocument(doc);
    }
}
//# sourceMappingURL=navigation.js.map