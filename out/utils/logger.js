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
exports.logger = void 0;
const vscode = __importStar(require("vscode"));
/**
 * Thin wrapper around a VS Code OutputChannel.
 * A single channel is shared across the extension so users have one
 * predictable place to check what the generator did.
 */
class Logger {
    channel;
    init(context) {
        if (this.channel) {
            return;
        }
        this.channel = vscode.window.createOutputChannel('React Native MVVM');
        context.subscriptions.push(this.channel);
    }
    info(message) {
        this.write('INFO', message);
    }
    warn(message) {
        this.write('WARN', message);
    }
    error(message, err) {
        const detail = err instanceof Error ? `\n${err.stack ?? err.message}` : err ? `\n${String(err)}` : '';
        this.write('ERROR', `${message}${detail}`);
    }
    show() {
        this.channel?.show(true);
    }
    write(level, message) {
        const ts = new Date().toISOString();
        this.channel?.appendLine(`[${ts}] [${level}] ${message}`);
    }
}
exports.logger = new Logger();
//# sourceMappingURL=logger.js.map