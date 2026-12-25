# P2-a 四个 foundation 原语 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增 `Checkbox`、`DropdownMenu`、`Skeleton`、`Avatar` 四个纯展示 foundation 组件，补齐双语文档、preview、registry 与计数同步。

**Architecture:** 每个组件一个 `components/foundation/*.tsx` 文件 + 一个 `tests/foundation/*.test.tsx`，从 `foundation.ts` 导出；复用 `useControllableState` / `MotetPortal` / `usePosition` / `useEscape` / `useOutsideClick` / `usePaintLayer` 与 `--mt-*` 令牌，不新增依赖或 adapter。文档与计数在一批任务里统一收口，registry 只由生成器写。

**Tech Stack:** React 18/19、TypeScript、vitest + @testing-library/react + vitest-axe、Fumadocs MDX、`registry/build.mjs`、`pnpm changeset`

**Spec:** [docs/superpowers/specs/2026-12-26-p2a-foundation-primitives-design.md](../specs/2026-12-26-p2a-foundation-primitives-design.md)

## Global Constraints

- 核心 entries（`index`、`foundation`、`ai`、`console`）不得加 runtime、状态管理器、网络层、AI SDK/LLM 依赖或 adapter 包；`ai` 保持 optional peer；`motet-ui/ai-sdk` 是唯一适配入口；`toMotetParts` 不改；`ai` 不出现在 `src/index.ts` 或分组 barrel 的 import 中。
- 单色 `--mt-*` 令牌，无硬编码品牌色；不捆绑语法高亮器；不解析 raw HTML；唯一 `<img>` 是 `sources` part 的 http(s) `favicon` 且 `referrerPolicy="no-referrer"`（本批四个组件都不渲染 `<img>`）。
- 每条 CSS 规则限定在 `.motet`，base 样式在 Tailwind `utilities` 之下，状态样式在 `motet-states`；每个模块 `'use client'`，渲染不碰 `window`/`document`；键盘/ARIA 与可见 focus ring；用户可见文案短而描述性。
- 双语：`content/en/` 下每个页面、标题、heading id (`[#id]`)、preview、链接在 `content/zh/` 有译文对应，不能复制英文；组件页 en/zh props 的 name/type/default/required 完全一致，只有 description 是各自语言（`props-sources.test.tsx` 强制）。
- Public API 变更需要中英文档、测试、changeset；registry 内容全部由 `pnpm registry:build` + sync 生成，禁止手改 `apps/docs/public/r/*.json`；`REGISTRY_URL` 与 `check-export.mjs` 已有检查不变。
- 计数：本批落地后 39 个组件（20 foundation / 9 AI / 10 console）、39 个组件页；registry 项数以 `registry: 57 items` 之后的实际输出为准（预期约 61）。
- 不做 P2-a2/b/c/d、starter、发版本、push、发帖；不改 GitHub 描述、不重录 `hero.png`/`demo.gif`；`examples/*` 不动。
- 提交信息不加任何 Co-Authored-By / Claude attribution 行。
- 校验命令：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`、`pnpm --filter docs test`。

## Review Focus

1. `Checkbox` 在 `indeterminate` 持续为 true 时不该自行清掉 mixed，且点击仍上报 `onCheckedChange(true)` → Task 1 的 `keeps mixed until the host clears indeterminate` 测试。
2. `DropdownMenu` 的 disabled 项在 Arrow/Home/End 下应被跳过且 `onSelect` 不触发 → Task 2 的键盘测试。
3. `Skeleton` 多次挂载/卸载不应留下计时器或改变 `aria` 语义 → Task 3 的 SSR/axe 断言。
4. `Avatar` 只有 `icon` 且无 `name`/`label` 时应是 `aria-hidden` 装饰，有 `label` 时覆盖可访问名 → Task 4 的两项断言。
5. 同一次 0.8.0 会消费两个 changeset，发布说明不能同时写 35 和 39 → Task 6 的 changeset 文案断言（若无自动断言，则在 Task 7 报告里逐字核对）。

---

### Task 1: `Checkbox` 组件

**Files:**
- Create: `packages/motet-ui/src/components/foundation/checkbox.tsx`
- Modify: `packages/motet-ui/src/foundation.ts`
- Test: `packages/motet-ui/tests/foundation/checkbox.test.tsx`

**Interfaces:**
- Consumes: `useControllableState`、`cn`、`Switch` 的 `<button role="checkbox">` 模式。
- Produces: `CheckboxProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'role' | 'defaultChecked'>`：`checked?: boolean`、`defaultChecked?: boolean`、`onCheckedChange?: (checked: boolean) => void`、`indeterminate?: boolean`、`size?: 'sm' | 'md'`、`label?: string`、`description?: string`。导出 `Checkbox`、`CheckboxProps`。

- [ ] **Step 1: 写失败测试**
  加 `toggles uncontrolled and reports onCheckedChange`、`honors controlled checked`、`keeps mixed until the host clears indeterminate`、`supports keyboard activation and focus ring`、`renders label and description with axe clean`、`renders on the server without window`。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- foundation/checkbox.test.tsx`
  Expected: FAIL（模块不存在）。
