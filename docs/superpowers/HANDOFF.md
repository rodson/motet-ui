# 交接文档：Motet 后续批次（2026-12-26）

这份文档给"在另一台电脑上继续推进"的人和 agent 看。所有已完成的提交都在 `origin/main`，本文件也随 `main` 一起推送，所以 `git pull` 后这里是自包含的起点。

## 当前状态

- `main` / `origin/main`：`a3ee9fd`（P2-b 完成点），0 个未推送提交。
- 组件 39 个（20 foundation / 9 AI / 10 console）；registry 62 项（含 index 共 63 个 JSON）；组件页 39；静态文档页 98。
- 校验基线：`pnpm typecheck`、`pnpm lint`、`pnpm test`（库 717 / registry 45 / docs 789）、`pnpm registry:build`、`pnpm --filter docs build`（`check-export.mjs` OK）、`pnpm --filter docs test` 全绿。
- npm 仍是 `motet-ui@0.7.0`；**0.8.0 还没发布**；已累积 4 条未消费的 changeset：`p0-presentation-components`（minor）、`p1-internal-behavior-fixes`（patch）、`p2a-foundation-primitives`（minor）、`p2b-provider-labels`（minor）。
- GitHub 仍是 1 star / 0 fork；对外描述还停在最旧的文案（`gh repo edit` 被 403 挡住，见"待办"）。
- `hero.png`（2880×1800）与 `demo.gif`（900×563、70 帧 / 8 fps / 循环）都已按新定位重录，中英 README 的图片说明同步。

### 已完成批次（都在 `main`）

| 批次 | 内容 | 设计 | 计划 |
| --- | --- | --- | --- |
| 定位 + P0 | 中英 README / docs 首页改为 agent 回合定位、Why Motet 对比；`useStickyScroll.isStuck`、`ChatMessage` 操作栏/错误态、`Conversation`、`ToolApproval`；完整 agent 回合演示；registry 与 counts | `specs/2026-12-25-positioning-and-p0-design.md` | `plans/2026-12-25-positioning.md`、`2026-12-25-p0-components.md`、`2026-12-25-agent-demo.md` |
| P1 + minor 批修 | 首屏审批按钮结算态、GIF 重录、中英 Showcase 空区、编辑器状态与 `ToolApproval.args` 有界性等一批 minor | `specs/2026-12-26-p1-and-minor-batch-design.md` | `plans/2026-12-26-p1-and-minor-batch.md` |
| P2-a | `Checkbox`、`DropdownMenu`、`Skeleton`、`Avatar` 四个 foundation 原语（各带双语文档、preview、测试、registry 项） | `specs/2026-12-26-p2a-foundation-primitives-design.md` | `plans/2026-12-26-p2a-foundation-primitives.md` |
| P2-b | `MotetProvider.labels`（`MotetLabels` context，约 27 键，prop > provider > English default）；theming/provider 双语文档；新 `registry:lib` 项 | `specs/2026-12-26-p2b-provider-labels-design.md` | `plans/2026-12-26-p2b-provider-labels.md` |

历史计划文件里的复选框仍是 `- [ ]`，它们是执行记录而非待执行清单；每份计划顶部都有 "Status: completed" 说明。

## 在另一台电脑起手

```sh
git clone https://github.com/rodson/motet-ui.git   # 或 git pull
cd motet-ui
pnpm install --frozen-lockfile
pnpm --filter motet-ui build   # dist/ 被 gitignore，docs 测试解析 motet-ui/ai-sdk 前必须构建
pnpm typecheck && pnpm lint && pnpm test && pnpm registry:build && pnpm --filter docs build && pnpm --filter docs test
```

环境：Node 22、pnpm 10.34.3（`.mise.toml` 已钉）。项目规则在 `AGENTS.md` 并随仓库走。本机用的 superpowers 插件在 `~/.tclaude`，不随 git 走；没有插件也能照 `AGENTS.md` + 计划文件推进，只是少了 `superpowers:brainstorming` / `writing-plans` / `subagent-driven-development` 的流程约束。

## 不会随 git 走的东西

- `.superpowers/sdd/`（gitignore）：各批的 SDD ledger、任务报告、review packages、deferred-minor 清单、rulings。
- `/tmp/motet-p1-final-rollup.txt`、`/tmp/motet-p2a-final-rollup.txt`、`/tmp/motet-p2b-final-rollup.txt`：三批 deferred minor 的汇总，本机 `/tmp` 下。
- `.claude/worktrees/` 下 5 个历史工作区、`node_modules`、`/tmp/motet-capture`（截图/录屏用的仓库外脚本）。
- 原会话上下文：每批"独立 brainstorming → 设计确认 → 计划 → subagent-driven 执行（每任务独立 review）→ 整分支 review → 本地合并回 main"的工作方式，以及 `EnterWorktree` 从 `origin/main` 建工作区后需 `git merge --ff-only <本地基线>` 快进（因为本地 main 曾长期领先远端）。

若要复现同样的执行方式：新批次先开 `chore/<batch>` 提交 design/plan，再用平台工具建 `.claude/worktrees/<batch>-exec`，快进到基线，`pnpm install --frozen-lockfile` + `pnpm --filter motet-ui build`，然后按计划逐任务 TDD + 独立 review，最后整分支 review 并本地合并回 `main`。

## 下一批：P2-c（尚未开始，方案未定）

核对过：`ProcessStepKind` 已有 11 种（含 `command`、`edit`、`tool`）；`renderStepDetail` 是现成的宿主槽位；`content/{en,zh}/ai-sdk.mdx` 已有 `[#tools]` / `[#approval]` / `[#process]` 等成对小节。硬规则不允许新增 adapter 包，所以其他 runtime 只能写文档 recipe。

