# 2026-12-27 发布后同步与 starter 批次设计

## 意图与为什么

`motet-ui@0.8.0` 已按标准 changesets 流程发布：push 到 `main` 触发 Release workflow，`changesets/action` 开出 Version Packages PR #20（`349dbda`），合并为 `236a095` 后 `pnpm release` 发布；npm `latest` = 0.8.0，tag `motet-ui@0.8.0` 存在，5 条 changeset 已消费（4 minor + 1 patch 合并成一次 minor bump）。本地 `main` 已 ff-only 同步到 `236a095`。

但发布动作只更新 npm 包自己的 `packages/motet-ui/CHANGELOG.md`，不碰仓库根的发布说明：根 `CHANGELOG.md` 最新仍是 `0.7.0 — 2026-12-24`，`content/{en,zh}/changelog.mdx` 仍写"当前版本 0.7.0"。`apps/docs/tests/changelog.test.tsx` 实测 **4 failed / 4 passed**（最新 release 版本须等于 `package.json` 的 0.8.0、release 状态须是日期或 `unreleased`、双语页须含 `**0.8.0**`、渲染出的 heading 须是 `0.8.0 — <date>`）。也就是 **CI 现在是红的**，发布后同步是必须先做的收尾。

同一批把交接文档里"发布之后第一批"的 starter 批次做掉：[examples/starter/package.json](examples/starter/package.json) 还声明 `^0.7.0`，`ChatView.tsx` 只演示 `process` / `text` / `sources` 三件套。0.8.0 已发布，正好可以真实安装验证并把全部 7 种 part、`Conversation`、`ToolApproval` 与消息操作栏接进这个零设置示例。

## 目标

1. 补根 `CHANGELOG.md` 的 `## 0.8.0 — 2026-12-27` 段（`### Added` 等既有形状），把 en/zh changelog 页的版本号改成 `**0.8.0**`，`changelog.test.tsx` 与全量校验转绿。
2. `examples/starter` 升到 `^0.8.0`，按 CI 的方式真实安装并构建验证；README 的文案与新的演示一致；不引入 `file:` 别名、vite alias、lockfile、服务端、API key 或网络请求。
3. `ChatView.tsx` 用本地常量 + 一个 `setTimeout` 演示全部 7 种 part（`text`、`process`、`plan`、`artifact`、`interjection`、`file`、`sources`），用 `Conversation` 作 thread 容器、`ToolApproval` 经 `renderStepDetail` 展示 `waiting` 步骤、消息操作栏（regenerate / edit / feedback / branch）由宿主本地 state 驱动。
4. 同步 [docs/superpowers/HANDOFF.md](docs/superpowers/HANDOFF.md) 到发布后状态（0.8.0 已发布、changeset 已消费、starter 批次完成）；全量校验通过。

## 非目标

- 不再跑 `changeset version` / `changeset publish` / `pnpm release`，不动已发布的 0.8.0、tag 或 npm dist-tag；不新增 changeset（本批是 docs + starter，不是库发布内容）。
- 不把 starter 改成真实 AI SDK 示例（`../ai-sdk-chat/` 已承担这个角色）；不引入 `ai` 包、后端、`OPENAI_API_KEY`、fetch、websocket 或任何网络调用。
- 不做 GitHub 描述（403）、中英发布文案、Show HN / r/reactjs / X / 掘金 / V2EX / awesome / shadcn registry 目录曝光；不 push、不开 PR、不合并到远端分支（这些留本人）。
- 不改库源码、props、registry 生成器或生成物；不改 `REGISTRY_URL` 与 `check-export.mjs`；不动 `hero.png` / `demo.gif`。

## 反目标

- 把 `CHANGELOG.md` 的条目复制进 en/zh MDX 页（`changelog.test.tsx` 明确禁止重复 bullets）。
- `CHANGELOG.md` 的 heading 形状偏离 parser：`## <version> — <status>`、`### <section>`、单行 `- item`，只许反引号与链接行内标记。
- starter 引入 `file:` 依赖或 vite alias（会破坏 standalone / StackBlitz 承诺），或把 `pnpm-lock.yaml` / `package-lock.json` 提交进仓库。
- 让 starter 的 7 种 part 演示需要计时器之外的状态机、请求或模型；`Conversation` / `ToolApproval` / 消息操作栏都必须是宿主本地 state。
- 英文页改了中文页没改；中文页复制英文。

## 约束

