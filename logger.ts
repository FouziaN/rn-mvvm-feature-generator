import * as vscode from 'vscode';

/**
 * Thin wrapper around a VS Code OutputChannel.
 * A single channel is shared across the extension so users have one
 * predictable place to check what the generator did.
 */
class Logger {
  private channel: vscode.OutputChannel | undefined;

  init(context: vscode.ExtensionContext): void {
    if (this.channel) {
      return;
    }
    this.channel = vscode.window.createOutputChannel('React Native MVVM');
    context.subscriptions.push(this.channel);
  }

  info(message: string): void {
    this.write('INFO', message);
  }

  warn(message: string): void {
    this.write('WARN', message);
  }

  error(message: string, err?: unknown): void {
    const detail = err instanceof Error ? `\n${err.stack ?? err.message}` : err ? `\n${String(err)}` : '';
    this.write('ERROR', `${message}${detail}`);
  }

  show(): void {
    this.channel?.show(true);
  }

  private write(level: string, message: string): void {
    const ts = new Date().toISOString();
    this.channel?.appendLine(`[${ts}] [${level}] ${message}`);
  }
}

export const logger = new Logger();
