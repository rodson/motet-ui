# ai-sdk-chat 依赖本地 motet-ui Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 `examples/ai-sdk-chat` 的 `motet-ui` 用 `file:../../packages/motet-ui` 指向本地尚未发布的库构建产物，并保持独立安装与现有检查可用。

**Architecture:** 示例仍是 `pnpm-workspace.yaml` 之外的独立项目；pnpm 的 `file:` 目录依赖把 `packages/motet-ui`（含 `dist/`）连同其依赖装进示例自己的 store。库必须先构建出 `dist/`，文档同步说明这一点；CI 的构建顺序已满足，无需改动。

**Tech Stack:** pnpm 10.34.3、Node >=22.12.0、Vite 8、TypeScript 5.7+、React 19。

**Spec:** `docs/superpowers/specs/2026-12-15-ai-sdk-chat-local-motet-ui-design.md`

## Global Constraints

- `examples/*` 刻意不在根 `pnpm-workspace.yaml` 中，独立安装命令固定为 `pnpm install --ignore-workspace --no-frozen-lockfile`。
- 库 `exports` / `typesVersions` 全部指向 `./dist/*`，`dist/` 不入库；先 `pnpm --filter motet-ui build`。
- 示例自己的 `pnpm-lock.yaml` 与 `pnpm-workspace.yaml` 被 gitignore，不入库。
- `.github/workflows/ci.yml` 在示例检查之前已执行 `pnpm --filter motet-ui build`；不改 CI 与根 `pnpm-lock.yaml`。
- 不改 `examples/starter`、`AGENTS.md`、库源码；示例/贡献指南文档改动不需要 changeset。
- 用户未要求提交，不自动 `git commit`。

## Review Focus

1. 全新 clone 没有 `dist/` → 期望 README 明确要求先构建库，且 Task 1 的安装/检查步骤先跑 `pnpm --filter motet-ui build`（Task 1 Step 3、Task 2 Step 4）。
2. CI 环境 `CI=true` 下做示例独立安装 → 期望成功、`--no-frozen-lockfile` 仍生效（Task 1 Step 4 用 `CI=true` 跑）。
3. 本地目录下的 `motet-ui`、`motet-ui/ai-sdk`、`motet-ui/styles.css` 三个入口 → 期望 typecheck 与 Vite build 都能解析（Task 1 Step 5）。
4. React 出现两份（hook 报错）→ 期望示例自己的 `.pnpm` 里只有一份 `react@19.3.1`（Task 1 Step 4 断言）。
5. 发版清单仍把本示例列为需同步版本 → 期望只列 `examples/starter` 与 issue 模板（Task 2 Step 4 断言）。

---

### Task 1: 把依赖切到本地路径并验证

**Files:**
- Modify: `examples/ai-sdk-chat/package.json:18`
- Verify: `examples/ai-sdk-chat/src/App.tsx`、`examples/ai-sdk-chat/src/main.tsx`（只读，覆盖子路径入口）

**Interfaces:**
- Consumes: `packages/motet-ui/package.json` 的 `name: "motet-ui"`、`exports`（`.`、`./ai-sdk`、`./styles.css`）
- Produces: `examples/ai-sdk-chat/package.json` 中 `dependencies["motet-ui"] === "file:../../packages/motet-ui"`

- [ ] **Step 1: 记录当前状态（失败检查）**

Run: `cd examples/ai-sdk-chat && node -p "require('./package.json').dependencies['motet-ui']"`
Expected: `0.5.0`

- [ ] **Step 2: 改依赖声明**

把 `examples/ai-sdk-chat/package.json` 的 `"motet-ui": "0.5.0"` 改为 `"motet-ui": "file:../../packages/motet-ui"`，其余依赖与脚本不动。

Run: `cd examples/ai-sdk-chat && node -p "require('./package.json').dependencies['motet-ui']"`
Expected: `file:../../packages/motet-ui`