- `apps/docs/lib/changelog.ts` 的 parser 与 `apps/docs/tests/changelog.test.tsx` 是 changelog 的契约：最新 release = `package.json` 版本、`status` 匹配 `unreleased` 或 ISO 日期、双语页含 `**<version>**` 与 `<Changelog />`、不重复条目、渲染时 `Added` 段落与 >3 个 list item、`li code` 含 `ApiKeyInput`（0.7.0 段已提供）。
- `examples/starter` 不在 `pnpm-workspace.yaml` 内；CI 用 `pnpm install --ignore-workspace --no-frozen-lockfile` + `pnpm build`，本地验证须照此做，并在提交前删掉生成的 `pnpm-lock.yaml`（README 明确"no lockfile"）。
- `pnpm lint`（`eslint .`）覆盖 `examples/starter/src`，react-hooks 规则生效；`pnpm typecheck` / `pnpm test` 覆盖 monorepo，但 starter 的类型/构建只能靠 `pnpm build`（`tsc --noEmit && vite build`）验证。
- 双语 heading id / props 表 / 计数（42 组件、65 registry 项、106 文档页）不变；本批不加 public API，因此不扩 `props-sources.test.tsx` 断言面。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`（含 `check-export.mjs`）、`pnpm --filter docs test`，外加 starter 的独立安装 + 构建；提交信息无 attribution 行。
- 执行方式沿用交接文档：`chore/post-release-starter` 提交 design/plan → 平台工具建 `.claude/worktrees/post-release-exec` 并快进 → `pnpm install --frozen-lockfile` + `pnpm --filter motet-ui build` → 逐任务 TDD + 独立 review → 整分支 review → 本地合并回 `main`。

## 方案

**A（用户按推荐选）发布后同步 + starter 升级合批**：先修 CI 红灯，再用已发布的 0.8.0 做真实安装验证与 7 种 part 演示。理由：两件事都依赖"0.8.0 已发布"这一事实，合批可共享一次全量校验与整分支 review。
**B 只补 changelog**：排除 —— starter 会继续声称 `^0.7.0` 并演示三件套，StackBlitz 装到旧版。
**C 把 starter 改成真实 AI SDK 示例**：排除 —— 破坏零设置/无 key/无网络承诺，且 `../ai-sdk-chat/` 已存在。

## 具体设计

- **changelog**：`CHANGELOG.md` 新增 `## 0.8.0 — 2026-12-27` + 一段导语 + `### Added`（可加 `### Changed`），条目从 5 条 changeset 与 `packages/motet-ui/CHANGELOG.md` 的 0.8.0 段归纳对外变化：`ChatMessage` 消息操作/编辑/反馈/分支/错误与重试、`Conversation`、`ToolApproval`、`ProcessStep.children` 与 `agent` / `read` / `edit` / `command` kind、`interjection` part、4 个 foundation 原语、`MotetProvider.labels`、3 个 console 可视化组件、`renderStepDetail` / `renderText` 等宿主槽位。只写包可见变化；P2-c 的 runtime recipes 与 P2-d 的 minor 清理是文档/内部批次，不冒充库特性。en/zh changelog 页只改 `**0.7.0**` → `**0.8.0**`，其余句子不动。
- **starter 契约测试**：新增 `apps/docs/tests/starter.test.ts`（沿用 `agent-entrypoints.test.ts` / `content-coverage.test.tsx` 读真实文件的惯例），断言 `package.json` 是 `^0.8.0` 且不含 `file:` 别名、`vite.config.ts` 无 alias、`ChatView.tsx` 含 7 种 part 与 `Conversation` / `ToolApproval` / `renderStepDetail` / 消息操作栏、且不含 `fetch(` / `motet-ui/ai-sdk`；它给 starter 的两个任务提供 TDD 红灯/绿灯，不引入 starter 自己的测试框架或依赖。
- **starter 安装与版本**：`package.json` 的 `motet-ui` 改 `^0.8.0`；`pnpm install --ignore-workspace --no-frozen-lockfile` 拉取真实 0.8.0，`pnpm build` 通过；删除生成的 `pnpm-lock.yaml`。README 的"process, text, sources"、`partsAt(tick)` 等表述随新演示更新，保留"无 lockfile / 无 API key / 无网络 / StackBlitz 一键"的承诺与 `pnpm install --ignore-workspace` 提示。
- **ChatView**：本地常量数据给出 7 种 part；`Conversation` 包住 user/assistant 消息；`renderStepDetail` 对一个 `status: 'waiting'` 步骤返回 `<ToolApproval>`，批准/拒绝写回本地 state 并在后续帧推进；`ChatMessage` 的 `onRegenerate` / `onEdit` / `feedback` / `onFeedback` / `branch` 由本地 state 驱动（含 `MessageBranch` 的 `‹ 1/2 ›` 展示）；脚本推进仍只有一个 `setTimeout`，`PromptComposer` 保留。不 import `ai` / `motet-ui/ai-sdk`，不 fetch。
- **HANDOFF 同步**：当前状态改成 0.8.0 已发布、`main`/`origin/main` 同步、5 条 changeset 已消费、npm latest 0.8.0；"待办"去掉发版项，保留 GitHub 描述、曝光与 push 相关说明更新；"下一批"改为无待执行代码批次（只剩对外发布与可选工程项），并把本批设计/计划列入已完成表。
- **changeset / registry**：都不动；`pnpm registry:build` 与 `pnpm --filter docs build` 仍按既有顺序跑，生成物项数 65 / 66 JSON 不变。

## 我的设计决定

1. changelog 条目以"包可见变化"为界，文档批次不写进发布说明；双语 MDX 页只改版本号。
2. starter 的真实安装验证照 CI 的 pnpm 方式，并删掉生成的 lockfile；不改用 npm 安装，也不提交 lockfile。
3. 7 种 part 与 `Conversation` / `ToolApproval` / 消息操作栏全部靠宿主本地 state 与一个脚本计时器，不加请求、key 或第二个计时器。
4. 本批不 push / 不开 PR / 不合并远端；发布后的对外动作仍归用户。

## 留给 builder 的决定

- `CHANGELOG.md` 0.8.0 段的具体措辞、条目分组与数量（满足 parser 与测试即可）。
- starter 演示数据的具体内容、7 种 part 的出现顺序、审批卡片与消息操作栏的交互细节。
- README 与 HANDOFF 的具体措辞；任务拆分粒度与测试/验证命令的组织。
