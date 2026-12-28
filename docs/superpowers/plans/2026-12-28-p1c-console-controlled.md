# P1-c：console host-owned state Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans。

**Goal:** 让 `RequestLog` 的详情主体与 `DataTable` 的搜索/排序状态可以由宿主拥有，且不改变缺省 DOM 与英文行为。

**Architecture:** `RequestLog.renderDetail(entry, clippedText)` 槽返回节点时替换内置 `<pre>`，返回空则回落；`DataTable` 的 `query` 与 `sortKey` 改用现有 `useControllableState`，`onSortChange` 在 `toggleSort` 里显式上报转换。两者都是加性公开 API。

**Tech Stack:** React 19、TypeScript、Vitest、双语 props 表（`apps/docs/content/{en,zh}/components/props/console.ts`）、changesets、shadcn registry 生成器。

**Spec:** 上一轮建议的"RequestLog 扩展点 + DataTable 受控状态"；用户选择「保持 0.x 快速迭代」。

## Global Constraints

- 核心入口不得引入 runtime/状态管理/网络层/AI SDK 依赖。
- 双语 props 表 name/type/default/required 一致；`props-sources.test.tsx` 自动强制"每个公开 prop 一行"。
- RequestLog 的 50 行 / 2000 字边界、DataTable 默认 DOM、分页与 `onPageChange` 去重行为不变。
- registry 内容由 `pnpm registry:build` + sync 生成，禁止手改 `apps/docs/public/r/*.json`。
- 提交信息无 attribution 行；仅用户明确要求时 push / 开 PR。

## Review Focus

1. `renderDetail` 返回的节点必须收到裁剪后的纯文本（含 `\n…` 标记）。
2. 槽返回 `undefined` 时内置 `<pre>` 与默认 DOM 逐字不变。
3. 受控 `query` 下输入不自行改查询词，`onQueryChange` 每个键都上报。
4. 受控 `sortKey` 下 `aria-sort`、行顺序与 `onSortChange` 一致；方向切换也要上报。
5. 双语 props 表与源码类型一致。

---

### Task 1: 两个组件的加性 API

- [x] RED：RequestLog 自定义详情 + 回落用例；DataTable 受控 query / 受控 sortKey 用例（3 个失败）。
- [x] GREEN：`renderDetail` 槽；`query`/`defaultQuery`/`onQueryChange`/`sortKey`/`defaultSortKey`/`onSortChange` + `useControllableState`。
- [x] 双语 props 表补 7 行（`props-sources.test.tsx` 4 个 RED → GREEN）。
- [x] minor changeset。

### Task 2: 验证与交付

- [x] 全套验证绿灯：typecheck / lint / test（47 + 788 + 952）/ registry:build / docs build / version:check / workflows:check / packaging（37）/ changeset status。
- [ ] 分组提交 → push 分支、开 PR → 观察 CI。

## 执行记录

本批发生在 0.9.0 发布之后（PR #26 与 Version Packages PR #25 合并）。`npm view` 的本地镜像有延迟：canonical `registry.npmjs.org` 的 `latest=0.9.0`。默认 `false` 的 `preserveOrder` 与本次加性 props 都不改现有行为；`props-sources.test.tsx` 是这批文档一致性的主要门禁。
