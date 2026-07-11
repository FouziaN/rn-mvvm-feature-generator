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
exports.runConvertToMvvmCommand = runConvertToMvvmCommand;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs/promises"));
const naming_1 = require("../utils/naming");
const fs_1 = require("../utils/fs");
const logger_1 = require("../utils/logger");
/**
 * Converts an existing React Native screen component into MVVM structure.
 * Extracts useState/useEffect/fetch calls into a ViewModel and Service,
 * rewrites the original file as a thin View.
 */
async function runConvertToMvvmCommand(fileUri) {
    try {
        // Resolve the target file
        let filePath = fileUri?.fsPath;
        if (!filePath) {
            const active = vscode.window.activeTextEditor?.document.uri.fsPath;
            if (active && /\.(tsx|jsx|ts|js)$/.test(active)) {
                filePath = active;
            }
        }
        if (!filePath) {
            const result = await vscode.window.showOpenDialog({
                canSelectMany: false,
                filters: { 'React Native files': ['tsx', 'jsx', 'ts', 'js'] },
                openLabel: 'Select screen to convert',
            });
            if (!result || result.length === 0) {
                return;
            }
            filePath = result[0].fsPath;
        }
        const originalSource = await fs.readFile(filePath, 'utf8');
        const baseName = path.basename(filePath, path.extname(filePath));
        const featureDir = path.dirname(filePath);
        const isTs = filePath.endsWith('.tsx') || filePath.endsWith('.ts');
        // Derive feature name — strip View/Screen suffix if present
        const rawName = baseName.replace(/(View|Screen)$/, '') || baseName;
        const names = (0, naming_1.buildFeatureNames)(rawName);
        // Show preview before doing anything
        const preview = await vscode.window.showInformationMessage(`Convert "${baseName}" to MVVM?\n\nThis will create:\n• use${names.pascal}ViewModel.${isTs ? 'ts' : 'js'}\n• ${names.camel}Service.${isTs ? 'ts' : 'js'}\n• ${names.camel}Types.${isTs ? 'ts' : 'js'}\n\nAnd rewrite "${baseName}" as a thin View.`, { modal: true }, 'Convert', 'Cancel');
        if (preview !== 'Convert') {
            return;
        }
        await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Converting ${baseName} to MVVM…` }, async () => {
            const ext = isTs ? 'ts' : 'js';
            const viewExt = isTs ? 'tsx' : 'jsx';
            // Extract state variables from useState calls
            const stateVars = extractStateVars(originalSource);
            const hasFetch = /fetch\(|axios\.|useEffect/.test(originalSource);
            const hasNavigation = /useNavigation|navigation\./.test(originalSource);
            // Generate ViewModel
            const viewModelContents = generateViewModel(names, stateVars, hasFetch, isTs);
            await (0, fs_1.writeFileSafe)(path.join(featureDir, `use${names.pascal}ViewModel.${ext}`), viewModelContents, { overwrite: false });
            // Generate Service
            const serviceContents = generateService(names, originalSource, isTs);
            await (0, fs_1.writeFileSafe)(path.join(featureDir, `${names.camel}Service.${ext}`), serviceContents, { overwrite: false });
            // Generate Types
            const typesContents = generateTypes(names, isTs);
            await (0, fs_1.writeFileSafe)(path.join(featureDir, `${names.camel}Types.${ext}`), typesContents, { overwrite: false });
            // Rewrite original as thin View
            const viewContents = generateThinView(names, originalSource, hasNavigation, isTs);
            await (0, fs_1.writeFileSafe)(path.join(featureDir, `${names.pascal}View.${viewExt}`), viewContents, { overwrite: true });
            logger_1.logger.info(`Converted ${baseName} to MVVM at ${featureDir}`);
        });
        vscode.window.showInformationMessage(`✓ "${baseName}" converted to MVVM. Review the generated files and wire up your real data.`);
        // Open the new ViewModel
        const vmPath = path.join(featureDir, `use${names.pascal}ViewModel.${isTs ? 'ts' : 'js'}`);
        const doc = await vscode.workspace.openTextDocument(vmPath);
        await vscode.window.showTextDocument(doc);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        logger_1.logger.error('Convert to MVVM failed.', err);
        vscode.window.showErrorMessage(`RN MVVM Convert: ${message}`);
    }
}
function extractStateVars(source) {
    const vars = [];
    const pattern = /const\s+\[(\w+),\s*(\w+)\]\s*=\s*useState\(([^)]*)\)/g;
    let m;
    while ((m = pattern.exec(source)) !== null) {
        vars.push({ name: m[1], setter: m[2], initialValue: m[3].trim() });
    }
    return vars;
}
// ─── Code generators ───────────────────────────────────────────────────────
function generateViewModel(names, stateVars, hasFetch, isTs) {
    const stateFields = stateVars.length > 0
        ? stateVars.map((v) => `  ${v.name}: ${inferType(v.initialValue)};`).join('\n')
        : '  isLoading: boolean;\n  error: string | null;\n  data: unknown;';
    const stateInterface = isTs ? `
interface ${names.pascal}State {
${stateFields}
}
` : '';
    const initialState = stateVars.length > 0
        ? `{\n${stateVars.map((v) => `    ${v.name}: ${v.initialValue || 'null'},`).join('\n')}\n  }`
        : '{ isLoading: true, error: null, data: null }';
    const fetchBlock = hasFetch ? `
  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const data = await ${names.camel}Service.fetch${names.pascal}();
      setState((prev) => ({ ...prev, isLoading: false, data }));
    } catch (err${isTs ? ': unknown' : ''}) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setState((prev) => ({ ...prev, isLoading: false, error: message }));
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
` : '';
    const returnType = isTs ? `: { state: ${names.pascal}State; actions: { refresh: () => Promise<void> } }` : '';
    return `import { useCallback, useEffect, useState } from 'react';
import { ${names.camel}Service } from './${names.camel}Service';
${isTs ? `import type { ${names.pascal}Data } from './${names.camel}Types';\n` : ''}${stateInterface}
export function use${names.pascal}ViewModel()${returnType} {
  const [state, setState] = useState${isTs ? `<${names.pascal}State>` : ''}(${initialState});
${fetchBlock}
  return {
    state,
    actions: { refresh: ${hasFetch ? 'load' : '() => Promise.resolve()'} },
  };
}
`;
}
function generateService(names, source, isTs) {
    // Extract fetch URLs from the original source
    const urlMatch = source.match(/fetch\(['"`]([^'"`]+)['"`]\)/);
    const endpoint = urlMatch ? urlMatch[1] : `/api/${names.kebab}`;
    const returnType = isTs ? `: Promise<${names.pascal}Data>` : '';
    const typeImport = isTs ? `import type { ${names.pascal}Data } from './${names.camel}Types';\n\n` : '';
    return `${typeImport}const ENDPOINT = '${endpoint}';

async function fetch${names.pascal}()${returnType} {
  const response = await fetch(ENDPOINT);
  if (!response.ok) {
    throw new Error(\`Request failed with status \${response.status}\`);
  }
  return response.json()${isTs ? ` as Promise<${names.pascal}Data>` : ''};
}

export const ${names.camel}Service = {
  fetch${names.pascal},
};
`;
}
function generateTypes(names, isTs) {
    if (!isTs) {
        return `/**
 * @typedef {Object} ${names.pascal}Data
 * @property {string} id
 * @property {string} name
 * @property {string} [description]
 * @property {string} createdAt
 */
export {};
`;
    }
    return `export interface ${names.pascal}Data {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export type ${names.pascal}Status = 'idle' | 'loading' | 'success' | 'error';
`;
}
function generateThinView(names, originalSource, hasNavigation, isTs) {
    const navImport = hasNavigation
        ? `import { useNavigation } from '@react-navigation/native';\n`
        : '';
    const navHook = hasNavigation ? `\n  const navigation = useNavigation();` : '';
    const propsType = isTs ? `\nexport interface ${names.pascal}ViewProps {}\n` : '';
    const signature = isTs
        ? `const ${names.pascal}View: React.FC<${names.pascal}ViewProps> = () => {`
        : `const ${names.pascal}View = () => {`;
    // Try to preserve JSX return block from original
    const returnMatch = originalSource.match(/return\s*\(([\s\S]*?)\);\s*\n?}/m);
    const preservedJsx = returnMatch
        ? `  // Original JSX preserved — review and wire up state from ViewModel\n  return (${returnMatch[1]});\n`
        : `  return (\n    <View style={{ flex: 1, padding: 16 }}>\n      <Text>${names.pascal}</Text>\n    </View>\n  );\n`;
    return `import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
${navImport}import { use${names.pascal}ViewModel } from './use${names.pascal}ViewModel';
${propsType}
${signature}
  const { state, actions } = use${names.pascal}ViewModel();${navHook}

  if (state.isLoading) {
    return <View style={styles.container}><ActivityIndicator /></View>;
  }

  if (state.error) {
    return <View style={styles.container}><Text>{state.error}</Text></View>;
  }

${preservedJsx}};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, alignItems: 'center', justifyContent: 'center' },
});

export default ${names.pascal}View;
`;
}
function inferType(value) {
    if (value === 'null') {
        return 'null';
    }
    if (value === 'true' || value === 'false') {
        return 'boolean';
    }
    if (value === '[]') {
        return 'unknown[]';
    }
    if (value === '{}') {
        return 'Record<string, unknown>';
    }
    if (!isNaN(Number(value))) {
        return 'number';
    }
    if (value.startsWith("'") || value.startsWith('"')) {
        return 'string';
    }
    return 'unknown';
}
//# sourceMappingURL=convertToMvvm.js.map