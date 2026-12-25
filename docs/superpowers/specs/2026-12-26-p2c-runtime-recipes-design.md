# 2026-12-26 P2-c 运行时 recipe 与步骤主体展示设计

## 意图与为什么

长期目标仍是 GitHub 1000 star。当前 `main` 为 `5e1828b`（交接文档），39 个组件（20 foundation / 9 AI / 10 console）、62 个 registry 项，0.8.0 未发布，1 star。交接文档把 P2-c 定为下一批，方案 A（纯文档 recipe 批）为用户已选。

现在的受众被"只有一种接法"卡住：文档、`skills/motet/SKILL.md` 与 `apps/docs/public/llms.txt` 都只把 `motet-ui/ai-sdk` 的 `toMotetParts` 作为把一轮 agent 回合接到 `ChatMessage` 的示例，其它 runtime 只在 `why-motet.mdx` 得到一句"可以自己接"。`AGENTS.md` 硬规则不允许新增 adapter 包，核心 entries 不得引入 runtime / 状态管理器 / 网络层 / AI SDK 依赖，因此"扩大受众"只能走文档：把宿主自己写 mapper 从一句承诺变成可照抄的映射契约，并给出几个具名 runtime 的事件入口在哪里。

另一半说服力来自 coding-agent 场景：`ProcessStepKind` 已有 `edit` / `command` 等 11 种，`renderStepDetail`（`ChatMessage` 转发给 `ProcessTimeline.renderDetail`）是现成的宿主槽位，`CodeBlock` 有 `highlight` 槽位且未知语言回落纯文本。但文档只演示了用 `renderDetail` 复用 Markdown 渲染器，没有"文件 diff / 终端输出"这样的宿主主体展示。`artifact` 分段虽然已有纯文本 diff，那是产物卡片，不是过程步骤主体；两者互补而非重复。

## 目标