- [ ] **Step 3: 实现**
  `'use client'`；`indeterminate` 宿主持有且持续，true 时 `aria-checked="mixed"`，点击上报 `onCheckedChange(true)` 但不自行清除；`type="button"`、`disabled`、可见 focus ring；`size` 两档沿用 `--mt-*` 令牌；不渲染 `<input>`，不引隐藏表单字段。
- [ ] **Step 4: 导出并验证**
  在 `foundation.ts` 加 `export { Checkbox }` 与 `export type { CheckboxProps }`。
  Run: `pnpm --filter motet-ui test -- foundation/checkbox.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components/foundation/checkbox.tsx packages/motet-ui/src/foundation.ts packages/motet-ui/tests/foundation/checkbox.test.tsx && git commit -m "feat(foundation): add Checkbox"`

### Task 2: `DropdownMenu` 组件

**Files:**
- Create: `packages/motet-ui/src/components/foundation/dropdown-menu.tsx`
- Modify: `packages/motet-ui/src/foundation.ts`
- Test: `packages/motet-ui/tests/foundation/dropdown-menu.test.tsx`

**Interfaces:**
- Consumes: `useControllableState`、`MotetPortal`、`usePosition`、`useEscape`、`useOutsideClick`、`usePaintLayer`；`Select` / `ModelSelector` 的 `aria-activedescendant` 焦点模型与局部 step-enabled helper。
- Produces: `DropdownMenuItem = { id: string; label: string; shortcut?: string; icon?: ReactNode; disabled?: boolean; tone?: 'default' | 'danger' }`；`DropdownMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'>`：`items: DropdownMenuItem[]`、`label?: string`、`trigger?: ReactNode`、`align?: 'left' | 'right'`、`onSelect?: (id: string) => void`、`open?: boolean`、`defaultOpen?: boolean`、`onOpenChange?: (open: boolean) => void`。导出 `DropdownMenu`、`DropdownMenuProps`、`DropdownMenuItem`。

- [ ] **Step 1: 写失败测试**
  加 `opens a portalled menu and reports onSelect`、`skips disabled items with Arrow Home End`、`closes on Escape and outside click and restores trigger focus`、`closes and restores focus after onSelect`、`renders shortcut hints with axe clean`、`renders on the server without window`。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- foundation/dropdown-menu.test.tsx`
  Expected: FAIL（模块不存在）。
- [ ] **Step 3: 实现**
  `'use client'`；portalled 面板 `tabIndex={-1}` + `aria-activedescendant`，`role="menu"`/`menuitem`，局部 step-enabled helper 跳过 disabled；不改 `useRovingIndex` 等既有 hook；`onSelect(id)` 像 `Select.choose()` 一样关闭并回焦 trigger；快捷键用既有 `Kbd`/等宽样式；宿主拥有动作语义，组件不执行动作、不发请求。
- [ ] **Step 4: 导出并验证**
  `foundation.ts` 加 value 与 type 导出。
  Run: `pnpm --filter motet-ui test -- foundation/dropdown-menu.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components/foundation/dropdown-menu.tsx packages/motet-ui/src/foundation.ts packages/motet-ui/tests/foundation/dropdown-menu.test.tsx && git commit -m "feat(foundation): add DropdownMenu"`

### Task 3: `Skeleton` 组件

**Files:**
- Create: `packages/motet-ui/src/components/foundation/skeleton.tsx`
- Modify: `packages/motet-ui/src/foundation.ts`
- Test: `packages/motet-ui/tests/foundation/skeleton.test.tsx`

**Interfaces:**
- Produces: `SkeletonProps extends HTMLAttributes<HTMLDivElement>`：`variant?: 'text' | 'rect' | 'circle'`、`lines?: number`、`width?: number | string`、`height?: number | string`。导出 `Skeleton`、`SkeletonProps`。

- [ ] **Step 1: 写失败测试**
  加 `renders the three variants and lines`、`applies host width height and className`、`is decorative and has no timers`、`renders on the server without window`、`axe clean`。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- foundation/skeleton.test.tsx`
  Expected: FAIL。
