# KL Dev Lifecycle VS Code Extension

English | [简体中文](README_CN.md)

## Overview
KL Dev Lifecycle is a VS Code extension that standardizes the KL研发分支生命周期. It detects feature branches, drives lifecycle states through a React webview, and automates commits, tagging, and branch creation with Git. The UI is styled with Tailwind CSS and Headless UI for consistent, reusable components.

## Core capabilities
- Detects `feature/{meegleId}-{brief}` branches and isolates lifecycle data per branch.
- On non-feature branches, provides a guided flow to start a new cycle and create a standard feature branch (with E001/E002 guardrails).
- Full lifecycle staging: PRD → 设计 → 方案 → 开发 → 提测/测试/验收 → 预发布 → 上线 → 回归 with gated transitions and required fields.
- Built-in commit, push, and tagging (test/stage) buttons with error code feedback.
- Lifecycle data persisted via VS Code `globalState`; switching branches swaps the lifecycle context.

## Architecture
- **Extension (TypeScript)**: registers the `KL: Open Lifecycle` command, renders the webview panel, persists lifecycle state, and orchestrates Git actions (commit/push/tag/branch creation) with error handling.
- **Webview (React + Vite + Tailwind + Headless UI)**: renders staged cards, radio/select controls, and action buttons; communicates with the extension via `postMessage` to request Git actions and lifecycle transitions.
- **Data & messaging**: lightweight message protocol for state fetch/update and Git operations; lifecycle state stored per feature branch key in `globalState`.

## Project structure
```
/ (extension root)
├─ package.json           # Extension manifest & scripts
├─ tsconfig.json          # Extension TypeScript config
├─ vite.config.ts         # Bundles extension (esbuild) setup
├─ src/
│  ├─ extension.ts        # Activation & webview registration
│  ├─ commands/           # Command handlers
│  ├─ services/           # Git + lifecycle persistence services
│  ├─ panels/             # Webview panel class
│  └─ utils/              # Constants and helpers
└─ webview-ui/
   ├─ package.json        # React/Vite/Tailwind dependencies
   ├─ src/                # React app (App.tsx, StageCard, hooks, types)
   ├─ index.html          # Webview entry
   └─ vite.config.ts      # Webview build config
```

## Prerequisites
- Node.js 18+ and npm
- VS Code 1.90+
- `vsce` for packaging (`npm install -g vsce`)
- Git with access to the target repository

## Install dependencies
```bash
# Extension dependencies
npm install
# Webview dependencies
npm --prefix webview-ui install
```

## Build
```bash
# Build extension code and webview assets
npm run build
```

## Develop & debug
1. Build the webview once before debugging:
   ```bash
   npm run build:webview
   ```
2. Press `F5` in VS Code to launch the Extension Development Host.
3. Run the command **KL: Open Lifecycle** to open the lifecycle panel.
4. Update webview UI iteratively with Vite:
   ```bash
   npm --prefix webview-ui run dev
   ```
   Re-run `npm run build:webview` to refresh the assets used by the extension.

## Packaging & publish
```bash
npm run package   # invokes vsce package
```
Upload the generated `.vsix` to the VS Code Marketplace, or install it locally via `code --install-extension <file>.vsix`.

## Usage quickstart
- Open the lifecycle panel via **KL: Open Lifecycle**.
- On a non-feature branch, follow the guided form to create `feature/{meegleId}-{brief}`; guards prevent uncommitted changes (E001) and unresolved PRD brief parsing (E002).
- On a feature branch, progress through stages, committing/pushing/tagging with built-in buttons; the panel enforces required fields and sequence ordering.
- Lifecycle state is remembered per branch; switching branches restores its corresponding flow.

## Troubleshooting
- **Dependency install fails**: ensure both root and `webview-ui` dependencies are installed. Offline environments may need an internal registry mirror.
- **Git actions blocked**: clear uncommitted changes before branch creation; verify remote permissions when tagging or pushing.
- **State issues (E005)**: use the reset entry in the panel if lifecycle data appears corrupted.

