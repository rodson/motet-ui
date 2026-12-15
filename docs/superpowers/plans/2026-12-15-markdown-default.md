# 内置 Markdown 渲染默认开启 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 `ChatMessage` 的助手正文默认渲染 Markdown + GFM（内置 `react-markdown` / `remark-gfm`），npm 与 shadcn registry 两条路线、两套主题表现一致，并把所有陈述「不内置 Markdown 渲染器」的文档同步为新边界。

**Architecture:** 新增内部组件 `src/components/ai/markdown.tsx`，`ChatMessage` 未传 `renderText` 时按角色选择渲染器（助手 Markdown、用户纯文本）；样式以 standalone `.motet-markdown*` 规则写入 `src/styles/base.css`，从而同时进入 `dist/styles.css` 与 registry 的 `motet-theme`。随后更新守护测试、registry 产物、双语文档、agent-facing 入口与 changeset。

**Tech Stack:** React 19、TypeScript 5.7、`react-markdown@^10.1.0`、`remark-gfm@^4.0.1`、tsup（esm+cjs+dts）、vitest 5、Tailwind v4 PostCSS 管线、shadcn registry 生成器、Fumadocs 双语 MDX、changesets、pnpm 10 workspace。

**Spec:** `docs/superpowers/specs/2026-12-15-markdown-default-design.md`

## Global Constraints

