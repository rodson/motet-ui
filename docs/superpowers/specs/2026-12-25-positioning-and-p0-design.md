# 2026-12-25 定位与 P0 功能优化设计

## 意图与为什么

目标是让仓库具备在 GitHub 上获得 1000 star 的条件。当前状态（2026-12-25）：仓库创建于 2026-12-08，1 star、0 fork，npm 近一个月 1453 次下载，已发到 `motet-ui@0.7.0`，组件与文档工程质量高（作用域 CSS、两条安装路线同 DOM、中英双语、registry 自动生成、SSR/键盘/ARIA 约束）。

上一轮评估的结论：star 增长的瓶颈不是工程质量，而是**最有辨识度的能力没有展示，以及用户评估 chat 套件时第一眼要找的能力缺失**。

- 定位切入点偏窄："chat + console 同一种声音"主要打动模型 API 平台；真正会点 star 的独立开发者在做 chatbot/agent 前端。
- 真正的差异化是 agent 回合的完整呈现：7 种 part（`text`、`process`、`plan`、`artifact`、`interjection`、`file`、`sources`）、嵌套 `agent` 步骤、`waiting` 状态、steering 插话。README、docs 首页、hero 演示还停留在"文本 + 一个过程块"。
- 评估期第一眼会找但缺失：消息操作栏（重新生成/编辑/反馈/分支）、对话容器（吸底、回到底部）、工具审批 UI、消息错误态。

因此本次优化做两件事：**把定位改成"agent 回合的完整呈现"并同步所有对外入口**，以及**补齐 P0 展示能力**。功能决定转化率，发布渠道（Show HN、社区发帖）由用户本人操作，不在本设计范围内。

## 目标

1. 首次接触 README / docs 首页的人，能在几秒内看到一次完整的 agent 回合（计划、子 agent、等待审批、产物、回答）是这个库的核心对象。
2. 中英两处 README、Why Motet、docs 首页、AGENTS.md、skills/motet/SKILL.md、apps/docs/public/llms.txt 的组件数、part 种类、入口描述与代码一致。
3. Why Motet 有与同类方案的对比，说明什么时候该用 Motet、什么时候该用别的。
4. `ChatMessage` 提供重新生成、编辑、反馈、分支、错误态的展示与回调；新增对话容器与工具审批两个展示组件；全部纯展示 + 回调。
5. 文档首页 live demo 播放一次完整 agent 回合，中英一致、确定性可测。
6. 所有 public API 变更有中英文档、测试、changeset；registry 与 agent 入口同步重建。

## 非目标

- 不加 chat runtime、状态管理器、网络层、AI SDK/LLM 核心依赖、第二个 adapter 包；不新增 CLI 或安装命令。
- 不做 `toMotetParts` 的映射改动（工具审批通过文档里的 `renderStepDetail` recipe 连接，不改 adapter）。
- 不做 P1/P2：AI 控制台特有组件（trace、playground）、foundation 补齐、统一 `labels` i18n 框架、accent 色 token、其他 runtime recipes。
- 不重录 `docs/assets/hero.png` 与 `docs/assets/demo.gif`。仓库没有截图脚本依赖（浏览器缓存和 ffmpeg 存在，但 Playwright 包未安装），资产重录单独一轮；本次 README 仍引用现有文件，文案和演示不一致由 README 正文修正说明。
- 不改 `REGISTRY_URL`，不手工编辑 `apps/docs/public/r/*.json`，不削弱 `check-export.mjs` 的已有检查。
- 不对外发布、不发帖、不改 GitHub 描述以外的仓库设置。
- `examples/starter` 与 `examples/ai-sdk-chat` 本次不改：`useStickyScroll` 增加 `isStuck` 是 additive，现有解构用法不受影响；starter 保留原有脚本回合。若要让 starter 成为 P0 能力的"try it"入口，另起一轮。

## 反目标（技术上完成但算失败）

