# 设计：可选的 `motet-ui/ai-sdk` 入口（2026-12-14）

## 意图与原因

目前每个 AI SDK 用户都要从 `apps/docs/content/{en,zh}/ai-sdk.mdx` 复制约 60 行的
`toMotetParts` / `toToolCall` 映射函数。这段代码只按文档当时类型检查所用的 AI SDK 版本验证过，
且每个宿主应用各持一份会各自漂移的私有副本。

另一个方案——把 `ChatMessagePart` 改成与 AI SDK `UIMessagePart` 完全一致——已评估并否决：
两种类型服务的对象不同（传输/流式协议 vs. 渲染模型），对齐它们要么给核心引入 `ai` 依赖，
要么得删掉 UI 独有字段（`durationSeconds`、`steps`、`code`、`process`、聚合的 `sources`、
`tool.kind`）。

决定：核心类型保持不变，提供**官方、可选**的适配入口 `motet-ui/ai-sdk`。这是一次由仓库所有者
确认的边界调整：从「无适配包；mapper 只是文档示例」改为「核心无适配；存在官方可选适配入口，
`ai` 为 optional peer」。

## 目标

- `import { toMotetParts, toToolCall } from 'motet-ui/ai-sdk'` 取代从指南复制代码。
- 从不导入该入口的用户零新增依赖；`motet-ui`、`motet-ui/ai`、`motet-ui/foundation`、
  `motet-ui/console` 运行时和类型都不引入 `ai`。
- `ChatMessagePart` 与所有组件 props 不变；registry 产物不变。
- 双语文档与所有 agent-facing 入口对新边界的描述一致。
- 有测试、changeset，且 `CONTRIBUTING.md` 中的每项 CI 检查通过。

## 非目标

- 让 `ChatMessagePart` 与 AI SDK part 的命名或状态对齐。
- 加入聊天运行时、状态管理、网络层、消息持久化、Markdown 渲染器或语法高亮器。
- 改动 shadcn registry 路线、`REGISTRY_URL`、`check-export.mjs` 的检查，或 AI SDK 7 的版本。
- 把 `examples/ai-sdk-chat` 改成使用新入口（见「约束」）。

## 反目标（即使技术上跑通也算失败）

- `ai` 变成必需 peer、`motet-ui` 的运行时依赖，或出现在根 bundle 里。默认 npm 安装下
  「one dependency」的说法必须仍然成立。
- `src/index.ts` 重新导出适配器：`registry/build.mjs` 会沿 `index.ts` 的 entry barrel 追踪组件，
  从而把 `ai` 带进 registry item。
- 发布一个悄悄丢掉工具调用、引用或推理状态的适配器。

## 仓库中已确认的约束

- `packages/motet-ui/tsup.config.ts` 构建 4 个入口，`format: ['esm','cjs']`、`dts: true`、
  `external: ['react','react-dom']`，并给每个模块加 `'use client'` banner。
- `packages/motet-ui/package.json` 为每个入口声明 `exports`（import/require 的 types + default）
  与 `typesVersions['*']`。`tests/packaging/tarball.test.ts` 断言
  `dist/{index,ai,console,foundation}.d.cts` 已被声明，且每个声明的 target 都在
  `npm pack --dry-run` 里。它从 manifest 推导 declared targets，所以新子路径必须有真实的 dist 文件。
- `registry/build.mjs` 从 `src/index.ts` 沿相对导入发现公共组件（只有根级文件会被当作后续 entry
  继续追踪），再递归收集相对依赖模块。`src/lib/**` 下的模块会成为 registry item，因此适配器代码
  不能放在 `src/lib/`。
- 指南代码按 `ai@7.1.5` / `@ai-sdk/react@4.0.201` 做过类型检查；这些版本固定在
  `examples/ai-sdk-chat/package.json` 中。
- `examples/ai-sdk-chat` 是独立的 pnpm 安装（CI 用 `--ignore-workspace --no-frozen-lockfile`），
  固定依赖已发布的 `motet-ui@0.3.0`，无法导入尚未发布的子路径；切换到新入口应留到下一次发版之后
  （与 `examples/starter/package.json` 在 version PR 中升级的模式相同）。