1. 新增一对顶层指南 `apps/docs/content/{en,zh}/agent-runtimes.mdx`，进双语 `meta.json` 的 Guides / 指南段；en/zh 页面、标题、heading id (`[#id]`)、链接与 preview 一一对应，中文不复制英文。
2. 指南包含：一份"任意 runtime 事件 → 七种 part / 十一种 kind"的映射契约；一个宿主侧自定义 mapper 的 reducer 片段；LangGraph、Mastra、OpenAI Agents SDK 三个具名章节（事件入口 + 上游官方链接 + 如何落到契约）；`renderStepDetail` 的"文件 diff / 终端输出"recipe；边界说明（不新增 adapter 包、不改 `toMotetParts`、不改 public API）。
3. 一对可运行的 `<Preview>`：一个 `ChatMessage`，其 `process` 步骤通过 `renderStepDetail` 展开出文件 diff 与终端输出，中英文案随 locale；宿主组件只存在于 docs preview 代码里，不进库。
4. 入口同步：`apps/docs/public/llms.txt`（中英各一条新指南链接 + 一句"宿主可自写 mapper"说明）、`skills/motet/SKILL.md`、`AGENTS.md`；`meta.json` 双语；`index.mdx`（含 Next steps 卡片）、`why-motet.mdx`、`ai-sdk.mdx` 双语交叉链接。
5. 测试：新指南的 heading id / 双语内容 / meta 结构 / 入口链接断言；preview 的展开主体与回落行为断言；现有测试不破。
6. 全量校验通过：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`（含 `check-export.mjs`）、`pnpm --filter docs test`。基线已实测全绿：`check-export` 报 98 docs pages / 63 registry files，新增一对页面后应为 100 / 63。

## 非目标

- 不新增 adapter 包、不改 `motet-ui/ai-sdk` 与 `toMotetParts`、不改库源码、不改 public API/props、不加 changeset（docs-only）、不动 registry 生成器或 `apps/docs/public/r/*.json`（库源码无变化，`registry:build` 输出应不变，项数仍 62）。
- 不新增任何依赖：不把 LangGraph / Mastra / OpenAI Agents SDK 装进任何 `package.json`，不把它们的类型 import 进 docs 测试或 preview；不写这些 SDK 的安装命令（硬规则禁止发明仓库里不存在的安装命令/CLI）。
- 不做 P2-d（deferred minor，本机 `/tmp/motet-*-rollup.txt` 与 `.superpowers/sdd/` 清单已不在）、P2-a2（控制台图表）、starter 批次（等 0.8.0 发布）。
- 不发版本、不 push、不改 GitHub 描述、不发帖；不动 `hero.png` / `demo.gif` / `examples/*`。
- 不改 `REGISTRY_URL`、不削弱 `check-export.mjs`；不改两条主题机制互斥的说明；不改组件页 props 表（`props-sources.test.tsx` 的断言面不扩）。

## 反目标

- 把 recipe 写成"Motet 支持 LangGraph/Mastra/OpenAI Agents SDK"的适配承诺，或让文档代码片段看起来像库里导出的 API。
- 抄一份未经核对的上游 SDK 教程：编造方法名、事件名、payload 字段或版本，或在没有上游链接的情况下给出大段 SDK 专属代码。
- 英文页改了中文页没改；中文页直接复制英文句子；新页面没进 `meta.json` 或没进 `llms.txt` 而被 `agent-entrypoints.test.ts` 的 URL 检查漏掉。
- 为了展示 diff/终端输出而加 `ProcessStepKind` 的 `diff` / `terminal`、内置渲染器或高亮器，或在宿主组件里解析 raw HTML / 加载远程图片 / 引入品牌色。
- 让 preview 或 recipe 发起网络请求、引入状态管理器或依赖 `window` / `document` 才能渲染。

## 约束

- `AGENTS.md` 硬规则与 copy/样式规则全部沿用：单色 `--mt-*`；`.motet` 作用域与层顺序；不捆绑语法高亮器（用 `highlight` 槽位）；不解析 raw HTML；唯一 `<img>` 是 `sources` favicon；短描述性文案；渲染不碰 `window` / `document`；键盘/ARIA。
- 双语：`content-coverage.test.tsx` 要求 en/zh 同页、heading id 序列一致、`meta.json` 结构一致；`agent-entrypoints.test.ts` 要求 `llms.txt` 里每个 `/en|zh/docs/...` 链接都有真实 MDX 页；`check-export.mjs` 会检查每个 MDX 页都导出为静态页、以及页面里宣传的 registry URL 都存在。
- 入口一致性：`AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt` 里关于"宿主可自写 mapper / 可选的 ai-sdk 适配入口"的说法要与新指南一致，不改变"核心无 adapter、无 chat runtime、`ai` 为 optional peer"的既有边界文字。
- 具名 runtime 章节的事实来源为上游官方文档，须在设计中记录已核对的 API 名与链接；不确定的部分写成"入口在哪里 + 官方链接 + 落到通用契约"，不写未经验证的字段级代码。
- **语言与版本基准（我的决定）**：三个具名章节一律取 TypeScript / JavaScript 官方资料（LangGraph.js 的 `@langchain/langgraph`、Mastra 的 TS `@mastra/core`、OpenAI Agents SDK 的 TS `@openai/agents`），不写 Python 入口；理由是受众为 React / Next.js 宿主，Motet 不提供 SSR 之外的服务端 runtime。核对记录按"API 名 + 官方 URL + 核对日期"留在设计与计划里，不宣称钉死上游版本。
- **核对闸门**：实施前先查三份上游官方文档并把已核对的方法/事件名与 URL 写进本设计的"已核对事实集"；核对不到的部分按"入口说明 + 官方链接 + 落到通用契约"写，片段里不出现未核对的 SDK 专属调用。任务 review 以此为证据判定"未编造 API"。
- 校验顺序与提交信息：以上六条命令；提交信息不加 Co-Authored-By / Claude attribution 行。

## 方案

**A. 纯文档 recipe 批（用户已选）**：新增 en/zh 成对的 runtime 指南与 `renderStepDetail` 的"文件 diff / 终端输出"展示 recipe，同步三个 agent 入口、meta.json、preview 与测试。不扩 public API、不加 adapter 包，靠"具名 runtime 被搜到 + 通用契约兜住自定义 mapper"扩大受众。

A 内部曾有三种走法：**1** 只写通用 mapper 指南（准确性最好但曝光弱）、**2** 只写 1–2 个具名 runtime 指南（曝光强但缺自定义兜底）、**3** 一份指南收"通用契约 + 具名 runtime 小节 + diff/终端 recipe"（导航只加一项、维护集中）。用户按 A 推荐进行，我采用 **3**，理由见意图：曝光与自定义兜底都要，且避免再开一对页面。

交接文档已排除的另两条仍然排除：**B** 给 `ProcessStepKind` 加 `diff` / `terminal` 并内置渲染（public API 变更、双语 props、registry、changeset，且与 `highlight` / `renderStepDetail` 槽位重复）；**C** 只写 runtime recipe（丢掉 coding-agent 最直观的说服力）。

## 具体设计

### 新指南的页面结构

`content/{en,zh}/agent-runtimes.mdx`，en 标题 "Agent runtimes"，zh 标题 "接入 agent 运行时"；frontmatter 各有本地语言的 description；顶部 `import { RuntimeRecipesTurn } from '@/components/previews/guides'` 与一个 `<Preview>`。en/zh 的 `[#id]` 序列必须完全相同，建议：`[#contract]`（映射契约）、`[#custom-mapper]`（自定义 mapper）、`[#langgraph]`、`[#mastra]`、`[#openai-agents]`、`[#step-detail]`（文件 diff 与终端输出）、`[#boundaries]`（边界）。

- **映射契约**：一张表，把任意 runtime 的事件/消息形状落到 Motet 的 typed 数据：文本增量合并进一个 `text` part；推理/思考 → `kind: 'thinking'` 步骤；工具调用开始 → `process` 步骤（`kind` 从 `command` / `edit` / `read` / `search` / `toolCall` / `skill` 里选，`status: 'running'`，`badge` / `meta` 放工具名与一行参数）；工具结果 → `status` 改 `done` / `error`，`detail` 或 `sections` 放输入/输出/错误；子代理事件 → `kind: 'agent'` 步骤的 `children`（`MAX_STEP_DEPTH` 有界）；计划更新 → `plan` part（整份快照）；产物/文件 → `artifact` / `file` part；引用 → `sources` part；运行中用户插话 → `interjection` part；待审批 → `status: 'waiting'` 并链到 `ai-sdk.mdx#approval` 的 `ToolApproval` recipe。明确"一轮回合只有一个 `process` part，步骤按发生顺序追加"，以及 `durationSeconds` / `status: 'running' | 'done'` 由宿主的流状态决定。
- **自定义 mapper**：一段宿主侧 `reduce` 或 `appendEvent(parts, event)` 片段，只 import `motet-ui` 的类型（`ChatMessagePart` / `ProcessStep`），展示"文本增量合并、工具开始追加步骤、结果按 id 回填、返回 `undefined` 回落默认主体"；说明 `toMotetParts` 只对 AI SDK `UIMessage` 有效，其它 runtime 用这份契约自己写，Motet 不发起请求、不保存消息。
- **三个具名 runtime 章节**：每节说明事件从哪里来（已核对的方法/事件名 + 官方链接）、最小 2–4 行接入片段（不 install、不 import 该 SDK 的类型到 docs 代码）、以及"把这些事件按上表折叠"的一两句说明。章节里不宣称 Motet 提供该 SDK 的适配器，也不写版本敏感的 payload 全量字段。
- **文件 diff / 终端输出 recipe**：宿主代码 `renderStepDetail={(step) => ...}`，按 `step.kind` 分派：`edit` 返回用 `CodeBlock`（`language="diff"`，未知语言回落纯文本、不捆绑高亮器）画的带文件路径与 `+` / `-` 行的 diff；`command` 返回终端输出（`CodeBlock` 或 `--mt-*` 令牌下的等宽 `<pre>`）；其它 kind / 无主体时返回 `undefined` 以保留 `sections` 与纯文本 `detail`。写明：`renderStepDetail` 只对带 `detail` 或 `sections` 的可展开步骤调用，优先于 `sections` 与纯文本；展开按钮的 `aria-expanded` / `aria-controls` 与 `role="region"` 仍由库负责；`artifact` 分段的纯文本 diff 是另一条路，`CodeBlock` 的 `highlight` 槽位是宿主已有的高亮器入口。
- **边界**：核心 entries 不含 adapter / runtime / 状态管理器 / 网络层；`ai` 是 optional peer、`motet-ui/ai-sdk` 是唯一适配入口；recipe 与 preview 都是宿主代码；`toMotetParts` 与本批无关。

### 已核对事实集（2026-12-25，上游官方文档）

三个具名章节只用下面已核对的 TS/JS API 名与官方链接；加这段是为了让任务 review 有"未编造 API"的证据，也让指南的外链有出处。核对方式是只读抓取官方站点文档（含 `.md` / `llms-full.txt`）；WebSearch 后端当时报 400，结论不依赖搜索摘要。

- **LangGraph.js**：`graph.stream(inputs, { streamMode })` 是当前推荐；`streamMode` 取 `values | updates | messages | custom | tools | debug`，多模式产出 `[mode, chunk]`，加 `subgraphs: true` 产出 `[namespace, mode, chunk]`；`messages` 是 `[token, metadata]`，`AIMessageChunk.isInstance(token)` / `token.text` / `token.tool_call_chunks`；`tools` 模式（需 `@langchain/langgraph>=1.2.0`）的 `chunk.event` 为 `on_tool_start | on_tool_event | on_tool_end | on_tool_error`，带 `name` / `toolCallId` 与 `input` / `data` / `output` / `error`；React 侧 `useStream`（`@langchain/langgraph-sdk/react`）给 `toolProgress`。**`streamEvents` 已弃用并迁移到 `stream()`，指南不得用它；`on_chain_stream` 不出现在当前 `stream()` 文档里。** 链接：https://docs.langchain.com/oss/javascript/langgraph/streaming 、https://docs.langchain.com/oss/javascript/migrate/event-streaming 。
- **Mastra**：`Agent`（`@mastra/core/agent`）、`createTool`（`@mastra/core/tools`）；`await mastra.getAgent('id').stream(messages)` 返回 `MastraModelOutput`，有 `textStream` / `fullStream`（`ReadableStream<ChunkType>`）/ `steps` / `getFullOutput()`；chunk 基础字段 `type` / `runId` / `from` / `payload`，类型含 `text-delta`（`payload.text`）、`tool-call`（`toolCallId` / `toolName` / `args`）、`tool-result`（`result` / `isError`）、`step-start` / `step-finish` 等，官方说明清单不穷尽；AI SDK 桥接是 `toAISdkStream(..., { from: 'agent', version: 'v7' })`（`@mastra/ai-sdk`）。**当前官方文档没有 `streamVNext()`，不写它；桥接版本敏感，只作为"已有 AI SDK 路线"的一句提示。** 链接：https://mastra.ai/docs/agents/streaming 、https://mastra.ai/reference/streaming/ChunkType 、https://mastra.ai/reference/streaming/agents/MastraModelOutput 。
- **OpenAI Agents SDK TS**：`Agent` / `run`（`@openai/agents`）；`await run(agent, input)` 得 `RunResult`，`{ stream: true }` 得可 `for await` 的 `StreamedRunResult`（`toTextStream()` / `newItems` / `finalOutput`）。`RunStreamEvent` 的 `run_item_stream_event` 带 `name`（`message_output_created` / `tool_called` / `tool_output` / `tool_approval_requested` 等）与 `item`；`RunItem` 是按 `type` 判别的联合（`message_output_item` / `tool_call_item` / `tool_call_output_item` …），`RunToolCallItem.rawItem` 的 `callId` / `name` / `arguments` 可与 `RunToolCallOutputItem.rawItem` 的 `callId` / `output` 配对。链接：https://openai.github.io/openai-agents-js/guides/streaming/ 、https://openai.github.io/openai-agents-js/guides/results/ 、https://openai.github.io/openai-agents-js/openai/agents/type-aliases/runitem/ 。

据此三节的"事件 → 扁平步骤"难度次序为：OpenAI Agents SDK（同一套有序 `RunItem`，直接 push 成列表）→ Mastra（单一 chunk 联合、`toolCallId` 配对、文本需累加）→ LangGraph（多模式元组、`values` 是累积快照）。三节都只写"入口 + 2–4 行已核对片段 + 落到通用契约"，不写 SDK 专属 payload 的全量字段表；外链必须是上列 URL 之一。

### preview 与测试

- `apps/docs/components/previews/guides.tsx` 增加 `RuntimeRecipesTurn`（遵循该文件"guide 页 live examples 集中在一个 client module、文案按 `useDocsLang` 分语言"的约定）：一个 `ChatMessage`，`process` part 含 `edit` / `command` / 一个普通 `thinking` 步骤；`renderStepDetail` 只对前两类返回宿主组件（放在同一模块内的小组件），其余回落。数据全为本地常量，无请求、无计时器、无 `<img>`、无新依赖；中英各一份标签与 diff/终端文本。
- 测试：在 `apps/docs/tests/` 增加（或扩展）一个 runtime recipe 测试文件，覆盖 preview 在中英 locale 下渲染不抛错、展开 `edit` / `command` 步骤后能看到 diff 与终端输出、其余步骤回落到默认主体；在 `content-coverage.test.tsx` 增加新指南的 en/zh 成对页面、heading id 序列、必要内容标记与 meta 结构断言；在 `agent-entrypoints.test.ts` 增加 `llms.txt` 新链接、`SKILL.md` / `AGENTS.md` 提及新指南的断言（沿用现有"不发明 docs URL"的检查面）。

### 入口与交叉链接

- `apps/docs/content/{en,zh}/meta.json`：Guides / 指南段加入 `agent-runtimes`，两文件 shape 一致。
- `apps/docs/public/llms.txt`：开头引用块补一句"宿主可用自己的 mapper 接入任意 runtime"；English docs / 中文文档 列表各加一条 `/en|zh/docs/agent-runtimes/` 链接与本地语言说明；不新增任何不存在的 URL。
- `skills/motet/SKILL.md`：在 "AI SDK messages" 段末尾或新增短段，说明其它 runtime 的映射契约与 diff/终端 recipe 的指南链接（en/zh 各一条），保持 "hosts can also write their own mapper" 的边界。
- `AGENTS.md`：在 repo map 或 rules 里补一句新指南的位置与"其它 runtime 只写文档 recipe"的边界，不改安装命令、不改硬规则语义。
- `index.mdx`（含 Next steps `<Card>`）、`why-motet.mdx`（"No chat runtime / 不带聊天运行时"与 "No adapter in the core" 两处）、`ai-sdk.mdx`（开头与 `[#process]` 末尾）双语交叉链接到 `./agent-runtimes.mdx`；`process-timeline.mdx` 的 `renderDetail` 小节可加一条指向 `[#step-detail]` 的链接（builder 决定，成对即可）。

### 执行方式（我的决定）

先在 `chore/p2c-runtime-recipes` 提交本设计与实施计划，再用平台工具从基线建 `.claude/worktrees/p2c-exec` 工作区、`pnpm install --frozen-lockfile` 并按计划逐任务 TDD + 独立 review，最后整分支 review 后本地合并回 `main`；不改变"提交信息无 attribution 行"的约定。

## 我的设计决定

1. 只加一对顶层指南，不为每个 runtime 开页：`meta.json` 与 `llms.txt` 各加一项，双语维护集中，避免三种 SDK 各自过时。
2. 具名章节采取"已核对的入口 API + 官方链接 + 落到通用契约"，而不是 SDK 教程；不写安装命令、不引入依赖、不写无法验证的 payload 全量字段。
3. diff/终端展示走 `renderStepDetail` + `CodeBlock`（未知语言回落纯文本），不给 `ProcessStepKind` 加新 kind、不捆绑高亮器；`artifact` 分段的 diff 与 `highlight` 槽位只在文字里说明为另一条路。
4. docs-only：无 changeset、无库源码改动、registry 生成结果应不变。
5. 三个 agent 入口同步"新指南链接 + 一句边界描述"，不改动既有安装命令、命名空间与计数（39 / 62 不变）。
6. builder check 提出的两点由我定：三个具名章节一律取 TS/JS 官方资料、不写 Python 入口（受众是 React/Next.js 宿主）；实施前设"查上游文档并核对 API 名 + URL"的闸门，核对不到就退回"入口 + 官方链接 + 通用契约"，片段里绝不出现未核对的 SDK 专属调用。已核对事实集见上。

## 留给 builder 的决定

- 新页面的具体标题、description、措辞与各节长度（中英成对、短而描述性）。
- 三个具名章节各自保留多少行接入片段，以"已核对、可验证、不随上游版本漂移"为界。
- preview 中宿主组件的具体结构与 `--mt-*` / docs 工具类的用法、示例 diff 与终端文本。
- 测试文件的命名与粒度、断言写法、任务拆分顺序。
- 交叉链接是否也加到 `process-timeline.mdx` / `chat-message.mdx` / `tool-approval.mdx`（若加，必须 en/zh 成对）。
