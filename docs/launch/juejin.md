**目标读者：** 掘金上用 React 做 AI 应用、管理后台或开发者工具的前端工程师。

## 文章

**标题：** Motet：一套同时覆盖 AI 对话界面与开发者控制台的 React 组件库

**标签：** React、前端、AI、组件库、开源

**正文：**

做一个 AI 产品，前端通常要写两块界面：用户与模型对话的聊天界面，以及开发者管理 API 密钥、查看用量和日志的控制台。这两块常常各用一套组件，最后拼在一起，看上去像两个产品。

Motet 是我为这个场景做的一套 React 组件库。它把两边放进同一种视觉语言：37 个组件共用一套 `--mt-*` 设计令牌、一套字号层级和同一种动效，黑白配色，提供 Obsidian（深色）和 Paper（浅色）两套主题。MIT 协议。

### 三组组件

**AI（11 个）**：`ChatMessage`、`PromptComposer`、`ThinkingAccordion`、`ToolCallCard`、`SourceCitations`、`StreamingText`、`CodeBlock`、`ModelSelector`、`PromptStarterGrid`、`CommandPalette`、`VoiceWave`。

**控制台（10 个）**：`DataTable`、`MetricCard`、`UsageQuotaBar`、`AlertBanner`、`Modal`、`SlideOverDrawer`、`Select`、`Pagination`、`Breadcrumbs`、`EmptyState`。

**基础（16 个）**：`Button`、`Input`、`Tabs`、`Tooltip`、`Switch`、`Slider`、`SegmentedControl`、`Toast`、`ApiKeyInput`、`Badge`、`Kbd`、`SurfaceCard`、`Typography`、`BrandGlyph`、`MotetMark`、`MotetProvider`。

三组各有独立入口：`motet-ui/foundation`、`motet-ui/ai`、`motet-ui/console`。

### 消息由片段组成

一轮 AI 回复往往不只是一段文字：先有推理，再调用工具，然后输出正文、代码和引用来源。`ChatMessage` 把一轮消息表示为一个有序的片段列表，片段类型有 `text`、`reasoning`、`tool`、`sources`、`code`、`file` 和 `data`：

```tsx
import type { ChatMessagePart, CitationSource } from 'motet-ui/ai'

const sources: CitationSource[] = [
  { id: 's1', title: 'ChatMessage', url: 'https://rodson.github.io/motet-ui/zh/docs/components/ai/chat-message/' },
]

const parts: ChatMessagePart[] = [
  { type: 'reasoning', status: 'done', durationSeconds: 4, steps: [{ id: '1', label: 'Find the component' }] },
  { type: 'text', text: 'Pass the turn as parts.' },
  { type: 'tool', tool: { id: 't1', name: 'search_docs', status: 'success', durationMs: 420 } },
  { type: 'code', language: 'tsx', filename: 'reply.tsx', code: '<ChatMessage {...message} />' },
  { type: 'sources', sources },
]
```

推理交给 `ThinkingAccordion`，工具调用交给 `ToolCallCard`，来源交给 `SourceCitations`。这个结构与 AI SDK 的 UI 消息一致，所以接入 `useChat` 只需要一个很小的映射函数，不需要适配包。文档的「AI SDK」一页给出了完整的映射代码。

### 不内置 Markdown 渲染器和语法高亮

文本默认按纯文本渲染，只保留换行；需要 Markdown 时，通过 `renderText` 插槽传入你自己的渲染函数。代码块同理，通过 `highlight` 插槽接入你已有的高亮方案。这样组件库不替你决定依赖，也不会和项目里已有的方案重复打包。

### 控制台这一半

控制台组件面向开发者每天打交道的页面：`DataTable` 支持搜索、可排序列、筛选标签、行选择和分页，全部在浏览器中运行；`UsageQuotaBar` 显示已用量与上限，在 75% 和 90% 处变色；`Modal` 和 `SlideOverDrawer` 锁定焦点、按 Esc 关闭，叠在一起时只有最上层响应。文档里有三个完整的页面示例（聊天页、用量控制台、API 密钥管理），都只用 Motet 组件搭成。

### 两种安装方式

npm 包提供编译好的组件和一个样式表，不需要 Tailwind（如果项目用了 Tailwind，须为 v4）：

```sh
pnpm add motet-ui
```

```tsx
import 'motet-ui/styles.css'
import { ChatMessage, MotetProvider } from 'motet-ui'
```

组件需渲染在 `MotetProvider` 或带 `className="motet"` 的元素之内。

也可以用 shadcn CLI 把源码复制进项目，之后像自己的代码一样修改（需要 Tailwind v4 和 `components.json`）：

```sh
npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json
```

```tsx
import { ChatMessage } from '@/components/motet/chat-message'
```

两种方式渲染出的 DOM 和类名完全相同。

### 其他细节

- **样式不越界**：规则都限定在 `.motet` 之内。基础样式在工具类之下，`className="p-10"` 能覆盖组件自带的内边距；悬停、聚焦等状态样式在工具类之上，对 `className` 所在元素用同一变体覆盖。
- **服务端渲染**：所有组件在服务端渲染时不访问 `window`，每个模块都带有 `'use client'`，Next.js App Router 的服务端组件可以直接导入。
- **受控与非受控**：`Tabs`、`Switch`、`Select`、`Slider` 等有状态组件既可以传入值和变更回调，也可以自己管理状态。
- **无障碍**：语义正确的角色与标签；标签页、菜单和滑块支持方向键；对话框带焦点陷阱；焦点环清晰可见。

### 链接

- 中文文档（每个组件都有实时预览、属性说明和安装命令）：<https://rodson.github.io/motet-ui/zh/>
- 代码：<https://github.com/rodson/motet-ui>

这是第一个版本，欢迎在 GitHub 上提 issue，也欢迎在评论区讨论组件 API 的设计。

## 建议配图

[`../assets/hero.png`](../assets/hero.png)，作为文章封面和正文首图。

本文由仓库作者本人发布。
