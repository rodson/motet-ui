[English](./README.md) | **简体中文**

# Motet

### 对话界面与控制台，用同一种声音说话。

面向 AI 对话界面与开发者控制台的 React 组件。一个依赖，样式限定在 `.motet` 内，不带聊天运行时；另提供可选的 AI SDK 适配入口。

两半共用一组 `--mt-*` 令牌、同一套字号层级和键盘规则。Motet 只渲染你传入的数据：不发网络请求，核心不依赖任何 AI SDK；接 `useChat` 可用[可选的 `motet-ui/ai-sdk` 适配入口](https://rodson.github.io/motet-ui/zh/docs/ai-sdk/)。覆盖顺序有明确定义。

[![npm 版本](https://img.shields.io/npm/v/motet-ui)](https://www.npmjs.com/package/motet-ui)
[![CI](https://github.com/rodson/motet-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rodson/motet-ui/actions/workflows/ci.yml)
[![许可证](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

[在线文档与演示](https://rodson.github.io/motet-ui/zh/docs/) · [快速开始](https://rodson.github.io/motet-ui/zh/docs/getting-started/) · [为什么用 Motet](https://rodson.github.io/motet-ui/zh/docs/why-motet/) · [可运行的示例](./examples/starter/) · [更新日志](./CHANGELOG.md)

![Obsidian 主题下的 Motet 文档首页：标题“The chat and the console, in one voice.”、安装命令，以及带过程时间线的实时对话演示](./docs/assets/hero.png)

**九秒钟看完一轮对话**：问题被输入、思考与搜索步骤进入同一个过程块、回答带着引用和代码流式到达——每一块都是一个 Motet 组件。

![文档首页的实时演示播放一轮脚本化对话：输入、过程步骤、引用来源和代码块](./docs/assets/demo.gif)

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

- **两块界面，一套组件。** 带类型的消息片段、推理、工具调用和引用来源，与用量条、数据表格、API 密钥管理并列：一个依赖、一组令牌、一套键盘规则。
- **不侵入你的 CSS。** 所有样式都限定在 `.motet` 内。基础样式位于工具类之下，`className` 可以覆盖；悬停、聚焦样式在工具类之上，对 `className` 所在元素写同一变体即可替换。纯 CSS 或 Tailwind v4 都能用。
- **两种拥有方式。** 安装编译好的包，只需引入一个样式表（不要求 Tailwind）；或者用 shadcn CLI 把源码复制进项目，当成自己的代码改。两种方式渲染出的 DOM 完全相同。
- **回复直接可读。** 助手文本开箱即按 Markdown（GFM）渲染：围栏代码块交给 `CodeBlock`，表格、任务列表和删除线都支持，单个换行也会保留；用户文本保持纯文本。想换渲染器时用 `renderText` 接管两种角色；`CodeBlock` 自带常见语言的轻量分词高亮，另有 `highlight` 插槽接入 Shiki、Prism 等你已有的高亮库。
- **可服务端渲染，键盘可用。** 所有组件渲染时不访问 `window`，每个模块都带 `'use client'`；列表支持方向键，对话框带焦点陷阱，焦点环清晰可见。

[边界、取舍与什么时候不该用 Motet →](https://rodson.github.io/motet-ui/zh/docs/why-motet/)

## 组件

<details>
<summary><strong>全部 38 个组件</strong> —— 基础 16 个、AI 12 个、控制台 10 个</summary>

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

### AI

- [`ChatMessage`](https://rodson.github.io/motet-ui/zh/docs/components/ai/chat-message/)：由带类型的片段组成的一轮消息：文本、推理、工具调用、代码、来源和文件。
- [`PromptComposer`](https://rodson.github.io/motet-ui/zh/docs/components/ai/prompt-composer/)：可自动增高的聊天输入框，带模式标签、附件，以及发送、停止和语音按钮。
- [`ThinkingAccordion`](https://rodson.github.io/motet-ui/zh/docs/components/ai/thinking-accordion/)：模型的推理步骤，有思考中和已完成两种状态。
- [`ToolCallCard`](https://rodson.github.io/motet-ui/zh/docs/components/ai/tool-call-card/)：一次工具调用的状态、耗时、参数和结果。
- [`ProcessTimeline`](https://rodson.github.io/motet-ui/zh/docs/components/ai/process-timeline/)：把一轮对话的推理与工具步骤收进一个可折叠的过程块，运行中展开，结束后收起。
- [`SourceCitations`](https://rodson.github.io/motet-ui/zh/docs/components/ai/source-citations/)：回答所依据的来源，另有指向某个来源的行内编号标记。
- [`StreamingText`](https://rodson.github.io/motet-ui/zh/docs/components/ai/streaming-text/)：正在流式输出的文本，保留换行，可在末尾显示光标。
- [`CodeBlock`](https://rodson.github.io/motet-ui/zh/docs/components/ai/code-block/)：代码面板，带语言标题、行号、Copy 按钮，以及可选的 Run 按钮和输出区。
- [`ModelSelector`](https://rodson.github.io/motet-ui/zh/docs/components/ai/model-selector/)：点开后列出模型的按钮，可显示说明、标签、上下文窗口和延迟，也可使用只显示名称的紧凑列表。
- [`PromptStarterGrid`](https://rodson.github.io/motet-ui/zh/docs/components/ai/prompt-starter-grid/)：空白聊天中的建议提示词，可用卡片或胶囊形式。
- [`CommandPalette`](https://rodson.github.io/motet-ui/zh/docs/components/ai/command-palette/)：搜索并执行分组命令的对话框，支持过滤与键盘导航。
- [`VoiceWave`](https://rodson.github.io/motet-ui/zh/docs/components/ai/voice-wave/)：语音模式的状态条，含波形、状态文字、静音和结束按钮。

### 控制台

- [`DataTable`](https://rodson.github.io/motet-ui/zh/docs/components/console/data-table/)：搜索、可排序列、筛选标签、行选择和分页，全部在浏览器中运行。
- [`MetricCard`](https://rodson.github.io/motet-ui/zh/docs/components/console/metric-card/)：标签、数值、可选的变化徽标、说明文字和柱状图。
- [`UsageQuotaBar`](https://rodson.github.io/motet-ui/zh/docs/components/console/usage-quota-bar/)：计量额度的已用量与上限，在 75% 和 90% 处变色。
- [`AlertBanner`](https://rodson.github.io/motet-ui/zh/docs/components/console/alert-banner/)：行内提示横幅，有四种语气，可带操作按钮和关闭按钮。
- [`Modal`](https://rodson.github.io/motet-ui/zh/docs/components/console/modal/)：含标题、正文和操作栏的对话框；锁定焦点，按 Esc 调用 `onClose`。
- [`SlideOverDrawer`](https://rodson.github.io/motet-ui/zh/docs/components/console/slide-over-drawer/)：从右侧展开的详情面板，焦点陷阱和 Esc 行为与 `Modal` 相同。
- [`Select`](https://rodson.github.io/motet-ui/zh/docs/components/console/select/)：点开后显示选项列表的按钮，每项可带等宽备注。
- [`Pagination`](https://rodson.github.io/motet-ui/zh/docs/components/console/pagination/)：上一页、下一页夹着一排页码，可选显示“1–10 of 78”这样的范围。
- [`Breadcrumbs`](https://rodson.github.io/motet-ui/zh/docs/components/console/breadcrumbs/)：当前页面之上的各级页面，以链接或按钮呈现。
- [`EmptyState`](https://rodson.github.io/motet-ui/zh/docs/components/console/empty-state/)：图标、标题、一句说明和操作按钮，用于还没有内容的列表或页面。

</details>

三个[区块](https://rodson.github.io/motet-ui/zh/docs/blocks/chat-page/)把它们组合起来：一个聊天页面、一个用量控制台和一个 API 密钥管理页。

## 设计思路

- Obsidian（深色）和 Paper（浅色）是同一组 `--mt-*` 设计令牌的两套取值。
- `ChatMessage` 由带类型的片段组成，和 AI SDK 的 UI 消息一样；用 `motet-ui/ai-sdk` 一个导入就能接上 `useChat`。详见 [AI SDK](https://rodson.github.io/motet-ui/zh/docs/ai-sdk/)。
- 助手文本默认按 Markdown（GFM）渲染，由内置的 `react-markdown` + `remark-gfm` 模块完成；用户文本保持纯文本，`renderText` 可覆盖两种角色。原始 HTML 不会被解析，图片会被丢弃，所以回复无法让浏览器发起请求。`CodeBlock` 自带轻量分词高亮，也可用 `highlight` 插槽接入已有的高亮库。
- 样式限定在 `.motet` 之内。基础样式位于比工具类更低的层，所以 `className` 的覆盖能生效；悬停、聚焦和禁用样式在工具类之上，对 `className` 所在元素写同一变体即可替换。
- 所有组件都能在服务端渲染而不访问 `window`，每个模块都带有 `'use client'`。
- 组件带有角色与标签；标签页、菜单和滑块支持方向键；对话框锁定焦点，可用 Esc 关闭；焦点环清晰可见。

## 文档

文档站有中英两种语言，每个组件都有实时预览、属性说明和安装命令：<https://rodson.github.io/motet-ui/zh/>。[可运行的示例](./examples/starter/)不需要 API key 就能演示聊天与控制台；[为什么用 Motet](https://rodson.github.io/motet-ui/zh/docs/why-motet/)写了边界、取舍与不适用场景。

## 参与贡献

欢迎提交 issue 和 pull request。[CONTRIBUTING.md](./CONTRIBUTING.md) 介绍了开发环境、CI 运行的检查和 changeset。安全问题请按 [SECURITY.md](./SECURITY.md) 私下报告。本项目遵循[行为准则](./CODE_OF_CONDUCT.md)。

用 Motet 做了东西？开个 issue 贴个链接，我们会收进展示区。

## 许可证

[MIT](./LICENSE) © Rodson Luo
