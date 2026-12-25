# 2026-12-26 P2-a 四个 foundation 原语设计

## 意图与为什么

目标是 GitHub 1000 star。前两轮已把定位、P0 展示能力、首屏转化路径与一批真实 minor 修完，并合并到 `main`（`b0aa742`）；0.8.0 尚未发布，当前 1 star、0 fork。

上一轮评估里"搭控制台页面时马上会缺"的四个基础件仍在缺口里：`Checkbox`、`DropdownMenu`、`Skeleton`、`Avatar`。通用组件库通常已有这些，用户混用别的库会破坏 "one voice"（同一套 `--mt-*` 令牌、字号与键盘规则）的主张。P2-a 用一批风格一致、纯展示的新原语补上它们，也为后续 P2-b 的统一 labels 框架提供一组可验证的新组件。

## 目标

1. 四个新 public 组件从 `motet-ui/foundation`（及根入口）导出：`Checkbox`、`DropdownMenu`、`Skeleton`、`Avatar`，各自导出 props/相关类型。
2. 每个组件有 `packages/motet-ui/tests/foundation/` 下的行为测试、en/zh 组件页、props 表条目、live preview、registry 项；组件总数 35 → 39（20 foundation / 9 AI / 10 console），组件页 35 → 39，registry 项数按生成器实际输出同步。
3. 所有 agent 入口（AGENTS.md、skills/motet/SKILL.md、llms.txt）、README 中英、docs 首页与 getting-started 的分组清单/计数、meta.json 侧栏、page-manifest、home-copy 分组列表全部一致。
4. 一条用户可见的 minor changeset，覆盖四个新组件。
5. npm 与 shadcn registry 两条路线渲染相同 DOM；全量校验通过。

## 非目标

- 不加 runtime、状态管理器、网络层、AI SDK/LLM 依赖或 adapter 包到核心 entries；`ai` 保持 optional peer；`motet-ui/ai-sdk` 是唯一适配入口；`toMotetParts` 不改。
- 不做 P2-a2 的控制台 `RequestLog`/`TraceTimeline`/`Playground`（涉及图表/可视化，需单独走 dataviz skill 与设计）。
- 不做 P2-b（`MotetProvider` 级 labels/locale 与可选 accent token）、P2-c（runtime recipes、file diff / 终端输出 step）、P2-d（剩余 deferred minor）、starter 批次（等 0.8.0 发布）。
- 不发版本、不 push、不发帖、不改 GitHub 描述（403 手动步骤）；不重录 `hero.png` / `demo.gif`。
- 不改 `REGISTRY_URL`，不手工编辑 `apps/docs/public/r/*.json`，不削弱 `check-export.mjs` 的已有检查。
- 不加新语法高亮器、不引入品牌色；`Avatar` 不渲染 `<img>`（唯一 `<img>` 仍是 `sources` part 的 http(s) `favicon`）。

## 反目标

- 四个组件各自发明一套键盘规则或 portal/定位实现，而不用既有的 `useControllableState` / `useEscape` / `useOutsideClick` / `usePosition` / `MotetPortal` / `usePaintLayer`。
- 新组件默认 DOM 或文案与既有组件风格不一致；英文页改了中文页没改；props 表 en/zh 的 name/type/default/required 不一致。
- 为补组件而改既有组件的行为或默认 DOM（本批只做新增与计数同步）。
- 组件渲染期访问 `window`/`document`，或缺少可见 focus ring、ARIA role/label、键盘可达性。
- 计数漂移：README 说 39、`content-coverage.test.tsx` 仍断言 35、registry index 仍是 57 项。

## 约束

