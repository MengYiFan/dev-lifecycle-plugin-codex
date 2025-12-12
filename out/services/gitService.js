"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GitService = void 0;
const child_process_1 = require("child_process");
const constants_1 = require("../utils/constants");
function run(command, cwd) {
    return new Promise((resolve, reject) => {
        (0, child_process_1.exec)(command, { cwd }, (err, stdout, stderr) => {
            if (err) {
                reject(new Error(stderr || err.message));
            }
            else {
                resolve(stdout.trim());
            }
        });
    });
}
class GitService {
    constructor(workspaceFolder) {
        this.workspaceFolder = workspaceFolder;
    }
    get cwd() {
        return this.workspaceFolder?.uri.fsPath;
    }
    async getCurrentBranch() {
        const name = await run('git rev-parse --abbrev-ref HEAD', this.cwd);
        const match = constants_1.FEATURE_BRANCH_REGEX.exec(name);
        if (match) {
            return { name, isFeature: true, meegleId: match[1], brief: match[2] };
        }
        return { name, isFeature: false };
    }
    async hasUncommittedChanges() {
        const status = await run('git status --porcelain', this.cwd);
        return status.length > 0;
    }
    async pullBase(base) {
        await run(`git checkout ${base}`, this.cwd);
        await run(`git pull origin ${base}`, this.cwd);
    }
    async createFeatureBranch(branch) {
        await run(`git checkout -b ${branch}`, this.cwd);
    }
    async checkout(branch) {
        await run(`git checkout ${branch}`, this.cwd);
    }
    async commitAndPush(message) {
        await run('git add .', this.cwd);
        await run(`git commit -m "${message}"`, this.cwd);
        await run('git push', this.cwd);
    }
    async tagAndPush(tag, message) {
        await run(`git tag -a ${tag} -m "${message}"`, this.cwd);
        try {
            await run('git push --tags', this.cwd);
        }
        catch (err) {
            throw new Error('E004:' + err.message);
        }
    }
    slugifyFromPrd(prd) {
        try {
            const url = new URL(prd);
            const last = url.pathname.split('/').filter(Boolean).pop();
            if (last) {
                return last.toLowerCase().replace(/[^a-z0-9]+/gi, '-');
            }
        }
        catch (err) {
            // ignore, will fallback
        }
        const fallback = prd.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
        return fallback || undefined;
    }
}
exports.GitService = GitService;
//# sourceMappingURL=gitService.js.map