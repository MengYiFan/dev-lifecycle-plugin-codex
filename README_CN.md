# KL Dev Lifecycle VS Code 扩展

[English](README.md) | 简体中文

## 概览
KL Dev Lifecycle 是一款用于规范 KL 研发分支生命周期的 VS Code 扩展。它自动识别特性分支，通过 React Webview 展示阶段化流程，并结合 Git 自动完成提交、打 tag 与分支创建。UI 使用 Tailwind CSS 与 Headless UI，保证风格一致与组件复用。

## 核心特性
- 识别 `feature/{meegleId}-{brief}` 分支，并为每个分支维护独立生命周期数据。
- 非特性分支提供引导式新建流程，一键创建规范 feature 分支（含 E001/E002 防护）。
- 完整的生命周期分段：PRD → 设计 → 方案 → 开发 → 提测/测试/验收 → 预发布 → 上线 → 回归，支持顺序校验与必填校验。
- 内置提交、推送与 test/stage 打 tag 按钮，并返回错误码提示。
- 生命周期数据持久化到 VS Code `globalState`，切换分支自动切换对应视图。

## 架构
- **扩展端（TypeScript）**：注册 `KL: Open Lifecycle` 命令，创建 Webview 面板，持久化生命周期数据，并调度 Git 行为（提交/推送/打 tag/创建分支），统一错误处理。
- **Webview 端（React + Vite + Tailwind + Headless UI）**：渲染阶段卡片、单选/下拉控件和操作按钮，通过 `postMessage` 与扩展通信以触发 Git 操作与状态流转。
- **数据与消息**：轻量消息协议用于状态获取/更新和 Git 操作，生命周期数据按 feature 分支键存储在 `globalState`。

## 目录结构
```
/ (extension root)
├─ package.json           # 扩展清单与脚本
├─ tsconfig.json          # 扩展 TypeScript 配置
├─ vite.config.ts         # esbuild 打包配置
├─ src/
│  ├─ extension.ts        # 激活入口与 Webview 注册
│  ├─ commands/           # 命令处理
│  ├─ services/           # Git 与生命周期存储服务
│  ├─ panels/             # Webview 面板类
│  └─ utils/              # 常量与工具
└─ webview-ui/
   ├─ package.json        # React/Vite/Tailwind 依赖
   ├─ src/                # React 应用（App.tsx、StageCard、hooks、types）
   ├─ index.html          # Webview 入口
   └─ vite.config.ts      # Webview 构建配置
```

## 前置要求
- Node.js 18+ 与 npm
- VS Code 1.90+
- `vsce`（发布用，可通过 `npm install -g vsce` 安装）
- Git（具备目标仓库访问权限）

## 安装依赖
```bash
# 扩展依赖
npm install
# Webview 依赖
npm --prefix webview-ui install
```

## 构建
```bash
# 同时构建扩展与 Webview 产物
npm run build
```

## 开发与调试
1. 调试前先构建一次 Webview 资源：
   ```bash
   npm run build:webview
   ```
2. 在 VS Code 中按 `F5` 启动 Extension Development Host。
3. 执行命令 **KL: Open Lifecycle** 打开生命周期面板。
4. 使用 Vite 迭代 Webview UI：
   ```bash
   npm --prefix webview-ui run dev
   ```
   更新后重新运行 `npm run build:webview`，以刷新扩展使用的静态资源。

## 打包与发布
```bash
npm run package   # 调用 vsce package
```
生成的 `.vsix` 可上传至 VS Code Marketplace，或通过 `code --install-extension <file>.vsix` 本地安装。

## 使用速览
- 通过 **KL: Open Lifecycle** 打开生命周期面板。
- 非 feature 分支按照表单引导创建 `feature/{meegleId}-{brief}`；E001 阻止未提交代码，E002 提示 PRD brief 解析异常。
- feature 分支按顺序推进各阶段，按钮内置提交/推送/打 tag；面板会校验必填项与阶段顺序。
- 生命周期数据随分支存储，切换分支即切换对应状态。

## 常见问题
- **依赖安装失败**：请确保根目录与 `webview-ui` 目录都已安装依赖；离线环境可使用内部镜像源。
- **Git 操作被阻断**：创建分支前清理未提交改动；打 tag 或推送时确认远端权限。
- **状态异常（E005）**：如数据损坏，可在面板中使用重置入口恢复。