- AGENTS.md 硬规则与组件 copy/样式规则全部沿用：单色 `--mt-*` 令牌；无硬编码品牌色；每条规则限定在 `.motet`，base 在 Tailwind `utilities` 之下，状态样式在 `motet-states`；每个模块 `'use client'`，渲染不碰 `window`/`document`；键盘/ARIA；短描述性文案；不解析 raw HTML；不捆绑高亮器；唯一 `<img>` 是 `sources` part 的 http(s) `favicon` 且 `referrerPolicy="no-referrer"`。
- Public API 变更需要中英文档（新 prop 都要写）、测试、changeset；双语 heading id (`[#id]`) 成对；组件页 en/zh props 一致（`props-sources.test.tsx` 强制）。
- Registry 内容全部由 `pnpm registry:build` + sync 生成；`registry/build.mjs` 会把 `components/<group>/<file>.tsx` 变成 `registry:ui` 项、`lib/<file>` 变成 `registry:lib` 项；禁止手改 `apps/docs/public/r/*.json`。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`、`pnpm --filter docs test`。
- 提交信息不加任何 Co-Authored-By / Claude attribution 行。

## 方案

**A. 4 个 foundation 原语（用户已选）**：`Checkbox`、`DropdownMenu`、`Skeleton`、`Avatar`。纯展示、无新令牌/依赖、无图表；落地后 39 组件（20/9/10）、39 组件页、registry 约 61 项。

**B. 6 个（foundation 4 + 控制台 2）**：再加 `RequestLog`/`TraceTimeline` 与 `Playground`。被排除：引入图表/数据可视化（需先走 dataviz skill）、更多 props 与 blocks 文档，工作量与 review 面积约翻倍。

**C. 只做 2 个控制台组件**：被排除：foundation 缺口留着，与本批目标不同。

## 四个组件的接口设计

以下是**我的设计决定**，不是用户已同意的细节；审批时可纠正。

### `Checkbox`（`components/foundation/checkbox.tsx`）

- `CheckboxProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'role' | 'defaultChecked'>`：`checked?: boolean`、`defaultChecked?: boolean`、`onCheckedChange?: (checked: boolean) => void`、`indeterminate?: boolean`、`size?: 'sm' | 'md'`、`label?: string`、`description?: string`。
- 用 `useControllableState`，沿用 `Switch` 的 `<button role="checkbox" aria-checked>` 模式；`indeterminate` 是**宿主持有且持续**的 prop：为 true 时 `aria-checked="mixed"`，点击上报 `onCheckedChange(true)` 但组件不自行清除 mixed，宿主在下一次渲染里不再传 `indeterminate` 才回到 checked/unchecked；`type="button"`、可见 focus ring、Space/Enter 由原生 button 保证；`disabled` 时不可点。
- 不渲染原生 `<input>`，不引入隐藏表单字段；由宿主决定受控/非受控。因此 `content/{en,zh}/components/foundation/switch.mdx` 里 "prefer a checkbox for a form-submitted choice" 这类表述要在本批改成与新 Checkbox 一致的说明（它是 button，不参与表单提交）。

### `DropdownMenu`（`components/foundation/dropdown-menu.tsx`）

- `DropdownMenuItem = { id: string; label: string; shortcut?: string; icon?: ReactNode; disabled?: boolean; tone?: 'default' | 'danger' }`；`DropdownMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'>`：`items: DropdownMenuItem[]`、`label`/`trigger?: ReactNode`、`align?: 'left' | 'right'`、`onSelect?: (id: string) => void`、`open?: boolean`、`defaultOpen?: boolean`、`onOpenChange?: (open: boolean) => void`。
- 用 `useControllableState` + `MotetPortal` + `usePosition` + `useEscape` + `useOutsideClick` + `usePaintLayer`，**与 `Select` / `ModelSelector` 同一套焦点模型**：portalled 面板容器 `tabIndex={-1}` 用 `aria-activedescendant`，禁用项用局部 step-enabled helper 跳过（不改 `useRovingIndex` 等既有 hook，也不用 roving tabindex）；Arrow/Home/End 移动 active、Escape 关闭并回焦 trigger、`onSelect(id)` 关闭菜单并像 `Select.choose()` 一样回焦 trigger；disabled 项不可选、不参与键盘移动；快捷键用既有 `Kbd` 或 `--mt-*` 等宽样式显示，不新增键盘库。
- 宿主拥有动作语义：组件只回调 `onSelect(id)`，不执行任何动作、不发请求。

### `Skeleton`（`components/foundation/skeleton.tsx`）

- `SkeletonProps extends HTMLAttributes<HTMLDivElement>`：`variant?: 'text' | 'rect' | 'circle'`、`lines?: number`、`width?: number | string`、`height?: number | string`。
- 纯展示占位：`aria-hidden="true"`（装饰性）、无计时器、无网络；复用既有 `motet-animate-*` 类/关键帧，若确需新动画则在既有 `styles/index.css` 的 `motet-*` 命名下添加并同步 `motet-theme` registry 项；默认 `lines=1` 的 text 变体。不引入新的可视化组件。

### `Avatar`（`components/foundation/avatar.tsx`）

- `AvatarProps extends HTMLAttributes<HTMLDivElement>`：`name?: string`（用于缩写与 `aria-label`）、`icon?: ReactNode`、`size?: 'sm' | 'md' | 'lg'`、`label?: string`。
- 只显示首字母/短文本或宿主传入的 `icon` 节点；**不渲染 `<img>`、不接受 URL prop**（与"唯一 `<img>` 是 sources favicon"硬规则一致）；单色 `--mt-*` 边框/背景；`label?: string` 覆盖可访问名：有 `name` 或 `label` 时 `role="img" aria-label={label ?? name}`，只有 `icon` 且无 `name`/`label` 时 `aria-hidden="true"` 作装饰；没有可见 caption，`icon` 作为内部装饰标记为 `aria-hidden`。尺寸与 `BrandGlyph`/`ChatMessage` avatar 槽位的 28px 对齐。
- 不推断用户身份、不抓取头像、不引入图片缓存。

