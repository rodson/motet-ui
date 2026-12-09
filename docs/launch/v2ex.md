**目标读者：** V2EX「分享创造」节点里做 AI 产品或开发者工具的前端与全栈开发者。

## 帖子

**节点：** 分享创造（<https://www.v2ex.com/go/create>）

**标题：** 做了一套黑白极简的 React 组件库：AI 对话界面 + 开发者控制台，MIT 开源

**正文：**

做 AI 产品时，前台是对话界面，后台是管理 API 密钥、用量和日志的控制台。这两部分常常各用一套组件，拼在一起像两个产品。Motet 想把它们放进同一种视觉语言里：37 个组件共用一套设计令牌、一套字号层级和同一种动效。

组件分三组：

- **AI（11 个）**：`ChatMessage` 把一轮消息拆成带类型的片段（文本、推理、工具调用、代码、来源、文件），配合 `ThinkingAccordion`、`ToolCallCard`、`SourceCitations`、`StreamingText`、`PromptComposer`、`ModelSelector` 等。
- **控制台（10 个）**：带搜索、排序、筛选、行选择和分页的 `DataTable`，以及 `UsageQuotaBar`、`MetricCard`、`Modal`、`SlideOverDrawer`、`Select` 等。
- **基础（16 个）**：按钮、输入框、标签页、提示、通知等。

几个设计取舍：

- 不内置 Markdown 渲染器和语法高亮，通过 `renderText` 和 `highlight` 插槽用你已有的方案。
- 两套主题：Obsidian（深色）和 Paper（浅色），是同一组 `--mt-*` CSS 变量的两套取值。
- 支持服务端渲染，每个模块都带 `'use client'`，Next.js App Router 可以直接用。
- 样式限定在 `.motet` 之内，不会改动页面其他部分。基础样式位于比工具类更低的级联层；悬停、聚焦等状态样式在工具类之上，在 `className` 里写同一个变体即可替换。

安装有两种方式：

```sh
pnpm add motet-ui
```

然后引入一次 `motet-ui/styles.css`，把组件渲染在 `MotetProvider` 之内即可，不需要 Tailwind。

或者用 shadcn CLI 把源码复制进项目（需要 Tailwind v4）：

```sh
npx shadcn@latest add https://rodson.github.io/motet-ui/r/chat-message.json
```

文档有中文版，每个组件都有实时预览；首页有一段在浏览器里运行的脚本化对话演示：<https://rodson.github.io/motet-ui/zh/>

代码：<https://github.com/rodson/motet-ui>

刚发布第一个版本，欢迎提意见，尤其是组件 API 和无障碍方面。

## 建议配图

[`../assets/hero.png`](../assets/hero.png)

本帖由仓库作者本人发布。
