# 2026-12-26 P1 转化路径与 deferred minor 批修设计

## 意图与为什么

目标是 GitHub 1000 star。上一轮（2026-12-25）已完成定位改版、四个 P0 展示能力、完整 agent 回合演示，并合并到 `main`（`b7c750a`）；README 的 `hero.png` / `demo.gif` 已按新演示重录，但**这 5 个图片/说明文件尚未提交**，0.8.0 尚未发布，线上 GitHub 描述仍因 403 未改。当前 1 star、0 fork。

现在的功能与定位已足够支撑一次发布，剩下的第一阶段工作是**把"点进来 → 试一下"的路径补齐**：README 首屏动图与 live demo 有两处可见瑕疵；README 承诺的 showcase 区不存在；`examples/starter` 仍演示旧的 "process, text, sources" 三件套，与新定位不一致；ledger 里 46 条 deferred minor 中有一批是真实的首屏/边界问题。

## 目标（第一阶段）

1. 提交上一轮遗留的 5 个资源/说明文件；第一阶段全部改动落在独立分支/工作区并通过全量校验。
2. `examples/starter` 的改版**延后到 0.8.0 发布之后的第一批**（用户决定）：本阶段不改 `examples/*`，因此 `examples/starter` 的构建验证也随之后移。原因：`Conversation`、`ToolApproval`、消息操作栏只在未发布的 0.8.0 里，而 starter 不在 pnpm workspace 内、声明 `motet-ui: ^0.7.0`，README 承诺 `npm install` 与 StackBlitz 一键运行；本阶段不发布版本。发布后用 `^0.8.0` 真实安装再做，设计见 §2。
3. 首页 live demo 不再出现"看起来可点却无效果"的审批按钮；done 帧不再留着 `Waiting` 步骤；改动后重录 `demo.gif` 并同步中英说明。
4. README 中英各有一个短小的 Showcase 区，不编造案例。
5. 46 条 deferred minor 中挑出一批真实缺陷修掉（清单见下），每项有覆盖测试；其余保留 deferred 并给出理由。
6. 为内部行为修复写一条 patch changeset（不新增 public prop 的修复不需要双语 props 文档）。

## 非目标

- 不加 runtime、状态管理器、网络层、AI SDK/LLM 依赖或 adapter 包到核心 entries；`ai` 保持 optional peer；`motet-ui/ai-sdk` 是唯一适配入口。`examples/starter` 保持纯脚本、无网络。
- 不做 P2 批次：新控制台/foundation 组件、`MotetProvider` 级 labels 框架、accent token、LangGraph/Mastra recipes、file diff / 终端输出 step、剩余 deferred minors。它们各自单独设计。
- 不改 GitHub 描述（403 手动步骤）、不发版本、不发帖、不 push；这些仍归用户。
- 不改 `REGISTRY_URL`，不手工编辑 `apps/docs/public/r/*.json`，不削弱 `check-export.mjs`，不重录 `hero.png`。
- 不改 `toMotetParts` 或 adapter 映射；不改单色定位。

## 反目标

- 为让审批按钮"可点"而在 library 里引入决定状态，或让 demo 变成需要点击才能继续（破坏 `advance()` 确定性）。
- 为修 minor 而改变默认 DOM 或默认英文文案，进而让 npm 与 registry 两条路线渲染不一致。
- 英文改了而中文没改；或新组件/新 prop 没有配套双语文档、测试、registry 与 changeset（本阶段不新增 public API，故不应发生）。
- 重录 GIF 时顺手改 `docs/assets/README.md` 之外的捕获流程，导致以后无法复现。

## 约束