- 为了展示 agent 能力而在核心 entries 引入运行时或状态管理，违反 AGENTS.md 硬规则。
- 只改英文 README，中文文档和 heading id 不对齐。
- 新增组件没有 shadcn registry 项，或 npm 与 registry 两条路线渲染不同 DOM。
- 新组件破坏 `.motet` 作用域、`'use client'`、SSR 无 `window`、键盘/ARIA、单色 `--mt-*` 令牌这些既有约束。
- 演示改版后 `pnpm --filter docs test` 或 `check-export.mjs` 失守。

## 约束

- AGENTS.md 硬规则：核心 entries（`index`、`foundation`、`ai`、`console`）不得有 runtime、状态管理器、网络层、AI SDK/LLM 依赖或 adapter 包；`ai` 只能是可拒 peer；`motet-ui/ai-sdk` 是唯一允许的适配入口。组件只渲染 props，抓取/流式/持久化/agent 状态归宿主。
- 组件 copy 与样式：单色、`--mt-*` 令牌；不捆绑语法高亮器；assistant 文本走内部 `markdown.tsx`（GFM），user 纯文本；不解析 raw HTML，不允许 Markdown `<img>` 拉远端 URL；唯一 `<img>` 是 `sources` part 的 http(s) `favicon` 且 `referrerPolicy="no-referrer"`。每条规则限定在 `.motet`，base 样式在 Tailwind `utilities` 层之下，状态样式在 `motet-states`；每个模块 `'use client'`，渲染不碰 `window`/`document`，保持键盘与 ARIA 行为；用户可见文案短而描述性。
- Public API 变更：任何新 prop 都要中英文档、测试、changeset（面向用户时）。纯文档改动无需 changeset。
- 文档双语：`content/en/` 下的每个页面、标题、heading id (`[#id]`)、preview、链接都要在 `content/zh/` 有对应译文，不能把英文复制进 zh；组件页 en/zh 成对且 props 一致。
- Registry 内容全部生成：改 `packages/motet-ui/src/`，再 `pnpm registry:build` 与 sync；不手工改 `apps/docs/public/r/*.json`。
- agent 入口 `AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt` 在边界或安装命令变化时保持同步。
- 校验顺序参考 CONTRIBUTING.md：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`、`pnpm --filter docs test`。

## 方案

**A. 只做定位与可见性**：中英 README、AGENTS.md、Why Motet 对比、llms.txt、GitHub 描述、组件清单与计数修正。几小时可完成，直接提升落地页转化，但没有补上评估期最容易流失的能力缺口。

**B. A + P0 功能 + 演示改版（用户已选，本次采用）**：A 先落地，再做 `ChatMessage` 操作栏与错误态、`Conversation`、`ToolApproval`，最后把 live demo 换成完整 agent 回合。理由：1000 star 需要"看一眼就懂差异化"和"试用时不用自己补关键 UI"同时成立；A 单独做不足以让人留下来，C 又太散。代价是完整版本的工作量：public API、双语文档、测试、changeset、registry 重建。

**C. 全量（含 P1/P2 与多 runtime recipes）**：其实是好几个独立项目，被排除；等有真实用户反馈再排。

## 实施顺序

### 阶段一：定位与可见性（先落地，可独立验证）

1. **GitHub 仓库描述**（对外可见，文案在此定稿，批准本设计即批准此文案并由我用 `gh repo edit --description` 执行；若 `gh` 未授权则如实报告并留作用户手动步骤）：
   `React components for AI chat surfaces and developer consoles. One dependency, scoped CSS, no chat runtime; an optional AI SDK adapter entry.`
   与 `packages/motet-ui/package.json` 的 `description` 完全一致，修掉现有 "no chat runtime or adapter package" 与 `motet-ui/ai-sdk` 入口的矛盾。
2. **README.md / README.zh-CN.md**：开头改为以 agent 回合为主，"chat + console 同一种声音"保留为第二卖点；明确写出 7 种 part、嵌套 `agent` 步骤、`waiting`、steering 插话；组件清单从 32（16/6/10）改为 33（16/7/10）并补 `FilePreviewPane`；`ChatMessage` 描述改为 7 种 part；加一段短对比或指向 Why Motet 的对比节；hero 图片说明同步。中文版必须是翻译而非英文复制。
3. **packages/motet-ui/README.md**：同步 33 / 16-7-10 的分组计数。
4. **AGENTS.md、skills/motet/SKILL.md**：同步组件数为 33，入口描述保持"唯一允许的适配入口"边界不变；P0 落地后补新组件名。
5. **apps/docs/public/llms.txt**：同步 registry 项数（当前 54，阶段二后按生成器实际输出更新）、组件数、part 描述；保留 registry index 链接（`check-export.mjs` 依赖）。
6. **docs 落地页本身**：`apps/docs/lib/home-copy.ts`（en/zh 的 headline、lede、detail、demo 状态/score rail）和 `apps/docs/app/[lang]/page.tsx` 一并改为 agent 回合定位，"chat + console 同一种声音"降为第二卖点。这是流量最高的页面，不改就会与 README 新定位矛盾；相应更新 `apps/docs/tests/home.test.tsx`、`home-locale.test.tsx`。`docs/assets/hero.png`、`demo.gif` 本次不重录，README 图片说明仍如实描述图中可见内容，不声称图片展示新回合。
7. **apps/docs/content/{en,zh}/index.mdx**：33 / 16-7-10、`FilePreviewPane`、"7 种 part"的表述、指向新能力的链接；en/zh heading id 不变或成对新增。
8. **apps/docs/content/{en,zh}/why-motet.mdx**：新增 `## 与同类方案对比 [#comparison]`（zh 用中文标题、id 一致），覆盖：Vercel AI Elements（官方、shadcn registry、绑定 AI SDK）、assistant-ui、prompt-kit、通用组件库；只写"什么时候该用谁"，不贬低，不写未经核实的断言——写之前用 WebSearch/WebFetch 核实竞品当前能力。同时把"问题"一节的主语从"chat 回合不是字符串"推进到"agent 回合是一次有结构的工作"。
9. **apps/docs/content/{en,zh}/getting-started.mdx**：registry 项数断言改为阶段二后的实际数字（或改成不写死数字的表述）。
10. 运行 `pnpm --filter docs test`，修掉受计数/文案影响的测试（如 `content-coverage`、`agent-entrypoints`、`home-locale`）。

