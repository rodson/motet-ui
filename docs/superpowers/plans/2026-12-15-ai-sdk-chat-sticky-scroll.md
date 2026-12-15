# ai-sdk-chat 贴底滚动 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 `examples/ai-sdk-chat` 的对话列表用 `motet-ui` 的 `useStickyScroll` 在流式生成时贴底，并在读者上滚时暂停跟随。

**Architecture:** 只在示例 React 组件里复用库的 hook：把 `ref` 挂到已有的滚动容器 `<main className="messages">`，在可能变长时用 `useLayoutEffect` 调 `follow()`，发送新一轮时 `follow(true)`。CSS、依赖、库源码与指南文档都不动。

**Tech Stack:** React 19、TypeScript 5.7+、Vite 8、`@ai-sdk/react` 的 `useChat`、`motet-ui` 的 `useStickyScroll`。

**Spec:** `docs/superpowers/specs/2026-12-15-ai-sdk-chat-sticky-scroll-design.md`

## Global Constraints

- `useStickyScroll<T extends HTMLElement = HTMLDivElement>(options?: UseStickyScrollOptions): { ref: RefObject<T | null>; follow: (force?: boolean) => void }`，从 `motet-ui` 根入口导出。
- 容器是 `<main>`，所以用 `useStickyScroll<HTMLElement>()`；`.messages` 已是 `flex: 1; overflow-y: auto`，只滚容器、不滚页面。
- 接线以 `apps/docs/content/en/ai-sdk.mdx` / `zh/ai-sdk.mdx` 的 Sticky scroll 章节为准：`useLayoutEffect(() => { follow() }, [messages, status, error, follow])`；`send()` 中 `follow(true)`。
- 示例无测试框架，检查为 `pnpm typecheck` 与 `pnpm build`（无需 API key）；hook 行为由 `packages/motet-ui/tests/lib/use-sticky-scroll.test.tsx` 覆盖。
- 示例的 `motet-ui` 是 `file:../../packages/motet-ui`；本地副本必须含 `useStickyScroll`（库构建后重新 `pnpm install --ignore-workspace --no-frozen-lockfile` 才更新）。
- 不改 `src/app.css`、`package.json`、`server/`、库源码、双语指南、根 lockfile、CI、starter；不需要 changeset。
- 用户未要求提交，不自动 `git commit`。

## Review Focus

1. 读者离底部超过 `threshold`（默认 48px）→ 期望跟随暂停、滚回距离内恢复；接线不得破坏库语义（Task 1 Step 7 跑库测试）。
2. 发起新一轮发送 → 期望强制贴底，即使上一轮读者已上滚（Task 1 Step 6 断言 `follow(true)` 出现在 `send()`；库测试 `force re-sticks after a new turn`）。
3. 一轮结束时出现操作栏/来源/error 但没有新的 `messages` 数组 → 期望仍贴底（Task 1 Step 6 断言 effect 依赖 `status` 与 `error`）。
4. `<main>` 不是 `HTMLDivElement` → 期望 `ref` 类型匹配（Task 1 Step 7 `tsc --noEmit`）。
5. 示例本地 `file:` 副本陈旧、不含 hook → 期望安装到的是含 `useStickyScroll` 的构建（Task 1 Step 1 断言副本导出、Step 7 typecheck/build）。

---

### Task 1: 在 App.tsx 接入 useStickyScroll

**Files:**
- Modify: `examples/ai-sdk-chat/src/App.tsx:1-25`（导入、hook、effect、`send()`）、`:32`（`<main>` 加 `ref`）
- Verify: `examples/ai-sdk-chat/node_modules/motet-ui/dist/index.js`（只读，确认本地副本含 hook）

**Interfaces:**
- Consumes: `useChat()` 的 `messages`、`status`、`error`、`sendMessage`；`useStickyScroll<HTMLElement>()` 的 `ref`、`follow`
- Produces: `<main className="messages" ref={thread}>` 与 `useLayoutEffect(() => { follow() }, [messages, status, error, follow])`

- [ ] **Step 1: 失败检查（当前状态）**

Run: `grep -c "useStickyScroll" examples/ai-sdk-chat/node_modules/motet-ui/dist/index.js; grep -n "useStickyScroll\|useLayoutEffect\|ref={thread}\|follow(" examples/ai-sdk-chat/src/App.tsx`
Expected: 第一条输出 `2`（本地副本已有 hook）；第二条无输出，`App.tsx` 尚未接线。

