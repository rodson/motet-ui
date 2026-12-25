# 定位与可见性 Implementation Plan
> **Status:** completed on 2026-12-25 (historical; implementation in commits `7e94d64..a3fdaa7`). Do not execute the steps below; they record what was built.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把对外入口统一改成"agent 回合的完整呈现"这一定位，并修正所有过时的组件数、part 描述与仓库描述。

**Architecture:** 纯文档与仓库元数据改动，不涉及 library 源码；阶段一以 33（16/7/10）为过渡数字，能独立验证、独立交付。竞品对比写之前先核实事实，双语页面和 heading id 成对落地。

**Tech Stack:** Markdown/MDX、Fumadocs、`gh` CLI、vitest（apps/docs/tests）

**Spec:** [docs/superpowers/specs/2026-12-25-positioning-and-p0-design.md](../specs/2026-12-25-positioning-and-p0-design.md)

## Global Constraints

- 核心 entries（`index`、`foundation`、`ai`、`console`）不得引入 runtime、状态管理器、网络层、AI SDK/LLM 依赖或 adapter 包；`motet-ui/ai-sdk` 是唯一允许的适配入口，`ai` 保持 optional peer。
- 本计划不改 `packages/motet-ui/src/`、不动 `apps/docs/public/r/*.json` 的手写内容、不改 `REGISTRY_URL`、不削弱 `check-export.mjs` 的已有检查。
- `content/en/` 下每个页面、标题、heading id (`[#id]`)、preview、链接都要在 `content/zh/` 有译文对应；不能把英文复制进 zh；组件页 en/zh 成对且 props 一致。
- 用户可见文案短而描述性；单色 `--mt-*` 令牌由 library 源码负责，本计划不引入颜色或品牌色。
- `hero.png` / `demo.gif` 不重录；README 图片说明仍如实描述图中可见内容。
- `examples/*` 不在本计划范围。
- 提交信息不加任何 Co-Authored-By / Claude attribution 行。
- 校验命令：`pnpm --filter docs test`、`pnpm lint`、`pnpm --filter docs build`（后者会跑 registry:build、sync、`next build`、`check-export.mjs`）。

## Review Focus

1. 中文页面出现英文字段或 heading id 与 en 不一致 → `content-coverage.test.tsx`、`home-locale.test.tsx` 覆盖 locale 标题与 id 成对性。
2. 文档写死 32/6/54 与代码 33/7/54 不符 → `agent-entrypoints.test.ts`、`props-sources.test.tsx` 与一份新增计数断言覆盖。
3. Why Motet 对比节写了未经核实的竞品能力断言 → 任务 1 先记录核实来源，Step 4 的 `grep` 检查两页都含 `[#comparison]` 且未出现版本号/比较级措辞。
4. GitHub 描述改完仍与 `packages/motet-ui/package.json` 的 `description` 不一致 → 任务 2 的验证步骤比两者字符串。
5. 首页文案改了但 `home-copy.ts` 的 `status` / `score` 结构与 `DemoPhase` 不匹配导致 TS 报错 → `pnpm typecheck` 与 `home.test.tsx` 覆盖。

---

### Task 1: 核实竞品并写 Why Motet 对比节

**Files:**
- Modify: `apps/docs/content/en/why-motet.mdx`、`apps/docs/content/zh/why-motet.mdx`
- Test: `apps/docs/tests/content-coverage.test.tsx`（既有检查即可，不改断言）

**Interfaces:**
- Consumes: 现有 `## When Motet is the wrong choice [#when-not]` 与 `## What makes it different [#differences]` 的写法。
- Produces: 两页新增标题 `## 与同类方案对比 [#comparison]` 的英文版 `## Compared with other kits [#comparison]`，id 相同；页内 `[#comparison]` 链接可用。

- [ ] **Step 1: 核实事实**
  用 WebSearch / WebFetch 查 Vercel AI Elements、assistant-ui、prompt-kit 与通用组件库当前定位（是否走 shadcn registry、是否绑定 AI SDK、是否带 runtime）。把每项的来源 URL 记在任务记录里；对比节只写"什么时候该用谁"，不写未经核实的能力断言、版本号或贬低性比较级。
- [ ] **Step 2: 写英文对比节**
  在 `why-motet.mdx` 的 `## What makes it different [#differences]` 之后插入 `## Compared with other kits [#comparison]`：一段导语 + 每个方案一行"适合…；Motet 适合…"，结尾指向 `[#when-not]`。同时把 `## The problem it solves [#problem]` 的主语从"chat 回合不是字符串"推进到"agent 回合是一次有结构的工作"，点名 7 种 part。
