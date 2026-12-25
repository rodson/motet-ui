# P2-c 运行时 recipe 与步骤主体展示 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增一对中英 runtime 接入指南与 `renderStepDetail` 的"文件 diff / 终端输出"展示 recipe，并同步三个 agent 入口、双语侧栏、preview 与测试，不扩 public API。

**Architecture:** 纯文档批次：一份顶层 `agent-runtimes.mdx` 收"通用映射契约 + 自定义 mapper + 三个具名 runtime 的事件入口 + diff/终端 recipe + 边界"；一个 docs-only preview 用 `ChatMessage` 的 `renderStepDetail` 分派宿主组件；入口与交叉链接只是把这份指南接进现有导航和 agent 发现路径。库源码、registry、props 表、changeset 全部不动。

**Tech Stack:** Next.js 16 + Fumadocs 静态导出、MDX、Vitest + @testing-library/react（jsdom）、`motet-ui`（`ChatMessage`、`CodeBlock`、`ChatMessagePart`、`ProcessStep`）、pnpm 10.34.3 / Node 22。

**Spec:** `docs/superpowers/specs/2026-12-26-p2c-runtime-recipes-design.md`（含 2026-12-25 的上游 API 已核对事实集；执行者两份都要读）。

## Global Constraints

- 核心 entries 不得加 runtime / 状态管理器 / 网络层 / AI SDK 依赖或 adapter 包；`ai` 保持 optional peer，`motet-ui/ai-sdk` 是唯一适配入口；组件只渲染 props。
- 本批 docs-only：无 changeset、不改 `packages/motet-ui/src/`、不改 `apps/docs/content/{en,zh}/components/props/*`、不动 `registry/build.mjs`，`pnpm registry:build` 输出应为 63 个 JSON（62 项 + index）；组件数仍 39（20/9/10）。
- 不新增任何依赖，不把 `@langchain/langgraph`、`@mastra/core`、`@openai/agents` 装进 `package.json` 或 import 进 docs 代码；指南里不写这些 SDK 的安装命令（硬规则禁止发明仓库里不存在的安装命令/CLI）。
- 三个具名章节一律取 TS/JS 官方资料、不写 Python 入口；只用 spec"已核对事实集"里的 API 名与 URL；`streamEvents` 已弃用、`streamVNext()` 不存在，指南正文不得出现（测试里可作为 `not.toContain` 守卫字符串）；核对不到的部分只写"入口 + 官方链接 + 落到通用契约"。
- 双语：`content/{en,zh}/` 每个页面、标题、heading id (`[#id]`)、链接、preview 一一对应，中文不复制英文；`content-coverage.test.tsx` 要求 en/zh 页面清单、`meta.json` shape 与 heading id 序列一致；`agent-entrypoints.test.ts` 要求 `llms.txt` 里每个 docs URL 都有真实 MDX 页；`check-export.mjs` 不得削弱。
- 单色 `--mt-*`；不捆绑高亮器（用 `CodeBlock` 的 `highlight` 槽位说明）；不解析 raw HTML；唯一 `<img>` 是 `sources` favicon；preview 无请求、无计时器、渲染不碰 `window` / `document`；文案短而描述性。
- 提交信息不加 Co-Authored-By / Claude attribution 行；每任务一次提交。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`（含 `check-export.mjs`）、`pnpm --filter docs test`。基线已实测全绿；最终 `check-export` 应为 100 docs pages / 63 registry files。
- 起手（执行时）：先在 `chore/p2c-runtime-recipes` 提交 spec 与 plan，再用 `superpowers:using-git-worktrees` 从基线建 `.claude/worktrees/p2c-exec`，`pnpm install --frozen-lockfile` 后按本计划逐任务 TDD + 独立 review；单文件测试命令形如 `pnpm --filter docs exec vitest run tests/<file>`。

## Review Focus

1. **zh locale 下展开 `edit` / `command` 步骤**：读者应看到中文步骤标签与宿主组件标题，diff / 终端的代码文本保持技术原文，而不是英文页的译文副本 → Task 1 的 `shows the localized diff and terminal bodies through renderStepDetail`。
2. **非 `edit` / `command` 的可展开步骤**：`renderStepDetail` 返回 `undefined` 时应保留 `ProcessTimeline` 自己的 `sections` / 纯文本 `detail` 主体 → Task 1 的 `falls back to the timeline body for other steps`。
3. **未核对 / 已弃用的 SDK API 名、发明的安装命令**：指南不得出现 `streamEvents`、`streamVNext` 或第三方 SDK 安装命令 → Task 3 的 `no deprecated or invented runtime APIs` 与 Task 5 的 `no third-party runtime dependency or install command`。
4. **`llms.txt` 链接虚构、SKILL.md / AGENTS.md 与新指南说法漂移**：每个新 URL 必须在对应 locale 有 MDX 页，三个入口都要指向同一份指南 → Task 5 的新入口断言与既有 `invents no docs URL` 检查。
5. **加分节后 en/zh heading id 序列或侧栏 shape 分叉**：`[#langgraph]` 等 id 必须成对且顺序一致，`meta.json` 两侧栏结构一致 → Task 2/3/4 的 `same heading id sequence` 断言与既有 `it.each(others)` 检查。

---

### Task 1: 宿主步骤主体 preview

**Files:**
- Modify: `apps/docs/components/previews/guides.tsx`（追加，遵循该文件"guide 页 live examples 在一个 client module、文案按 `useDocsLang` 分语言"的约定）
- Create: `apps/docs/tests/runtime-recipes.test.tsx`

**Interfaces:**
- Consumes: `ChatMessage`、`CodeBlock`、`type ChatMessagePart`、`type ProcessStep` from `motet-ui`；`useDocsLang`, `type DocsLang` from `@/components/docs/strings`；`ProcessStep.kind` 取 `edit` / `command` / `thinking`，`ProcessTimeline.renderDetail` 的 `undefined` 回落语义。
- Produces: `export function RuntimeRecipesTurn(): JSX.Element`，渲染 `id="runtime-answer"` 的 assistant `ChatMessage`，其单个 `process` part 为 `{ type: 'process', status: 'done', durationSeconds: 2.4, steps }`（因此标题按钮名是 **"Worked for 2.4s"**，两种 locale 都是英文内置文案）；`steps` 固定为三个可展开步骤，id 依次 `edit-1`（`kind: 'edit'`，label en `'Update the rate limiter'` / zh `'更新限流器'`）、`command-1`（`kind: 'command'`，label en `'Run the test suite'` / zh `'运行测试'`）、`thinking-1`（`kind: 'thinking'`，label en `'Check the config'` / zh `'检查配置'`），每个都带 `detail`；`renderStepDetail` 只对前两类返回宿主组件，其余返回 `undefined`。宿主组件用 `CodeBlock`（diff 用 `language="diff"`，终端输出用 `language="bash"`）与 `--mt-*` / docs 工具类；本地常量数据：diff 文本含文件路径 `src/lib/rates.ts` 与 `'- const limit = 120'` / `'+ const limit = 200'`，终端文本含 `'$ pnpm test --filter rates'` 与 `'12 passed'`；代码文本两种 locale 相同（技术标识符不翻译），步骤标签与宿主组件标题按 locale 分中英。无请求、无计时器、无 `<img>`。

- [ ] **Step 1: 写失败测试** — `apps/docs/tests/runtime-recipes.test.tsx`，仿 `apps/docs/tests/ai-previews.test.tsx` 的 `Zh` 包装（`FrameworkProvider` + `I18nProvider locale="zh"`）；两个 `it`：
  - `shows the localized diff and terminal bodies through renderStepDetail`：对 `zh` 的 `[false, true]` 循环，渲染 `<RuntimeRecipesTurn />`（zh 用包装），点击 `getByRole('button', { name: 'Worked for 2.4s' })` 展开过程块，再点击 `getByRole('button', { name: new RegExp(zh ? '更新限流器' : 'Update the rate limiter') })` 与 `command-1` 对应标签按钮，断言 `src/lib/rates.ts`、`'- const limit = 120'`、`'+ const limit = 200'`、`'$ pnpm test --filter rates'`、`'12 passed'` 出现，且另一种 locale 的步骤标签不出现。
  - `falls back to the timeline body for other steps`：同上展开后点击 `getByRole('button', { name: new RegExp(zh ? '检查配置' : 'Check the config') })`，断言该步骤 `detail` 的纯文本仍可见且未出现 `'- const limit = 120'`。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/runtime-recipes.test.tsx`
Expected: FAIL — `RuntimeRecipesTurn` 不存在。

- [ ] **Step 3: 在 `guides.tsx` 追加 `RuntimeRecipesTurn` 与两个局部宿主组件**

按 Interfaces 的形状实现：`const RUNTIME_TURN: Record<DocsLang, { steps: ProcessStep[]; diff: string; output: string; ... }>`，`renderStepDetail` 按 `step.kind` 分派到 `<DiffBody>` / `<TerminalBody>`；`CodeBlock` 的 `code` 直接用本地常量文本，不解析 HTML、不加载 URL。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter docs exec vitest run tests/runtime-recipes.test.tsx`
Expected: PASS（2 tests）。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/components/previews/guides.tsx apps/docs/tests/runtime-recipes.test.tsx
git commit -m "docs: preview host-owned diff and terminal step bodies"
```

---

### Task 2: 双语指南骨架（契约 / 自定义 mapper / 边界）与侧栏

**Files:**
- Create: `apps/docs/content/en/agent-runtimes.mdx`、`apps/docs/content/zh/agent-runtimes.mdx`
- Modify: `apps/docs/content/en/meta.json`、`apps/docs/content/zh/meta.json`
- Test: `apps/docs/tests/content-coverage.test.tsx`（追加 `describe('Agent runtimes guide')`）

**Interfaces:**
- Consumes: Task 1 的 `RuntimeRecipesTurn`；`content/{en,zh}/ai-sdk.mdx#approval` 的 `ToolApproval` recipe 链接；spec 的映射契约表条目。
- Produces: 两页 frontmatter（`en.title: "Agent runtimes"`，`zh.title: "接入 agent 运行时"`，各自本地语言 description）、顶部 `import { RuntimeRecipesTurn } from '@/components/previews/guides'` 与 `<Preview><RuntimeRecipesTurn /></Preview>`；页面目前含 `[#contract]`、`[#custom-mapper]`、`[#boundaries]` 三节，en/zh 的 `[#id]` 列表与顺序完全一致。侧栏 `meta.json` 在 `---Guides---` / `---指南---` 段加入 `agent-runtimes`，两文件 shape 一致。

- [ ] **Step 1: 写失败测试** — 在 `content-coverage.test.tsx` 追加：
  - `it.each(LANGS)('%s lists the runtime guide in the sidebar')`：`expect(readMeta(join(CONTENT, lang, 'meta.json'))?.pages ?? []).toContain('agent-runtimes')`。
  - `it.each(LANGS)('%s has the contract, custom mapper and boundaries sections')`：读 `content/<lang>/agent-runtimes.mdx`，断言含 `RuntimeRecipesTurn`、`[#contract]`、`[#custom-mapper]`、`[#boundaries]`、`toMotetParts`、`./ai-sdk.mdx#approval`；en 断言 `expect(guide).toContain('One process part per turn')`，zh 断言 `expect(guide).toContain('每轮回合只有一个 process 分段')`。
  - `it('en and zh have the same heading id sequence')`：复用文件内 `ids()` 的写法，断言两页 `[#id]` 数组相等且非空。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/content-coverage.test.tsx`
Expected: FAIL — 两页不存在 / meta 缺项。

- [ ] **Step 3: 写两页与两个 meta.json**

`[#contract]` 用一张表覆盖 spec 的全部映射：文本增量 → 一个 `text` part；推理 → `thinking`；工具开始 → `process` 步骤（`kind` 从 `command`/`edit`/`read`/`search`/`toolCall`/`skill` 选，`status: 'running'`，`badge`/`meta`）；工具结果 → `done`/`error` + `detail`/`sections`；子代理 → `agent` 的 `children`（`MAX_STEP_DEPTH`）；计划 → `plan`；产物/文件 → `artifact`/`file`；引用 → `sources`；插话 → `interjection`；待审批 → `waiting` + `ToolApproval` recipe 链接。写明 **en: `One process part per turn` / zh: `每轮回合只有一个 process 分段`**，`status`/`durationSeconds` 由宿主流状态决定。`[#custom-mapper]` 给一段只 import `motet-ui` 类型的宿主 `appendEvent(parts, event)` / reducer 片段（合并文本、按 id 回填工具结果），并说明 `toMotetParts` 只对 AI SDK `UIMessage` 有效。`[#boundaries]` 写核心无 adapter/runtime/网络层、`ai` optional peer、recipe 与 preview 均为宿主代码、`toMotetParts` 不变。中文页译文，不复制英文句。

- [ ] **Step 4: 跑测试确认通过并跑侧栏/heading 全量覆盖**

Run: `pnpm --filter docs exec vitest run tests/content-coverage.test.tsx`
Expected: PASS（含既有 `it.each(others)` 的 en/zh id 序列检查与 `meta.json` shape 检查）。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/content/en/agent-runtimes.mdx apps/docs/content/zh/agent-runtimes.mdx apps/docs/content/en/meta.json apps/docs/content/zh/meta.json apps/docs/tests/content-coverage.test.tsx
git commit -m "docs: add bilingual runtime mapping guide"
```

---

### Task 3: 三个具名 runtime 章节

**Files:**
- Modify: `apps/docs/content/en/agent-runtimes.mdx`、`apps/docs/content/zh/agent-runtimes.mdx`
- Test: `apps/docs/tests/content-coverage.test.tsx`

**Interfaces:**
- Consumes: Task 2 的 `[#contract]` 表；spec"已核对事实集"里的 API 名与官方 URL。
- Produces: 两页在 `[#custom-mapper]` 与 `[#boundaries]` 之间按相同顺序新增 `[#langgraph]`、`[#mastra]`、`[#openai-agents]` 三节；en/zh `[#id]` 序列仍完全一致（最终顺序：`contract`、`custom-mapper`、`langgraph`、`mastra`、`openai-agents`、`boundaries`；Task 4 再插 `[#step-detail]`）。

- [ ] **Step 1: 写失败测试** — 在 `describe('Agent runtimes guide')` 追加：
  - `it.each(LANGS)('%s documents the three runtimes with verified APIs')`：断言页面含 `[#langgraph]`、`[#mastra]`、`[#openai-agents]` 与 `streamMode`、`toolProgress`、`fullStream`、`toAISdkStream`、`run_item_stream_event`、`RunItem`，并含 spec 事实集里的三条官方 URL：`https://docs.langchain.com/oss/javascript/langgraph/streaming`、`https://mastra.ai/docs/agents/streaming`、`https://openai.github.io/openai-agents-js/guides/streaming/`。
  - `it.each(LANGS)('%s has no deprecated or invented runtime APIs')`：`expect(guide).not.toContain('streamEvents')`、`not.toContain('streamVNext')`、`not.toContain('pnpm add @langchain')`、`not.toContain('pnpm add @mastra')`、`not.toContain('pnpm add @openai/agents')`。
  - `it('the three section ids stay paired')`：断言两页 id 序列相等且包含三个新 id，顺序一致。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/content-coverage.test.tsx`
Expected: FAIL — 新 id / API 名缺失。

- [ ] **Step 3: 写三节内容**

每节"事件入口（只用事实集里已核对的 TS/JS API 名）+ 2–4 行接入片段 + 官方链接 + 一两句如何落到 `[#contract]`"，不写 SDK 安装命令、不写 payload 全量字段表、不宣称 Motet 提供该 SDK 的适配器。LangGraph 用 `stream()` / `streamMode` / `tools` 模式与 `useStream` 的 `toolProgress`（不写已弃用的事件流路径）；Mastra 用 `agent.stream()` 的 `fullStream` / `text-delta` / `tool-call` / `tool-result`，AI SDK 桥接只作为一句版本敏感提示；OpenAI Agents SDK TS 用 `run(agent, input, { stream: true })` 的 `run_item_stream_event` 与有序 `RunItem`、`callId` 配对。中文页逐句翻译，技术标识符保留原文。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter docs exec vitest run tests/content-coverage.test.tsx`
Expected: PASS（含既有成对 heading id 检查）。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/content/en/agent-runtimes.mdx apps/docs/content/zh/agent-runtimes.mdx apps/docs/tests/content-coverage.test.tsx
git commit -m "docs: add LangGraph, Mastra and OpenAI Agents SDK recipes"
```

---

### Task 4: 文件 diff / 终端输出 recipe 小节

**Files:**
- Modify: `apps/docs/content/en/agent-runtimes.mdx`、`apps/docs/content/zh/agent-runtimes.mdx`
- Test: `apps/docs/tests/content-coverage.test.tsx`

**Interfaces:**
- Consumes: Task 1 的 `RuntimeRecipesTurn` 行为、Task 2 的 `<Preview>`、`content/{en,zh}/components/ai/process-timeline.mdx#custom-bodies` 的 `renderDetail` 语义、`CodeBlock` 的 `highlight` 槽位与 `artifact` 分段的纯文本 diff。
- Produces: 两页在 `[#openai-agents]` 与 `[#boundaries]` 之间新增 `[#step-detail]`（最终 id 顺序：`contract`、`custom-mapper`、`langgraph`、`mastra`、`openai-agents`、`step-detail`、`boundaries`）。

- [ ] **Step 1: 写失败测试** — 追加 `it.each(LANGS)('%s documents the diff and terminal step bodies')`：断言 `[#step-detail]`、`renderStepDetail`、`CodeBlock`、`language="diff"`、`highlight`、`artifact`、`undefined` 与 `./components/ai/process-timeline.mdx#custom-bodies` 都在页面里；再加 `it('en and zh keep the final heading id sequence')` 断言两页七个 id 顺序一致。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/content-coverage.test.tsx`
Expected: FAIL — `[#step-detail]` 缺失。

- [ ] **Step 3: 写两页的 `[#step-detail]` 小节**

宿主代码片段 `renderStepDetail={(step) => ...}` 按 `step.kind` 分派：`edit` 返回 `CodeBlock`（`language="diff"`，未知语言回落纯文本）画的带文件路径与 `+`/`-` 行的 diff；`command` 返回终端输出的 `CodeBlock` / 等宽 `<pre>`；其它 kind 返回 `undefined`。写明只对带 `detail`/`sections` 的可展开步骤调用、优先于 `sections` 与纯文本；展开按钮的 `aria-expanded`/`aria-controls` 与 `role="region"` 仍由库负责；`artifact` 分段已有纯文本 diff、`CodeBlock.highlight` 是宿主已有高亮器的入口；链到 `./components/ai/process-timeline.mdx#custom-bodies` 说明槽位语义；preview 就在本页顶部。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter docs exec vitest run tests/content-coverage.test.tsx`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/content/en/agent-runtimes.mdx apps/docs/content/zh/agent-runtimes.mdx apps/docs/tests/content-coverage.test.tsx
git commit -m "docs: document host-owned diff and terminal step bodies"
```

---

### Task 5: 三个 agent 入口同步

**Files:**
- Modify: `apps/docs/public/llms.txt`、`skills/motet/SKILL.md`、`AGENTS.md`
- Test: `apps/docs/tests/agent-entrypoints.test.ts`

**Interfaces:**
- Consumes: Task 2–4 的两页 `/en/docs/agent-runtimes/` 与 `/zh/docs/agent-runtimes/`；既有 `ENTRYPOINTS` / `read()` / `llms()` helper 与 `invents no docs URL` 检查。
- Produces: `llms.txt` 开头引用块补一句"宿主可自写 mapper 接入任意 runtime"，English docs / 中文文档 列表各加一条本地语言说明与对应 URL；`SKILL.md` 在 "AI SDK messages" 段末加一小段指向 en/zh 指南的链接；`AGENTS.md` 在 repo map / rules 里补一句新指南位置与"其它 runtime 只写文档 recipe"的边界。三处都不改既有安装命令、命名空间、硬规则语义与计数（39 / 62）。

- [ ] **Step 1: 写失败测试** — 在 `agent-entrypoints.test.ts` 追加：
  - `describe.each(ENTRYPOINTS)` 下新增 `it('points at the runtime guide in both locales')`：断言三个入口文件都含 `https://rodson.github.io/motet-ui/en/docs/agent-runtimes/` 与 `https://rodson.github.io/motet-ui/zh/docs/agent-runtimes/`。
  - `it('llms.txt links both locales of the runtime guide')`：在既有 `describe('apps/docs/public/llms.txt')` 里断言两个 URL 都出现。
  - `it('no third-party runtime dependency or install command')`：读 `apps/docs/package.json` 与三个入口文件，断言没有 `@langchain/langgraph`、`@mastra/core`、`@openai/agents` 出现在依赖里，也没有这些包的安装命令。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/agent-entrypoints.test.ts`
Expected: FAIL — 入口缺新链接 / 说明。

- [ ] **Step 3: 更新三个入口**

`llms.txt` 的两条链接必须指向真实存在的 MDX 页（既有 `invents no docs URL` 会校验）；`SKILL.md` 保持 frontmatter 与 "hosts can also write their own mapper" 边界；三个入口都写出上面测试钉死的两条完整 URL；`AGENTS.md` 不改 "no chat runtime" / "no adapter in the core" / 安装命令等被既有断言钉死的文字。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter docs exec vitest run tests/agent-entrypoints.test.ts`
Expected: PASS（含既有 15 个测试与 URL/MDX 对应检查）。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/public/llms.txt skills/motet/SKILL.md AGENTS.md apps/docs/tests/agent-entrypoints.test.ts
git commit -m "docs: point agent entrypoints at the runtime guide"
```

---

### Task 6: 站内双语交叉链接

**Files:**
- Modify: `apps/docs/content/en/index.mdx`、`apps/docs/content/zh/index.mdx`、`apps/docs/content/en/why-motet.mdx`、`apps/docs/content/zh/why-motet.mdx`、`apps/docs/content/en/ai-sdk.mdx`、`apps/docs/content/zh/ai-sdk.mdx`
- Test: `apps/docs/tests/content-coverage.test.tsx`

**Interfaces:**
- Consumes: Task 2–4 的 `agent-runtimes.mdx` 两页及其 `[#contract]` / `[#step-detail]` id。
- Produces: `index.mdx` 的 "Messages made of parts / 消息由片段组成" 一句补一条链接、Next steps `<Cards>` 增一张本地语言卡片（href `/en/docs/agent-runtimes/` / `/zh/docs/agent-runtimes/`）；`why-motet.mdx` 的 "No chat runtime / 不带聊天运行时" 一句补链接；`ai-sdk.mdx` 开头与 `[#process]` 末尾各补一条链接。全部 en/zh 成对，不动既有 heading id 序列。

- [ ] **Step 1: 写失败测试** — 追加 `it.each(LANGS)('%s links the runtime guide from the intro, scope and AI SDK pages')`：对三个页面断言 `./agent-runtimes.mdx` 出现；对 `index.mdx` 额外断言 Next steps 卡片 href `/<lang>/docs/agent-runtimes/` 出现。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/content-coverage.test.tsx`
Expected: FAIL — 交叉链接缺失。

- [ ] **Step 3: 加六个文件的交叉链接**

用现有 MDX 相对链接写法（`./agent-runtimes.mdx`、`./agent-runtimes.mdx#contract` 等）；卡片 `href` 沿用 `index.mdx` 既有的绝对站内路径写法；中文页用中文锚文本。spec 留给 builder 的"是否也加到 `process-timeline.mdx` / `chat-message.mdx` / `tool-approval.mdx`"本批定为不加，交叉链接只落这六个文件。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter docs exec vitest run tests/content-coverage.test.tsx`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/content/en/index.mdx apps/docs/content/zh/index.mdx apps/docs/content/en/why-motet.mdx apps/docs/content/zh/why-motet.mdx apps/docs/content/en/ai-sdk.mdx apps/docs/content/zh/ai-sdk.mdx apps/docs/tests/content-coverage.test.tsx
git commit -m "docs: link the runtime guide from both locales"
```

---

### Task 7: 全量校验与整分支 review 准备

**Files:** 无新增；只验证并提交必要的生成结果（本批预期 `registry:build` 无输出变化）。

**Interfaces:**
- Consumes: Task 1–6 的全部改动。
- Produces: 六条校验命令的输出证据；`check-export: out/ ok (pages en, zh; 100 docs pages; 63 registry file(s), …)`。

- [ ] **Step 1: 跑全量校验**（按 Global Constraints 的顺序，一次串跑）

Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm registry:build && pnpm --filter docs build && pnpm --filter docs test`
Expected: 全绿；库 717 / registry 45 / docs 789 的既有基线只增不减；`check-export` 报 100 docs pages / 63 registry files。

- [ ] **Step 2: 复核 git 状态**

Run: `git status --short && git diff --stat origin/main...HEAD`
Expected: 只含本计划列出的 docs / 入口 / 测试文件；`packages/motet-ui/src/`、`apps/docs/public/r/*.json`、`.changeset/` 无改动。

- [ ] **Step 3: 若有偏差先修再提交，然后交整分支 review**

按 `superpowers:subagent-driven-development` 的收尾流程做整分支 review，处理完 review findings 后由用户决定合并回 `main`；不 push、不发版本、不改 GitHub 描述、不发帖。