### 阶段二：P0 展示能力

以下是**我的设计决定**，不是用户已同意的细节；用户可在此文档批准时一并纠正。所有新增能力都是纯展示 + 回调，局部 UI 状态（如"已复制""编辑中"）沿用现有 `ChatMessage` 的做法，不构成状态管理或 agent 状态。

1. **消息操作栏扩展 `ChatMessage`**（`packages/motet-ui/src/components/ai/chat-message.tsx`）
   - 沿用现有 `role="group" aria-label="Message actions"` 的 action bar 与 `ActionButton`；`streaming` 时仍隐藏。
   - **角色范围**：`onEdit` 仅 user；`onRegenerate`、`feedback`、`branch` 仅 assistant；`actions` 与 `error` 两个角色都支持，但只在宿主传入时渲染（默认不改变任何 user 消息的 DOM）。`error` 存在时隐藏该消息自己的 action bar。
   - `onRegenerate?: () => void`：仅 assistant 显示"重新生成"。
   - `onEdit?: (text: string) => void`：仅 user 显示"编辑"，点击后在消息内展示本地 textarea + 保存/取消，保存时把文本回传宿主；不新增网络请求，不改 `parts`。
   - `feedback?: 'up' | 'down' | null` + `onFeedback?: (value: 'up' | 'down' | null) => void`：受控赞/踩，重复点击当前值回到 `null`。
   - `branch?: { index: number; count: number; onNavigate?: (direction: 'previous' | 'next') => void }`：`‹ 2/3 ›` 形态，边界禁用按钮。
   - `actions?: ReactNode`：宿主自定义按钮的 escape hatch，追加到默认按钮之后（沿用 `PromptComposer` 的 `toolbar` 思路）。
   - `actionLabels?: {...}`：可选文案覆盖，使中英文档预览可以展示本地化标签；缺省保持现有英文短标签（Copy、Copied、Regenerate、Edit、Save、Cancel、Good response、Bad response、Previous branch、Next branch）。
   - 每个按钮有 `aria-label`、可见 focus ring、键盘可达；不引入新颜色，沿用 `--mt-text-tertiary`、`--mt-status-success` 等既有令牌。
