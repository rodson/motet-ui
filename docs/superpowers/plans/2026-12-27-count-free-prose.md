# 计数收口批次 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 加组件时不再需要同步任何"数量描述"；精确数字只留在机器可读的生成面。

**Architecture:** 一个守护测试先钉住"公共 prose 不得含陈旧计数短语"，再把 12 处文案改成不带硬数字的说法，并把首页组件卡数组从 `COMPONENT_PAGES` 派生；不动源码、public API、registry 生成链与 `check-export.mjs`。

**Tech Stack:** pnpm 10.34.3 / Node 22、Vitest（docs 套件）、Fumadocs MDX。

**Spec:** `docs/superpowers/specs/2026-12-27-count-free-prose-design.md`。

## Global Constraints

- 不改 `packages/motet-ui` 源码 / props / 导出 / 边界 / 安装命令 / `REGISTRY_URL`；不新增依赖或 changeset。
- `AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt` 只改数量措辞，边界描述与安装命令保持原样（`agent-entrypoints.test.ts` 守护）。
- 双语成对：en 改一句，zh 改对应译文；`content/{en,zh}/` 的 heading id 与 props 表不变。
- `check-export.mjs` 已有检查项不得丢失；`content-coverage.test.tsx` 的 `RULINGS_INVENTORY` 与 `toHaveLength(42)` 是刻意守护，保留。
- 本批提交到 `chore/launch-readiness-and-version-sync` 分支，不 push、不合并、不发布；提交信息用 Conventional Commits，无 attribution 行；不 add `.claude/`。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm version:check`、`pnpm --filter motet-ui test:packaging`、`pnpm --filter motet-ui build`、`pnpm registry:build`、`pnpm --filter docs build`、`pnpm --filter docs test`。

## Review Focus

1. 陈旧数字悄悄回到 prose（尤其包 README）→ Task 1 的守护测试 + Task 2 的文案核对。
2. agent 三入口的边界/安装命令被误改 → `agent-entrypoints.test.ts` 与 Task 2 的逐文件 diff 核对。
3. 首页组件卡派生后与 manifest 脱节 → `launch-readiness.test.tsx` 的既有 42 名比对 + 全量 docs 测试。
4. 中英不成对 → `content-coverage` / `home-locale` 等既有双语测试。
5. `check-export.mjs` 输出与 registry 计数不变 → Task 3 的导出检查输出。

---

### Task 1: 守护测试（RED）

**Files:** Create `apps/docs/tests/count-free-prose.test.ts`

**Interfaces:** Consumes `apps/docs/tests/launch-readiness.test.tsx` 的读真实文件惯例；Produces 一组 `STALE_PHRASES` 与 `PROSE_FILES` 常量，供 Task 2 的文案改动对照。

- [ ] **Step 1: 写测试** — `PROSE_FILES` 列 `AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt`、`README.md`、`README.zh-CN.md`、`packages/motet-ui/README.md`、`apps/docs/content/{en,zh}/{index,getting-started,contributing}.mdx`；`STALE_PHRASES` 列 `42 components`、`42 monochrome`、`39 in three groups`、`65 items`、`65 registry items`、`20 foundation, 9 AI`、`全部 42 个组件`、`共 42 个组件`、`三组共 42`、`全部 65 个条目`、`13 console component pages`、`13 个控制台组件页`；逐文件逐短语 `not.toContain`，附失败信息说明"数字只在生成面"。
- [ ] **Step 2: 跑 RED** — `pnpm --filter docs test tests/count-free-prose.test.ts`，预期多处失败且都能指到具体文件的具体短语。

### Task 2: 文案去数字 + 首页卡片派生

**Files:** Modify 上述 PROSE_FILES 中有短语的文件、`apps/docs/lib/home-copy.ts`

**Interfaces:** Consumes `COMPONENT_PAGES`（`apps/docs/lib/page-manifest.ts`）；Produces 与 manifest 一致的三组组件名数组。

- [ ] **Step 1: 英文 prose** — 计数短语换成"three groups (foundation, AI, console)"、"every item"、"components in three groups"等；`packages/motet-ui/README.md` 的 39/20-9-10 修成不带数字的三组说法；`contributing.mdx` 代码块示例去掉 `13`。
- [ ] **Step 2: 中文 prose** — 对应译文，不复制英文。
- [ ] **Step 3: 首页卡片派生** — `home-copy.ts` 引入 `COMPONENT_PAGES`，三个数组改为 `COMPONENT_PAGES.filter(p => p.group === '<group>').map(p => p.name)`，删除硬编码数组。
- [ ] **Step 4: 跑 GREEN** — `pnpm --filter docs test tests/count-free-prose.test.ts tests/launch-readiness.test.tsx tests/agent-entrypoints.test.ts`，预期全绿。

### Task 3: 交接、全量校验与提交

**Files:** Modify `docs/superpowers/HANDOFF.md`

- [ ] **Step 1: 更新 HANDOFF** — 记本批：prose 去数字、包 README 陈旧计数修复、首页卡片派生、新守护测试、docs 测试数；"剩余优化点"里与计数相关的表述同步。
- [ ] **Step 2: 全量校验** — 按 Global Constraints 九条命令逐条读输出；`check-export: out/ ok` 的检查项不得丢失；`git status --short` 核对改动文件清单。
- [ ] **Step 3: 提交** — 显式 `git add` 本批文件（不含 `.claude/`），Conventional Commits 一条提交。
