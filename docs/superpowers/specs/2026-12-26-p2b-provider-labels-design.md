# 2026-12-26 P2-b Provider 级 labels 与 accent 说明设计

## 意图与为什么

目标是 GitHub 1000 star。P2-a 已把四个 foundation 原语落地并合并到 `main`（`0174c70`），当前 39 个组件（20 foundation / 9 AI / 10 console）、61 个 registry 项；0.8.0 仍未发布，1 star。

原始清单里的 P2-b 是"`MotetProvider` 级 labels/locale 与可选 accent token"。核对后发现两点：
- `--mt-accent-solid` / `-hover` / `-fg` 三个 accent 令牌已存在，[theming.mdx](apps/docs/content/en/theming.mdx) 已写明未分层 CSS 的覆盖方法（含 Paper 单主题覆盖），因此再加一个 `accent` prop 会与既有主题机制重复，且 registry 路线不用 `MotetProvider`。
- 内置英文文案分散在约 10 个文件的默认 label / `aria-label` 里：chat-message（动作栏、错误前缀、Sources）、process-timeline（Working… / Worked for Xs / Copy step）、tool-approval（5 个标签）、plan-list（3 个状态）、prompt-composer（No models configured / Search）、api-key-input（Copy API key / Copied）、code-block/data-table/pagination 的 aria-label 与空态、conversation 的 Scroll to bottom、dropdown-menu 的 Menu 回退。用户只能逐组件用 `actionLabels` / `processLabels` / `errorLabels` / `labels` 之类的 prop 覆盖。

P2-b 提供**一个一站式入口**：`MotetProvider` 上加可选 `labels`，由 React context 下发，组件读取它作为默认值；逐组件已有的 label 覆盖 prop 仍然优先。英文缺省与单色主题完全不变，registry 路线仍按 `.dark` 主题机制，不引入状态管理、locale 包或文案表。

## 目标

1. `MotetProvider` 增加可选 `labels?: MotetLabels`；新增导出的 `MotetLabels` 类型与一个内部 `useMotetLabels` hook（或等价 context 读取），SSR 安全、无 effects。
2. 下面"labels 键清单"里的字符串改从 context 默认值取；已有的逐组件覆盖 prop 优先于 context；不传 `labels` 时所有可见文案、`aria-label` 与 DOM 与现在逐字一致。
3. en/zh 文档：`MotetProvider` 组件页、theming 页（补 npm 与 registry 两条路线如何覆盖 accent 与 labels）、ai-sdk 或新的一节说明 labels 与现有逐组件覆盖的优先级；llms.txt / SKILL.md / AGENTS.md 若提及新能力则同步。
4. 测试：provider context 测试（嵌套覆盖、未传 labels、SSR），3 个代表性组件的 context 覆盖与 prop 优先级测试，现有 props-sources / previews / coverage 测试不破。
5. 一条用户可见的 minor changeset（新增 public prop/type）；全量校验通过；registry 由生成器重建（若产生新 `registry:lib` 项，按实际项数同步所有计数）。

## 非目标

- 不做内置多语言文案表 / `locale` 切换 / `Intl` 集成；`labels` 是宿主提供的键值，不是翻译包。
- 不加 `accent` prop、不改 `--mt-accent-*` 令牌值、不改单色定位、不改 npm 与 registry 两条主题机制互斥的既有事实（registry 路线没有 `MotetProvider`）。
- 不做 P2-a2（控制台图表组件）、P2-c（runtime recipes、file diff/终端输出 step）、P2-d（剩余 deferred minor）、starter 批次（等 0.8.0 发布）。
- 不发版本、不 push、不发帖、不改 GitHub 描述（403 手动步骤）；不重录 `hero.png` / `demo.gif`；`examples/*` 不动。
- 不改 `REGISTRY_URL`，不手工编辑 `apps/docs/public/r/*.json`，不削弱 `check-export.mjs`；`toMotetParts` 与 adapter 映射不动。
- 不把"所有英文字符串"都本地化：`PromptStarterGrid` 的示例数据、`CodeBlock` 的语言名、工具名/URL/代码等技术标识符保持原文。

