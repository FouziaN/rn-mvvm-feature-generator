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
exports.runCreateFeatureCommand = runCreateFeatureCommand;
const path = __importStar(require("path"));
const vscode = __importStar(require("vscode"));
const featureGenerator_1 = require("../generators/featureGenerator");
const logger_1 = require("../utils/logger");
const naming_1 = require("../utils/naming");
const workspace_1 = require("../utils/workspace");
/**
 * Entry point invoked by both commands. If `invokedFolderUri` is set (the
 * context-menu command), we use that as the base folder. Otherwise we fall
 * back to the `rnMvvm.defaultBaseFolder` setting and give the user a chance
 * to change it before generating.
 */
async function runCreateFeatureCommand(invokedFolderUri) {
    try {
        const workspaceFolder = await (0, workspace_1.pickWorkspaceFolder)();
        if (!workspaceFolder) {
            return;
        }
        const config = vscode.workspace.getConfiguration('rnMvvm');
        const defaultBaseRelative = config.get('defaultBaseFolder', 'src/features');
        const configuredLanguage = config.get('language', 'typescript');
        const configuredStyle = config.get('styleStrategy', 'stylesheet');
        const configuredAdapter = config.get('stateAdapter', 'useState');
        const includeIndex = config.get('useIndexFile', true);
        const includeTests = config.get('generateTests', true);
        const overwritePolicy = config.get('overwritePolicy', 'prompt');
        // 1. Feature name
        const rawName = await vscode.window.showInputBox({
            title: 'Create MVVM Feature',
            prompt: 'Feature name (e.g. Profile, UserSettings, Checkout)',
            placeHolder: 'Profile',
            ignoreFocusOut: true,
            validateInput: (value) => (0, naming_1.validateFeatureName)(value) ?? undefined,
        });
        if (!rawName) {
            logger_1.logger.info('Feature creation cancelled at name prompt.');
            return;
        }
        const names = (0, naming_1.buildFeatureNames)(rawName);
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
        // 4. State adapter
        const stateAdapter = await pickStateAdapter(configuredAdapter);
        if (!stateAdapter) {
            return;
        }
        // 5. Generate — with progress notification so it feels responsive even
        //    though disk writes are fast.
        const result = await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: `Creating MVVM feature "${names.pascal}"…`,
            cancellable: false,
        }, () => (0, featureGenerator_1.generateFeature)({
            baseFolder,
            names,
            language,
            styleStrategy: configuredStyle,
            stateAdapter,
            includeIndex,
            includeTests,
            overwritePolicy,
            workspaceRoot: workspaceFolder.uri.fsPath,
        }));
        const created = result.files.filter((f) => f.status === 'created').length;
        const overwritten = result.files.filter((f) => f.status === 'overwritten').length;
        const skipped = result.files.filter((f) => f.status === 'skipped').length;
        logger_1.logger.info(`Done. ${created} created, ${overwritten} overwritten, ${skipped} skipped.`);
        // 5. Offer to open the generated View so the user lands right in the code.
        const viewFile = result.files.find((f) => /View\.(tsx|jsx)$/.test(f.filePath));
        const summary = `MVVM feature "${names.pascal}" ready. (${created} created, ${overwritten} overwritten, ${skipped} skipped)`;
        const openAction = 'Open View';
        const outputAction = 'Show Log';
        const pick = await vscode.window.showInformationMessage(summary, ...(viewFile ? [openAction] : []), outputAction);
        if (pick === openAction && viewFile) {
            const doc = await vscode.workspace.openTextDocument(viewFile.filePath);
            await vscode.window.showTextDocument(doc);
        }
        else if (pick === outputAction) {
            logger_1.logger.show();
        }
    }
    catch (err) {
        if (err instanceof featureGenerator_1.GenerationCancelledError) {
            logger_1.logger.info('Feature generation cancelled by the user.');
            return;
        }
        const message = err instanceof Error ? err.message : String(err);
        logger_1.logger.error('Feature generation failed.', err);
        const choice = await vscode.window.showErrorMessage(`React Native MVVM: ${message}`, 'Show Log');
        if (choice === 'Show Log') {
            logger_1.logger.show();
        }
    }
}
/**
 * Produces the absolute parent folder for the new feature.
 *
 * Priority:
 *   1. If the user right-clicked a folder in the Explorer, use it directly
 *      (no prompt — their click *is* the answer).
 *   2. Otherwise, ask the user, pre-filled with the configured default.
 */
async function resolveBaseFolder(args) {
    if (args.invokedFolderUri) {
        return args.invokedFolderUri.fsPath;
    }
    const picked = await vscode.window.showInputBox({
        title: 'Base folder for new feature',
        prompt: 'Path relative to the workspace root where the feature folder will be created.',
        value: args.defaultBaseRelative,
        ignoreFocusOut: true,
        validateInput: (value) => {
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
        logger_1.logger.info('Feature creation cancelled at base folder prompt.');
        return undefined;
    }
    try {
        return (0, workspace_1.resolveInsideWorkspace)(args.workspaceFolder, picked.trim());
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await vscode.window.showErrorMessage(`Invalid base folder: ${message}`);
        return undefined;
    }
}
async function pickStateAdapter(defaultAdapter) {
    const items = [
        { label: 'useState', description: 'React built-in — no extra dependencies', value: 'useState' },
        { label: 'Zustand', description: 'Lightweight global store', value: 'zustand' },
        { label: 'Redux Toolkit', description: 'Slice + useSelector / useDispatch', value: 'redux' },
        { label: 'TanStack Query', description: 'Server state with caching', value: 'tanstack-query' },
        { label: 'Jotai', description: 'Atomic state management', value: 'jotai' },
    ];
    items.sort((a, b) => (a.value === defaultAdapter ? -1 : b.value === defaultAdapter ? 1 : 0));
    const pick = await vscode.window.showQuickPick(items, {
        title: 'State adapter',
        placeHolder: 'Choose how the ViewModel manages state',
        ignoreFocusOut: true,
    });
    return pick?.value;
}
async function pickLanguage(defaultLanguage) {
    const items = [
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
//# sourceMappingURL=createFeature.js.map