- `AGENTS.md` 的 hard rule、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt`、README（中英）、
  package description 以及 `apps/docs/content/{en,zh}/why-motet.mdx` 都在陈述旧边界。
  `AGENTS.md` 要求边界变化时同步 agent-facing 入口，且公共 API 变更要有测试、双语文档和 changeset。
- CI 顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm --filter motet-ui test:packaging`、
  `pnpm --filter motet-ui build`、`pnpm registry:build`、`pnpm --filter docs build`（postbuild 跑
  `check-export.mjs`），另有 `pnpm --filter docs test`。

## 考虑过的方案

| 方案 | 取舍 | 结论 |
| --- | --- | --- |
| **A. `motet-ui` 加 `./ai-sdk` 子路径，`ai` 为 optional peer** | 字面满足要求的导入路径；消费者依赖图最小；需要自觉地改写多处「无适配包」的定位描述 | **采纳** |
| B. 独立的 `@motet-ui/ai-sdk` workspace 包 | 核心包完全不动，但导入路径不是 `motet-ui/ai-sdk`，定位文档仍要重写 | 否决 |
| C. 把 mapper 拷进宿主代码的 shadcn registry item | 包及其定位零改动，但交付的是本地文件而非包入口 | 否决 |

## 设计内容

### 1. API 面（含你已确认的决定）

新增根级 `packages/motet-ui/src/ai-sdk.ts` barrel（**不**由 `src/index.ts` 重新导出），
实现放在 `src/adapters/` 下（不在 `src/lib/`，这样 registry 生成器不会看到它）。导出：

- `toMotetParts(message)` — 与指南完整 mapper 相同的映射：`text`、`reasoning`
  （`state: 'streaming'` → `status: 'thinking'`）、用 `isToolUIPart` 识别工具 part、
  把 `source-url` 聚合成一个 `sources` part 追加在末尾、映射 `file` part；忽略 `step-start`、
  `source-document`、`data-*` 以及未知 part。
- `toToolCall(part, options?)` — `getToolName`，生成带 `running`/`success`/`error` 状态的
  `ToolCallData`，美化打印 `input`/`output`，`kind` 缺省为 `'api'`。**你已确认**：通过可选
  `options` 参数让宿主指定 `kind`（工具名 → `ToolCallData['kind']` 的映射或回调），
  `toMotetParts(message, options?)` 同步接受并向下传递；不内置指南里 `searchDocs` / `runQuery`
  这类示例应用的工具名。指南 `#tools` 章节改为教宿主怎么传这个 options，测试矩阵覆盖默认
  `'api'` 与自定义映射两种情况。
- `type ChatUIMessage` — 与指南 route handler metadata 对应的便捷别名
  `UIMessage<{ thoughtFor?: number }>`；`toMotetParts` 应接受任意 `UIMessage` metadata 形状，
  并在 metadata 存在时从中取推理时长（没有 metadata 的宿主不必伪造类型）。导出的别名是便利，
  不是使用前提。

`ai` 的导入：运行时只用 `isToolUIPart`、`getToolName`，其余均为 type-only。注意新 bundle 与其他
入口一样会带 `'use client'` banner。

### 2. 包与构建

- `tsup.config.ts`：`entry` 增加 `ai-sdk: 'src/ai-sdk.ts'`；`external` 增加 `'ai'`，确保不被打包进去。
- `package.json`：`exports` 增加 `./ai-sdk`（import/require 的 `types` + `default`），
  `typesVersions['*']` 同步增加；`peerDependencies.ai = '^7.1.5'` 并设
  `peerDependenciesMeta.ai.optional = true`；为类型检查和测试加 `devDependencies.ai = '7.1.5'`；
  相应更新 `pnpm-lock.yaml`（CI 用 `--frozen-lockfile`）。
- 修改 package `description`（以及三份 README 副本和文档 description），从
  「no chat runtime or adapter package」改为说明核心无聊天运行时、AI SDK 适配为可选入口。
  这句一行描述在 `17c2882` 被有意统一到约 13 处，需整批同步：`packages/motet-ui/package.json`、
  `README.md`、`README.zh-CN.md`、`packages/motet-ui/README.md`、`apps/docs/app/[lang]/layout.tsx`、
  `apps/docs/public/index.html` 的 `description` 与 `og:description` 两个 meta、
  `apps/docs/lib/home-copy.ts`、`apps/docs/content/{en,zh}/index.mdx` frontmatter、
  `apps/docs/public/llms.txt`。

### 3. 测试

