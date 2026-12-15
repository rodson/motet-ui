# 设计：库内置 Markdown 渲染并默认开启（2026-12-15）

## 意图与原因

`examples/ai-sdk-chat` 的真实模型回答目前把 `**加粗**`、`1. 编号列表`、表格等语法原样
显示出来：`toMotetParts` 把模型文本映射成 `{ type: 'text' }`，而 `ChatMessage` 的
`renderText` 默认值是 `defaultRenderText`，即一个 `whitespace-pre-line` 的 `<span>`，只保留换行。

仓库原本的边界是「不内置 Markdown 渲染器，宿主通过 `renderText` 插槽自带」：写在
`AGENTS.md` 的 hard rule、中英 README、`skills/motet/SKILL.md`、`llms.txt`、双语组件文档和
`apps/docs/content/{en,zh}/ai-sdk.mdx` 的 `#render-text` 章节里；指南给出的示例就是
`react-markdown`。

仓库所有者明确决定推翻这条边界：**由库内置渲染器，且 `ChatMessage` 默认渲染 Markdown**。
和此前 `./ai-sdk` 入口一样，这是一次经确认的边界调整，不是局部修 bug；因此所有陈述旧边界的
文档必须一起改。

## 目标

- 不传任何新 prop 时，`ChatMessage` 的助手正文渲染 Markdown + GFM：标题、粗斜体、有序/无序
  及嵌套列表、链接、引用、行内代码、围栏代码块、表格、任务列表、删除线、分隔线。
- 两条安装路线一致：npm 包（`MotetProvider` / `.motet` + `data-mt-theme`）和 shadcn registry
  复制源码（`.dark`），Obsidian / Paper 两套主题都保持单色 `--mt-*` token 风格。
- `renderText` 插槽保留且优先：已传入自定义渲染器的宿主行为不变。
- 用户气泡保持纯文本；流式光标、复制行为、actions 的显隐时点不变。
- 默认不解析原始 HTML，不关闭 `react-markdown` 的 URL 清洗。
- 依赖、registry 产物、双语文档、agent-facing 入口、测试、changeset 全部同步；
  `CONTRIBUTING.md` 列出的每项 CI 检查通过。

## 非目标

- 不新增公开组件或公开 prop；Markdown 渲染器是 `ChatMessage` 的内部实现模块。
- 不改 `StreamingText`、`ThinkingAccordion`（「Thought」步骤仍是纯 label）、
  `ProcessTimeline.renderStepDetail`、`renderData`、`CodeBlock.highlight`。
- 不引入语法高亮库；围栏代码块仍交给 `CodeBlock` 自带的分词高亮。
- 不动 `motet-ui/ai-sdk` 适配器，核心入口仍不依赖 `ai`。
- 不改 `examples/ai-sdk-chat` 的依赖：`package.json` 固定 `motet-ui@0.5.0`（已发布版本），
  本次改动不会让这个示例立即变样；其 README 的 "No Markdown" 对该固定版本仍然成立。
- 不改 `REGISTRY_URL`、`check-export.mjs` 的检查、AI SDK 版本、导出入口结构。

## 反目标（即使技术上跑通也算失败）

- 破坏现有 `renderText` 用户，或把用户消息里的 `*` 意外渲染成格式。
- 允许原始 HTML 或 `javascript:` 链接进入 DOM。
- 出现硬编码品牌色、未 scoped 到 `.motet` / `.motet-*` 的 CSS、或写进 `base` / `utilities`
  层的规则；`AGENTS.md` 其余单色与分层规则依然有效。
- registry 安装得到的组件缺少新样式或缺少新依赖声明（`cssFromBase` 只把 standalone
  `.motet-*` 规则带进 `motet-theme`，`.motet .markdown h1` 这类根级规则会被丢掉）。
- `ai` 变成必需 peer，或核心 bundle 里出现 AI SDK。

## 仓库中已确认的约束

- `react-markdown@10.1.0`（peer `react >=18`）、`remark-gfm@4.0.1`（已在 workspace lockfile
  中，由 docs 依赖带入）。加入 `packages/motet-ui/package.json` 的 `dependencies`；
  `tsup.config.ts` 只 externalize `react`/`react-dom`/`ai`，但 tsup 默认会把
  `package.json` 的 `dependencies` 一并 externalize，因此 `dist` 不会把解析器打进去，
  宿主安装时由 npm 自动带入。用 `noExternal` 字面打进 `dist` 的做法已否决：registry 复制源码
  仍要声明依赖，两条路线会不一致。
- `registry/build.mjs` 把每个裸包导入映射到 `pkg.dependencies[name]`，缺失即抛错；
  `registry/transforms.mjs` 的 `rewriteImports` 把相对导入改成
  `@/components/motet/<file>` / `@/lib/motet/<file>`，并自动收集 `registryDependencies`。
  新内部模块会成为一个 `registry:ui`、`categories: ['internal']` 的 item，
  `chat-message` 自动依赖它。改完运行 `pnpm registry:build` 并同步到 `apps/docs/public/r/`。
