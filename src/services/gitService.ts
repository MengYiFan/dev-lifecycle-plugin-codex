import * as vscode from 'vscode';
import { exec } from 'child_process';
import { FEATURE_BRANCH_REGEX } from '../utils/constants';

function run(command: string, cwd?: string): Promise<string> {
  return new Promise((resolve, reject) => {
    exec(command, { cwd }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error(stderr || err.message));
      } else {
        resolve(stdout.trim());
      }
    });
  });
}

export interface BranchInfo {
  name: string;
  isFeature: boolean;
  meegleId?: string;
  brief?: string;
}

export class GitService {
  constructor(private readonly workspaceFolder: vscode.WorkspaceFolder | undefined) {}

  private get cwd(): string | undefined {
    return this.workspaceFolder?.uri.fsPath;
  }

  async getCurrentBranch(): Promise<BranchInfo> {
    const name = await run('git rev-parse --abbrev-ref HEAD', this.cwd);
    const match = FEATURE_BRANCH_REGEX.exec(name);
    if (match) {
      return { name, isFeature: true, meegleId: match[1], brief: match[2] };
    }
    return { name, isFeature: false };
  }

  async hasUncommittedChanges(): Promise<boolean> {
    const status = await run('git status --porcelain', this.cwd);
    return status.length > 0;
  }

  async pullBase(base: string): Promise<void> {
    await run(`git checkout ${base}`, this.cwd);
    await run(`git pull origin ${base}`, this.cwd);
  }

  async createFeatureBranch(branch: string): Promise<void> {
    await run(`git checkout -b ${branch}`, this.cwd);
  }

  async checkout(branch: string): Promise<void> {
    await run(`git checkout ${branch}`, this.cwd);
  }

  async commitAndPush(message: string): Promise<void> {
    await run('git add .', this.cwd);
    await run(`git commit -m "${message}"`, this.cwd);
    await run('git push', this.cwd);
  }

  async tagAndPush(tag: string, message: string): Promise<void> {
    await run(`git tag -a ${tag} -m "${message}"`, this.cwd);
    try {
      await run('git push --tags', this.cwd);
    } catch (err) {
      throw new Error('E004:' + (err as Error).message);
    }
  }

  slugifyFromPrd(prd: string): string | undefined {
    try {
      const url = new URL(prd);
      const last = url.pathname.split('/').filter(Boolean).pop();
      if (last) {
        return last.toLowerCase().replace(/[^a-z0-9]+/gi, '-');
      }
    } catch (err) {
      // ignore, will fallback
    }
    const fallback = prd.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    return fallback || undefined;
  }
}
