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
exports.GenerationCancelledError = void 0;
exports.generateFeature = generateFeature;
const path = __importStar(require("path"));
const vscode = __importStar(require("vscode"));
const navigation_1 = require("../utils/navigation");
const fs_1 = require("../utils/fs");
const logger_1 = require("../utils/logger");
const viewTemplate_1 = require("../templates/viewTemplate");
const viewModelTemplate_1 = require("../templates/viewModelTemplate");
const serviceTemplate_1 = require("../templates/serviceTemplate");
const typesTemplate_1 = require("../templates/typesTemplate");
const indexTemplate_1 = require("../templates/indexTemplate");
const viewModelTestTemplate_1 = require("../templates/viewModelTestTemplate");
const viewTestTemplate_1 = require("../templates/viewTestTemplate");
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
async function generateFeature(opts) {
    const featureFolder = path.join(opts.baseFolder, opts.names.pascal);
    logger_1.logger.info(`Generating feature "${opts.names.pascal}" at ${featureFolder}`);
    const ctx = {
        names: opts.names,
        language: opts.language,
        styleStrategy: opts.styleStrategy,
        stateAdapter: opts.stateAdapter,
    };
    const files = [
        (0, viewTemplate_1.viewTemplate)(ctx),
        (0, viewModelTemplate_1.viewModelTemplate)(ctx),
        (0, serviceTemplate_1.serviceTemplate)(ctx),
        (0, typesTemplate_1.typesTemplate)(ctx),
    ];
    if (opts.includeIndex) {
        files.push((0, indexTemplate_1.indexTemplate)(ctx));
    }
    if (opts.includeTests) {
        files.push((0, viewModelTestTemplate_1.viewModelTestTemplate)(ctx));
        files.push((0, viewTestTemplate_1.viewTestTemplate)(ctx));
    }
    const overwrite = await resolveOverwrite(featureFolder, files, opts.overwritePolicy);
    const results = [];
    for (const file of files) {
        const absPath = path.join(featureFolder, file.relativePath);
        const result = await (0, fs_1.writeFileSafe)(absPath, file.contents, { overwrite });
        results.push(result);
    }
    // Offer navigation registration after files are written
    await (0, navigation_1.promptAndRegisterNavigation)(opts.workspaceRoot, opts.names, featureFolder);
    return { featureFolder, files: results };
}
/**
 * Decide whether to overwrite based on user config + prompt. Returns true
 * if writes should overwrite existing files, false to skip them.
 */
async function resolveOverwrite(featureFolder, files, policy) {
    const folderExists = await (0, fs_1.pathExists)(featureFolder);
    if (!folderExists) {
        return true; // nothing to overwrite, writes will simply create.
    }
    // Check if any target file actually exists — a pre-existing empty folder
    // is not a conflict.
    const conflicts = [];
    for (const f of files) {
        const p = path.join(featureFolder, f.relativePath);
        if (await (0, fs_1.pathExists)(p)) {
            conflicts.push(f.relativePath);
        }
    }
    if (conflicts.length === 0) {
        return true;
    }
    switch (policy) {
        case 'overwrite':
            logger_1.logger.warn(`Overwriting ${conflicts.length} existing file(s) per config.`);
            return true;
        case 'skip':
            logger_1.logger.warn(`Skipping ${conflicts.length} existing file(s) per config.`);
            return false;
        case 'prompt':
        default: {
            const choice = await vscode.window.showWarningMessage(`Feature "${path.basename(featureFolder)}" already has ${conflicts.length} file(s): ${conflicts.join(', ')}. What should I do?`, { modal: true }, 'Overwrite', 'Skip existing');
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
class GenerationCancelledError extends Error {
    constructor() {
        super('Feature generation was cancelled.');
        this.name = 'GenerationCancelledError';
    }
}
exports.GenerationCancelledError = GenerationCancelledError;
//# sourceMappingURL=featureGenerator.js.map