- 样式链：`src/styles/base.css` → `components.motet-base` 层 → `dist/styles.css`；
  `@source '../**/*.tsx'` 决定哪些 utility class 被编译。有
  `styles-freshness`、`styles-pipeline`、packaging 与 tarball 测试守卫。
- `tests/ai/chat-message.test.tsx` 有一条
  `keeps pre-line with the default renderer only` 断言旧的默认渲染器，必须更新。
- 文档双语规则：`content/en/` 与 `content/zh/` 的每个页面、标题 id、预览和链接成对；
  公开 prop 说明在 `apps/docs/content/{en,zh}/components/props/ai.ts`。用户可见行为变更需要
  changeset（`pnpm changeset`）。`AGENTS.md` 要求边界变化时同步 agent-facing 入口。
- CI 顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、
  `pnpm --filter motet-ui test:packaging`、`pnpm --filter motet-ui build`、
  `pnpm registry:build`、`pnpm --filter docs build`（postbuild 跑 `check-export.mjs`），
  另有 `pnpm --filter docs test`。

## 考虑过的方案

| 方案 | 取舍 | 结论 |
| --- | --- | --- |
| **A. 加 `react-markdown` + `remark-gfm` 依赖，改 `ChatMessage` 默认值** | GFM 完整、默认不解析原始 HTML、与现有指南推荐一致；代价是多两个直接依赖及其传递依赖，registry item 自动声明它们，tsup 仍 externalize | **采纳** |
| B. 库内自写零依赖渲染器 | 不动 `package.json` 与体积，但 GFM / 嵌套 / 转义边界需自行实现和维护，功能面窄 | 否决 |
| C. 只在 `examples/ai-sdk-chat` 用 `renderText` 接入 | 库与边界零改动，改动最小；但不满足「库内置并默认支持」 | 否决 |
| D. tsup `noExternal` 把解析器打进 `dist` | npm 侧无外部依赖，但 registry 源码复制仍需依赖，路线不一致 | 否决 |

## 设计内容

### 1. 行为面

- 新增内部模块 `src/components/ai/markdown.tsx`（带 `'use client'`），导出供
  `chat-message.tsx` 内部使用的 `Markdown`。
- `ChatMessage` 不再把 `renderText` 的默认值写死为 `defaultRenderText`：显式传入
  `renderText` 时按原语义接管两种角色的文本；未传入时，**助手**文本用 Markdown，
  **用户**气泡仍用 `defaultRenderText`（`whitespace-pre-line` 的 `<span>`）。
  这样「默认开启 Markdown」与「用户输入的字面符号不被格式化」同时成立，且已用
  `renderText` 的宿主完全不受影响。
- 不新增 `markdown?: boolean` 之类的 prop。关闭方式就是现有的 `renderText` 插槽，
  双语文档给出一行纯文本渲染器的写法；`renderText` 的类型不变，只更新描述。

### 2. 渲染器

`Markdown` 接收 `text`，渲染 `<div className="motet-markdown">` 包裹的
`<ReactMarkdown remarkPlugins={[remarkGfm]}>`；照
`apps/docs/content/en/ai-sdk.mdx` 现有示例，用 `components.pre` 把围栏代码块交给
Motet 的 `CodeBlock`（从 `<code className="language-…">` 取语言，去掉结尾换行）。
不加 `rehype-raw`，不加自定义 `urlTransform`，不加自定义 `a`（链接保持默认同标签页打开）。
行内代码、表格、任务列表等元素靠 `.motet-markdown` 的 CSS 呈现。

### 3. 样式

在 `src/styles/base.css` 增加 **standalone**（以 `.motet-markdown` 开头）的规则，
覆盖标题、段落、列表、引用、链接、行内代码、表格、任务列表 checkbox、删除线、分隔线，
颜色只用 `--mt-text-*`、`--mt-border-*`、`--mt-bg-*`、`--mt-status-*`；首/尾元素做
margin 收敛，避免与 `ChatMessage` 的 `gap-3` 叠加。因为 `cssFromBase` 只把 standalone
`.motet-*` 规则写进 `motet-theme` 的 `css`，不能写成 `.motet .motet-markdown …`。
若需要 utility class，须经 `@source '../**/*.tsx'` 编译进 `components.motet`。