- [ ] **Step 3: 实现**
  `'use client'`；`aria-hidden="true"`、无计时器/网络；复用既有 `motet-animate-*` 类/关键帧；若确需新动画，只在 `src/styles/index.css` 的 `motet-*` 命名下添加，并让 `motet-theme` registry 项由生成器带上；默认 `lines=1` 的 text 变体；`className` 合并到根。
- [ ] **Step 4: 导出并验证**
  `foundation.ts` 加导出。
  Run: `pnpm --filter motet-ui test -- foundation/skeleton.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components/foundation/skeleton.tsx packages/motet-ui/src/foundation.ts packages/motet-ui/tests/foundation/skeleton.test.tsx && git commit -m "feat(foundation): add Skeleton"`

### Task 4: `Avatar` 组件

**Files:**
- Create: `packages/motet-ui/src/components/foundation/avatar.tsx`
- Modify: `packages/motet-ui/src/foundation.ts`
- Test: `packages/motet-ui/tests/foundation/avatar.test.tsx`

**Interfaces:**
- Produces: `AvatarProps extends HTMLAttributes<HTMLDivElement>`：`name?: string`、`icon?: ReactNode`、`size?: 'sm' | 'md' | 'lg'`、`label?: string`。导出 `Avatar`、`AvatarProps`。