### 配套同步清单

- 源码：`packages/motet-ui/src/components/foundation/{checkbox,dropdown-menu,skeleton,avatar}.tsx`，`packages/motet-ui/src/foundation.ts` 加导出。
- 测试：`packages/motet-ui/tests/foundation/{checkbox,dropdown-menu,skeleton,avatar}.test.tsx`（TDD，含 keyboard/axe/SSR 相关断言）；`ssr-smoke.test.tsx` 自动枚举根入口导出。
- 双语文档：`apps/docs/content/{en,zh}/components/foundation/{checkbox,dropdown-menu,skeleton,avatar}.mdx`，`apps/docs/content/{en,zh}/components/props/foundation.ts`，`apps/docs/components/previews/foundation.tsx`，必要时 `{en,zh}/components/meta.json`、`apps/docs/lib/page-manifest.ts`、`apps/docs/tests/content-coverage.test.tsx`（39）、`props-sources.test.tsx`（数据驱动）、`foundation-previews.test.tsx`。
- 计数与入口：`README.md`、`README.zh-CN.md`、`packages/motet-ui/README.md`、`AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt`、`apps/docs/content/{en,zh}/index.mdx`、`apps/docs/content/{en,zh}/getting-started.mdx`（子路径表）、`apps/docs/lib/home-copy.ts` 的 foundation 列表；统一 39 / 20-9-10 与实际 registry 项数。
- Registry：`pnpm registry:build` + `pnpm --filter docs build` 生成 `r/checkbox.json`、`r/dropdown-menu.json`、`r/skeleton.json`、`r/avatar.json` 及新 `r/registry.json`；记录实际项数（预期 61，多出的 `registry:lib` 项以输出为准）。
- Changeset：一条 `minor`，覆盖四个新组件与 `foundation` 入口，并写明"bringing the library to 39"；同时把未发布的 `.changeset/p0-presentation-components.md` 里 "bringing the library to 35 components" 这句过时计数删掉（两个 changeset 会在同一次 0.8.0 里一起消费，避免发布说明同时写 35 和 39）。除此之外不改前一批准的 changeset 内容。

**清单口径**：README 中英、`content/{en,zh}/index.mdx` 卡片、getting-started 子路径表是**穷举**（各列全 20 个 foundation）；`apps/docs/lib/home-copy.ts` 的首页 chips 是**精选**（当前 11/16），只追加四个新名字变成 15/20，不改成穷举。"全部一致"指计数与分组数字一致，不是每张清单列出同样多的名字。

## reviewer 检查后由我补定的决定

1. `Checkbox.indeterminate` 宿主持有且持续：mixed 时点击上报 `onCheckedChange(true)` 但不自行清除；宿主不传该 prop 才回到正常状态。不新增 `defaultIndeterminate`/`onIndeterminateChange` 之类的 API。同时修 `switch.mdx` 中"表单提交用 checkbox"的过时表述。
2. `DropdownMenu` 用 `Select`/`ModelSelector` 既有的 `aria-activedescendant` 焦点模型与局部 step-enabled helper 跳过 disabled 项，不用 roving tabindex、不改既有 hook；`onSelect` 关闭并回焦 trigger。
3. 清单口径：README / index.mdx / getting-started 子路径表穷举 20 个 foundation；`home-copy.ts` chips 精选追加到 15/20；"全部一致"指计数一致。
4. `Avatar.label` 覆盖可访问名；只有 `icon` 无 `name`/`label` 时 `aria-hidden` 装饰；无可见 caption。
5. 新 changeset 写 39，并删掉未发布的 `p0-presentation-components.md` 里"35 components"的过时计数，避免同一次发布说明里出现两个数字。

## 留给 builder 的决定

- 具体的 prop 默认值、类型抽取与局部 helper 的拆分方式（只要与上面行为一致）。
- CSS 类、DOM 层级、`--mt-*` 令牌的具体选用，只要满足作用域与层顺序；`Skeleton` 动画的具体既有类或最小新关键帧。
- 组件页的文案措辞（中英成对、短而描述性）与 preview 的示例数据。
- 测试文件粒度、断言写法、任务拆分顺序、注册表依赖项的推断（由 `registry/build.mjs` 负责）。
- 实际 registry 项数写进所有计数位置时的具体数字（以生成器输出为准）。
