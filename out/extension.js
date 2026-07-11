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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const createFeature_1 = require("./commands/createFeature");
const openFeature_1 = require("./commands/openFeature");
const convertToMvvm_1 = require("./commands/convertToMvvm");
const generateWithAi_1 = require("./commands/generateWithAi");
const logger_1 = require("./utils/logger");
/**
 * Called by VS Code the first time one of the extension's commands is
 * invoked (see `activationEvents` / `contributes.commands` in package.json).
 *
 * Keep this lean: wire up commands, register disposables, and return. All
 * real work lives in command handlers so activation stays fast.
 */
function activate(context) {
    logger_1.logger.init(context);
    logger_1.logger.info(`React Native MVVM Generator activated (v${readVersion(context)}).`);
    const createFeature = vscode.commands.registerCommand('rnMvvm.createFeature', () => (0, createFeature_1.runCreateFeatureCommand)());
    const createFeatureHere = vscode.commands.registerCommand('rnMvvm.createFeatureHere', (folderUri) => (0, createFeature_1.runCreateFeatureCommand)(folderUri));
    const openFeature = vscode.commands.registerCommand('rnMvvm.openFeature', () => (0, openFeature_1.runOpenFeatureCommand)());
    const convertToMvvm = vscode.commands.registerCommand('rnMvvm.convertToMvvm', (fileUri) => (0, convertToMvvm_1.runConvertToMvvmCommand)(fileUri));
    const generateWithAi = vscode.commands.registerCommand('rnMvvm.generateWithAi', () => (0, generateWithAi_1.runGenerateWithAiCommand)());
    context.subscriptions.push(createFeature, createFeatureHere, openFeature, convertToMvvm, generateWithAi);
}
function deactivate() {
    logger_1.logger.info('React Native MVVM Generator deactivated.');
}
function readVersion(context) {
    try {
        const pkg = context.extension.packageJSON;
        return pkg.version ?? 'unknown';
    }
    catch {
        return 'unknown';
    }
}
//# sourceMappingURL=extension.js.map