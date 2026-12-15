# ai-sdk-chat 生成内容时贴底滚动

日期：2026-12-15

## 意图与原因

ai-sdk-chat 的流式回复会不断向下增长，超出可视区域后读者看不到新内容。用户希望「生成内容时自动滚动」，并明确 `motet-ui` 已经提供这个能力：用库里的 `useStickyScroll`，不在示例里另写一套滚动逻辑。上一项改动把示例改成 `file:../../packages/motet-ui` 本地依赖，正是为了让示例用上这个尚未发布的 hook。

## 目标 / 非目标 / 反目标

- 目标：流式内容到达时，可滚动的对话列表保持贴底；读者离底部超过 `threshold`（默认 48px）时跟随暂停，滚回该距离以内恢复；发起新一轮时强制贴底。
- 非目标：不加新依赖、不改 CSS/布局、不改 `motet-ui` 库源码、不改中英双语 AI SDK 指南、不为示例引入测试设施、不需要 changeset。
- 反目标：即使技术上能跑，也不能在读者主动上滚阅读历史时把视图强行拽到底部；不能把页面整体滚动（只滚挂载 `ref` 的容器）。

## 约束

- `useStickyScroll` 与 `UseStickyScrollOptions` 从 `motet-ui` 根入口导出；`ref` 类型为 `RefObject<T | null>`，`T extends HTMLElement`，示例容器是 `<main>`，因此用 `useStickyScroll<HTMLElement>()`。
- `examples/ai-sdk-chat/src/app.css` 里的 `.messages` 已是滚动容器（`flex: 1; overflow-y: auto`），无需改样式。
- `apps/docs/content/en/ai-sdk.mdx` 与 `zh/ai-sdk.mdx` 的「Sticky scroll / 贴底滚动」章节给出权威接线：`useLayoutEffect(() => { follow() }, [messages, status, error, follow])`；`send()` 中 `follow(true)`；effect 依赖 `status`、`error` 是因为一轮结束时操作栏、来源、错误信息出现不会带来新的 `messages` 数组。
- 示例只有 `typecheck`（`tsc --noEmit`）与 `build`（typecheck + vite build）作为检查，CI 也是这两项；无测试框架、无需 API key。
- 双语文档规则作用于 `apps/docs/content/`；示例 README 为英文，只需补一句行为说明。

## 方案（已在对话中确认）

1. **按 AI SDK 指南接入 `useStickyScroll`（选定）**：挂 `ref` 到 `<main>`、用 `useLayoutEffect` 在可增长时 `follow()`、发送时 `follow(true)`。复用库里的阈值、暂停/恢复与容器重绑定语义，改动集中在一个文件。
2. 在示例里手写 `scrollTop` effect：重复库逻辑，丢掉阈值与容器重绑定，违背「motet-ui 有提供」。未选。
3. CSS 滚动锚定 / `scroll-snap`：无法表达「上滚超过阈值暂停跟随，回到底部附近恢复」，且浏览器行为不一致。未选。

用户已确认按推荐方案；指南的 effect 依赖与 `follow(true)` 时机按现有文档，不另作设计。

## 改动范围

- `examples/ai-sdk-chat/src/App.tsx`：加 `useStickyScroll`（从 `motet-ui`）与 `useLayoutEffect`（从 `react`）导入；组件内 `const { ref: thread, follow } = useStickyScroll<HTMLElement>()`；`<main className="messages" ref={thread}>`；`useLayoutEffect(() => { follow() }, [messages, status, error, follow])`；`send()` 在 `void sendMessage({ text })` 后调用 `follow(true)`。其余渲染与 `processLabels`、`streaming` 逻辑不动。
- `examples/ai-sdk-chat/README.md`：在介绍或「How the pieces fit」中补一句 `useStickyScroll` 让列表随流式内容贴底、上滚后暂停跟随。
- 不动：`src/app.css`、`package.json`、`server/`、库源码、指南文档、根 lockfile、CI、starter。

## 留给实现者

在示例目录跑 `pnpm typecheck` 与 `pnpm build`（无需 API key）；必要时在根构建库后重新 `pnpm install --ignore-workspace --no-frozen-lockfile`，确保本地 `file:` 副本含 `useStickyScroll`。文档属示例同步，不需要 changeset。

## 实现差异（提交后补记）

按上述方案实现并复查后，用户又调整了滚动容器布局；本文档保留原设计作为历史记录，最终代码与「约束 / 非目标 / 改动范围」的差异如下：

- 用 `useStickyScroll<HTMLDivElement>()`（不再是 `<HTMLElement>`），`ref` 挂在新增的全宽 `<div className="thread">` 上；`<main className="messages">` 被包在其内且不再滚动。
- `src/app.css` 有改动：`.thread` 是唯一滚动容器（`flex: 1; min-height: 0; overflow-y: auto; width: 100%`，滚动条贴窗口边缘），`.messages` 改为 `min-height: 100%` 并居中 720px 内容列。
- 因此「不改 CSS/布局」「`.messages` 已是滚动容器」「容器是 `<main>`」等描述只对应实现前状态；hook 接线（effect 依赖、`follow(true)` 时机、默认 48px 阈值）与指南一致且未变。
- 示例 README 已按最终代码同步：列出 `src/app.css` 与 `.thread`、48px 暂停边界、CI 的两项检查、指南 `#sticky-scroll` 章节，以及助手文本使用库内置 Markdown 渲染（本地 `file:` 构建已含 `markdown-default` 改动）。