- [ ] **Step 1: 写失败测试**
  加 `renders initials from name with role img and aria-label`、`label overrides the accessible name`、`icon-only avatar is aria-hidden decorative`、`renders the three sizes without img or remote URL`、`renders on the server without window`、`axe clean`。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- foundation/avatar.test.tsx`
  Expected: FAIL。
- [ ] **Step 3: 实现**
  `'use client'`；不渲染 `<img>`、不接受 URL prop；有 `name`/`label` 时 `role="img" aria-label={label ?? name}`，只有 `icon` 且无 `name`/`label` 时 `aria-hidden="true"`；`icon` 内部标记 `aria-hidden`；单色 `--mt-*`；尺寸与 `BrandGlyph`/`ChatMessage` avatar 槽位 28px 对齐；不抓头像、不缓存图片。
- [ ] **Step 4: 导出并验证**
  `foundation.ts` 加导出。
  Run: `pnpm --filter motet-ui test -- foundation/avatar.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components/foundation/avatar.tsx packages/motet-ui/src/foundation.ts packages/motet-ui/tests/foundation/avatar.test.tsx && git commit -m "feat(foundation): add Avatar"`

### Task 5: 双语组件文档与 preview

**Files:**
- Create: `apps/docs/content/{en,zh}/components/foundation/{checkbox,dropdown-menu,skeleton,avatar}.mdx`（8 页）
- Modify: `apps/docs/content/{en,zh}/components/props/foundation.ts`、`apps/docs/components/previews/foundation.tsx`、`apps/docs/content/{en,zh}/components/meta.json`、`apps/docs/lib/page-manifest.ts`、`apps/docs/tests/content-coverage.test.tsx`、`apps/docs/tests/foundation-previews.test.tsx`、`apps/docs/content/{en,zh}/components/foundation/switch.mdx`
- Test: `apps/docs/tests/props-sources.test.tsx`、`content-coverage.test.tsx`、`foundation-previews.test.tsx`

**Interfaces:**
- Consumes: Task 1-4 的 props 签名；`PROPS` 的 `Record<string, PropDoc[]>`；`<Preview>` / `<InstallTabs component>` / `<PropsTable props id="props">` 既有写法。
- Produces: 8 个 MDX 页 heading id 成对（`[#preview]`、`[#usage]`、`[#install]`、`[#props]`、`[#accessibility]`）；`PROPS.Checkbox` / `DropdownMenu` / `Skeleton` / `Avatar` 在 en/zh 的 name/type/default/required 完全一致；4 个 preview；`COMPONENT_PAGES` 39；meta.json / page-manifest 登记；`switch.mdx` en/zh 的"表单提交用 checkbox"表述改成与新 Checkbox 一致。

- [ ] **Step 1: 写 props 来源**
  en/zh `props/foundation.ts` 同步补四组，类型字符串与 Task 1-4 签名逐字对应。
- [ ] **Step 2: 写 preview**
  `previews/foundation.tsx` 加四个 preview（受控/非受控示例、菜单键盘示例、骨架屏行数、头像缩写/icon），zh locale 用已有 label 覆盖机制显示中文，en 用默认英文标签；计时器只在 effect 内创建并在 cleanup 清理。
- [ ] **Step 3: 写八页 MDX 与 switch 说明**
  按 `file-preview-pane.mdx` 的结构写；zh 逐句翻译、id 相同；`foundation-previews.test.tsx` 与 `content-coverage.test.tsx`（39）相应断言；meta.json / page-manifest 登记四页。
- [ ] **Step 4: 验证**
  Run: `pnpm --filter docs test -- props-sources.test.tsx content-coverage.test.tsx foundation-previews.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add apps/docs/content apps/docs/components/previews/foundation.tsx apps/docs/lib/page-manifest.ts apps/docs/tests && git commit -m "docs: document four new foundation primitives in both locales"`

### Task 6: registry、计数与 changeset

**Files:**
- Modify（生成物仅由生成器写）: `apps/docs/public/r/*.json`、`README.md`、`README.zh-CN.md`、`packages/motet-ui/README.md`、`AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt`、`apps/docs/content/{en,zh}/index.mdx`、`apps/docs/content/{en,zh}/getting-started.mdx`、`apps/docs/lib/home-copy.ts`、`.changeset/p0-presentation-components.md`、新增一条 `.changeset/<slug>.md`
- Test: `apps/docs/tests/sync-registry.test.ts`、`agent-entrypoints.test.ts`、`content-coverage.test.tsx`、`packages/motet-ui/tests/build-output.test.ts`

**Interfaces:**
- Consumes: 39 个公开组件（20/9/10）；`pnpm registry:build` 的实际项数（预期约 61，以输出为准）。
- Produces: 四个新 `registry:ui` 项 sync 到 `apps/docs/public/r/`；所有计数统一 39 / 20-9-10 / 实际项数；穷举清单列全 20 个 foundation，精选 chips 追加到 15/20；一条 minor changeset 写 39；旧 changeset 删掉"35 components"的过时计数。

- [ ] **Step 1: 生成 registry**
  Run: `pnpm registry:build && pnpm --filter docs build`
  Expected: 生成 `r/checkbox.json`、`r/dropdown-menu.json`、`r/skeleton.json`、`r/avatar.json` 与新 `r/registry.json`；记录实际项数。
- [ ] **Step 2: 同步所有计数与清单**
  按 Files 列表逐处改；四个新组件名加入 README AI/foundation 清单、home-copy 精选 chips、agent 入口能力描述；两份 README 与 docs index 的 heading id 不变；getting-started 子路径表与 index.mdx 卡片穷举 20 个 foundation。
- [ ] **Step 3: 写/改 changeset**
  新增一条 `'motet-ui': minor` changeset，覆盖四个新组件并写 "bringing the library to 39"；把 `.changeset/p0-presentation-components.md` 里 "bringing the library to 35 components" 这句过时计数删掉；除此之外不改前一批准的 changeset 内容。
- [ ] **Step 4: 验证**
  Run: `pnpm --filter docs test -- sync-registry.test.ts agent-entrypoints.test.ts content-coverage.test.tsx && pnpm --filter motet-ui test -- build-output.test.ts`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add README.md README.zh-CN.md packages/motet-ui/README.md AGENTS.md skills/motet/SKILL.md apps/docs apps/docs/public/r apps/docs/public/llms.txt .changeset && git commit -m "feat(foundation): ship four primitives and rebuild registry"`

### Task 7: 全量校验

**Files:** 无新增文件；必要时修上述任务的测试断言

**Interfaces:**
- Consumes: Task 1-6 全部改动。
- Produces: 全部 CONTRIBUTING.md 检查通过、工作树可独立交付。

- [ ] **Step 1: 跑检查**
  Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm registry:build && pnpm --filter docs build && pnpm --filter docs test`
  Expected: 全部 PASS，逐条读输出；`check-export.mjs` 不丢已有检查、双语言页面与 `llms.txt` 的 registry index 链接仍导出。
- [ ] **Step 2: 核对**
  确认两个 changeset 不会在同一次发布里写出 35 和 39 两个数字；四个新组件无 `window`/`document` 渲染期访问、都在 `.motet` 作用域内、registry 项的 `registryDependencies` 是绝对 URL；计数 39 / 20-9-10 与实际项数一致。
- [ ] **Step 3: 报告**
  汇报实际 registry 项数、changeset 文件名、每条命令结果；不做额外发布动作。