**单个换行保留（仓库所有者已确认）**：模型常用单换行分行，标准 Markdown 会将其折叠成空格。
选三个方案里的 ① —— `.motet-markdown { white-space: pre-line }` 保留单换行，
并给 `.motet-markdown pre` 覆盖回 `white-space: pre`，保持与旧 `defaultRenderText` 的
`whitespace-pre-line` 一致，且不新增 `remark-breaks` 这第三个依赖。否决 ②（加
`remark-breaks`，偏离方案 A 的两个依赖）与 ③（折叠单换行，模型回答会连成一行）。
CSS 规则同样必须是 standalone 的，才能进 registry 的 `motet-theme`。

### 4. 流式、复制与安全

- 每个流式 chunk 触发一次重新解析；未闭合的 `**`、围栏或表格暂时按字面文本显示，
  闭合后成格式，不为此加特殊修补。`StreamingCursor` 仍由 `ChatMessage` 追加在
  `renderText` 结果之后；因为 `.motet-markdown` 是块级容器，需要让光标仍贴在最后一行
  文字后面（流式状态下用 CSS 让最后一个子块 inline，列表/表格结尾时允许落到下一行），
  不新增组件或 prop。
- 「Copy」仍复制原始 Markdown 文本（`copyText` 拼接 `part.text`），不做格式转换。
- 安全边界：原始 HTML 默认转义为文本、`defaultUrlTransform` 保留；
  `SECURITY.md` 补上「默认 Markdown 渲染器属于库自有代码」这一受信任面。

### 5. 测试

- 新增 `tests/ai/markdown.test.tsx`：标题/粗体/列表、GFM 表格/任务列表/删除线、
  围栏代码块走 `CodeBlock`、原始 HTML 不进 DOM、`javascript:` 链接被清洗、
  流式半截围栏不抛错。
- 更新 `tests/ai/chat-message.test.tsx`：助手默认渲染 Markdown（`**x**` → `<strong>`）、
  用户气泡保持纯文本、显式 `renderText` 覆盖两种角色、流式光标仍在最后一个文本 part 之后；
  替换掉旧的 `whitespace-pre-line` 默认断言。
- 样式链、registry、packaging 的既有测试作为回归网；必要时补一条断言新 CSS 规则
  已进入 `components.motet-base` 与 `motet-theme`。
- CJS 入口：`react-markdown@10` / `remark-gfm@4` 均为 ESM-only，tsup 的 `.cjs` 产物会留下
  顶层 `require('react-markdown')`。仓库 engines 与本机 Node 22.23.4 支持 `require(esm)`
  （已实测），因此不改构建 format、不用 `noExternal`；在 `tests/build-output.test.ts`
  补一条明确用 `createRequire` 加载 `dist/index.cjs` 的断言，覆盖这条路径。低于
  Node 22.12 的 CJS 宿主不在本次支持范围内，需在文档中说明。

### 6. 同步清单

`packages/motet-ui/package.json`、`pnpm-lock.yaml`、`src/components/ai/markdown.tsx`、
`src/components/ai/chat-message.tsx`、`src/styles/base.css`、上述测试、`.changeset/` 新条目；
`AGENTS.md`、`README.md`、`README.zh-CN.md`、`packages/motet-ui/README.md`、
`skills/motet/SKILL.md`、`apps/docs/public/llms.txt`、`SECURITY.md`、
`apps/docs/content/{en,zh}/ai-sdk.mdx`（`#render-text` 改为「默认已开启 / 如何覆盖」）、
`{en,zh}/components/ai/chat-message.mdx`、`{en,zh}/components/props/ai.ts`
（移除 `renderText` 的 `default` 列，正文中英各写明「助手默认 Markdown、用户气泡纯文本」，
否则 `apps/docs/tests/props-sources.test.tsx` 会拿 source destructuring 对不上）、
`{en,zh}/why-motet.mdx`、`{en,zh}/index.mdx`、`{en,zh}/blocks/chat-page.mdx`，
以及 `pnpm registry:build` 生成的 `apps/docs/public/r/*.json`。

`apps/docs/components/home/chat-demo.tsx` 的自定义 `renderText`、`examples/starter`、
docs 的 TSX 预览与 `docs/assets/hero.png` / `apps/docs/public/og.png` 都不在范围内：
前两者保留了「已有宿主不受影响」的示例，图片未发生视觉变化，不重新录制。

## 已作出的判断（builder check 后定稿）

- 不导出 `Markdown`，不新增 prop；`renderText` 是唯一覆盖点。
- 用户气泡纯文本、Thought 步骤与 `StreamingText` 不变、复制原始 Markdown、链接同标签页。
- 依赖按仓库现有的 caret 范围风格固定（`^10.1.0` / `^4.0.1`）。
- `.motet-markdown` 的具体字号、间距以现有 `text-[14.5px] leading-[1.72]` 正文为基准。
- `examples/ai-sdk-chat` 保持 `motet-ui@0.5.0` 不动；发版后若要让示例立即生效，
  是另一次独立的版本同步，不在本次范围内。
