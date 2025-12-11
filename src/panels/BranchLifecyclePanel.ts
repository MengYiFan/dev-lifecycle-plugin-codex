import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { GitService } from '../services/gitService';
import { LifecycleStore } from '../services/lifecycleStore';
import { LIFECYCLE_STAGES, StageKey } from '../utils/constants';

export class BranchLifecyclePanel {
  public static readonly viewType = 'klLifecycle.panel';
  private panel: vscode.WebviewPanel | undefined;
  private disposables: vscode.Disposable[] = [];

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly git: GitService,
    private readonly store: LifecycleStore
  ) {}

  public async render(): Promise<void> {
    const column = vscode.window.activeTextEditor?.viewColumn ?? vscode.ViewColumn.One;
    if (!this.panel) {
      this.panel = vscode.window.createWebviewPanel(
        BranchLifecyclePanel.viewType,
        'KL Lifecycle',
        column,
        {
          enableScripts: true,
          retainContextWhenHidden: true,
          localResourceRoots: [
            vscode.Uri.file(path.join(this.context.extensionPath, 'webview-ui', 'dist'))
          ]
        }
      );
      this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
      this.panel.webview.onDidReceiveMessage((message) => this.handleMessage(message));
    }
    this.panel.webview.html = await this.getHtml(this.panel.webview);
  }

  public dispose(): void {
    this.panel?.dispose();
    this.panel = undefined;
    while (this.disposables.length) {
      const item = this.disposables.pop();
      item?.dispose();
    }
  }

  private async getHtml(webview: vscode.Webview): Promise<string> {
    const distPath = path.join(this.context.extensionPath, 'webview-ui', 'dist');
    const indexPath = path.join(distPath, 'index.html');
    let html = await fs.promises.readFile(indexPath, 'utf8');

    const scriptMatch = html.match(/src="(.+?\.js)"/);
    const cssMatch = html.match(/href="(.+?\.css)"/);
    if (scriptMatch) {
      const scriptUri = webview.asWebviewUri(vscode.Uri.file(path.join(distPath, scriptMatch[1])));
      html = html.replace(scriptMatch[1], scriptUri.toString());
    }
    if (cssMatch) {
      const cssUri = webview.asWebviewUri(vscode.Uri.file(path.join(distPath, cssMatch[1])));
      html = html.replace(cssMatch[1], cssUri.toString());
    }

    const nonce = this.getNonce();
    html = html.replace('<meta charset="UTF-8">', `<meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} https:; script-src 'nonce-${nonce}'; style-src ${webview.cspSource} 'unsafe-inline';">`);
    html = html.replace(/<script type="module" src="(.*)"/g, `<script nonce="${nonce}" type="module" src="$1"`);
    return html;
  }

  private async handleMessage(message: any): Promise<void> {
    const branchInfo = await this.git.getCurrentBranch();
    const branchName = branchInfo.name;
    switch (message.type) {
      case 'ready': {
        const data = this.store.getLifecycle(branchName);
        this.post({ type: 'init', payload: { branchInfo, stages: LIFECYCLE_STAGES, lifecycle: data } });
        break;
      }
      case 'updateField': {
        const data = this.store.updateField(branchName, message.field, message.value);
        this.post({ type: 'lifecycleUpdated', payload: data });
        break;
      }
      case 'updateRadio': {
        const data = this.store.updateRadio(branchName, message.key, message.value);
        this.post({ type: 'lifecycleUpdated', payload: data });
        break;
      }
      case 'advanceStage': {
        try {
          const data = this.store.advance(branchName, message.stage as StageKey);
          this.post({ type: 'lifecycleUpdated', payload: data });
        } catch (err) {
          vscode.window.showErrorMessage('非法状态跳转 (E003)');
        }
        break;
      }
      case 'gitAction': {
        await this.handleGitAction(message.action, branchInfo);
        break;
      }
      case 'createBranch': {
        await this.handleBranchCreation(message.payload);
        break;
      }
      case 'resetLifecycle': {
        this.store.resetBranch(branchName);
        const data = this.store.getLifecycle(branchName);
        this.post({ type: 'lifecycleUpdated', payload: data });
        break;
      }
      default:
        break;
    }
  }

  private async handleGitAction(action: string, branchInfo: { name: string; meegleId?: string }): Promise<void> {
    try {
      switch (action) {
        case 'commit': {
          await this.git.commitAndPush(`chore: lifecycle update for ${branchInfo.name}`);
          vscode.window.showInformationMessage('提交并推送完成');
          break;
        }
        case 'testTag': {
          if (!branchInfo.meegleId) {
            vscode.window.showErrorMessage('缺少 Meegle ID，无法生成 tag');
            return;
          }
          const stamp = this.timestamp();
          const tag = `test-feature/${branchInfo.meegleId}-${stamp}`;
          await this.git.commitAndPush(`test: ${branchInfo.name}`);
          await this.git.tagAndPush(tag, `auto tag for ${branchInfo.name}`);
          vscode.window.showInformationMessage(`已生成测试 tag ${tag}`);
          break;
        }
        case 'stageTag': {
          if (!branchInfo.meegleId) {
            vscode.window.showErrorMessage('缺少 Meegle ID，无法生成 stage tag');
            return;
          }
          const stamp = this.timestamp();
          const tag = `stage-feature/${branchInfo.meegleId}-${stamp}`;
          await this.git.commitAndPush(`stage: ${branchInfo.name}`);
          await this.git.tagAndPush(tag, `stage tag for ${branchInfo.name}`);
          vscode.window.showInformationMessage(`已生成预发布 tag ${tag}`);
          break;
        }
        default:
          break;
      }
    } catch (err) {
      const message = (err as Error).message;
      vscode.window.showErrorMessage(`Git 操作失败: ${message.includes('E004') ? 'E004 ' + message : message}`);
    }
  }

  private async handleBranchCreation(payload: any): Promise<void> {
    const { prd, design, meegleId, baseBranch } = payload;
    try {
      if (await this.git.hasUncommittedChanges()) {
        vscode.window.showErrorMessage('E001: 请先提交本地修改');
        return;
      }
      const brief = this.git.slugifyFromPrd(prd);
      if (!brief) {
        vscode.window.showErrorMessage('E002: PRD 无法解析，请手动确认');
        return;
      }
      const featureName = `feature/${meegleId}-${brief}`;
      await this.git.pullBase(baseBranch || 'master');
      await this.git.createFeatureBranch(featureName);
      const data = this.store.getLifecycle(featureName);
      data.prd = prd;
      data.design = design;
      data.meegle = Number(meegleId);
      this.store.setLifecycle(featureName, data);
      vscode.window.showInformationMessage(`已创建并切换到 ${featureName}`);
      await this.git.checkout(featureName);
    } catch (err) {
      vscode.window.showErrorMessage((err as Error).message);
    }
  }

  private post(message: unknown): void {
    this.panel?.webview.postMessage(message);
  }

  private getNonce(): string {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 16; i++) {
      text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
  }

  private timestamp(): string {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    return `${mm}${dd}-${hh}-${mins}`;
  }
}