2. **消息错误态扩展 `ChatMessage`**
   - `error?: { message: string; onRetry?: () => void }`：显示一行错误状态与文案，`onRetry` 存在时给"重试"按钮；`error` 存在时隐藏默认 action bar，避免两套操作并存。
   - `errorLabels?: { retry?: ReactNode }`；错误态用 `--mt-status-error` 之类的既有状态令牌，不用品牌色。
3. **新组件 `Conversation`**（`packages/motet-ui/src/components/ai/conversation.tsx`，从 `ai.ts` 导出）
   - 复用 `lib/use-sticky-scroll.ts`（已存在且从根入口导出），不复制滚动逻辑。给 hook 增加只读 `isStuck: boolean` 返回值（additive，不改现有 `ref`/`follow`），用来决定"回到底部"按钮的可见性。
   - `children` 是宿主任意的消息列表；组件不管消息状态、不抓取、不分页。
   - 未吸底时显示一个"回到底部"按钮，点击调用 `follow(true)`；按钮有 `aria-label`、`type="button"`。
   - `stickThreshold?: number`（默认 48）、`deps?: readonly unknown[]` 透传给 hook；容器 `role="log"`，可选 `aria-label`。
   - SSR 安全：沿用 hook 的 `useIsoLayoutEffect`，渲染阶段不碰 `window`/`document`。
4. **新组件 `ToolApproval`**（`packages/motet-ui/src/components/ai/tool-approval.tsx`，从 `ai.ts` 导出）
   - `title`（工具名）、`description?: ReactNode`、`args?: unknown`（以可读的 JSON/键值形式展示，不解析、不执行）、`status?: 'pending' | 'approved' | 'denied'`、`onApprove?: () => void`、`onDeny?: () => void`、`labels?: {...}`。
   - `pending` 时显示批准/拒绝按钮；`approved`/`denied` 显示结果且不渲染可点按钮。决定权归宿主：组件不发起请求、不推断工具语义。
   - 参数展示不引入语法高亮器、不渲染 `args` 里的任何 URL 为资源。
   - 与 `waiting` 步骤的连接走文档：在 `content/{en,zh}/ai-sdk.mdx`（或新组件页）给一个 `renderStepDetail` 返回 `<ToolApproval>` 的 recipe，并说明宿主如何把决定写回自己的 runtime；不改 `ProcessTimeline` 内部状态，不改 adapter。
5. **配套必须同时落地**
   - 新增或更新 `packages/motet-ui/tests/ai/*` 测试：操作栏各回调、编辑保存/取消、反馈受控、分支边界、错误态、Conversation 吸底与按钮、ToolApproval 三态与回调；保持 SSR smoke、a11y 与样式层测试的既有约束。
   - `apps/docs/content/{en,zh}/components/ai/conversation.mdx` 与 `tool-approval.mdx` 新页（props 表、live preview、install 命令、heading id 对齐）；`chat-message.mdx` 中英补新 props；`apps/docs/components/previews/ai.tsx` 加 preview；`content/{en,zh}/components/props/ai.ts` 等 props 来源同步；`meta.json` 若需登记则同步。
   - registry：`pnpm registry:build` + sync，让两个新组件各生成 `registry:ui` 项；阶段二做一次计数全量同步，把阶段一的过渡数字 33（16/7/10）改为最终 35（16/9/10），registry 项数按生成器实际输出更新（预期 56），覆盖：README 两份、`packages/motet-ui/README.md`、`AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt`、`content/{en,zh}/index.mdx`、`content/{en,zh}/getting-started.mdx`、`apps/docs/lib/page-manifest.ts`（若有计数）、`apps/docs/tests/content-coverage.test.tsx`（`COMPONENT_PAGES` 35）、en/zh `meta.json` 侧栏。阶段一保留 33 是为了 A 能独立验证，最终对外数字只有 35 这一个。
   - `pnpm changeset`：为这一组 public API 变更写一条用户可见的 changeset（minor 语义，版本由发布流程决定）。
   - 三条 agent 入口同步新组件名与能力描述；`check-export.mjs` 不得丢已有检查。

