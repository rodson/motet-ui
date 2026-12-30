[English](./README.md) | **简体中文**

# Motet

### 一轮 agent 回合，和它旁边的控制台。

面向 AI agent 产品两个前端的 React 组件：聊天界面与开发者控制台，都由同一组带类型的片段绘制。不带聊天运行时，样式限定在 `.motet` 内；另提供可选的 AI SDK 适配入口。

**两个前端，同一种声音。** AI 产品最终会有用户对话的聊天界面，以及后来才补上的开发者控制台——密钥、用量、请求日志与链路追踪。它们通常由不同组件库拼成，读起来像两个产品。Motet 让两半共用同一个包、同一组 `--mt-*` 令牌和同一套键盘规则：`ChatMessage` 画一轮回合，`RequestLog`、`TraceTimeline` 与 `Playground` 画旁边的控制台。

**一轮回合是契约，不是字符串。** `ChatMessage` 接收七种片段：`text`、`process`、`plan`、`artifact`、`interjection`、`file` 和 `sources`；`children` 里可嵌套 `agent` 步骤，`waiting` 是一种步骤状态，回合进行中的干预消息是 `interjection`。任何运行时都可以输出这组片段：[可选的 `motet-ui/ai-sdk` 适配入口](https://rodson.github.io/motet-ui/zh/docs/ai-sdk/) 用 `toMotetParts` 映射 `useChat` 消息，[接入 agent 运行时](https://rodson.github.io/motet-ui/zh/docs/agent-runtimes/) 给出宿主自写 mapper 的事件→片段契约。

**运行时由你自带。** 流式输出、持久化和 agent 状态都留在你的应用里。库自身不发网络请求（`sources` 片段里宿主提供的 favicon 是唯一由浏览器加载的图片），核心不依赖任何 AI SDK；所有规则都限定在 `.motet` 内，覆盖顺序有明确定义。

[![npm 版本](https://img.shields.io/npm/v/motet-ui)](https://www.npmjs.com/package/motet-ui)
[![CI](https://github.com/rodson/motet-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rodson/motet-ui/actions/workflows/ci.yml)
[![许可证](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

[在线文档与演示](https://rodson.github.io/motet-ui/zh/) · [看演示](https://rodson.github.io/motet-ui/zh/#demo) · [快速开始](https://rodson.github.io/motet-ui/zh/docs/getting-started/) · [为什么用 Motet](https://rodson.github.io/motet-ui/zh/docs/why-motet/) · [可运行的示例](https://stackblitz.com/github/rodson/motet-ui/tree/main/examples/starter) · [更新日志](./CHANGELOG.md)

![Obsidian 主题下的 Motet 文档首页：标题“The agent turn, and the console around it.”、安装命令，以及带计划列表的实时演示上半部分](./docs/assets/hero.png)

**九秒钟看完一轮 agent 回合**：问题被输入，计划落地，步骤与嵌套的 agent 步骤依次流入，等待审批的步骤随后结算，产物 diff 出现，最后回答以 Markdown 流式到达并带出代码块——每一块都是一个 Motet 组件。循环随后切到控制台一侧：RequestLog 的状态筛选、TraceTimeline 的图表与表格视图，以及 Playground 的状态与 Run 控件，画面取自它们已导出的文档页面。

![文档首页的实时演示播放一轮脚本化 agent 回合：计划列表、过程步骤、结算后的审批步骤、产物 diff，以及带代码块的 Markdown 回答；随后是已导出的 RequestLog、TraceTimeline 与 Playground 预览页](./docs/assets/demo.gif)

## 快速开始

### npm

```sh
pnpm add motet-ui
```

```tsx title="app/page.tsx"
import 'motet-ui/styles.css'
import { ChatMessage, MotetProvider } from 'motet-ui'

export default function Page() {
  return (
    <MotetProvider style={{ padding: 24 }}>
      <ChatMessage id="q1" role="user" content="What does Motet cover?" />
    </MotetProvider>
  )
}
```

也可以把 `MotetProvider` 换成带 `className="motet"` 的元素。不需要 Tailwind；如果应用用了 Tailwind，须为 v4。

每个模块都带有 `'use client'`，所以服务端组件可以直接用普通 props 渲染 Motet；但回调和渲染函数类的 props（`onCopy`、`renderText`、`onChange`……）必须从你自己的客户端组件传入（见[服务端渲染](https://rodson.github.io/motet-ui/zh/docs/getting-started/#ssr)）。

### shadcn

```sh
npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json
```

```tsx
import { ChatMessage } from '@/components/motet/chat-message'
<ChatMessage id="q1" role="user" content="What does Motet cover?" />
```

需要一个使用 Tailwind v4 的 shadcn 项目（含 `components.json`）。CLI 会把设计令牌写入你的全局 CSS，主题跟随应用的 `.dark` 类名。

两种方式都需要 React 18 或 19。[快速开始](https://rodson.github.io/motet-ui/zh/docs/getting-started/)会逐一介绍。

想先看到一个完整的应用？[可运行的示例](./examples/starter/)在浏览器里同时演示对话界面和控制台，不需要 API key、不需要服务端，也不需要配置 Tailwind。

## 为什么用 Motet

- **一轮 agent 回合，由片段拼成。** `ChatMessage` 接收七种带类型的片段：`text`、`process`、`plan`、`artifact`、`interjection`、`file` 和 `sources`。过程步骤通过 `children` 嵌套 `agent` 步骤，并以 `waiting` 表示等待状态；回合进行中发出的引导消息对应 `interjection` 片段。片段的含义由宿主决定，Motet 只负责渲染。
- **两块界面，一套组件。** 对话界面与围绕它的控制台来自同一个包，共用一组令牌和一套键盘规则：消息片段与用量条、数据表格、API 密钥管理并列。
- **不侵入你的 CSS。** 所有样式都限定在 `.motet` 内。基础样式位于工具类之下，`className` 可以覆盖；悬停、聚焦样式在工具类之上，对 `className` 所在元素写同一变体即可替换。纯 CSS 或 Tailwind v4 都能用。
- **两种拥有方式。** 安装编译好的包，只需引入一个样式表（不要求 Tailwind）；或者用 shadcn CLI 把源码复制进项目，当成自己的代码改。两种方式渲染出的 DOM 完全相同。
- **回复直接可读。** 助手文本开箱即按 Markdown（GFM）渲染：围栏代码块交给 `CodeBlock`，表格、任务列表和删除线都支持，单个换行也会保留；用户文本保持纯文本。想换渲染器时用 `renderText` 接管两种角色；`CodeBlock` 自带常见语言的轻量分词高亮，另有 `highlight` 插槽接入 Shiki、Prism 等你已有的高亮库。
- **可服务端渲染，键盘可用。** 所有组件渲染时不访问 `window`，每个模块都带 `'use client'`；列表支持方向键，对话框带焦点陷阱，焦点环清晰可见。

[边界、取舍与什么时候不该用 Motet →](https://rodson.github.io/motet-ui/zh/docs/why-motet/)

[与同类方案对比](https://rodson.github.io/motet-ui/zh/docs/why-motet/#comparison)写了什么时候该用 Motet，什么时候该改用 AI SDK Elements、assistant-ui、prompt-kit 或通用组件库。

## 组件

<details>
<summary><strong>全部组件</strong> —— 基础、AI 与控制台三组</summary>

### 基础

- [`Button`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/button/)：原生按钮，含五种变体、五种尺寸、图标、快捷键提示与加载状态。
- [`Input`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/input/)：文本框，带标签、提示、错误信息，以及可选的图标或尾部内容。
- [`Tabs`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/tabs/)：标签页列表，可带计数；方向键、Home 和 End 在标签之间移动。
- [`Tooltip`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/tooltip/)：悬停或键盘聚焦时出现的提示，可附带快捷键。
- [`Switch`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/switch/)：开关，可带标签与说明文字。
- [`Slider`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/slider/)：单滑块范围控件，带标签读数，支持键盘操作。
- [`SegmentedControl`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/segmented-control/)：在少数几个选项间单选的控件，值的类型随泛型参数而定。
- [`Toast`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/toast/)：显示在屏幕底部的受控提示，可带一个操作。
- [`ApiKeyInput`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/api-key-input/)：用于密钥的掩码输入框，带显示与复制按钮。
- [`Badge`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/badge/)：用于状态、数量或标签的胶囊。
- [`Kbd`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/kbd/)：展示键盘快捷键的键帽。
- [`SurfaceCard`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/surface-card/)：带边框的容器，使用表面背景或抬升背景。
- [`Typography`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/typography/)：五种文字样式，每种都可以渲染任意元素。
- [`BrandGlyph`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/brand-glyph/)：可作为聊天消息头像传入的轨道图形。
- [`MotetMark`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/motet-mark/)：Motet 的标志，使用当前文字颜色绘制。
- [`MotetProvider`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/motet-provider/)：根元素，为其内部的一切应用 Motet 的样式与主题。
- [`Checkbox`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/checkbox/)：可带标签与说明文字的勾选／混合状态选择；状态由宿主持有。
- [`DropdownMenu`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/dropdown-menu/)：触发器与 portal 菜单，动作由宿主提供，焦点与键盘行为由组件负责。
- [`Skeleton`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/skeleton/)：文本行、矩形与圆形的装饰性加载占位。
- [`Avatar`](https://rodson.github.io/motet-ui/zh/docs/components/foundation/avatar/)：单色小圆中显示姓名缩写或宿主图标，不加载任何图片。

### AI

- [`ChatMessage`](https://rodson.github.io/motet-ui/zh/docs/components/ai/chat-message/)：由七种带类型的片段组成的一轮消息——`text`、`process`、`plan`、`artifact`、`interjection`、`file` 和 `sources`；过程步骤可嵌套 `agent` 步骤，并以 `waiting` 表示等待状态，引导消息以 `interjection` 呈现，助手文本按 Markdown 渲染。
- [`PromptComposer`](https://rodson.github.io/motet-ui/zh/docs/components/ai/prompt-composer/)：可自动增高的聊天输入框，用声明式 props 渲染两个模式标签与可选的模型选择器，带发送与停止按钮；`toolbar` 仍保留为逃生口。
- [`ProcessTimeline`](https://rodson.github.io/motet-ui/zh/docs/components/ai/process-timeline/)：把一轮对话的思考与工具步骤收进一个可折叠的过程块，运行中展开，结束后收起，完成标签形如“Worked for 47s”。
- [`CodeBlock`](https://rodson.github.io/motet-ui/zh/docs/components/ai/code-block/)：代码面板，带语言标题、行号、Copy 按钮，以及可选的 Run 按钮和输出区。
- [`PromptStarterGrid`](https://rodson.github.io/motet-ui/zh/docs/components/ai/prompt-starter-grid/)：空白聊天中的建议提示词，可用卡片或胶囊形式。
- [`ModelSelector`](https://rodson.github.io/motet-ui/zh/docs/components/ai/model-selector/)：胶囊按钮展开 portalled 列表框，选项带图标、说明与标签，有「N available」计数，宿主可用 `disabled` 选项标记未启用的模型。
- [`FilePreviewPane`](https://rodson.github.io/motet-ui/zh/docs/components/ai/file-preview-pane/)：右侧的文件预览面板，每个打开的文件一个 tab，可用 PDF、图片或文本查看器；tab 列表与当前 id 由宿主持有。
- [`Conversation`](https://rodson.github.io/motet-ui/zh/docs/components/ai/conversation/)：消息列表的可滚动 `role="log"` 容器，消息由宿主持有；靠近底部时跟随新内容，未贴底时显示「Scroll to bottom」按钮。
- [`ToolApproval`](https://rodson.github.io/motet-ui/zh/docs/components/ai/tool-approval/)：等待确认的工具步骤所用的决定卡片，参数以有界纯文本显示，Approve / Deny 为可选回调；决定由宿主做出。

### 控制台

- [`DataTable`](https://rodson.github.io/motet-ui/zh/docs/components/console/data-table/)：搜索、可排序列、筛选标签、行选择和分页，全部在浏览器中运行。
- [`MetricCard`](https://rodson.github.io/motet-ui/zh/docs/components/console/metric-card/)：标签、数值、可选的变化徽标、说明文字和柱状图。
- [`UsageQuotaBar`](https://rodson.github.io/motet-ui/zh/docs/components/console/usage-quota-bar/)：计量额度的已用量与上限，在 75% 和 90% 处变色。
- [`AlertBanner`](https://rodson.github.io/motet-ui/zh/docs/components/console/alert-banner/)：行内提示横幅，有四种语气，可带操作按钮和关闭按钮。
- [`Modal`](https://rodson.github.io/motet-ui/zh/docs/components/console/modal/)：含标题、正文和操作栏的对话框；锁定焦点，按 Esc 调用 `onClose`。
- [`SlideOverDrawer`](https://rodson.github.io/motet-ui/zh/docs/components/console/slide-over-drawer/)：贴住窗口一侧的详情面板，焦点陷阱和 Esc 行为与 `Modal` 相同。
- [`Select`](https://rodson.github.io/motet-ui/zh/docs/components/console/select/)：点开后显示选项列表的按钮，每项可带等宽备注。
- [`Pagination`](https://rodson.github.io/motet-ui/zh/docs/components/console/pagination/)：上一页、下一页夹着一排页码，可选显示“1–10 of 78”这样的范围。
- [`Breadcrumbs`](https://rodson.github.io/motet-ui/zh/docs/components/console/breadcrumbs/)：当前页面之上的各级页面，以链接或按钮呈现。
- [`EmptyState`](https://rodson.github.io/motet-ui/zh/docs/components/console/empty-state/)：图标、标题、一句说明和操作按钮，用于还没有内容的列表或页面。
- [`RequestLog`](https://rodson.github.io/motet-ui/zh/docs/components/console/request-log/)：请求日志表格，上方一整行状态筛选、图标加文字的状态 chip，以及有界裁剪的纯文本详情行。
- [`TraceTimeline`](https://rodson.github.io/motet-ui/zh/docs/components/console/trace-timeline/)：同一条时间轴上的单色 span 图，带 hover/focus tooltip 与列出全部分段的表格视图。
- [`Playground`](https://rodson.github.io/motet-ui/zh/docs/components/console/playground/)：承载宿主自有控件与输出的外壳，带状态 chip 和 Run / Reset 按钮。

</details>

三个[区块](https://rodson.github.io/motet-ui/zh/docs/blocks/chat-page/)把它们组合起来：一个聊天页面、一个用量控制台和一个 API 密钥管理页。

## 设计思路

- Obsidian（深色）和 Paper（浅色）是同一组 `--mt-*` 设计令牌的两套取值。
- 和 AI SDK 的 UI 消息一样，`ChatMessage` 由七种带类型的片段组成——`text`、`process`、`plan`、`artifact`、`interjection`、`file` 和 `sources`。过程步骤通过 `children` 嵌套 `agent` 步骤，并以 `waiting` 表示等待状态；回合进行中发出的引导消息对应 `interjection` 片段。可选的 `motet-ui/ai-sdk` 入口用 `toMotetParts` 从 `useChat` 的消息生成全部七种片段。详见 [AI SDK](https://rodson.github.io/motet-ui/zh/docs/ai-sdk/)。
- 助手文本默认按 Markdown（GFM）渲染，由内置的 `react-markdown` + `remark-gfm` 模块完成；用户文本保持纯文本，`renderText` 可覆盖两种角色。原始 HTML 不会被解析，图片会被丢弃，所以回复无法让浏览器发起请求。`CodeBlock` 自带轻量分词高亮，也可用 `highlight` 插槽接入已有的高亮库。
- 样式限定在 `.motet` 之内。基础样式位于比工具类更低的层，所以 `className` 的覆盖能生效；悬停、聚焦和禁用样式在工具类之上，对 `className` 所在元素写同一变体即可替换。
- 所有组件都能在服务端渲染而不访问 `window`，每个模块都带有 `'use client'`。
- 组件带有角色与标签；标签页、菜单和滑块支持方向键；对话框锁定焦点，可用 Esc 关闭；焦点环清晰可见。

## 升级

Motet 目前是 `0.x`：在 1.0 之前，次版本可能改动或删除公开属性与导出。升级前先看 [CHANGELOG.md](./CHANGELOG.md) 和[升级指南](https://rodson.github.io/motet-ui/zh/docs/getting-started/#upgrading)，[SECURITY.md](./SECURITY.md) 列出受支持的版本行。npm 路线用 `pnpm update motet-ui --latest`（普通安装写入的 caret 范围到不了下一个 0.x 次版本）；shadcn registry 复制的是你自己拥有的源码，需把已安装的每个条目都用 `npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json --overwrite` 这样的命令重新装一次，并一起检查 diff，因为共享的主题令牌会被覆盖。

## 文档

文档站有中英两种语言，每个组件都有实时预览、属性说明和安装命令：<https://rodson.github.io/motet-ui/zh/>。机器可读的 [shadcn registry 索引](https://rodson.github.io/motet-ui/r/registry.json)与 [llms.txt](https://rodson.github.io/motet-ui/llms.txt) 供 coding agent 使用。[可运行的示例](./examples/starter/)不需要 API key 就能演示聊天与控制台；[为什么用 Motet](https://rodson.github.io/motet-ui/zh/docs/why-motet/)写了边界、取舍与不适用场景。

## 试用与反馈

按你想了解的东西，选一条五分钟路径：

1. **看完整的一轮 agent 回合：**在 StackBlitz 打开[可运行的示例](https://stackblitz.com/github/rodson/motet-ui/tree/main/examples/starter)——不需要 API key、服务端或 Tailwind。展开 `export_report` 步骤并选择批准或拒绝，再切到 Console 标签看另一半组件。
2. **先装一个组件：**`pnpm add motet-ui`，照[快速开始](#快速开始)渲染 `<ChatMessage>`；已有 `components.json` 的项目也可以走 shadcn 路线。之后按[接入 agent 运行时](https://rodson.github.io/motet-ui/zh/docs/agent-runtimes/#custom-mapper)，把 `parts` 换成你自己 runtime 的事件。

如果哪里不清楚或卡住了，[告诉我们你试了什么](https://github.com/rodson/motet-ui/issues/new?template=try_it_feedback.yml)——表单会问安装方式、版本和第一个摩擦点。做成了真实项目？[提交到展示区](https://github.com/rodson/motet-ui/issues/new?template=showcase.yml)。

## 参与贡献

欢迎提交 issue 和 pull request。[CONTRIBUTING.md](./CONTRIBUTING.md) 介绍了开发环境、CI 运行的检查和 changeset。安全问题请按 [SECURITY.md](./SECURITY.md) 私下报告。本项目遵循[行为准则](./CODE_OF_CONDUCT.md)。

## 用 Motet 做的东西

这里列出用 Motet 做的应用和网站；目前是仓库里可直接运行的两个示例，之后会随着大家分享的作品补充。

- [Starter](./examples/starter/) —— 浏览器里同时演示对话界面与控制台、七种片段，不需要 API key 或服务端。[在 StackBlitz 直接运行](https://stackblitz.com/github/rodson/motet-ui/tree/main/examples/starter)。
- [AI SDK chat](./examples/ai-sdk-chat/) —— 同一套视图层接真实模型，用 `useChat` 和可选的 `motet-ui/ai-sdk` 映射器；API key 只留在小型 Node 服务端。

用 Motet 做了东西？[提交到展示区](https://github.com/rodson/motet-ui/issues/new?template=showcase.yml)，我们会把链接收进这里。

## 许可证

[MIT](./LICENSE) © Rodson Luo
