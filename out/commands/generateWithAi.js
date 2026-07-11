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
exports.runGenerateWithAiCommand = runGenerateWithAiCommand;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const https = __importStar(require("https"));
const naming_1 = require("../utils/naming");
const fs_1 = require("../utils/fs");
const workspace_1 = require("../utils/workspace");
const logger_1 = require("../utils/logger");
async function runGenerateWithAiCommand() {
    try {
        const config = vscode.workspace.getConfiguration('rnMvvm');
        const apiKey = config.get('anthropicApiKey', '');
        if (!apiKey) {
            const action = await vscode.window.showErrorMessage('No Anthropic API key set. Add "rnMvvm.anthropicApiKey" to your settings.', 'Open Settings');
            if (action === 'Open Settings') {
                vscode.commands.executeCommand('workbench.action.openSettings', 'rnMvvm.anthropicApiKey');
            }
            return;
        }
        const workspaceFolder = await (0, workspace_1.pickWorkspaceFolder)();
        if (!workspaceFolder) {
            return;
        }
        // 1. Get description from user
        const description = await vscode.window.showInputBox({
            title: 'AI Feature Generator',
            prompt: 'Describe the screen you want to build',
            placeHolder: 'e.g. User profile screen with avatar, name, bio, and an edit button',
            ignoreFocusOut: true,
            validateInput: (v) => v.trim().length < 10 ? 'Please describe the screen in at least 10 characters.' : undefined,
        });
        if (!description) {
            return;
        }
        const language = config.get('language', 'typescript');
        const stateAdapter = config.get('stateAdapter', 'useState');
        const defaultBase = config.get('defaultBaseFolder', 'src/features');
        const overwritePolicy = config.get('overwritePolicy', 'prompt');
        // 2. Call Anthropic API with progress
        let generated;
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'AI is generating your feature…',
            cancellable: false,
        }, async () => {
            generated = await callAnthropicApi(apiKey, description, language, stateAdapter);
        });
        if (!generated) {
            return;
        }
        const names = (0, naming_1.buildFeatureNames)(generated.featureName);
        const ext = language === 'typescript' ? 'ts' : 'js';
        const viewExt = language === 'typescript' ? 'tsx' : 'jsx';
        // 3. Show diff preview before writing
        const preview = buildPreview(generated, names);
        const confirm = await vscode.window.showInformationMessage(`AI generated feature "${names.pascal}". Preview:\n\n${preview}\n\nWrite these files?`, { modal: true }, 'Write Files', 'Cancel');
        if (confirm !== 'Write Files') {
            return;
        }
        // 4. Write files
        const baseFolder = (0, workspace_1.resolveInsideWorkspace)(workspaceFolder, defaultBase);
        const featureFolder = path.join(baseFolder, names.pascal);
        const files = [
            { name: `${names.camel}Types.${ext}`, contents: generated.types },
            { name: `${names.camel}Service.${ext}`, contents: generated.service },
            { name: `use${names.pascal}ViewModel.${ext}`, contents: generated.viewModel },
            { name: `${names.pascal}View.${viewExt}`, contents: generated.view },
        ];
        const overwrite = overwritePolicy === 'overwrite';
        for (const file of files) {
            await (0, fs_1.writeFileSafe)(path.join(featureFolder, file.name), file.contents, { overwrite });
        }
        logger_1.logger.info(`AI generated feature "${names.pascal}" at ${featureFolder}`);
        vscode.window.showInformationMessage(`✓ AI feature "${names.pascal}" created. Review and adjust the generated files.`);
        // Open the View
        const viewPath = path.join(featureFolder, `${names.pascal}View.${viewExt}`);
        const doc = await vscode.workspace.openTextDocument(viewPath);
        await vscode.window.showTextDocument(doc);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        logger_1.logger.error('AI generation failed.', err);
        vscode.window.showErrorMessage(`RN MVVM AI: ${message}`);
    }
}
function buildPreview(_generated, names) {
    return [
        `Feature: ${names.pascal}`,
        `Files: ${names.pascal}View, use${names.pascal}ViewModel, ${names.camel}Service, ${names.camel}Types`,
    ].join('\n');
}
async function callAnthropicApi(apiKey, description, language, stateAdapter) {
    const isTs = language === 'typescript';
    const ext = isTs ? 'ts' : 'js';
    const systemPrompt = `You are an expert React Native developer. Generate MVVM feature files based on a description.
Always respond with valid JSON matching this exact schema:
{
  "featureName": "PascalCase feature name derived from description",
  "types": "contents of the types file",
  "service": "contents of the service file",
  "viewModel": "contents of the viewModel file using ${stateAdapter}",
  "view": "contents of the view file"
}

Rules:
- Language: ${language}
- State adapter: ${stateAdapter}
- Use realistic field names and types matching the description
- Service must use fetch() for API calls
- ViewModel must import from the Service and Types files
- View must import from the ViewModel
- File extensions: .${ext} for logic files, .${isTs ? 'tsx' : 'jsx'} for view
- Respond with JSON only, no markdown`;
    const userMessage = {
        role: 'user',
        content: `Generate a React Native MVVM feature for: "${description}"`,
    };
    const body = JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 4096,
        system: systemPrompt,
        messages: [userMessage],
    });
    const responseText = await httpPost('api.anthropic.com', '/v1/messages', apiKey, body);
    const response = JSON.parse(responseText);
    const text = response.content.find((c) => c.type === 'text')?.text ?? '';
    // Strip markdown code fences if present
    const jsonText = text.replace(/^```json?\n?/m, '').replace(/\n?```$/m, '').trim();
    const parsed = JSON.parse(jsonText);
    return parsed;
}
function httpPost(hostname, path, apiKey, body) {
    return new Promise((resolve, reject) => {
        const req = https.request({
            hostname,
            path,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'Content-Length': Buffer.byteLength(body),
            },
        }, (res) => {
            const chunks = [];
            res.on('data', (chunk) => chunks.push(chunk));
            res.on('end', () => {
                const text = Buffer.concat(chunks).toString('utf8');
                if ((res.statusCode ?? 0) >= 400) {
                    reject(new Error(`Anthropic API error ${res.statusCode}: ${text}`));
                }
                else {
                    resolve(text);
                }
            });
        });
        req.on('error', reject);
        req.write(body);
        req.end();
    });
}
//# sourceMappingURL=generateWithAi.js.map