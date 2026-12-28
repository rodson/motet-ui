# P1-b：adapter 流序与 console 可用性 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans。

**Goal:** 让 `toMotetParts` 可选地按原始流位置装配整块 part，并修掉 console 组件里两个会误伤宿主的边界行为。

**Architecture:** `preserveOrder?: boolean` 默认 false，走原装配一字不动；开启时只重排"整块"part 并把 text 回填到原始位置，单个 process/sources、rules.answer、notes 抑制、url 校验与 duration 全部不变。console 只做非公开 API 的行为防护与 `onPageChange` 去重。

**Tech Stack:** TypeScript、Vitest、AI SDK 7 UIMessage parts、双语 Fumadocs MDX、changesets。

**Spec:** 本会话 P1 第 1、3 项与用户"保持 0.x 快速迭代"路线。

## Global Constraints

- 核心入口不得引入 runtime/状态管理/网络层/AI SDK 依赖；`ai` 保持 optional peer；`ai-sdk.d.ts` 的类型导入保持本地 `./ai.js`。
- 默认行为与 DOM 逐字不变；新选项默认 false。
- 公开 API 增量需要双语文档、测试、changeset；props 表双语 name/type/default/required 一致。
- registry 内容由 `pnpm registry:build` + sync 生成，禁止手改 `apps/docs/public/r/*.json`。
- 提交信息无 attribution 行；仅用户明确要求时 push / 开 PR。

## Review Focus

1. `preserveOrder` 关闭时装配顺序与现状逐字一致（既有 569/790 用例）。
2. 开启时 text 与 process/file/plan/artifact/interjection/sources 的相对位置跟随流；plan 快照与 artifact 合并语义不回归。
3. `rules.answer`、notes 抑制、url 去重、duration 在两种模式下一致。
4. `pageSize=0` / `NaN` / `pageCount=Infinity` 不能白屏。
5. 连续输入搜索词不应重复触发 `onPageChange(1)`。

---

### Task 1: console 边界防护（patch）

**Files:** `data-table.tsx`、`pagination.tsx`、`console-a.test.tsx`、changeset

- [ ] RED：`pageSize=0`、`pageCount=Infinity` 白屏用例；连续输入多次的 `onPageChange` 噪声用例。
- [ ] GREEN：`safePageSize` / `Number.isFinite(pageCount)` / `if (page !== 1) setPage(1)`。
- [ ] 全套验证。

### Task 2: toMotetParts.preserveOrder（minor）

**Files:** `to-motet-parts.ts`、`mapper.test.ts`、`apps/docs/content/{en,zh}/ai-sdk.mdx`、changeset

- [ ] RED：新用例断言开启后整块顺序随流、关闭后仍为固定顺序。
- [ ] GREEN：记录原始 index（texts/files/interjections/sources/steps/plan/artifact），按 `at` 排序 + rank 兜底；默认分支不动。
- [ ] 双语选项表与说明；`agent-entrypoints.test.ts` / `content-coverage.test.tsx` 若断言固定顺序需保持"默认"语境。

### Task 3: 提交与 PR

- [ ] 全套验证绿灯 → 分组提交 → push 分支、开 PR → 观察 CI。
