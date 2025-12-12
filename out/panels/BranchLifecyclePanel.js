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
exports.BranchLifecyclePanel = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const constants_1 = require("../utils/constants");
class BranchLifecyclePanel {
    constructor(context, git, store) {
        this.context = context;
        this.git = git;
        this.store = store;
        this.disposables = [];
    }
    async render() {
        const column = vscode.window.activeTextEditor?.viewColumn ?? vscode.ViewColumn.One;
        if (!this.panel) {
            this.panel = vscode.window.createWebviewPanel(BranchLifecyclePanel.viewType, 'KL Lifecycle', column, {
                enableScripts: true,
                retainContextWhenHidden: true,
                localResourceRoots: [
                    vscode.Uri.file(path.join(this.context.extensionPath, 'webview-ui', 'dist'))
                ]
            });
            this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
            this.panel.webview.onDidReceiveMessage((message) => this.handleMessage(message));
        }
        this.panel.webview.html = await this.getHtml(this.panel.webview);
    }
    dispose() {
        this.panel?.dispose();
        this.panel = undefined;
        while (this.disposables.length) {
            const item = this.disposables.pop();
            item?.dispose();
        }
    }
    async getHtml(webview) {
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
    async handleMessage(message) {
        const branchInfo = await this.git.getCurrentBranch();
        const branchName = branchInfo.name;
        switch (message.type) {
            case 'ready': {
                const data = this.store.getLifecycle(branchName);
                this.post({ type: 'init', payload: { branchInfo, stages: constants_1.LIFECYCLE_STAGES, lifecycle: data } });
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
                    const data = this.store.advance(branchName, message.stage);
                    this.post({ type: 'lifecycleUpdated', payload: data });
                }
                catch (err) {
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
    async handleGitAction(action, branchInfo) {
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
        }
        catch (err) {
            const message = err.message;
            vscode.window.showErrorMessage(`Git 操作失败: ${message.includes('E004') ? 'E004 ' + message : message}`);
        }
    }
    async handleBranchCreation(payload) {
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
        }
        catch (err) {
            vscode.window.showErrorMessage(err.message);
        }
    }
    post(message) {
        this.panel?.webview.postMessage(message);
    }
    getNonce() {
        let text = '';
        const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        for (let i = 0; i < 16; i++) {
            text += possible.charAt(Math.floor(Math.random() * possible.length));
        }
        return text;
    }
    timestamp() {
        const now = new Date();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        const hh = String(now.getHours()).padStart(2, '0');
        const mins = String(now.getMinutes()).padStart(2, '0');
        return `${mm}${dd}-${hh}-${mins}`;
    }
}
exports.BranchLifecyclePanel = BranchLifecyclePanel;
BranchLifecyclePanel.viewType = 'klLifecycle.panel';
//# sourceMappingURL=BranchLifecyclePanel.js.map