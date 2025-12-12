"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LIFECYCLE_STAGES = exports.FEATURE_BRANCH_REGEX = void 0;
exports.FEATURE_BRANCH_REGEX = /^feature\/(\d+)-([a-zA-Z0-9-]+)$/;
exports.LIFECYCLE_STAGES = [
    { key: 'prd', label: 'PRD 链接', required: true, type: 'link' },
    { key: 'design', label: '设计稿', required: false, type: 'link' },
    { key: 'meegle', label: 'Meegle ID', required: true, type: 'number' },
    { key: 'backendPlan', label: '后端技术方案', required: false, type: 'link' },
    { key: 'frontendPlan', label: '前端技术方案', required: false, type: 'link' },
    { key: 'development', label: '开发', required: true, type: 'status' },
    { key: 'integration', label: '前后端联调', required: false, type: 'radio' },
    { key: 'smoke', label: '冒烟测试', required: false, type: 'radio' },
    { key: 'preTest', label: '提测', required: true, type: 'status' },
    { key: 'test', label: '测试', required: true, type: 'status' },
    { key: 'acceptance', label: '验收', required: true, type: 'status' },
    { key: 'stageAcceptance', label: '预发布验收', required: true, type: 'status' },
    { key: 'testReport', label: '测试报告', required: true, type: 'link' },
    { key: 'launch', label: '上线', required: true, type: 'status' },
    { key: 'regression', label: '产线回归', required: true, type: 'final' }
];
//# sourceMappingURL=constants.js.map