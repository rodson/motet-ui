# 发布后同步与 starter 批次 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 0.8.0 发布后的 changelog/双语版本同步好（修 CI 红灯），并把 `examples/starter` 升到 `^0.8.0`、真实安装验证、演示全部 7 种 part 与宿主侧能力。

**Architecture:** 先修根 `CHANGELOG.md` 与 en/zh changelog 页（已有 `changelog.test.tsx` 提供 RED/GREEN）；再用一个新的 starter 契约测试（读真实文件，沿用 `agent-entrypoints.test.ts` 惯例）驱动版本升级与 `ChatView` 重写；最后同步交接文档并跑全量校验。库源码、registry、public API 都不动。

**Tech Stack:** pnpm 10.34.3 / Node 22、Vitest（docs 套件）、Vite 8 + React 19 + TypeScript（standalone starter）、Fumadocs MDX、changesets（已完成发布，不再运行）。

**Spec:** `docs/superpowers/specs/2026-12-27-post-release-starter-design.md`（执行者两份都要读）。

## Global Constraints

- **0.8.0 已发布**：npm `latest` = 0.8.0，tag `motet-ui@0.8.0` 存在，5 条 changeset 已消费，`.changeset/` 只剩 `config.json`。不得再跑 `changeset version` / `changeset publish` / `pnpm release`，不改 tag / dist-tag / 包版本，不新增 changeset。
- `apps/docs/lib/changelog.ts` parser 与 `apps/docs/tests/changelog.test.tsx` 是契约：`## <version> — <status>`、`### <section>`、单行 `- item`；最新 release = `package.json` 版本；`status` 为 ISO 日期或 `unreleased`；en/zh changelog 页含 `**<version>**` 与 `<Changelog />`，且不得复制 `CHANGELOG.md` 的任何 bullet；渲染有 `Added` 段、>3 个 list item、`li code` 含 `ApiKeyInput`。
- `examples/starter` 不在 `pnpm-workspace.yaml` 内、无 tracked lockfile；验证照 CI：`pnpm install --ignore-workspace --no-frozen-lockfile` + `pnpm build`，之后删除生成的 `pnpm-lock.yaml`。禁止 `file:` 依赖、vite alias、服务端、API key、`ai` 包、`motet-ui/ai-sdk`、fetch / 网络调用；脚本推进仍只有一个 `setTimeout`。
- 双语：改 en 的 MDX 必须同步 zh（本批只有 changelog 页的版本号）；中文不复制英文；组件页 / props 表 / heading id 序列、计数（42 组件、65 registry 项 / 66 JSON、106 文档页）不变。
- `pnpm lint`（`eslint .`）覆盖 starter `src`，react-hooks 规则生效；starter 的类型/构建靠 `pnpm build`（`tsc --noEmit && vite build`）验证，monorepo 的 `pnpm typecheck` / `pnpm test` 不覆盖它。
- 不 push、不开 PR、不合并远端分支、不改 GitHub 描述、不发帖；不动 `hero.png` / `demo.gif`；不改 `REGISTRY_URL` / `check-export.mjs` / 样式管线契约；提交信息无 attribution 行；每任务一次提交。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`（含 `check-export.mjs`）、`pnpm --filter docs test`，外加 starter 的独立安装 + 构建。
- 起手：`chore/post-release-starter` 提交 spec/plan → `superpowers:using-git-worktrees` 建 `.claude/worktrees/post-release-exec` 并快进 → `pnpm install --frozen-lockfile` + `pnpm --filter motet-ui build` → 逐任务 TDD + 独立 review → 整分支 review → 本地合并回 `main`。

## Review Focus

1. **`CHANGELOG.md` 的最新版本与双语页**：`changelog.test.tsx` 的 4 个断言必须全绿，且 zh 页不得复制英文条目 → Task 1。
2. **starter 真的装到 0.8.0**：`^0.8.0` + CI 式 pnpm 安装 + `pnpm build`，安装后实际解析到的版本是 0.8.0，且不提交 lockfile → Task 2 的验证与契约断言。
3. **7 种 part 都出现**：契约测试逐项检查 `text` / `process` / `plan` / `artifact` / `interjection` / `file` / `sources` 与 `Conversation` / `ToolApproval` / 消息操作栏 → Task 3。
4. **零设置承诺不破**：无 `file:` 别名、无 vite alias、无 `fetch(` / `ai-sdk` / API key，无第二个计时器或网络层 → Task 2/3 的契约与 lint/build。
5. **发布状态不倒退**：不新增 changeset、不改 0.8.0 版本与 tag、不动 registry 生成物 → Task 5 的 git 状态与校验输出。

---

### Task 1: changelog 发布后同步

**Files:**
- Modify: `CHANGELOG.md`、`apps/docs/content/en/changelog.mdx`、`apps/docs/content/zh/changelog.mdx`
- Test: `apps/docs/tests/changelog.test.tsx`（已有，不改）

**Interfaces:**
- Consumes: `apps/docs/lib/changelog.ts` parser 形状；`packages/motet-ui/CHANGELOG.md` 的 0.8.0 段与 5 条已消费 changeset 的内容；`packages/motet-ui/package.json` 的 `0.8.0`。
- Produces: 根 `CHANGELOG.md` 新增 `## 0.8.0 — 2026-12-27`（导语 + `### Added`，条目为单行、行内仅反引号/链接），en/zh 页各把 `**0.7.0**` 改成 `**0.8.0**`。

- [ ] **Step 1: 确认失败测试**

Run: `pnpm --filter docs exec vitest run tests/changelog.test.tsx`
Expected: FAIL（4 failed / 4 passed）：最新 release 仍是 0.7.0、双语页写 0.7.0、heading 不匹配 0.8.0。这是发布后遗留的真实红灯，不需要新增断言。

- [ ] **Step 2: 写 0.8.0 段与双语版本号**

`CHANGELOG.md` 顶部（intro 之后、`0.7.0` 段之前）写导语与 `### Added`，归纳包可见变化：消息操作/编辑/反馈/分支/错误重试、`Conversation`、`ToolApproval`、`ProcessStep.children` 与 `agent`/`read`/`edit`/`command` kind、`interjection` part、4 个 foundation 原语、`MotetProvider.labels`、3 个 console 可视化组件、`renderStepDetail`/`renderText` 槽位。不把 P2-c 文档 recipe 或 P2-d 内部清理写成库特性；不复制任何 bullet 到 MDX 页。en/zh 页只改版本号。

- [ ] **Step 3: 跑测试确认通过**

Run: `pnpm --filter docs exec vitest run tests/changelog.test.tsx && pnpm --filter docs test`
Expected: PASS（changelog 8/8，全量 docs 套件绿）。

- [ ] **Step 4: 提交**

```bash
git add CHANGELOG.md apps/docs/content/en/changelog.mdx apps/docs/content/zh/changelog.mdx
git commit -m "docs: add the 0.8.0 release notes"
```

---

### Task 2: starter 契约测试、版本升级与真实安装验证

**Files:**
- Create/Test: `apps/docs/tests/starter.test.ts`
- Modify: `examples/starter/package.json`
- Verify only (no commit): `examples/starter/pnpm-lock.yaml`（生成后删除）、`examples/starter/node_modules/`、`examples/starter/dist/`

**Interfaces:**
- Consumes: `apps/docs/tests/agent-entrypoints.test.ts` 的读真实文件写法；CI 的 starter 安装方式。
- Produces: 契约测试断言 `examples/starter/package.json` 的 `motet-ui` 为 `^0.8.0`、无 `file:` 别名；`vite.config.ts` 无 alias；`README.md` 仍承诺 `npm install` / StackBlitz / 无 API key；`examples/starter/src` 不含 `fetch(` / `motet-ui/ai-sdk`。ChatView 的 7 种 part 断言由 Task 3 追加。

- [ ] **Step 1: 写失败契约测试** — `apps/docs/tests/starter.test.ts` 按上面的清单断言（源文件用 `readFileSync`，路径相对 `import.meta.dirname` 上溯到仓库根）。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/starter.test.ts`
Expected: FAIL — `^0.7.0` 不满足版本断言。

- [ ] **Step 3: 升版本并真实安装验证** — `package.json` 改 `^0.8.0`；在 `examples/starter` 运行 `pnpm install --ignore-workspace --no-frozen-lockfile` 与 `pnpm build`，并核对安装到的 `motet-ui` 版本是 0.8.0（如 `node -p "require('./node_modules/motet-ui/package.json').version"`）；删除生成的 `pnpm-lock.yaml`。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter docs exec vitest run tests/starter.test.ts && pnpm lint`
Expected: PASS；`pnpm lint` 通过。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/tests/starter.test.ts examples/starter/package.json
git commit -m "chore(starter): target the published 0.8.0"
```

---

### Task 3: ChatView 的 7 种 part 与宿主侧能力

**Files:**
- Modify: `examples/starter/src/ChatView.tsx`、`examples/starter/README.md`
- Test: `apps/docs/tests/starter.test.ts`（Task 2 已写）

**Interfaces:**
- Consumes: `motet-ui` 0.8.0 的 `ChatMessage`（7 种 part、`onRegenerate` / `onEdit` / `feedback` / `onFeedback` / `branch` / `renderStepDetail`）、`Conversation`、`ToolApproval`、`PromptComposer`、`ProcessStep` / `ChatMessagePart` / `MessageBranch` 类型；现有 `partsAt(tick)` 脚本与一个 `setTimeout`。
- Produces: 本地常量覆盖 7 种 part；`Conversation` 作 thread 容器；`renderStepDetail` 对 `waiting` 步骤返回 `<ToolApproval>`（批准/拒绝写回本地 state）；消息操作栏由本地 state 驱动；README 的"三件套"与 `partsAt(tick)` 表述随新演示更新。

- [ ] **Step 1: 追加失败断言并确认 RED** — 在 `apps/docs/tests/starter.test.ts` 追加：`ChatView.tsx` 含 7 种 part 标记（`type: 'text'` / `'process'` / `'plan'` / `'artifact'` / `'interjection'` / `'file'` / `'sources'`）、`Conversation`、`ToolApproval`、`renderStepDetail`、`onRegenerate`、`feedback`、`branch`。

Run: `pnpm --filter docs exec vitest run tests/starter.test.ts`
Expected: FAIL — ChatView 缺 plan/artifact/interjection/file、`Conversation`、`ToolApproval`、操作栏。

- [ ] **Step 2: 重写 ChatView** — 保留 `PromptComposer`、一个 `setTimeout` 的脚本推进与"无 API key / 无网络 / 无 `ai` 包"注释；7 种 part 全用本地常量；`Conversation` 包住消息；`waiting` 步骤经 `renderStepDetail` 返回 `ToolApproval`，`onApprove`/`onDeny` 只改本地 state；`onRegenerate` / `onEdit` / `feedback` / `branch` 由本地 state 驱动，`MessageBranch` 展示 `‹ 1/2 ›`；不 import `ai` / `motet-ui/ai-sdk`，不 fetch。README 同步"process, text, sources"→ 7 种 part、说明审批卡片与操作栏是宿主本地状态、保留 Standalone / StackBlitz / `pnpm install --ignore-workspace` 承诺。

- [ ] **Step 3: 跑测试与 starter 构建**

Run: `pnpm --filter docs exec vitest run tests/starter.test.ts && (cd examples/starter && pnpm build) && pnpm lint && pnpm typecheck`
Expected: PASS；starter `tsc --noEmit && vite build` 通过；lint / typecheck 通过。

- [ ] **Step 4: 提交**

```bash
git add examples/starter/src/ChatView.tsx examples/starter/README.md apps/docs/tests/starter.test.ts
git commit -m "feat(starter): show all seven parts on the published package"
```

---

### Task 4: 交接文档同步到发布后状态

**Files:**
- Modify: `docs/superpowers/HANDOFF.md`

**Interfaces:**
- Consumes: Task 1–3 的完成状态；0.8.0 已发布、5 条 changeset 已消费、npm latest 0.8.0、`main` 与 `origin/main` 同步。
- Produces: 当前状态、已完成批次表、待办与"下一批"都反映发布后事实；保留 GitHub 描述 / 曝光两项需本人操作的待办。

- [ ] **Step 1: 写失败断言** — 在 `apps/docs/tests/agent-entrypoints.test.ts` 之外不新增测试；改用一次 `rg` 记录当前 HANDOFF 里的过时串（`0.8.0 还没发布`、`5 条 changeset`、`发版本`、`下一批：0.8.0 发布`），作为 RED 证据写进报告。
- [ ] **Step 2: 更新 HANDOFF** — 状态写 0.8.0 已发布、tag 与 npm latest、changeset 已消费；已完成批次表加本批设计/计划；"待办"删除发版项并更新 push 描述（已 push 过、版本 PR #20 已合并），保留 GitHub 描述与曝光；"下一批"改成"无待执行代码批次，只剩对外发布与可选工程项"；starter 批次段落标记已完成。
- [ ] **Step 3: 跑检查**

Run: `pnpm --filter docs test && pnpm lint`
Expected: PASS；HANDOFF 不再声称 0.8.0 未发布或仍有 5 条未消费 changeset。

- [ ] **Step 4: 提交**

```bash
git add docs/superpowers/HANDOFF.md
git commit -m "docs: update handoff after the 0.8.0 release"
```

---

### Task 5: 全量校验与整分支 review 准备

**Files:** 无新增；只验证。

**Interfaces:**
- Consumes: Tasks 1–4 的全部改动。
- Produces: 六条校验命令 + starter 独立安装/构建的证据；`check-export` 仍 106 docs pages / 66 registry files；`git status` 干净、无新 lockfile / changeset。

- [ ] **Step 1: 跑全量校验**

Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm registry:build && pnpm --filter docs build && pnpm --filter docs test && (cd examples/starter && pnpm install --ignore-workspace --no-frozen-lockfile && pnpm build && rm -f pnpm-lock.yaml)`
Expected: 全绿；`check-export: out/ ok (pages en, zh; 106 docs pages; 66 registry file(s), 43 advertised; …)`。

- [ ] **Step 2: 复核 git 状态**

Run: `git status --short && git diff --stat 236a095..HEAD`
Expected: 只含本计划列出的文件与 spec/plan；无 `pnpm-lock.yaml` / `package-lock.json`、无新 changeset、无 attribution 行；`examples/starter/dist` 与 `node_modules` 保持 gitignore。

- [ ] **Step 3: 有偏差先修再提交，然后交整分支 review**

按 `superpowers:subagent-driven-development` 收尾流程做整分支 review 与一次 fix 波；之后由用户决定合并回 `main`。不 push、不发版本、不改 GitHub 描述、不发帖。