- [ ] **Step 3: 写中文对应节**
  `content/zh/why-motet.mdx` 加 `## 与同类方案对比 [#comparison]`，逐句翻译，`[#problem]` 段落同步；heading id 与英文一致。
- [ ] **Step 4: 验证**
  Run: `pnpm --filter docs test -- content-coverage.test.tsx` 与 `grep -n "\[#comparison\]" apps/docs/content/en/why-motet.mdx apps/docs/content/zh/why-motet.mdx`
  Expected: 测试 PASS，两页各有 `[#comparison]`；对比节不含版本号或"更好/最快"之类比较级措辞。
- [ ] **Step 5: Commit**
  `git add apps/docs/content/en/why-motet.mdx apps/docs/content/zh/why-motet.mdx && git commit -m "docs: explain where Motet fits among AI UI kits"`

### Task 2: GitHub 描述与包描述对齐

**Files:**
- Modify: GitHub 仓库 description（仓库外，`gh repo edit`）
- Test: 无自动测试；用 `gh repo view` 与本地 `package.json` 比对

**Interfaces:**
- Consumes: `packages/motet-ui/package.json` 的 `description` 字符串。
- Produces: 线上描述等于 `React components for AI chat surfaces and developer consoles. One dependency, scoped CSS, no chat runtime; an optional AI SDK adapter entry.`

- [ ] **Step 1: 执行**
  Run: `gh repo edit rodson/motet-ui --description "React components for AI chat surfaces and developer consoles. One dependency, scoped CSS, no chat runtime; an optional AI SDK adapter entry."`
  若 `gh` 未授权或命令失败，如实报告，留作用户手动步骤，不重试其它写法。
- [ ] **Step 2: 验证**
  Run: `gh repo view rodson/motet-ui --json description` 与 `node -p "require('./packages/motet-ui/package.json').description"`
  Expected: 两个字符串完全相同，且不再包含 "or adapter package"。

### Task 3: README 双语定位与计数

**Files:**
- Modify: `README.md`、`README.zh-CN.md`、`packages/motet-ui/README.md`
- Test: `apps/docs/tests/agent-entrypoints.test.ts`（若已覆盖 README 计数）、`pnpm lint`

**Interfaces:**
- Consumes: `packages/motet-ui/src/foundation.ts`(16)、`ai.ts`(7)、`console.ts`(10)、`components/ai/chat-message.tsx` 的 7 种 `ChatMessagePart`。
- Produces: 三份 README 一致写 33（16/7/10）、列出 `FilePreviewPane`、`ChatMessage` 描述为 7 种 part；agent 回合成为首要卖点。

- [ ] **Step 1: 改 `README.md`**
  开头与 "Why Motet" 改为以 agent 回合为主（7 种 part、嵌套 `agent` 步骤、`waiting`、steering 插话），"chat + console 同一种声音"保留为第二卖点；`<summary><strong>All 32 components</strong> — 16 foundation, 6 AI, 10 console</summary>` 改为 33 / 16 / 7 / 10；AI 组补 `FilePreviewPane`；`ChatMessage` 条目改为 "one turn built from typed parts of seven kinds…"；加一句指向 Why Motet 的 `[#comparison]`；hero / GIF 图片说明保持如实描述。
- [ ] **Step 2: 翻译 `README.zh-CN.md`**
  逐节对应翻译，不复制英文；同样改 33 / 16 / 7 / 10 与 `FilePreviewPane`、7 种 part 与对比链接。
- [ ] **Step 3: 改 `packages/motet-ui/README.md`**
  `32 in three groups, 16 Foundation, 6 AI and 10 Console` 改为 `33 in three groups, 16 Foundation, 7 AI and 10 Console`。
- [ ] **Step 4: 验证**
  Run: `pnpm lint && grep -rn "32 components\|6 AI\|two kinds" README.md README.zh-CN.md packages/motet-ui/README.md`
  Expected: lint PASS，grep 无输出。
- [ ] **Step 5: Commit**
  `git add README.md README.zh-CN.md packages/motet-ui/README.md && git commit -m "docs: lead with the agent turn and sync component counts"`

### Task 4: agent 入口与 llms.txt 同步

**Files:**
- Modify: `AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt`、`apps/docs/content/en/getting-started.mdx`、`apps/docs/content/zh/getting-started.mdx`
- Test: `apps/docs/tests/agent-entrypoints.test.ts`、`apps/docs/tests/sync-registry.test.ts`