- [ ] **Step 3: 构建本地库（生成 dist）**

Run: `pnpm --filter motet-ui build`（仓库根目录）
Expected: 构建成功，`packages/motet-ui/dist/index.js`、`dist/ai-sdk.js`、`dist/styles.css` 存在。

- [ ] **Step 4: 复现 CI 的独立安装并检查解析结果**

Run: `cd examples/ai-sdk-chat && CI=true pnpm install --ignore-workspace --no-frozen-lockfile`
Expected: 安装成功，锁文件 `pnpm-lock.yaml` 的 importer 中 `motet-ui` 的 `specifier` 为 `file:../../packages/motet-ui`；`grep -n "motet-ui" pnpm-lock.yaml | head` 不再把 `0.5.0` 作为 importer 版本。

Run: `cd examples/ai-sdk-chat && node --input-type=module -e "console.log(import.meta.resolve('motet-ui/styles.css'))"`
Expected: 路径位于 `examples/ai-sdk-chat/node_modules/` 之下（不是仓库根或 `packages/motet-ui`）。

Run: `cd examples/ai-sdk-chat && find node_modules/.pnpm -maxdepth 1 -name 'react@19.3.1' | wc -l`
Expected: `1`

- [ ] **Step 5: 跑示例的 typecheck 与 build（无需 API key）**

Run: `cd examples/ai-sdk-chat && pnpm typecheck && pnpm build`
Expected: 两者均通过；覆盖 `src/App.tsx` 的 `motet-ui` 与 `motet-ui/ai-sdk`、`src/main.tsx` 的 `motet-ui/styles.css` 解析。

### Task 2: 同步 README 与发版清单

**Files:**
- Modify: `examples/ai-sdk-chat/README.md`（「Run it」代码块、版本说明段落）
- Modify: `CONTRIBUTING.md:55`

**Interfaces:**
- Consumes: Task 1 的 `file:../../packages/motet-ui` 与「先构建库、再独立安装」流程
- Produces: 文档中的运行步骤和发版清单与实际依赖形态一致

- [ ] **Step 1: 记录当前状态（失败检查）**

Run: `grep -n "motet-ui@0.5.0\|--filter motet-ui build" examples/ai-sdk-chat/README.md; grep -n "examples/ai-sdk-chat/package.json" CONTRIBUTING.md`
Expected: README 有 `motet-ui@0.5.0`、无构建库步骤；CONTRIBUTING 第 55 行提到本示例的 `package.json`。

- [ ] **Step 2: 改 README**

在「Run it」代码块前补一句：本地路径依赖要求先在仓库根 `pnpm --filter motet-ui build` 生成 `dist/`；代码块首行加 `pnpm --filter motet-ui build`（并注明在仓库根执行）。把含 `motet-ui@0.5.0` 的版本说明改成：`motet-ui` 由 `file:../../packages/motet-ui` 指向本地库，其余依赖仍固定到已互相校验的 AI SDK 7 版本；补一句改库后要重新 build + 重新 install 才生效。保留「独立项目、无 lockfile」及 `--ignore-workspace` / `--no-frozen-lockfile`、npm 替代用法的说明。

- [ ] **Step 3: 改发版清单**

把 `CONTRIBUTING.md` 第 55 行改为只要求更新 `SECURITY.md`、`examples/starter/package.json` 与 `.github/ISSUE_TEMPLATE/bug_report.yml` 的占位版本，不再提 `examples/ai-sdk-chat/package.json`。

- [ ] **Step 4: 验证文档一致性**

Run: `grep -n "pnpm --filter motet-ui build\|file:../../packages/motet-ui" examples/ai-sdk-chat/README.md; ! grep -q "motet-ui@0.5.0" examples/ai-sdk-chat/README.md; ! grep -q "examples/ai-sdk-chat/package.json" CONTRIBUTING.md`
Expected: README 命中构建命令与 `file:` 路径；后两条 `! grep` 均无输出、命令退出码 0。
