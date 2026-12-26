# 交接文档：Motet 后续批次（2026-12-26）

这份文档给"在另一台电脑上继续推进"的人和 agent 看。本文件随 `main` 一起推送，所以 `git pull` 后这里是自包含的起点；写这份更新时本地 `main` 还领先 `origin/main`，P2-c / P2-d 的提交尚未 push（见"待办"）。

## 当前状态

- `main`：`b0435d1`（P2-d 完成点）；`origin/main`：`5e1828b`。本文件更新前 18 个未推送提交，把这次交接文档更新提交后为 19 个。
- 组件 39 个（20 foundation / 9 AI / 10 console）；registry 62 项（含 index 共 63 个 JSON）；组件页 39；静态文档页 100。
- 校验基线：`pnpm typecheck`、`pnpm lint`、`pnpm test`（库 723 / registry 45 / docs 819）、`pnpm registry:build`、`pnpm --filter docs build`（`check-export.mjs` OK：100 docs pages / 63 registry files）、`pnpm --filter docs test` 全绿；合并回 `main` 后又整串重跑过一次。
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
| P2-c | 纯文档 recipe 批：中英 `agent-runtimes` 指南（映射契约、宿主 mapper、LangGraph.js / Mastra / OpenAI Agents SDK TS 三节、文件 diff / 终端输出 `renderStepDetail` recipe）、双语 live preview、侧栏与三个 agent 入口、六处站内交叉链接、对应测试；不扩 public API、不加 adapter 包或 changeset | `specs/2026-12-26-p2c-runtime-recipes-design.md`（含 2026-12-25 上游 API 已核对事实集） | `plans/2026-12-26-p2c-runtime-recipes.md` |
| P2-d | 从 git 历史 + 当前代码重建 deferred minor 清单后清一批：8 处 `labelText` 收敛为内部 helper、`Skeleton.lines` 上界 20、`DropdownMenu` / `ModelSelector` 重复滚动修复、嵌套 `MotetProvider` 回落文档化并钉住、preview Reload 禁用与重复数据去除、测试断言解耦与安装命令 guard 强化；不改默认 DOM、不加 public prop / changeset | `specs/2026-12-26-p2d-deferred-minors-design.md`（含"已核实清单"） | `plans/2026-12-26-p2d-deferred-minors.md` |

P2-c 全过程：7 个任务各一次 TDD + 独立 review（`03137cf` 之前的 8 个提交）；整分支 review 报 1 个 Important（可照抄 mapper 与"每轮一个 `text` 分段"契约矛盾）+ 8 个 Minor，一个 fix 波 `03137cf` 全部处理，scoped re-review 无遗留。P2-d 同样 7 个任务 + 独立 review，整分支 review **Ready to merge: Yes**，7 条 Minor 由 `b0435d1` 一轮 fix 波 + scoped re-review 收尾。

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

- `.superpowers/sdd/`（gitignore）：各批的 SDD ledger、任务报告、review packages、rulings。P2-c / P2-d 的 workspace 都已按流程删除，账本备份在仓库外的 `/tmp/p2c-sdd-progress.md` 与 `/tmp/p2d-sdd-progress.md`；主仓 `.superpowers/sdd/` 只剩两个 2026-12-15 的旧目录。
- `/tmp/motet-p1-final-rollup.txt`、`/tmp/motet-p2a-final-rollup.txt`、`/tmp/motet-p2b-final-rollup.txt`：三批 deferred minor 的汇总，曾在上上版交接文档的本机 `/tmp` 下；**当前机器上已不存在**，P2-d 已用 git 历史 + 当前代码重建了可核实的那部分。
- `.claude/worktrees/p2c-exec` 与 `.claude/worktrees/p2d-exec`（分支 `worktree-p2c-exec` / `worktree-p2d-exec`，合并回 main 后按平台归属保留）、`node_modules`、`/tmp/motet-capture`（截图/录屏用的仓库外脚本）。
- 原会话上下文：每批"独立 brainstorming → 设计确认 → 计划 → subagent-driven 执行（每任务独立 review）→ 整分支 review → 本地合并回 main"的工作方式，以及 `EnterWorktree` 从 `origin/main` 建工作区后需 `git merge --ff-only <本地基线>` 快进（本地 main 曾长期领先远端；P2-c 起手时两者相同，仍快进到 `chore/p2c-runtime-recipes` 的 `5967bbf`）。

若要复现同样的执行方式：新批次先开 `chore/<batch>` 提交 design/plan，再用平台工具建 `.claude/worktrees/<batch>-exec`，快进到基线，`pnpm install --frozen-lockfile` + `pnpm --filter motet-ui build`，然后按计划逐任务 TDD + 独立 review，最后整分支 review 并本地合并回 `main`。

## P2-c 已采用方案（记录，不是待办）

选的是 **A 纯文档 recipe 批**。一份中英成对顶层指南收"通用映射契约 + 宿主 mapper + 三个具名 runtime 小节 + 文件 diff / 终端输出 recipe + 边界"，导航只加一项；preview 与指南里的宿主代码都不进库。排除 **B**（给 `ProcessStepKind` 加 `diff` / `terminal` 并内置渲染：public API 变更且与 `highlight` / `renderStepDetail` 槽位重复）和 **C**（只写 runtime recipe：丢掉 coding-agent 场景的说服力）。