**Interfaces:**
- Consumes: 33（16/7/10）、registry 当前 54 项、7 种 part、`motet-ui/ai-sdk` 的唯一适配入口边界。
- Produces: 三份 agent 入口与两份 getting-started 的组件数/part 描述/项数与代码一致；install 命令、`REGISTRY_URL`、registry index 链接不变。

- [ ] **Step 1: 改 `AGENTS.md` 与 `SKILL.md`**
  `32 monochrome components (16 foundation, 6 AI, 10 console)` 改为 `33 monochrome components (16 foundation, 7 AI, 10 console)`（SKILL.md 的 `32 monochrome React components` 同步改成 33）；保持"唯一允许的适配入口"、`ai` optional peer、两条主题机制互斥、绝对 URL 等边界表述不变。
- [ ] **Step 2: 改 `llms.txt`**
  同步 33 组件、7 种 part 的能力描述与 54 项 registry index 链接；不删 registry index 链接（`check-export.mjs` 依赖），不改安装命令。
- [ ] **Step 3: 改 getting-started 双语**
  `all 54 items` 保持与实际一致（阶段二后由 P0 计划改成实际数字）；本步只修与 7 种 part / 33 组件相冲突的表述，en/zh 成对。
- [ ] **Step 4: 验证**
  Run: `pnpm --filter docs test -- agent-entrypoints.test.ts sync-registry.test.ts`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add AGENTS.md skills/motet/SKILL.md apps/docs/public/llms.txt apps/docs/content/en/getting-started.mdx apps/docs/content/zh/getting-started.mdx && git commit -m "docs: sync agent entrypoints with the 0.7.0 API"`

### Task 5: docs 落地页与简介页

**Files:**
- Modify: `apps/docs/lib/home-copy.ts`、`apps/docs/app/[lang]/page.tsx`、`apps/docs/content/en/index.mdx`、`apps/docs/content/zh/index.mdx`
- Test: `apps/docs/tests/home.test.tsx`、`apps/docs/tests/home-locale.test.tsx`、`apps/docs/tests/content-coverage.test.tsx`

**Interfaces:**
- Consumes: `HomeCopy` 的 `title`/`lede`/`detail`/`demo.status`/`demo.score` 结构不变；`DemoPhase` 本计划不改。
- Produces: en/zh 首页 headline 改为 agent 回合定位，"chat + console 同一种声音"为第二卖点；两份 index.mdx 写 33 / 16-7-10、`FilePreviewPane`、7 种 part。

- [ ] **Step 1: 改 `home-copy.ts`**
  `en.title`、`en.lede`、`en.detail` 与 `zh` 对应字段改为 agent 回合优先；`groups.items` 的 AI 列表补 `FilePreviewPane`；`demo.status` 与 `demo.score` 的键和 `DemoPhase` 保持一一对应（这一步不加新 phase）。
- [ ] **Step 2: 检查 `app/[lang]/page.tsx`**
  只在需要传递新文案或结构时改动；默认不改组件结构。
- [ ] **Step 3: 改双语 `index.mdx`**
  `32 components in three groups: 16 foundation, 6 AI and 10 console` 改为 33 / 16 / 7 / 10；"What's included" 的 AI 卡片补 `FilePreviewPane`；"Messages made of parts" 从 `text` + 一个 `process` 改为 7 种 part；en/zh heading id 保持一致。
- [ ] **Step 4: 验证**
  Run: `pnpm typecheck && pnpm --filter docs test -- home.test.tsx home-locale.test.tsx content-coverage.test.tsx`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add apps/docs/lib/home-copy.ts apps/docs/app/\[lang\]/page.tsx apps/docs/content/en/index.mdx apps/docs/content/zh/index.mdx && git commit -m "docs: put the agent turn on the landing page"`

### Task 6: 阶段一全量校验

**Files:** 无新增文件；必要时修上述任务的测试断言

**Interfaces:**
- Consumes: 任务 1-5 的全部改动。
- Produces: 一份可独立交付、全部校验通过的工作树。

- [ ] **Step 1: 跑检查**
  Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm --filter docs test`
  Expected: 全部 PASS；若某个测试因新文案或数字失败，修断言而不是回退文案。
- [ ] **Step 2: 跑导出检查**
  Run: `pnpm --filter docs build`
  Expected: `next build` 与 `check-export.mjs` 都通过，`llms.txt` 仍链接 registry index，双语言页面仍导出。
- [ ] **Step 3: 提交设计文档与计划**
  Run: `git add docs/superpowers && git commit -m "docs: add positioning and P0 design and plans"`
  Expected: 工作树干净（`gh repo edit` 不产生本地改动）。