### 阶段三：演示改版与全量校验

1. `apps/docs/lib/demo-script.ts` / `lib/demo.ts`：扩展 `DemoScript` 与 `buildFrames`，把确定性脚本改成一次完整 agent 回合——`plan` part → 嵌套 `agent` 步骤（含 `waiting` 状态）→ `artifact` part → `sources`/`text` 回答；中英脚本成对；保持 `advance()` 驱动的确定性帧与现有测试可调用性。
   - 审批 UI 要在演示中可见：`ChatDemoView` 用 `renderStepDetail` 让 `waiting` 步骤渲染 `ToolApproval`，但由后续帧自动推进到 `approved`，不需要点击才继续，`advance()` 仍是唯一的状态变化来源；必要时扩展 `DemoPhase` 与 `home-copy.ts` 的 en/zh 状态/score rail。
   - 演示覆盖 5 种 part（`plan`、`process`、`artifact`、`sources`、`text`），足以说明"结构化回合"；`interjection`、`file` 留在组件文档 preview 中展示，不强塞进首屏演示，"7 种 part"由 README 与组件页准确陈述。
2. `apps/docs/components/home/chat-demo.tsx` 配合新帧渲染；必要时把 `Conversation` 用进 home demo（顺带成为真实使用示例），但要保持"只有 thread 滚动，页面不动"。
3. `apps/docs/components/previews/guides.tsx` 的 `IntroTurn` 改成同样能体现多 part 的完成回合，en/zh 文案成对。
4. 更新受影响的 `apps/docs/tests/*`（home、home-locale、ai-previews、props-sources、content-coverage、agent-entrypoints 等），然后按 CONTRIBUTING.md 顺序跑完全部校验命令，并实际读输出。

## reviewer 检查后由我补定的决定

独立 reviewer 以"据此制定实现计划"的角度读完后提出 6 处空白，以下都是**我的决定**（非用户已同意的细节），审批时可一并纠正：

1. docs 落地页 `home-copy.ts` 与 `app/[lang]/page.tsx` 纳入阶段一，避免最高流量页面与新定位矛盾。
2. 首屏演示展示审批 UI（自动推进、保持确定性）与 5 种 part，不追求 7 种全部上首屏。
3. 新 `ChatMessage` props 的角色范围与"只在传入时改变 DOM"的行为。
4. 33 是阶段一过渡数字，阶段二一次性同步到最终 35 与实际 registry 项数，并列出全部计数点。
5. `examples/*` 不在本次范围。
6. GitHub 描述由我在批准后执行 `gh repo edit --description`；`gh` 未授权则报告并留作手动步骤。

## 留给 builder 的决定

- 新组件与 prop 的最终命名细节、TypeScript 类型抽取方式（只要与上面行为一致）。
- `actionLabels` / `labels` 的具体键名与是否合并成一个 `labels` prop。
- CSS 类名、DOM 层级、`--mt-*` 令牌的具体选用，只要满足作用域与层顺序约束。
- 测试文件粒度与断言写法；registry 依赖项的推断由 `registry/build.mjs` 现有逻辑负责。
- 阶段一里各文件文案的具体措辞（中文必须是对应翻译）与对比节的核实方式。
- 是否把 `Conversation` 用进 home demo（我倾向用，作为真实示例，但不阻塞演示改版）。
- changeset 的具体版本号与发布节奏。

## 已确认事项

- 用户选择方案 B，按 A → P0 顺序推进。
- GitHub 仓库描述文案在本节定稿；设计批准后按此文案执行。
