# 可选 `motet-ui/ai-sdk` 入口 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让宿主通过 `motet-ui/ai-sdk` 直接使用官方 `toMotetParts` / `toToolCall`，不再从指南复制 mapper，同时保持核心包与 registry 不含 `ai` 依赖。

**Architecture:** 新增根级 `src/ai-sdk.ts` barrel（不由 `src/index.ts` 重导出），实现放在 `src/adapters/ai-sdk/`，以 `ai` 为 optional peer；tsup 多出一个入口，`exports`/`typesVersions` 同步声明。随后把「无适配包」的旧边界文案连同守护测试一起改成「核心无适配、官方可选入口」。

**Tech Stack:** TypeScript 5.7、tsup（esm+cjs+dts）、vitest 5、pnpm 10 workspace、AI SDK `ai@7.1.5`、Fumadocs 双语 MDX、changesets。

**Spec:** `docs/superpowers/specs/2026-12-14-ai-sdk-entry-design.md`

## Global Constraints

- 文档与回复用中文；`docs/superpowers/` 下的文档用中文；项目 en/zh 文档各自保持英文/中文，代码、标识符、提交信息不变。
- `ChatMessagePart` 与所有组件 props 不变；`src/index.ts` 不重导出适配器；registry 仍是 50 个 item，依赖中无 `ai`。
- `ai` 只能是 `^7.1.5` optional peer；`devDependencies.ai = 7.1.5` 仅供类型检查/测试；核心四个入口的 bundle 不得出现 `ai` 导入。
- 指南代码按 `ai@7.1.5` / `@ai-sdk/react@4.0.201` 校验；`examples/ai-sdk-chat` 固定已发布的 `motet-ui@0.3.0`，本次不改动。
- 双语文档：en/zh 页面、heading id（`[#id]`）、预览与链接成对同步；公共 API 变更需测试、双语文档与 changeset。
- CI 检查顺序（`CONTRIBUTING.md`）：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm --filter motet-ui test:packaging`、`pnpm --filter motet-ui build`、`pnpm registry:build`、`pnpm --filter docs build`（postbuild 跑 `check-export.mjs`），另有 `pnpm --filter docs test`。
- 提交用 Conventional Commits，作者 Rodson <rodsonluo@gmail.com>。

## Review Focus

1. 一条消息里同时有 `step-start`、`source-document`、`data-*` 和动态 `tool-<name>`：未知 part 被忽略，但工具卡与 sources 不丢 → Task 1 的 `ignores non-renderable parts without dropping tool or source parts`。
2. metadata 为 `unknown`/缺失、或 `thoughtFor` 不是数字：不崩、不产生 `NaN` 时长 → Task 1 的 `tolerates unknown or malformed message metadata`。
3. `toolKinds` 回调返回 `undefined`、`toolKinds` 为 map 但工具名不在其中：回落到 `'api'`，`output-denied` 仍映射成 `error` 且输出为拒绝文案 → Task 1 的 `falls back to api kind and keeps denied/error states`。
4. 只装 `motet-ui` 不装 `ai` 的消费者：核心入口能被解析且不含 `ai` 导入 → Task 2 的 `keeps ai external to the adapter bundle only`。
5. 新增入口后 registry 生成器仍只从 `src/index.ts` 追踪组件：item 数与依赖不变 → Task 2 的 `pnpm registry:build` 验证步骤。

---

### Task 1: 适配器实现与单元测试

**Files:**
- Create: `packages/motet-ui/src/adapters/ai-sdk/to-motet-parts.ts`
- Create: `packages/motet-ui/src/ai-sdk.ts`
- Create: `packages/motet-ui/tests/ai-sdk/mapper.test.ts`
- Modify: `packages/motet-ui/package.json`（`devDependencies.ai = "7.1.5"`）

**Interfaces:**
- Consumes: `isToolUIPart`、`getToolName`、`UIMessage`、`ToolUIPart`、`DynamicToolUIPart`（来自 `ai@7.1.5`）；`ChatMessagePart`、`CitationSource`、`ToolCallData`（来自 `./components/ai/...` 本地类型）。
- Produces:
  ```ts
  export type ToolKinds = Record<string, ToolCallData['kind']> | ((name: string) => ToolCallData['kind'] | undefined)
  export interface ToolKindOptions { toolKinds?: ToolKinds }
  export interface ToMotetPartsOptions extends ToolKindOptions { thoughtFor?: number }
  export type ChatUIMessage = UIMessage<{ thoughtFor?: number }>
  export function toMotetParts<METADATA = unknown>(message: UIMessage<METADATA>, options?: ToMotetPartsOptions): ChatMessagePart[]
  export function toToolCall(part: ToolUIPart | DynamicToolUIPart, options?: ToolKindOptions): ToolCallData
  ```
  `src/ai-sdk.ts` 重新导出以上全部符号；`src/index.ts` 不引用它。

- [ ] **Step 1: 安装类型依赖并写失败测试**

在仓库根运行 `pnpm install`（`package.json` 先加 `devDependencies.ai = "7.1.5"`），然后在 `packages/motet-ui/tests/ai-sdk/mapper.test.ts` 写 import 自 `../../src/ai-sdk` 的测试，覆盖：`text`/`reasoning`（`state: 'streaming'` → `'thinking'`，其余 `'done'`）、`file`、`source-url` 聚合成末尾单个 `sources`（`title` 缺省用 `url`）、`step-start`/`source-document`/`data-*`/未知 part 被忽略；工具状态表 `input-streaming`/`input-available`/`approval-requested`/`approval-responded` → `running`，`output-available` → `success`，`output-error`/`output-denied` → `error`，并断言 `input`/`output` 为 `JSON.stringify(..., null, 2)` 或错误文案 `Denied by the user.`；`kind` 默认 `'api'`、`toolKinds` map 与回调自定义；metadata 的 `thoughtFor` 与 `options.thoughtFor` 优先级；以及 Review Focus 1–3 的三个具名用例。用 `UIMessage` 形状的对象字面量构造 part（必要时 `as UIMessage`），测试风格照 `tests/ai/chat-message.test.tsx`（`describe`/`it`/`expect` from vitest）。其中三个具名用例分别为 `ignores non-renderable parts without dropping tool or source parts`、`tolerates unknown or malformed message metadata`、`falls back to api kind and keeps denied/error states`（Review Focus 1–3）。

- [ ] **Step 2: 跑测试确认失败**

运行：`pnpm --filter motet-ui exec vitest run tests/ai-sdk/mapper.test.ts`
预期：FAIL，`src/ai-sdk.ts` 不存在。

- [ ] **Step 3: 实现适配器**

在 `src/adapters/ai-sdk/to-motet-parts.ts` 实现上面的签名：先 `isToolUIPart(part)` 再 switch；`sources` 聚合后追加；`toolKinds` 为函数时调用、为对象时查表，结果 `?? 'api'`；推理时长取 `options.thoughtFor ?? readThoughtFor(message.metadata)`，其中 `readThoughtFor(metadata: unknown): number | undefined` 只在 `typeof metadata === 'object' && metadata !== null && typeof metadata.thoughtFor === 'number'` 时返回该值。`src/ai-sdk.ts` 只做重新导出，并把 `ChatUIMessage` 定义为 `UIMessage<{ thoughtFor?: number }>`（放在实现文件或 barrel，保持一致即可）。映射细节照 `apps/docs/content/en/ai-sdk.mdx` 的 `#mapper` 代码块，不实现 `process` 时间线。