- AGENTS.md 硬规则与组件 copy/样式规则全部沿用：单色 `--mt-*`、`.motet` 作用域、base 在 `utilities` 之下、状态样式在 `motet-states`、`'use client'`、SSR 无 `window`/`document`、键盘/ARIA、短描述性文案、不解析 raw HTML、不捆绑高亮器、唯一 `<img>` 是 `sources` 的 http(s) `favicon` 且 `referrerPolicy="no-referrer"`。
- 双语：每个 `content/en/` 页面、heading id、preview、链接在 `content/zh/` 有译文对应；组件页 en/zh props 一致。
- Public API 变更需要双语文档、测试、changeset；纯文档与内部改动不需要 changeset（本阶段的行为修复写一条 patch changeset 说明）。
- Registry 内容由 `pnpm registry:build` + sync 生成；计数目前是 35（16/9/10）、57 项。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`、`pnpm --filter docs test`。
- 提交信息不加任何 Co-Authored-By / Claude attribution 行。

## 方案

**A. 分阶段（用户已选）**：第一阶段 = P1 三项 + 一批 deferred minor + 资源提交与 GIF 重录；之后 P2 按批次单独设计。理由：P1 直接决定首屏转化，minor 批修不扩 public API，混进新组件会让 registry 与双语文档漂移。

**B. 一次性全做**：一份大计划覆盖 P1 + 全部 P2。被排除：review 面积与失败重跑成本过高，且 i18n/accent 会改变既有组件的默认 DOM 与文案断言。

**C. 先 P2 再 P1**：被排除：首屏瑕疵与 starter 不一致会一直留在发布入口。

## 第一阶段具体设计

以下是**我的设计决定**，不是用户已同意的细节。

### 1. 遗留文件与工作区

- 先开一个**新的**分支/隔离工作区（不复用 `feat-positioning-p0` 工作区），从当前 `main`（`b7c750a`）出发，把 `README.md`、`README.zh-CN.md`、`docs/assets/README.md`、`docs/assets/hero.png`、`docs/assets/demo.gif` 的现有改动与本文档一起提交，作为第一阶段基线；不要在 `main` 上直接提交。
- 只显式暂存上述路径和本阶段改动的文件；`main` 里未跟踪的 `.claude/` 是平台工作区目录（内嵌 git 仓库），绝不能 `git add -A` 或加入提交。旧工作区 `.superpowers/sdd/` 里的 deferred-minor ledger 留作只读参照，本阶段用新工作区自己的 SDD workspace 记录进度。
- 后续 P2 批次沿用同一工作区或各自新建，顺序不并行。

### 2. `examples/starter`（延后批次，发布 0.8.0 之后执行）

**本阶段不改 `examples/*`。** 下列设计留给发布后的第一批，届时把依赖升到 `^0.8.0` 并真实安装验证，不引入 `file:` 别名、vite alias 或 workspace 依赖（保住 standalone / StackBlitz 零配置承诺）。

- 改 `examples/starter/src/ChatView.tsx`：用 `Conversation` 包住消息列（`deps` 传 `[tick]`），`PromptComposer` 与现有定时器节奏保留；脚本回合按 `plan` → `process`（含嵌套 `agent` 步骤与 `waiting` 子步骤）→ `artifact` → `sources` → streamed `text` 推进，并在同一视图里补 `interjection` 与 `file`（无远端 URL 的文件 chip），让 7 种 part 都真实出现，不只靠组件页指向；仍然无服务端、无 API key、无网络请求。
- `renderStepDetail` 对 `waiting` 步骤返回 `<ToolApproval>`，宿主用本地 state 记录批准/拒绝并展示在卡片上；不发起请求、不引入 `ai` 包、不新增服务端。
- 演示 `ChatMessage` 的操作栏：`onRegenerate`（重播脚本）、`onEdit`（修改 user 问题并重播）、`feedback`/`onFeedback`、`error`/`onRetry` 的入口之一或全部，用本地 state 承载，保持"props 进、回调出"。
- 同步 `examples/starter/README.md` 与 `ConsoleView.tsx` 中任何与新演示矛盾的说明；若 `dist/index.html` 是已跟踪的构建产物，用 Vite 重新构建并一起提交，不要手改。
- `examples/ai-sdk-chat` 不动。

### 3. 首屏两处瑕疵（P1-4）

- `apps/docs/components/home/chat-demo.tsx`：给 `ToolApproval` 传 `onApprove`/`onDeny`，用本地 `decision` state 展示已批准/已拒绝，`status = decision ?? (turn.phase === 'approval' ? 'pending' : 'approved')`；Replay / idle 时清空。回调**只记录本地决定，不推进帧**，`advance()` 仍是唯一改变回合状态的入口。文案注明 "Scripted demo. Decisions are reported only; the turn continues."（zh 对应翻译），避免暗示点击真的改变了回合。
- `apps/docs/lib/demo.ts`（或 `demo-script.ts`）：answer / done 帧把 `waiting` 子步骤与 `in_progress` 计划步骤推进到完成状态，保持帧序列确定性与 `hold` 节奏；`home.test.tsx` 相应断言完成态。**审批卡片在结算帧保留**：`renderStepDetail` 改为按审批步骤的 id（而非仅 `status === 'waiting'`）识别，卡片状态由 `decision ?? (phase === 'approval' ? 'pending' : 'approved')` 给出；点击 Deny 的本地决定保留到 done，Replay / idle 时清空。这样既去掉 "Waiting" 标签，又不让 `home.test.tsx` 现有"done 帧展开后断言 approved 卡片"的覆盖失效。
- `home-copy.ts` 若需要新增说明文案，en/zh 成对。
- 改完用 `docs/assets/README.md` 的既有 CDP 流程重录 `demo.gif`（900×563、70 帧 / 8 fps / 循环），同步中英 README 的图片说明；`hero.png` 不重录。录制用**仓库外的临时脚本**（`/tmp` 下的 Playwright / CDP + ffmpeg），不向仓库提交脚本、不新增依赖、不改捕获流程；`docs/assets/README.md` 的 prose 流程仍是唯一可复现说明。

### 4. Showcase（P1-5）

- `README.md` / `README.zh-CN.md` 在 Contributing 附近加 `## Showcase`（中文 `## 用 Motet 做的东西`）与一句短说明：目前为空，欢迎开 issue 附链接；不编造案例、不加外链、不放图。原 "Built something with Motet? Open an issue with a link and we'll add it to a showcase." 一句并入其中，不要出现两处重复承诺。

### 5. Deferred minor 批修（P2 的第一批）

只修下列有真实行为影响、且不新增 public prop 的项：

- `chat-message.tsx`：`showEditor` 加 `!streaming` 门控；`error` 结束时清理 `editing`/`draft`；编辑草稿用气泡实际展示的拼接方式（多 text part 不再静默改写）。
- `chat-message.tsx`：把重复的 `role="group" aria-label="Message actions"` 编辑器 markup 与 `<MessageErrorRow>` 两处调用收敛成局部 helper / 常量，不改 DOM 输出。
- `tool-approval.tsx`：`Object.keys` 之前对 hostile Proxy 的 `ownKeys` 加有界处理（最多枚举到 `MAX_ENTRIES` 相关上界后停止）；修 `description &&` 吞掉合法 `0`、循环守卫在 `, `/key/`: ` 写入耗尽预算后仍读一次 getter 的边缘；`args` 的工作量与输出都保持有界。
- `conversation.tsx`：`data-slot` 不覆盖宿主传入值；把吸底按钮移出 `role="log"` live region（或给它稳定的容器，避免插入/移除被朗读）。
- `apps/docs/lib/demo.ts`：approval 帧不再靠 `approval.title` 真值门控、不再假设最后一步就是 `waiting` 子步骤，改为按 `status === 'waiting'` 查找。
- `apps/docs/components/home/chat-demo.tsx`：`script` 兜底与 `useSimulatedTurn` 默认脚本不一致的问题，改成从同一个来源取；`APPROVAL_LABELS_ZH` 并入 `home-copy.ts` 的成对文案。
- `apps/docs/components/previews/ai.tsx`：`ToolApprovalWaitingDemo` 的非 waiting 分支返回 `undefined`，真正走一次 `renderDetail` 回落。
- `apps/docs/tests/*`：把顺序断言改成严格递增、`getByText` 收进 `within(answer)`、补 `useStickyScroll` 的回滚/容器替换/`follow()` 非强制覆盖、`branch.count <= 1` 与键盘可达等缺失断言。
- 文档打磨：`skills/motet/SKILL.md` 的 AI SDK 长段落拆成独立段；`why-motet.mdx` zh 的 steering 译法；`llms.txt` 首段长句；en 祈使 / zh 陈述的 lede 语气对齐；`home-copy.ts` 的成对说明。
- 保留 deferred 的理由写在报告里：纯风格/报告措辞/预存 jsdom 噪声/需要新增 public prop 才能修的（如 `errorLabels` 的 Error 前缀、`branch.count<=1` 的 `‹ 1/1 ›` 展示）留给 P2-b。

每项都要有覆盖测试；整体一条 patch changeset（若某项最终构成 public API 变更，则按规则补双语文档与 minor changeset，并在报告中说明）。

### 6. 校验

- 全量命令链 + `pnpm --filter docs build` 的 `check-export.mjs`；双语 heading id、registry 项数（57）与组件数（35）断言不变；GIF 帧尺寸与帧数检查。`examples/starter` 的构建验证随延后批次一起做。
- 不做发布、push、发帖。

## reviewer 检查后确定的事项

- **用户决定**：starter 延后到 0.8.0 发布之后（本阶段不改 `examples/*`），依赖届时升到 `^0.8.0` 并真实安装验证。
- **我的决定**：结算帧保留审批卡片，按步骤 id 识别，Deny 决定保留到 done、Replay 清空。
- **我的决定**：延后批次的 starter 演示全部 7 种 part（`interjection` 与 `file` 也真实出现在 `ChatView.tsx`），不是 5 种加文档指向。
- **我的决定**：GIF 用仓库外临时脚本录制，不提交脚本、不加依赖、不改捕获流程。
- **我的决定**：新建分支/工作区，显式暂存，`.claude/` 绝不入库，旧 ledger 只读参照。

## 后续批次（各自单独 brainstorming / 设计 / 计划）

0. **P1-3 starter（0.8.0 发布后的第一批）**：按 §2 的设计改 `examples/starter`，依赖升 `^0.8.0` 并真实安装验证。这是本阶段唯一被用户明确延后的 P1 项。
1. **P2-a 新组件**：`Checkbox`、`DropdownMenu`、`Skeleton`、`Avatar`（foundation）与控制台的 request trace / playground 类组件；每个都要中英组件页、props、preview、测试、registry、计数与 changeset。
2. **P2-b i18n + accent**：`MotetProvider` 级 labels/locale 与可选 accent token（默认仍单色），涉及 35 个组件的默认文案与主题文档。
3. **P2-c recipes 与 step 类型**：LangGraph / Mastra 等宿主 runtime 的双语文档 recipe、file diff 与终端输出类型的 step 展示。
4. **P2-d 剩余 deferred minors**：风格、报告措辞、需要新 prop 才能修的项。

顺序理由：先把转化路径与真实缺陷清掉，再扩 public API；每批独立 review 控制漂移。

## 留给 builder 的决定

- 组件/变量名、局部 helper 的拆分方式、CSS 类与 DOM 层级（只要输出等价）。
- 具体测试用例与断言写法、提交拆分粒度。
- starter 演示中 7 种 part 的具体文案与帧节奏（保持无网络、确定性）。
- Showcase 区的确切措辞（短、描述性、中英成对）。
- 哪些 minor 最终进入本批（以"不新增 public prop"为界）。