三种走法：

- **A（推荐）纯文档 recipe 批**：新增 en/zh 成对的 runtime 指南（LangGraph、Mastra、OpenAI Agents SDK 或自定义 mapper），以及 `renderStepDetail` 的"文件 diff / 终端输出"展示 recipe（宿主代码，不进库）；同步 `llms.txt` / `SKILL.md` / `AGENTS.md` 入口描述、meta.json、preview 与测试。符合"只写文档、不加 adapter 包"，扩大受众且不扩 public API。
- **B 加内置 step 类型**：给 `ProcessStepKind` 加 `diff` / `terminal` 并内置渲染。已排除：public API 变更要动库源码、双语 props、测试、registry 与 changeset，且与 `highlight` / `renderStepDetail` 槽位思路重复。
- **C 只写 runtime recipe**：已排除：file diff / 终端输出是 coding agent 场景最直观的说服力来源。

后续顺序建议：P2-c → P2-d（剩余 deferred minor）→ P2-a2（控制台 `RequestLog`/`TraceTimeline`/`Playground`，涉及图表，需先走 dataviz skill）→ 0.8.0 发布之后的 starter 批次。

### starter 批次（发布 0.8.0 之后第一批）

`examples/starter` 不在 pnpm workspace 内，声明 `motet-ui: ^0.7.0`，README 承诺 `npm install` 与 StackBlitz 一键运行；`ChatView.tsx` 还演示旧的 "process, text, sources" 三件套。发布后升到 `^0.8.0` 并真实安装验证，用 `Conversation` / `ToolApproval` / 消息操作栏演示全部 7 种 part，保持无服务端、无 API key、无网络。设计时明确决定**不**用 `file:` 别名或 vite alias（会破坏 standalone 承诺）。见 `specs/2026-12-26-p1-and-minor-batch-design.md` §2。

## 待办（需要本人在有权限的环境操作）

1. GitHub 描述：`gh repo edit` 曾返回 `HTTP 403: Resource not accessible by personal access token`。用有 repo 元数据写权限的凭据执行：
   `gh repo edit rodson/motet-ui --description "React components for AI chat surfaces and developer consoles. One dependency, scoped CSS, no chat runtime; an optional AI SDK adapter entry."`
   该文案与 `packages/motet-ui/package.json` 的 `description` 一致；改完用 `gh repo view rodson/motet-ui --json description` 复核。没有任何代码/测试/构建依赖它。
2. 发版本：`changeset version` → `pnpm build && changeset publish`（或仓库的 `pnpm release`）。4 条 changeset 会在同一次发布里消费；`p0` 里"35 components"的过时计数已删除，`p2a` 写 39，`p2b` 不宣称新增组件或 accent 令牌。
3. 曝光：Show HN、r/reactjs、X、掘金/V2EX、awesome 列表、shadcn registry 目录；中英发布文案与"和 AI Elements / assistant-ui 怎么选"的说明尚未起草。发帖是对外发布，需本人操作。

## 硬规则与约束（详细以 `AGENTS.md` 为准）

- 核心 entries（`index`、`foundation`、`ai`、`console`）不得加 runtime、状态管理器、网络层、AI SDK/LLM 依赖或 adapter 包；`ai` 保持 optional peer；`motet-ui/ai-sdk` 是唯一适配入口；组件只渲染 props。
- 单色 `--mt-*` 令牌；`.motet` 作用域，base 在 Tailwind `utilities` 之下，状态样式在 `motet-states`；每个模块 `'use client'`，SSR 不碰 `window`/`document`；键盘/ARIA；短描述性文案；不解析 raw HTML、不捆绑高亮器；唯一 `<img>` 是 `sources` part 的 http(s) `favicon` 且 `referrerPolicy="no-referrer"`。
- 双语：每个 `content/en/` 页面、标题、heading id (`[#id]`)、preview、链接在 `content/zh/` 有译文对应，不能复制英文；组件页 en/zh props 一致（`props-sources.test.tsx` 强制）。
- Public API 变更需要中英文档、测试、changeset；registry 内容由 `pnpm registry:build` + sync 生成，禁止手改 `apps/docs/public/r/*.json`（该目录 gitignored）；`REGISTRY_URL` 与 `check-export.mjs` 已有检查不得改/削弱。
- 两条安装路线主题机制互斥：`data-mt-theme` / `MotetProvider.theme` 只对 npm 包有效，registry 拷贝跟随 app 的 `.dark`；`MotetProvider.labels` 两条路线都可用。
- 提交信息不加 Co-Authored-By / Claude attribution 行。

## deferred minor 概况（供 P2-d 参考）

三批累积约 70 条 deferred minor，逐条理由在各批 SDD ledger 与最终整分支 review 报告里（本机 `.superpowers/sdd/`，不随 git 走）。其中值得成批修的：嵌套 `MotetProvider` 无 `labels` 时回落到英文默认（文档需补一句）、8 处重复的 `labelText` 局部 helper、`Skeleton` 大 `lines` 值未 clamp、`DropdownMenu` 的 `focusMenu` 依赖 `active` 造成重复滚动、preview 的 Reload 按钮在 loading 期间仍可点、若干测试断言与类名/注释的措辞耦合。所有项的共同特征：不影响默认 DOM、不需要新增 public prop（需要新 prop 的如 `errorLabels.error` 前缀、`branch.count<=1` 的 `‹ 1/1 ›` 展示留给 P2-b 之后）。P2-d 开始前建议先在本机把 `/tmp/motet-*-rollup.txt` 复制到新机器的仓库外目录，或从 git 历史 + 任务报告重建清单。