- [ ] **Step 4: 跑测试并类型检查确认通过**

运行：`pnpm --filter motet-ui exec vitest run tests/ai-sdk/mapper.test.ts` 与 `pnpm --filter motet-ui typecheck`
预期：全部 PASS；`tsc --noEmit` 无错。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/ai-sdk.ts packages/motet-ui/src/adapters/ai-sdk/to-motet-parts.ts packages/motet-ui/tests/ai-sdk/mapper.test.ts packages/motet-ui/package.json pnpm-lock.yaml
git commit -m "feat(ai-sdk): add the optional message part mapper"
```

---

### Task 2: 构建、导出与打包守护

**Files:**
- Modify: `packages/motet-ui/tsup.config.ts`
- Modify: `packages/motet-ui/package.json`（`exports`、`typesVersions`、`peerDependencies`、`peerDependenciesMeta`、`description`）
- Modify: `packages/motet-ui/tests/packaging.test.ts`
- Modify: `packages/motet-ui/tests/packaging/tarball.test.ts`
- Create: `packages/motet-ui/tests/packaging/ai-sdk-entry.test.ts`

**Interfaces:**
- Consumes: Task 1 的 `src/ai-sdk.ts` 与 `src/adapters/ai-sdk/to-motet-parts.ts`。
- Produces: `exports['./ai-sdk'] = { import: { types: './dist/ai-sdk.d.ts', default: './dist/ai-sdk.js' }, require: { types: './dist/ai-sdk.d.cts', default: './dist/ai-sdk.cjs' } }`；`typesVersions['*']['ai-sdk'] = ['./dist/ai-sdk.d.ts']`；`peerDependencies.ai = '^7.1.5'`、`peerDependenciesMeta.ai.optional = true`；tsup `entry.ai-sdk = 'src/ai-sdk.ts'`、`external` 含 `'ai'`。

- [ ] **Step 1: 写失败测试**

`tests/packaging.test.ts`：把 `'./ai-sdk': 'ai-sdk'` 加进 `ENTRIES`，并把 `typesVersions` 期望值改为包含 `ai-sdk: ['./dist/ai-sdk.d.ts']`；新增断言 `peerDependencies.ai === '^7.1.5'`、`peerDependenciesMeta.ai.optional === true`。`tarball.test.ts` 的 `.d.cts` 名单加 `'ai-sdk'`。新文件 `tests/packaging/ai-sdk-entry.test.ts` 写 `keeps ai external to the adapter bundle only`：读 `dist/ai-sdk.js` 断言含 `from 'ai'`（或 `require('ai')`），读 `dist/index.js`、`dist/ai.js`、`dist/console.js`、`dist/foundation.js` 断言不含 `ai` 导入（用精确正则匹配 import/require 语句，避免普通单词误判）。

- [ ] **Step 2: 跑测试确认失败**

运行：`pnpm --filter motet-ui exec vitest run tests/packaging.test.ts`
预期：FAIL，`ENTRIES` 新增项对应的 `exports['./ai-sdk']` 未定义。

- [ ] **Step 3: 改构建与 manifest**

按 Interfaces 的精确值修改 `tsup.config.ts` 与 `package.json`；`description` 一句改为说明核心无聊天运行时、AI SDK 适配是可选入口（英文，措辞与 Task 4 统一后一致）。运行 `pnpm install` 更新 lockfile。

- [ ] **Step 4: 跑构建与打包测试**

运行：`pnpm --filter motet-ui build`、`pnpm --filter motet-ui exec vitest run tests/packaging.test.ts`、`pnpm --filter motet-ui test:packaging`
预期：全部 PASS；`dist/ai-sdk.{js,cjs,d.ts,d.cts}` 存在且都在 `npm pack --dry-run` 结果里。

- [ ] **Step 5: 验证 registry 不受影响（Review Focus 5）**

运行：`pnpm registry:build` 与 `pnpm --filter @motet-ui/registry test`
预期：仍生成 50 个 item；registry 的 build 测试（按 `pkg.dependencies` 推导每个 item 的依赖）通过，`registry/public/r/` 中无 `ai` 依赖项。

- [ ] **Step 6: 提交**

```bash
git add packages/motet-ui/tsup.config.ts packages/motet-ui/package.json packages/motet-ui/tests/packaging.test.ts packages/motet-ui/tests/packaging/tarball.test.ts packages/motet-ui/tests/packaging/ai-sdk-entry.test.ts pnpm-lock.yaml
git commit -m "feat(ai-sdk): ship the adapter as an optional subpath export"
```

---

### Task 3: agent-facing 边界与守护测试

**Files:**
- Modify: `AGENTS.md`
- Modify: `skills/motet/SKILL.md`
- Modify: `apps/docs/public/llms.txt`
- Modify: `apps/docs/tests/agent-entrypoints.test.ts`

**Interfaces:**
- Consumes: Task 2 的 `motet-ui/ai-sdk` 导入路径与 `ai` optional peer 事实。
- Produces: 三份入口统一陈述「核心入口无 runtime / 无 AI SDK 依赖；`motet-ui/ai-sdk` 是官方可选适配入口，需要宿主安装 `ai`」，并给出 `import { toMotetParts } from 'motet-ui/ai-sdk'`。

- [ ] **Step 1: 改守护测试断言（先写失败）**

在 `apps/docs/tests/agent-entrypoints.test.ts` 中，把两处 `/no adapter package|no chat runtime or adapter package/i` 改为断言新边界（如 `/core has no adapter|optional.*ai-sdk/i`，三份入口都要匹配），把 `/no AI SDK/i` 改为断言「核心无 AI SDK 依赖且 `motet-ui/ai-sdk` 为可选入口」的正则；保留 `@motet`、`REGISTRY_INDEX`、`no chat runtime`、`never|do not|must not` 等现有断言和所有 `check-export.mjs` 用例。给 `skills/motet/SKILL.md` 的用例增加 `toContain('motet-ui/ai-sdk')`。

- [ ] **Step 2: 跑测试确认失败**

运行：`pnpm --filter docs test`
预期：FAIL，三份入口尚无新边界措辞。

- [ ] **Step 3: 改写三份入口**

`AGENTS.md`：hard rule 改为禁止在**核心入口**（`index`/`ai`/`console`/`foundation`）加入 runtime、状态管理、网络层、AI SDK/LLM 依赖或适配包，明确允许 `./ai-sdk` 可选适配入口且 `ai` 必须是 optional peer；更新「What Motet is」段中「mapper 只是文档示例、不进包」与 repo map（增加新入口文件），保留「不加不存在的安装命令/CLI」等其余规则。`skills/motet/SKILL.md` 的「AI SDK messages」段改为安装 `ai` 并从 `motet-ui/ai-sdk` 导入 mapper，说明核心依赖不变。`apps/docs/public/llms.txt` 的引言和相应链接说明同步；链接仍指向真实存在的 en/zh 页面。

- [ ] **Step 4: 跑测试确认通过**

运行：`pnpm --filter docs test`
预期：全部 PASS（含 `check-export.mjs` 用例）。

- [ ] **Step 5: 提交**

```bash
git add AGENTS.md skills/motet/SKILL.md apps/docs/public/llms.txt apps/docs/tests/agent-entrypoints.test.ts
git commit -m "docs: describe the optional ai-sdk adapter in agent entrypoints"
```

---

### Task 4: 站点与 README 的统一描述

**Files:**
- Modify: `README.md`、`README.zh-CN.md`、`packages/motet-ui/README.md`
- Modify: `apps/docs/app/[lang]/layout.tsx`
- Modify: `apps/docs/public/index.html`（`description` 与 `og:description` 两处）
- Modify: `apps/docs/lib/home-copy.ts`（en 与 zh 的 `detail`）
- Modify: `apps/docs/content/en/index.mdx`、`apps/docs/content/zh/index.mdx`（frontmatter `description` 与正文里「片段」相关条目）
- Modify: `apps/docs/content/en/why-motet.mdx`、`apps/docs/content/zh/why-motet.mdx`（边界、取舍、When Motet is the wrong choice）
- Modify: `packages/motet-ui/package.json` 的 `description`（若 Task 2 的措辞需对齐）

**Interfaces:**
- Consumes: Task 2 的最终英文 `description` 措辞、Task 3 的边界说法。
- Produces: 所有在线文案一致表达「核心一个依赖、无聊天运行时；AI SDK 适配为 optional peer 的可选入口」；en 用英文、zh 用中文，`[#id]` 不变。

- [ ] **Step 1: 定稿一句英文描述并整批替换**

把 `No chat runtime or adapter package` / `no adapter package` 类表述统一改为核心无聊天运行时、AI SDK 适配为可选入口的一句英文；同步写入 `packages/motet-ui/package.json` 的 `description`、三个 README、`apps/docs/app/[lang]/layout.tsx`、`apps/docs/public/index.html` 两处 meta、`apps/docs/content/en/index.mdx` frontmatter、`apps/docs/public/llms.txt` 引言（如 Task 3 已改则对齐）、`apps/docs/lib/home-copy.ts` 的 en `detail`，并写对应中文到 `README.zh-CN.md` 与 zh `detail`、`apps/docs/content/zh/index.mdx` frontmatter。

- [ ] **Step 2: 改写 why-motet 与首页正文**

en/whymotet：边界与取舍两条改为「核心无适配；`motet-ui/ai-sdk` 是官方可选入口，需宿主安装 `ai`（optional peer），`useChat` 直接导入 mapper」；保留「one dependency」对默认安装成立的说法。en/zh `index.mdx` 正文中描述 parts 与「一个很小的映射函数」的条目改为指向新入口，两条语言各自表述。检查 `apps/docs/content/{en,zh}/index.mdx` 的 heading id 未变。

- [ ] **Step 3: 验证文档站**

运行：`pnpm --filter docs test`、`pnpm --filter docs build`
预期：全部 PASS，`check-export.mjs` 无报错，双语页面与 heading id 成对一致。

- [ ] **Step 4: 提交**

```bash
git add README.md README.zh-CN.md packages/motet-ui/README.md packages/motet-ui/package.json apps/docs/app/\[lang\]/layout.tsx apps/docs/public/index.html apps/docs/lib/home-copy.ts apps/docs/content/en/index.mdx apps/docs/content/zh/index.mdx apps/docs/content/en/why-motet.mdx apps/docs/content/zh/why-motet.mdx apps/docs/public/llms.txt
git commit -m "docs: update the library description for the optional adapter"
```

---

### Task 5: AI SDK 指南与子路径文档

**Files:**
- Modify: `apps/docs/content/en/ai-sdk.mdx`、`apps/docs/content/zh/ai-sdk.mdx`
- Modify: `apps/docs/content/en/getting-started.mdx`、`apps/docs/content/zh/getting-started.mdx`（`[#subpaths]` 表格）
- Modify: `examples/starter/README.md`

**Interfaces:**
- Consumes: Task 1 导出的 `toMotetParts`、`toToolCall`、`ChatUIMessage`、`ToMotetPartsOptions.toolKinds` / `thoughtFor`。
- Produces: 指南用 `import { toMotetParts, toToolCall, type ChatUIMessage } from 'motet-ui/ai-sdk'`；`#tools` 教宿主传 `toolKinds`；`#chat`/`#route`/`#process`/approve-deny 示例中的 `@/lib/to-motet-parts` 引用同步；heading id 全部不变。

- [ ] **Step 1: 改指南的 `#mapper` 章节（en）**

把 `lib/to-motet-parts.ts` 的整段 mapper 源码替换为安装说明（`ai` 由宿主安装，`^7.1.5`）与 `motet-ui/ai-sdk` 的导入示例，列出导出符号和 `toolKinds` / `thoughtFor` 两个 options；保留「映射表」「工具 part 先判 `isToolUIPart`」「sources 聚合」「时长来自 metadata」的解释，并把第一条改成描述适配器内部行为。保留 `ChatUIMessage` 作为 route handler 使用的便捷类型（从新入口导入）。

- [ ] **Step 2: 同步 zh 与其余代码块**

`apps/docs/content/zh/ai-sdk.mdx` 做同样的中文改写；两个语言的 `#chat`、`#route`、`#process`、`#tools` 的 approve/deny 示例里 `@/lib/to-motet-parts` 改为 `motet-ui/ai-sdk`，`toToolCall(part)` 改为 `toToolCall(part, { toolKinds })`（在示例中定义 `const toolKinds = { searchDocs: 'search', runQuery: 'code' } as const`，用指南自己的工具名）并在 `#tools` 解释 `kind` 的 map/回调两种写法与默认 `'api'`；`#process` 里的 `lib/to-motet-parts.ts` 代码块标题改为描述自定义 mapper 的写法（该段仍展示用户自己组装 `process` part，保持内容可用）。检查 `[#parts]`、`[#mapper]`、`[#chat]`、`[#route]`、`[#tools]`、`[#process]` 等 id 在 en/zh 一致。

- [ ] **Step 3: 子路径表与 starter README**

`getting-started.mdx` en/zh 的 `[#subpaths]` 表加一行 `motet-ui/ai-sdk`（说明需宿主安装 `ai`），表格说明文字相应更新；`examples/starter/README.md` 第 1 条「从指南复制 `lib/to-motet-parts.ts`」改为安装 `ai` 并导入 `motet-ui/ai-sdk`，后文 `toMotetParts(message)` 的用法保持可用。

- [ ] **Step 4: 验证文档站**

运行：`pnpm --filter docs test`、`pnpm --filter docs build`
预期：全部 PASS；`apps/docs/tests` 里对 en/zh 指南链接与 heading 的断言仍通过。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/content/en/ai-sdk.mdx apps/docs/content/zh/ai-sdk.mdx apps/docs/content/en/getting-started.mdx apps/docs/content/zh/getting-started.mdx examples/starter/README.md
git commit -m "docs(ai-sdk): document the official adapter entry"
```

---

### Task 6: changeset 与全量验证

**Files:**
- Create: `.changeset/<short-slug>.md`
- Modify: 若验证中发现遗漏，回到对应 Task 的文件修正

**Interfaces:**
- Consumes: Task 1–5 的全部改动。
- Produces: `minor` changeset 与一份跑完 CI 检查清单的验证结果。

- [ ] **Step 1: 写 changeset**

按 `.changeset/composer-mode-visibility.md`（git 历史）的格式创建 `---\n"motet-ui": minor\n---\n` 加一段面向消费者的中文/英文说明：新增 `motet-ui/ai-sdk` 可选入口，导出 `toMotetParts`、`toToolCall`、`ChatUIMessage`，`ai` 为 optional peer，核心依赖不变。

- [ ] **Step 2: 跑完整检查清单**

按 Global Constraints 的顺序运行 7 条命令，再加 `pnpm --filter docs test`；另用一次性消费者验证：`ai` 已安装时可 `import 'motet-ui/ai-sdk'` 并通过 `tsc --noEmit`，仅装 `motet-ui`（无 `ai`）时 `import 'motet-ui'` 仍可通过。
预期：全部 PASS；`git status --short` 中除计划内文件外，`examples/ai-sdk-chat` 与 `registry/public/r/*.json` 无意外改动。

- [ ] **Step 3: 提交**

```bash
git add .changeset/<short-slug>.md
git commit -m "chore: add changeset for the ai-sdk entry"
```