## 反目标

- 用 context 覆盖掉逐组件已有的 `actionLabels` / `processLabels` / `errorLabels` / `labels` / `runningLabel` / `formatDoneLabel` / `aria-label` 宿主传入值。
- 未传 `labels` 时改变任何默认文案、`aria-label` 或 DOM —— npm 与 shadcn 两条路线必须仍渲染相同 DOM。
- 把 labels 做成需要 effects / `window` / `document` 的东西，或让 `MotetProvider` 失去 SSR 安全性。
- 英文页面改了中文页面没改；新 prop 没有中英文档、测试、changeset。
- 引入新的品牌色或新的状态令牌；accent 说明只讲已有令牌的覆盖方法。

## 约束

- AGENTS.md 硬规则与组件 copy/样式规则全部沿用：单色 `--mt-*`；`.motet` 作用域与层顺序；`'use client'`；渲染不碰 `window`/`document`；键盘/ARIA；短描述性文案；不解析 raw HTML、不捆绑高亮器、唯一 `<img>` 是 `sources` favicon。
- Public API 变更需要中英文档（新 prop 与类型）、测试、changeset；双语 heading id 成对、组件页 en/zh props 一致。
- Provider 之外的组件通过 context 只读默认值；不得引入状态管理器或网络层；核心 entries 不引入 AI SDK 依赖或 adapter 包，`ai` 保持 optional peer。
- Registry 内容由 `pnpm registry:build` + sync 生成；计数当前 39 / 20-9-10 / 61 项，按实际输出同步。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`、`pnpm --filter docs test`；提交信息无 attribution 行。

## 方案

**A. Provider 级 labels context（用户已选）**：一个可选 `labels` prop + 内部 context，覆盖钉死的键清单；accent 只补文档。

**B. 完整 locale 框架 + accent prop**：被排除 —— 与 theming 文档的 CSS 覆盖重复、registry 路线不用 Provider、内置文案表维护成本高。

**C. 只写文档**：被排除 —— 没解决"一站式本地化"缺口。

## labels 键清单（我的设计决定）

`MotetLabels` 是扁平的可选键值对象，值为 `ReactNode`（需要字符串 `aria-label` 的地方内部沿用现有 `labelText`-式转换，非字符串 ReactNode 回落英文 `aria-label`）：

- 消息动作（10）：`copy`、`copied`、`regenerate`、`edit`、`save`、`cancel`、`goodResponse`、`badResponse`、`previousBranch`、`nextBranch`
- 错误与来源（3）：`error`（"Error" 前缀）、`retry`、`sources`（"Sources" aria-label）
- 过程与时间线（2）：`copyStep`、`copiedStep`（"Copy step" / "Copied" 的 aria-label）。`running`、`formatDone`、`planPending`、`planInProgress`、`planCompleted` 等**保留为各组件的解构默认值**，不进 `MotetLabels`，仍用现有 `runningLabel` / `formatDoneLabel` / `processLabels` 覆盖。
- 工具审批（5）：`approve`、`deny`、`approved`、`denied`、`arguments`
- 其它高频 aria-label（6）：`scrollToBottom`、`menu`、`copyApiKey`、`clearSearch`、`previousPage`、`nextPage`
- 空态（1）：`noMatchingRecords`。`noModels` 保留为 `PromptComposer` 的解构默认值，仍用 `noModelsLabel` prop 覆盖。

约 27 个键，覆盖约 10 个组件文件；所有涉及"解构默认值"的键（`runningLabel` / `noModelsLabel` / `formatDoneLabel` 的英文默认）都不进 context，因此 en/zh props 表的 `default` 列与 `props-sources.test.tsx` 的源码默认值断言不变。优先级统一为：**逐组件覆盖 prop > `MotetProvider.labels` > 现有英文默认**。

## 具体设计

- 新文件 `packages/motet-ui/src/lib/motet-labels.ts`（或 `.tsx`）：定义 `MotetLabels`、默认值常量、`MotetLabelsContext` 与 `useMotetLabels()`；`'use client'`；纯 context + `useContext`，无 effects、无 `window`。
- `MotetProvider`：加 `labels?: MotetLabels`，用 `<MotetLabelsContext.Provider value={labels ?? DEFAULT_MOTET_LABELS}>` 包住 children；`theme` / `className` / `data-mt-theme` / `<div>` 属性行为不变；`labels` 不解构进 DOM。
- 各组件：把对应硬编码默认值改为 `useMotetLabels()` 的值，保留已有 prop 覆盖与 `aria-label` 字符串转换；不改组件结构、CSS 或默认 DOM。
- 导出：`MotetLabels` 类型从根入口与 `foundation` barrel 导出（provider 所在组）；`useMotetLabels` 保持内部，不新增公开 hook（避免扩大 API）。
- 文档：不新增 MDX 页面，只在 `content/{en,zh}/components/foundation/motet-provider.mdx` 加 `labels` 的 props 行、一个短示例（展示少数键）与优先级说明；`content/{en,zh}/theming.mdx` 加"accent 与文案"小节（en/zh heading id 一致），说明 npm 路线用 `--mt-accent-*` 未分层 CSS 与 `MotetProvider labels`、registry 路线用全局 CSS `.dark` 且**同样可以**用 `MotetProvider labels`（只是 `theme` 在那里无效）；`content/{en,zh}/components/props/foundation.ts` 补 `MotetProvider.labels` 行；`apps/docs/components/previews/foundation.tsx` 加一个中文 labels 示例（若现有 preview 测试需要则补断言）。`AGENTS.md` / `skills/motet/SKILL.md` / `llms.txt` 只同步实际项数与一句能力描述，不新增链接（避免 `agent-entrypoints.test.ts` 的链接检查面扩大）。不写全量 27 键参考表：导出的 `MotetLabels` 类型 + 短示例即为 API 契约。
- 计数与 registry：新增 `lib/motet-labels` 会让 `registry/build.mjs` 生成一个新的 `registry:lib` 项，并让引用它的生成组件增加 `@/lib/motet/motet-labels` 的绝对 URL 依赖；这是两条路线共享的正常安装图扩展，不改 `registry/build.mjs` 逻辑，也不改"两条主题机制互斥"的边界文字（那讲的是主题，不是文案）。实际 registry 项数（预期 62）写进 AGENTS.md / SKILL.md / llms.txt / getting-started 等所有计数位置；组件数仍 39。
- Changeset：一条 `'motet-ui': minor`，说明 `MotetProvider.labels` 与其优先级、不宣称新增组件、不改 accent 令牌。

## reviewer 检查后由我补定的决定

1. labels 两条路线都支持：`MotetProvider` 本来就是 `registry:ui` 项，新 `lib/motet-labels` 会作为 `registry:lib` 依赖出现在生成组件里；registry 文档的 `.dark` 主题机制与"theme 在 registry 无效"的边界不变。
2. 凡是源码里以解构默认值形式存在的英文默认（`runningLabel`、`noModelsLabel`、`formatDoneLabel`）不进 `MotetLabels`，保留逐组件 prop 覆盖，从而不改动 en/zh props 表的 `default` 列与 `props-sources.test.tsx` 的断言。
3. 不导出公开 labels provider / hook：一站式标签需要 `MotetProvider`；纯 `<div className="motet">` 根仍用逐组件覆盖，文档如实写明这个限制。
4. 不新增 MDX 页面，只在 provider 与 theming 页加成对小节；三个 agent 入口只同步项数与一句能力描述，不新增链接。
5. 不写全量键参考表，导出的 `MotetLabels` 类型加短示例即为契约。

## 留给 builder 的决定

- 具体文件命名、context 默认值常量的组织方式、每个组件读取 context 的局部 helper。
- 键的最终取舍（以"约 30 个键、不改变缺省 DOM"为界）与 `formatDone` 等函数型键的类型细节。
- 组件页/主题页的具体措辞（中英成对、短而描述性）、preview 示例数据。
- 测试粒度、断言写法、任务拆分顺序、实际 registry 项数的具体数字（以生成器输出为准）。
