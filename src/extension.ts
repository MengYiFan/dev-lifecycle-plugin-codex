import * as vscode from 'vscode';
import { BranchLifecyclePanel } from './panels/BranchLifecyclePanel';
import { GitService } from './services/gitService';
import { LifecycleStore } from './services/lifecycleStore';

export async function activate(context: vscode.ExtensionContext) {
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  const gitService = new GitService(workspaceFolder);
  const store = new LifecycleStore(context.globalState);
  const panel = new BranchLifecyclePanel(context, gitService, store);

  const openCommand = vscode.commands.registerCommand('klLifecycle.openPanel', async () => {
    await panel.render();
  });

  context.subscriptions.push(openCommand, panel);

  vscode.window.showInformationMessage('KL Dev Lifecycle extension activated');
}

export function deactivate() {}