- 文档与回复用中文；`docs/superpowers/` 下文档用中文；项目 en/zh 文档各自保持英文/中文；代码、标识符、提交信息保持英文。
- 依赖固定 `react-markdown: "^10.1.0"`、`remark-gfm: "^4.0.1"` 放在 `packages/motet-ui/package.json` 的 `dependencies`；**不**用 tsup `noExternal` 把解析器打进 `dist`、不改构建 format、不加第三个 Markdown 依赖（尤其 `remark-breaks`）。
- 不新增公开组件或公开 prop；`src/ai.ts`、`src/index.ts` 不导出 `Markdown`；`renderText?: (part: TextPart) => ReactNode` 类型不变。
- 单换行保留靠 `.motet-markdown { white-space: pre-line }` + `.motet-markdown pre { white-space: pre }`，不是 `remark-breaks`。
- `base.css` 新规则必须是以 `.motet-` 开头的 standalone 选择器（否则 `cssFromBase` 不会带进 `motet-theme`），颜色只用 `--mt-*` token，不写进 `base`/`utilities` 层。
- 用户气泡保持纯文本；`StreamingText`、`ThinkingAccordion`、`ProcessTimeline.renderStepDetail`、`CodeBlock.highlight`、`motet-ui/ai-sdk` 适配器都不改；Copy 仍复制原始 Markdown 文本。
- 不加 `rehype-raw`，不覆盖 `defaultUrlTransform`，不加自定义 `a`（链接同标签页打开）。
- `examples/ai-sdk-chat`（固定 `motet-ui@0.5.0`）、`examples/starter`、`apps/docs/components/home/chat-demo.tsx`、docs 预览与 `docs/assets/hero.png` / `apps/docs/public/og.png` 均不动。
- 双语文档：en/zh 页面、heading id（`[#id]`）、预览与链接成对同步；公开 prop 变更需测试、双语文档与 changeset。
- CI 顺序（`CONTRIBUTING.md`）：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm --filter motet-ui test:packaging`、`pnpm --filter motet-ui build`、`pnpm registry:build`、`pnpm --filter docs build`（postbuild 跑 `check-export.mjs`），另有 `pnpm --filter docs test`。
- 提交用 Conventional Commits，**不带** Co-Authored-By / Claude 署名。提交前暂存区已有用户自己的两处改动（`examples/ai-sdk-chat/src/App.tsx`、`examples/ai-sdk-chat/src/app.css`），每次提交都必须用 `git add <本任务显式路径>` + `git commit -m "..." -- <同样显式路径>` 限定路径，绝不把用户改动带进提交。
- Node ≥22.12（本机 22.23.4）的 `require(esm)` 已实测可用；CJS 入口靠它加载 ESM-only 依赖。

## Review Focus

1. 用户消息里含 `**bold**`、`*`、`[x](javascript:…)`：应逐字显示在气泡里，不生成 `<strong>` 或链接 → Task 3 的 `keeps user bubbles as plain text`。
2. 已传 `renderText` 的宿主（助手与用户、流式与非流式）：自定义渲染器必须完全接管，DOM 里不出现 `.motet-markdown` → Task 3 的 `lets renderText override both roles`。
3. 流式半截语法（未闭合 `**` / 围栏 / GFM 表格行）与原始 HTML、`javascript:` 链接：不崩、不注入元素、光标仍在末尾 → Task 1 的 `tolerates half-open markdown syntax`、`escapes raw html and unsafe urls` 与 Task 3 的 `marks the streaming text part for inline cursor placement`。
4. shadcn 路线安装 `chat-message` 后：新 `markdown` item 的依赖、`registryDependencies`、主题 CSS 与包源码 DOM 一致 → Task 4 的 `keeps markdown registry item and theme css`、`ChatMessage markdown parity`。
5. CJS 消费者 `require('motet-ui')`：ESM-only 依赖必须能被 `require(esm)` 解析 → Task 4 的 `loads the CJS entry with createRequire`。

## File Structure

| 文件 | 职责 |
| --- | --- |
| `packages/motet-ui/src/components/ai/markdown.tsx` | 唯一的 Markdown→React 渲染器：`react-markdown` + `remark-gfm`，围栏代码交给 `CodeBlock`；内部模块 |
| `packages/motet-ui/src/components/ai/chat-message.tsx` | 按角色选默认渲染器、`motet-markdown-streaming` 标记、其余行为不变 |
| `packages/motet-ui/src/styles/base.css` | `.motet-markdown*` 单色样式、单换行保留、流式光标位置 |
| `packages/motet-ui/tests/ai/markdown.test.tsx` | 渲染器语法/安全/半截语法用例 |
| `packages/motet-ui/tests/ai/chat-message.test.tsx` | 默认/覆盖/角色/复制/光标用例 |
| `packages/motet-ui/tests/styles-pipeline.test.ts`、`styles-freshness.test.tsx`、`build-output.test.ts` | 样式链与 CJS 入口守护 |
| `registry/tests/{build,parity,transforms}.test.mjs` | 新 item、主题 CSS、两条路线 DOM 一致 |
| `apps/docs/content/{en,zh}/…`、`apps/docs/tests/*` | 双语文档与 props 表 |
| `AGENTS.md`、README×3、`skills/motet/SKILL.md`、`llms.txt`、`SECURITY.md`、`.changeset/*` | 边界说明与发布条目 |

---

### Task 1: 依赖与内部 Markdown 渲染器

**Files:**
- Create: `packages/motet-ui/src/components/ai/markdown.tsx`
- Create: `packages/motet-ui/tests/ai/markdown.test.tsx`
- Modify: `packages/motet-ui/package.json`（`dependencies`）
- Modify: `registry/package.json`（`devDependencies` 加这两个包，供 `registry/.tmp/app` 的 compile/parity 测试解析裸导入）
- Modify: `pnpm-lock.yaml`（由 `pnpm install` 生成）

**Interfaces:**
- Consumes: `Markdown as ReactMarkdown` from `'react-markdown'`、`remarkGfm` from `'remark-gfm'`、`CodeBlock` from `'./code-block'`、`isValidElement` / `type ReactNode` from `'react'`。
- Produces: `export function Markdown({ text }: { text: string }): ReactNode`，渲染 `<div className="motet-markdown">` 包裹的 `<ReactMarkdown remarkPlugins={[remarkGfm]} components={{ pre }}>`；`pre` 用 `isValidElement<{ className?: string; children?: ReactNode }>(children)` 取 `language-([\w-]+)` 语言，返回 `<CodeBlock code={String(code?.children ?? '').replace(/\n$/, '')} language={language} />`，缺省语言 `'text'`。不导出到任何 barrel。

- [ ] **Step 1: 加依赖、安装、写失败测试**

`packages/motet-ui/package.json` 的 `dependencies` 加 `"react-markdown": "^10.1.0"`、`"remark-gfm": "^4.0.1"`；`registry/package.json` 的 `devDependencies` 按该文件现有的精确版本风格加 `"react-markdown": "10.1.0"`、`"remark-gfm": "4.0.1"`（供 `registry/.tmp/app` 的 compile/parity 测试解析裸导入）。仓库根运行 `pnpm install`。

`tests/ai/markdown.test.tsx` 用 `@testing-library/react` + vitest，import `Markdown` from `@/components/ai/markdown`，断言以下用例：
`renders headings, emphasis and lists`（`# Title` → `getByRole('heading', { level: 1 })`、`**bold**` → `STRONG`、`- a` → `LI`）；`renders gfm tables, task lists and strikethrough`（`<table>` / `<input type="checkbox">` / `<del>`）；`hands fenced code to CodeBlock`（```` ```ts\nconst a = 1\n``` ```` → `screen.getByText('ts')` 语言标签存在（DOM 文本是小写，大写由 `uppercase` class 呈现）、`expect(container).toHaveTextContent('const a = 1')`，且容器带 `.motet-markdown`）；`escapes raw html and unsafe urls`（输入 `<img src=x onerror=alert(1)>` 与 `[click](javascript:alert(1))`，断言 `container.querySelector('img')` 为 null、`<a>` 的 `href` 不是 `javascript:`、字面文本仍在）；`tolerates half-open markdown syntax`（输入 `'**unfinished'` 与 `'```ts\nconst a = 1'`，断言渲染不抛错且文本仍可见）。

- [ ] **Step 2: 跑测试确认失败**

运行：`pnpm --filter motet-ui exec vitest run tests/ai/markdown.test.tsx`
预期：FAIL，`@/components/ai/markdown` 不存在。

- [ ] **Step 3: 实现 `Markdown`**

按 Interfaces 的签名与 `apps/docs/content/en/ai-sdk.mdx` `#render-text` 现有 `pre` 示例实现，文件首行 `'use client'`。不加 `rehype-raw`、不加 `urlTransform`、不加自定义 `a`、不加 `remark-breaks`。

- [ ] **Step 4: 跑测试与类型检查确认通过**

运行：`pnpm --filter motet-ui exec vitest run tests/ai/markdown.test.tsx` 与 `pnpm --filter motet-ui typecheck`
预期：全部 PASS；`tsc --noEmit` 无错。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/components/ai/markdown.tsx packages/motet-ui/tests/ai/markdown.test.tsx packages/motet-ui/package.json registry/package.json pnpm-lock.yaml docs/superpowers/specs/2026-12-15-markdown-default-design.md docs/superpowers/plans/2026-12-15-markdown-default.md
git commit -m "feat(ai): add built-in markdown renderer" -- packages/motet-ui/src/components/ai/markdown.tsx packages/motet-ui/tests/ai/markdown.test.tsx packages/motet-ui/package.json registry/package.json pnpm-lock.yaml docs/superpowers/specs/2026-12-15-markdown-default-design.md docs/superpowers/plans/2026-12-15-markdown-default.md
```

---

### Task 2: Markdown 样式与样式链守护

**Files:**
- Modify: `packages/motet-ui/src/styles/base.css`
- Modify: `packages/motet-ui/tests/styles-pipeline.test.ts`
- Modify: `packages/motet-ui/tests/styles-freshness.test.tsx`
- Modify: `registry/tests/transforms.test.mjs`

**Interfaces:**
- Consumes: Task 1 的 `.motet-markdown` 容器；Task 3 将在流式文本 part 外层加类名 `motet-markdown-streaming`。
- Produces: standalone 规则 `.motet-markdown`（含 `white-space: pre-line`）、`.motet-markdown p` / `h1`…`h6` / `ul` / `ol` / `li` / `blockquote` / `a` / `code` / `pre`（覆盖回 `white-space: pre`）/ `table` / `th` / `td` / `hr` / `del` / `input[type='checkbox']`、`.motet-markdown > :first-child` / `> :last-child`，以及 `.motet-markdown-streaming .motet-markdown`（`display: contents`）、`.motet-markdown-streaming .motet-markdown > :last-child`（`display: inline`）。

- [ ] **Step 1: 写失败测试**

`styles-pipeline.test.ts`：新增 `ships markdown base rules in the motet-base layer`，用现有 `selectorsIn(shipped.root, 'components.motet-base')` 断言包含上述 4 个关键选择器，并断言 `.motet-markdown` 的 `white-space` 为 `pre-line`、`.motet-markdown pre` 为 `pre`。`styles-freshness.test.tsx`：加 `applies the markdown base rules`（渲染 `<div className="motet"><div className="motet-markdown" data-testid="md" /></div>`，`getComputedStyle(...).whiteSpace === 'pre-line'`）。`registry/tests/transforms.test.mjs` 的 `describe('cssFromBase')`：加 `ships markdown styles in the theme css`，读 `packages/motet-ui/src/styles/base.css` 传给 `cssFromBase`，断言 `result['@layer components']['.motet-markdown']['white-space'] === 'pre-line'` 且含 `.motet-markdown-streaming .motet-markdown` 键。

- [ ] **Step 2: 跑测试确认失败**

运行：`pnpm --filter motet-ui exec vitest run tests/styles-pipeline.test.ts tests/styles-freshness.test.tsx` 与 `pnpm --filter @motet-ui/registry test`
预期：FAIL，新选择器/声明尚未存在（`cssFromBase` 断言拿到 `undefined`）。

- [ ] **Step 3: 加 CSS**

在 `base.css` 写 Interfaces 列出的 standalone 规则；颜色仅用 `--mt-text-*` / `--mt-border-*` / `--mt-bg-*` / `--mt-status-*`；字号、行高以 `ChatMessage` 现有 `text-[14.5px] leading-[1.72]` 为基准；首/尾元素 margin 收敛，避免与 `gap-3` 叠加。不写 `.motet .motet-markdown …` 形式的根级选择器，不用 `@media`（`cssFromBase` 的 media 分支只允许 standalone 规则）。

- [ ] **Step 4: 跑测试与样式构建确认通过**

运行：`pnpm --filter motet-ui exec vitest run tests/styles-pipeline.test.ts tests/styles-freshness.test.tsx`、`pnpm --filter @motet-ui/registry test`、`pnpm --filter motet-ui build`
预期：全部 PASS；`styles: …/dist/styles.css (… bytes)` 字节数增大。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/styles/base.css packages/motet-ui/tests/styles-pipeline.test.ts packages/motet-ui/tests/styles-freshness.test.tsx registry/tests/transforms.test.mjs
git commit -m "feat(styles): style built-in markdown body" -- packages/motet-ui/src/styles/base.css packages/motet-ui/tests/styles-pipeline.test.ts packages/motet-ui/tests/styles-freshness.test.tsx registry/tests/transforms.test.mjs
```

---

### Task 3: `ChatMessage` 默认渲染切换

**Files:**
- Modify: `packages/motet-ui/src/components/ai/chat-message.tsx`
- Modify: `packages/motet-ui/tests/ai/chat-message.test.tsx`

**Interfaces:**
- Consumes: Task 1 的 `Markdown`、Task 2 的 `motet-markdown-streaming` 类名。
- Produces: `ChatMessageProps` 不变；移除 `renderText = defaultRenderText` 的 destructuring default，改在组件体内 `const renderPartText = renderText ?? (role === 'assistant' ? (part: TextPart) => <Markdown text={part.text} /> : defaultRenderText)`；用户路径与 `case 'text'` 都改用 `renderPartText`；文本 part 的外层 `div` 在 `streaming && index === lastTextIndex` 时加 `motet-markdown-streaming` 类（`cn` 合入）。`defaultRenderText` 保留，`copyText` 拼接逻辑不变。

- [ ] **Step 1: 写失败测试**

在 `tests/ai/chat-message.test.tsx`：把 `keeps pre-line with the default renderer only` 换成
`renders assistant markdown by default`（`content="**bold**"` → `getByText('bold').tagName === 'STRONG'`，`container.querySelector('.motet-markdown')` 非 null）；
新增 `keeps user bubbles as plain text`（`role="user" content="**bold**"` → `screen.getByText('**bold**')`，`.whitespace-pre-line` 存在、`.motet-markdown` 为 null）；
`lets renderText override both roles`（两种角色传 `renderText={(p) => <p data-testid="custom">{p.text}</p>}`，断言 `.motet-markdown` 为 null）；
`marks the streaming text part for inline cursor placement`（`streaming` 时文本 part 外层有 `motet-markdown-streaming`，非流式时没有）；
`copies raw markdown source`（照文件里现有 `vi.stubGlobal`/clipboard mock 风格，点 Copy 后 `writeText` 收到 `'**bold**'`）；
更新 `appends exactly one cursor, after the last text part, while streaming`：光标不再是 `<p>` 的兄弟，改断言 `.motet-markdown` 的外层容器包含唯一 `.motet-streaming-cursor`，且光标在 DOM 顺序上位于最后一个文本 part 之后。其余既有断言保持通过。

- [ ] **Step 2: 跑测试确认失败**

运行：`pnpm --filter motet-ui exec vitest run tests/ai/chat-message.test.tsx`
预期：FAIL，`renders assistant markdown by default` 断言 `<strong>` 不存在；旧的 cursor 断言也可能失败。

- [ ] **Step 3: 改 `ChatMessage`**

按 Interfaces 实现；不新增 props、不改 `renderText` 类型、不动 `copyText`、不动 `StreamingCursor` 组件、不动 user/assistant 分支结构。

- [ ] **Step 4: 跑测试与类型检查确认通过**

运行：`pnpm --filter motet-ui exec vitest run tests/ai/chat-message.test.tsx tests/ai/markdown.test.tsx` 与 `pnpm --filter motet-ui typecheck`
预期：全部 PASS；`tsc --noEmit` 无错。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/components/ai/chat-message.tsx packages/motet-ui/tests/ai/chat-message.test.tsx
git commit -m "feat(ai): render assistant text as markdown by default" -- packages/motet-ui/src/components/ai/chat-message.tsx packages/motet-ui/tests/ai/chat-message.test.tsx
```

---

### Task 4: 构建产物、registry 与 CJS 守护

**Files:**
- Modify: `packages/motet-ui/tests/build-output.test.ts`
- Modify: `registry/tests/build.test.mjs`
- Modify: `registry/tests/parity.test.mjs`
- Generated (gitignored, 不提交): `registry/public/r/*.json`、`apps/docs/public/r/*.json`

**Interfaces:**
- Consumes: Task 1–3 的源码、样式与两个新依赖。
- Produces: `createRequire(import.meta.url)` 能加载 `dist/index.cjs`；registry 的 `markdown` item（`registry:ui`、`categories: ['internal']`、`dependencies` 排序后为 `['react-markdown@^10.1.0', 'remark-gfm@^4.0.1']`）；`chat-message` 的 `registryDependencies` 含 `${BASE_URL}/r/markdown.json`；item 总数 50 → 51。

- [ ] **Step 1: 写失败测试**

`build-output.test.ts` 加 `loads the CJS entry with createRequire`：`createRequire(import.meta.url)(join(packageRoot, 'dist/index.cjs'))` 得到对象，断言 `typeof .cn === 'function'` 且 `typeof .ChatMessage !== 'undefined'`（ESM-only 依赖通过 Node 22 的 `require(esm)` 解析）。
`registry/tests/build.test.mjs` 加 `keeps markdown registry item and theme css`：断言 `items['markdown'].type === 'registry:ui'`、`categories` 为 `['internal']`、`dependencies` 等于上面两个带版本的值、`items['chat-message'].registryDependencies` 含 `.../r/markdown.json`，并从 `items['motet-theme'].css['@layer components']` 读 `.motet-markdown` 的 `white-space`。
`registry/tests/parity.test.mjs` 的 ChatMessage 用例集里加 `ChatMessage markdown parity`：用 `expectParity(pkgChatMessage.ChatMessage, regChatMessage.ChatMessage, { id:'m', role:'assistant', content:'**bold**' }, ['<strong>'])`。

- [ ] **Step 2: 跑测试确认失败**

运行：`pnpm --filter motet-ui build && pnpm --filter motet-ui exec vitest run tests/build-output.test.ts` 与 `pnpm --filter @motet-ui/registry test`
预期：这两个测试此刻很可能已经 PASS —— `global-setup.mjs` 每次都从当前源码重新生成 registry，
Task 1–3 的代码已就位，dist 也是新构建的。记录真实结果即可，不要为了「必须红」制造假失败；
若 FAIL，按报错定位到对应任务修好再继续。

- [ ] **Step 3: 生成并同步 registry 产物**

仓库根运行 `pnpm registry:build`，再运行 `pnpm --filter docs exec node scripts/sync-registry.mjs`（或 `pnpm --filter docs build` 自带的同步步骤）把 `registry/public/r/` 复制到 `apps/docs/public/r/`。确认 `r/markdown.json` 与 `r/chat-message.json` 存在且 `registry.json` 列出 51 个 item；不手工编辑这些 JSON。

- [ ] **Step 4: 跑全套打包、registry、库测试**

运行：`pnpm --filter motet-ui test:packaging`、`pnpm --filter @motet-ui/registry test`、`pnpm --filter motet-ui test`
预期：全部 PASS；`npm pack --dry-run` 声明的 target 齐全；`compile.test.mjs` 的 `tsc -p .tmp/app/tsconfig.json` 退出码 0；`parity.test.mjs` 新用例通过。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/tests/build-output.test.ts registry/tests/build.test.mjs registry/tests/parity.test.mjs
git commit -m "test: cover markdown build and registry output" -- packages/motet-ui/tests/build-output.test.ts registry/tests/build.test.mjs registry/tests/parity.test.mjs
```

---

### Task 5: 双语文档内容同步

**Files:**
- Modify: `apps/docs/content/en/ai-sdk.mdx`、`apps/docs/content/zh/ai-sdk.mdx`（`text` 行「`renderText`, plain text by default」→ Markdown 默认；`## Markdown with renderText [#render-text]` / `## 用 renderText 渲染 Markdown [#render-text]` 及其 156–195 行代码块，改成「已默认开启 / 如何用 `renderText` 覆盖或恢复纯文本」，heading id 两种语言都保留 `[#render-text]`）
- Modify: `apps/docs/content/{en,zh}/components/ai/chat-message.mdx`（第 44 行与第 76 行附近的「默认纯文本 / 需要 Markdown 时传入 `renderText`」）
- Modify: `apps/docs/content/{en,zh}/components/props/ai.ts`（`renderText` 行去掉 `default: 'defaultRenderText'`，描述改为「助手默认 GFM Markdown、用户气泡纯文本；传入即接管两种角色」，en 英文 zh 中文；`name`/`type`/`required` 不变）
- Modify: `apps/docs/content/{en,zh}/why-motet.mdx`、`index.mdx`、`blocks/chat-page.mdx`（所有「不内置 Markdown 渲染器 / no Markdown renderer」与「默认只保留换行」措辞）
- Test: `pnpm --filter docs test`

**Interfaces:**
- Consumes: Task 3 的实际默认行为与 `renderText` 插槽语义；Task 1 的两个依赖名仅用于说明（不要求宿主再自己安装 `react-markdown`）。
- Produces: en/zh 成对页面与成对 `[#id]`；`apps/docs/tests/props-sources.test.tsx` 不再为 `renderText` 校验 destructuring default（行内无 `default` 即跳过）；`apps/docs/tests/content-coverage.test.tsx` 的清单不变。

- [ ] **Step 1: 改 AI SDK 指南与组件页**

按 Files 的描述逐页成对改写；`#render-text` 章节保留一个「恢复纯文本」的 `renderText={(part) => <span className="whitespace-pre-line">{part.text}</span>}` 一行示例，并说明围栏代码已交给 `CodeBlock`、单换行保留、流式光标位置；en 用英文、zh 用中文，不互相复制。

- [ ] **Step 2: 改 props 表与其余页面**

按 Files 去掉两处 `default: 'defaultRenderText'` 并改描述；同步 `why-motet` / `index` / `blocks/chat-page` 的定位措辞。公共 API 没新增 prop，因此 `RULINGS_INVENTORY` 与 `NOT_PAGES` 不动。

- [ ] **Step 3: 跑 docs 测试与构建**

运行：`pnpm --filter docs test` 与 `pnpm --filter docs build`
预期：全部 PASS；`props-sources`、`content-coverage`、`ai-previews`、`check-export.mjs` 无新增失败。

- [ ] **Step 4: 提交**

```bash
git add apps/docs/content/en/ai-sdk.mdx apps/docs/content/zh/ai-sdk.mdx apps/docs/content/en/components/ai/chat-message.mdx apps/docs/content/zh/components/ai/chat-message.mdx apps/docs/content/en/components/props/ai.ts apps/docs/content/zh/components/props/ai.ts apps/docs/content/en/why-motet.mdx apps/docs/content/zh/why-motet.mdx apps/docs/content/en/index.mdx apps/docs/content/zh/index.mdx apps/docs/content/en/blocks/chat-page.mdx apps/docs/content/zh/blocks/chat-page.mdx
git commit -m "docs: document the built-in markdown default" -- apps/docs/content/en/ai-sdk.mdx apps/docs/content/zh/ai-sdk.mdx apps/docs/content/en/components/ai/chat-message.mdx apps/docs/content/zh/components/ai/chat-message.mdx apps/docs/content/en/components/props/ai.ts apps/docs/content/zh/components/props/ai.ts apps/docs/content/en/why-motet.mdx apps/docs/content/zh/why-motet.mdx apps/docs/content/en/index.mdx apps/docs/content/zh/index.mdx apps/docs/content/en/blocks/chat-page.mdx apps/docs/content/zh/blocks/chat-page.mdx
```

---

### Task 6: 边界说明、agent-facing 入口与 changeset

**Files:**
- Modify: `AGENTS.md`（第 58 行 hard rule 的「no Markdown renderer or syntax highlighter bundled (use `renderText` / `highlight` slots)」→ 内置 Markdown 默认开启、插槽仍可覆盖、仍不内置语法高亮器；第 16 行 `50 registry items` → `51`）
- Modify: `README.md`、`README.zh-CN.md`、`packages/motet-ui/README.md`（所有「不内置 Markdown 渲染器 / no Markdown renderer bundled」措辞；保留 `renderText` 作为回调 prop 的 SSR 说明）
- Modify: `skills/motet/SKILL.md`（第 71 行「Markdown goes through `renderText`」与第 55 行 `all 50 items`）
- Modify: `apps/docs/public/llms.txt`（第 3 行边界描述补一句默认 Markdown；第 25 行 `all 50 items` → `all 51 items`）
- Modify: `SECURITY.md`（第 23 行受信任面补上默认 Markdown 渲染器）
- Create: `.changeset/<短名>.md`（`'motet-ui': minor`，从消费者角度描述默认 Markdown 与 `renderText` 覆盖）
- Test: `pnpm --filter docs test`（`agent-entrypoints.test.ts`）

**Interfaces:**
- Consumes: Task 5 定稿的边界措辞；Task 4 确认的 51 个 registry item。
- Produces: `AGENTS.md`、`skills/motet/SKILL.md`、`llms.txt` 仍含 `no chat runtime`、`no adapter in the core`、`motet-ui/ai-sdk`、`@motet` 等 `agent-entrypoints.test.ts` 断言的字样；`AGENTS.md` 保留「不新增 runtime / AI SDK 依赖到核心入口」硬规则与 CI 清单。

- [ ] **Step 1: 同步边界文案与数量**

按 Files 逐项改写；README 中英各自保持语言；不改动 `examples/ai-sdk-chat/README.md`（它固定 0.5.0，"No Markdown" 对该版本仍成立）。

- [ ] **Step 2: 写 changeset**

新建 `.changeset/markdown-default.md`：`---\n'motet-ui': minor\n---\n` 后跟一段英文说明（默认渲染 Markdown + GFM、用户气泡纯文本、`renderText` 可覆盖、新增两个依赖）。不改 `CHANGELOG.md` 根文件与版本引用（版本 PR 才同步）。

- [ ] **Step 3: 跑 agent-entrypoints 与 docs 测试**

运行：`pnpm --filter docs test`
预期：PASS；特别确认 `agent-entrypoints.test.ts` 的 `no chat runtime` / `no adapter in the core` / `no AI SDK dependency in the core entries` 断言仍成立。

- [ ] **Step 4: 提交**

```bash
git add AGENTS.md README.md README.zh-CN.md packages/motet-ui/README.md skills/motet/SKILL.md apps/docs/public/llms.txt SECURITY.md .changeset/markdown-default.md
git commit -m "docs: sync the built-in markdown boundary" -- AGENTS.md README.md README.zh-CN.md packages/motet-ui/README.md skills/motet/SKILL.md apps/docs/public/llms.txt SECURITY.md .changeset/markdown-default.md
```

---

### Task 7: 全量验证

**Files:** 无新增改动（仅验证；若发现问题回到对应任务修）

**Interfaces:**
- Consumes: 全部任务产物；用户自己的两处暂存改动保持不变。

- [ ] **Step 1: 按 CI 顺序跑完整检查**

依次运行：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm --filter motet-ui test:packaging`、`pnpm --filter motet-ui build`、`pnpm registry:build`、`pnpm --filter docs build`、`pnpm --filter docs test`。
预期：全部 PASS；`check-export.mjs` 不报缺失 `r/*.json`；`styles: …` 输出包含新规则；`npm pack --dry-run` 无缺件。

- [ ] **Step 2: 检查工作区与提交历史**

运行 `git status --short` 与 `git log --oneline -7`。预期：只剩用户原有的两处暂存改动（`examples/ai-sdk-chat/src/App.tsx`、`examples/ai-sdk-chat/src/app.css`）与 gitignored 的生成产物；本次 6 个提交都未包含它们。逐条对照 Spec 的「同步清单」确认无遗漏。

- [ ] **Step 3: 汇报验证结果**

把每条命令的实际输出结论写进回复；任何 FAIL 都要如实报告并回到对应任务修复后再跑，不跳过。