- 新增 `packages/motet-ui/tests/ai-sdk/mapper.test.ts`：text、reasoning 的 streaming/done、
  指南状态表里的所有工具状态、`kind` 默认值与自定义 options、sources 的聚合与顺序、
  被忽略的 part 类型、file part、从 metadata 读取推理时长。纯单元测试，不涉及 React 渲染。
- 扩展 `tests/packaging/tarball.test.ts`，把 `ai-sdk` 加进 `.d.cts` 列表。
- 增加 packaging 断言：`dist/ai-sdk.js` 中 `ai` 保持为外部导入，而 `dist/index.js` 及
  其他核心 bundle 不含 `ai` 导入。用来守住上面的反目标。
- `packages/motet-ui/tests/packaging.test.ts` 里的 `ENTRIES` 映射和 `typesVersions` 精确相等断言
  需加入 `ai-sdk`；`apps/docs/tests/agent-entrypoints.test.ts` 中断言 `no adapter package` 与
  `no AI SDK` 的正则需改为断言新边界（核心无适配、官方可选入口带 optional peer），但保留它对
  三个 agent-facing 入口的守护作用，不删检查。

### 4. 文档与 agent-facing 文案（双语）

- `apps/docs/content/{en,zh}/ai-sdk.mdx`：把「复制这份 mapper」章节改为安装 `ai` 并从
  `motet-ui/ai-sdk` 导入；保留 parts 映射表、工具状态表、`streaming` 说明与 route handler
  metadata 的解释；heading id 保持不变。
- `apps/docs/content/{en,zh}/getting-started.mdx`：子路径表格增加 `motet-ui/ai-sdk`。
- `apps/docs/content/{en,zh}/why-motet.mdx` 与 `index.mdx`（en/zh）：重述边界与取舍——核心无适配，
  官方可选入口要求 `ai` 作为 optional peer。
- `README.md`、`README.zh-CN.md`、`packages/motet-ui/README.md`：同步边界表述。
- `AGENTS.md`：修订 hard rule，使其禁止**核心入口**出现 runtime/state/network/AI SDK 依赖，
  允许 `./ai-sdk` 可选适配入口，并更新 repo map 与「agent-facing 入口保持同步」相关说明；
  规则其余部分保持不变。
- `skills/motet/SKILL.md` 与 `apps/docs/public/llms.txt`：同步新边界和新导入路径。
- `examples/starter/README.md` 中「从指南复制 `lib/to-motet-parts.ts`」的步骤改为指向
  `motet-ui/ai-sdk`。
- 新增一个 `minor` changeset，从消费者视角描述。

### 5. 明确不变的部分

`ChatMessagePart`、所有组件 props、`src/index.ts`、registry 产物（仍是 50 个 item，依赖中无 `ai`）、
`check-export.mjs`、`apps/docs/lib/install.ts`、`examples/ai-sdk-chat`（包括它的本地 mapper 和
未提交的 `App.tsx` 改动），以及 AI SDK 7 的版本固定。

## 已由我决定的事项（评审时可纠正）

- **边界文案按全量重写处理**：上面列出的所有在线文案、站点 metadata 与两个守护测试都同步更新；
  不为了迁就旧正则而在 agent-facing 文档里保留已经不准确的「no adapter package」。
- **`docs/launch/*` 是历史发布文案，不改动**；`examples/ai-sdk-chat` 也保持原样，等下一次发版后
  再单独跟进（CI 用 `--ignore-workspace --no-frozen-lockfile` 装已发布的 `0.3.0`）。
- 守护测试只改断言内容，不降低覆盖强度；`check-export.mjs` 的现有检查一条不减。

## 验证

按 `CONTRIBUTING.md` 的检查顺序全部跑一遍，另加 `pnpm --filter docs test`，并确认
`pnpm registry:build` 仍产出 50 个 item 且依赖中没有 `ai`。再用一次性消费者做类型检查：
一个装了 `ai` 并导入 `motet-ui/ai-sdk`，另一个只导入 `motet-ui` 且不装 `ai`（optional peer
不得成为必需）。

## 留给实现者决定

peer 的确切版本范围、metadata 泛型签名与 options 的具体形状（map 还是回调）、`src/adapters/`
下的文件命名、指南是否保留一段「mapper 工作原理」代码摘录供想自己写 mapper 的读者参考、
文案最终措辞，以及 changeset 文本。