Run: `cd examples/ai-sdk-chat && pnpm typecheck`
Expected: 通过（基线干净）。

- [ ] **Step 2: 加导入与 hook**

`src/App.tsx`：`import { ChatMessage, MotetProvider, PromptComposer, useStickyScroll } from 'motet-ui'`；`import { useLayoutEffect, useState } from 'react'`；组件内在 `const [input, setInput] = useState('')` 后加 `const { ref: thread, follow } = useStickyScroll<HTMLElement>()`。

- [ ] **Step 3: 加 effect**

在组件内加 `useLayoutEffect(() => { follow() }, [messages, status, error, follow])`，依赖数组照指南，不增删。

- [ ] **Step 4: 把 ref 挂到容器**

把 `<main className="messages">` 改为 `<main className="messages" ref={thread}>`，其余属性与内容不动。

- [ ] **Step 5: 新一轮强制贴底**

`send()` 在 `void sendMessage({ text })` 之后、`setInput('')` 之前调用 `follow(true)`；`busy` 提前返回的分支不变。

- [ ] **Step 6: 静态断言接线**

Run: `grep -n "useStickyScroll<HTMLElement>\|useLayoutEffect(() => { follow() }, \[messages, status, error, follow\])\|ref={thread}\|follow(true)" examples/ai-sdk-chat/src/App.tsx`
Expected: 四条各命中一行；`follow(true)` 位于 `send()` 内、`void sendMessage({ text })` 之后。

- [ ] **Step 7: 跑 typecheck、build 与库的 hook 测试**

Run: `cd examples/ai-sdk-chat && pnpm typecheck && pnpm build`
Expected: 两者通过（`<main>` 的 `RefObject<HTMLElement | null>` 类型匹配；Vite 构建成功）。

Run: `cd packages/motet-ui && pnpm exec vitest run tests/lib/use-sticky-scroll.test.tsx`
Expected: 该文件全部通过，覆盖 48px 阈值内的暂停/恢复与 `follow(true)` 强制贴底。

### Task 2: 同步示例 README

**Files:**
- Modify: `examples/ai-sdk-chat/README.md`（介绍段或「How the pieces fit」表的 `src/App.tsx` 行）

**Interfaces:**
- Consumes: Task 1 的接线（`<main>` 挂 `ref`、effect 调 `follow()`、发送时 `follow(true)`）
- Produces: README 中出现 `useStickyScroll` 与「贴底 / 上滚暂停」的一句说明

- [ ] **Step 1: 失败检查**

Run: `grep -n -i "sticky\|scroll" examples/ai-sdk-chat/README.md`
Expected: 无输出。

- [ ] **Step 2: 补一句说明**

在介绍段或「How the pieces fit」的 `src/App.tsx` 行补一句：`useStickyScroll` 让可滚动的对话列表随流式内容贴底，读者上滚超过默认 48px 阈值时暂停跟随。保持 README 其余内容、命令与版本说明不变。

- [ ] **Step 3: 验证文档与最终检查**

Run: `grep -n -i "useStickyScroll\|48px" examples/ai-sdk-chat/README.md; cd examples/ai-sdk-chat && pnpm typecheck && pnpm build`
Expected: README 命中新说明；typecheck 与 build 再次通过。

## 实现差异（提交后补记）

本文档是执行前的计划，保留原步骤作为历史记录。实现完成并复查后，用户把滚动容器改为全宽 wrapper：

- `App.tsx` 最终使用 `useStickyScroll<HTMLDivElement>()`，`ref={thread}` 挂在 `<div className="thread">`，后者包住 `<main className="messages">`。
- `app.css` 新增 `.thread` 作为唯一滚动容器并调整 `.messages`；Global Constraints 中「容器是 `<main>`」「不改 `src/app.css`」、Task 1 Step 4 / Step 6 的 `<main>` 与 `HTMLElement` 断言、Review Focus 第 4 条均属实现前状态，按现状重跑这些断言会失败。
- effect 依赖 `[messages, status, error, follow]` 与 `send()` 中的 `follow(true)` 与计划一致，未变。
- 示例 README 后续已按最新代码同步（`.thread` / `src/app.css` 行、48px 边界、CI 两项检查、`#sticky-scroll` 链接、内置 Markdown 说明）。