设计前核对过：`ProcessStepKind` 已有 11 种（含 `command`、`edit`、`tool`）；`renderStepDetail` 是现成宿主槽位；`content/{en,zh}/ai-sdk.mdx` 已有 `[#tools]` / `[#approval]` / `[#process]` 等成对小节；硬规则不允许新增 adapter 包。2026-12-25 查上游官方文档后记入设计"已核对事实集"的三条要紧结论：LangGraph 的 `streamEvents` 已弃用（走 `stream()` 的 `streamMode`）、Mastra 当前文档没有 `streamVNext()`、`@openai/agents` 的 `run` 是 `run(agent, input, options?)`（P2-c 的 Task 3 review 抓出两参数简写并修成 `run(agent, input, { stream: true })`）。三个章节一律 TS/JS，不写 Python 入口，不写第三方 SDK 安装命令，指南不承诺 Motet 提供这些 SDK 的适配入口。

## P2-d 已完成（记录，不是待办）

清单不可复现的部分按"当前代码能核实"重建（`specs/2026-12-26-p2d-deferred-minors-design.md` 的"已核实清单"），只修不改默认 DOM、不加 public prop 的项；嵌套 `MotetProvider` 只文档化并用测试钉住英文回落，未改合并语义。最终 review 的一处显式例外已登记在 P2-d 账本：docs 测试里的纯布局类名契约（`p-*` / `overflow-*` / `max-w-sm` / `sr-only` / 阈值色类）按设计放弃，因为 jsdom 没有等价行为断言，改由更强的行为 / a11y 断言覆盖；库侧阈值配色契约仍在。`errorLabels.error` 前缀与 `branch.count<=1` 展示仍属需要新 prop 的越界项。

## 下一批：P2-a2（控制台可视化组件）

目标组件：`RequestLog`、`TraceTimeline`、`Playground` 三个 console 组件，各带中英文档、preview、测试、registry 项。**涉及图表，动手前必须先走 dataviz skill**（调色、mark 规格、交互规则），再按既有流程 brainstorming → 设计确认 → 计划 → subagent-driven 执行 → 整分支 review → 本地合并。

硬规则不变：presentation-only、组件只渲染 props、核心 entries 不加 runtime / 状态管理器 / 网络层 / AI SDK 依赖；单色 `--mt-*`、不捆绑图表库或高亮器、`'use client'`。这会让组件数与 registry 项数变化（当前 39 / 20-9-10、62 项），设计时需按生成器实际输出同步 `AGENTS.md` / `skills/motet/SKILL.md` / `llms.txt` / `index.mdx` / `content-coverage.test.tsx` 等所有计数位置，并补一条用户可见的 minor/major changeset。

后续顺序建议：P2-a2 → 0.8.0 发布之后的 starter 批次。

### starter 批次（发布 0.8.0 之后第一批）

`examples/starter` 不在 pnpm workspace 内，声明 `motet-ui: ^0.7.0`，README 承诺 `npm install` 与 StackBlitz 一键运行；`ChatView.tsx` 还演示旧的 "process, text, sources" 三件套。发布后升到 `^0.8.0` 并真实安装验证，用 `Conversation` / `ToolApproval` / 消息操作栏演示全部 7 种 part，保持无服务端、无 API key、无网络。设计时明确决定**不**用 `file:` 别名或 vite alias（会破坏 standalone 承诺）。见 `specs/2026-12-26-p1-and-minor-batch-design.md` §2。

## 待办（需要本人在有权限的环境操作）

0. 先 push：`git push origin main`。`origin/main` 还停在 `5e1828b`，本地 `main` 领先（含本次交接文档更新共 19 个提交）；最近一次 `git pull` 曾因 TLS 协议版本错误失败，远端凭据/网络需本人在可用环境处理。下面的发版与曝光都以远端已同步为前提。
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

## deferred minor 概况（历史记录）

前三批累积约 70 条 deferred minor，逐条理由原在各批 SDD ledger 与最终整分支 review 报告里（本机 `.superpowers/sdd/`，不随 git 走；**当前机器已不存在**）。其中值得成批修的：嵌套 `MotetProvider` 无 `labels` 时回落到英文默认（文档需补一句）、8 处重复的 `labelText` 局部 helper、`Skeleton` 大 `lines` 值未 clamp、`DropdownMenu` 的 `focusMenu` 依赖 `active` 造成重复滚动、preview 的 Reload 按钮在 loading 期间仍可点、若干测试断言与类名/注释的措辞耦合。P2-d 开始前先从 git 历史 + 任务报告重建了可核实的清单，并把上面这些成批项全部修掉（`b7fec41`..`b0435d1`）；若还能访问原机器，`/tmp/motet-*-rollup.txt` 可用来补齐历史逐条理由。P2-c / P2-d 的账本备份 `/tmp/p2c-sdd-progress.md`、`/tmp/p2d-sdd-progress.md` 只覆盖各自批次；P2-d 残留的 minor 都是注释措辞、测试写法与已登记的纯布局契约例外，不阻塞后续批次。
