# 2026-12-26 P2-d Deferred minor 批设计

## 意图与为什么

`main` 已到 `939b3bb`（P2-c 完成点 + 交接文档更新），10 个未推送提交；39 个组件、62 个 registry 项、100 个静态文档页、docs 814 个测试。交接文档把下一批定为 P2-d（剩余 deferred minor），并注明"第一步不是写代码，而是把清单找回"：`/tmp/motet-*-rollup.txt` 与 P0～P2-b 的 SDD ledger 在本机已不存在，设计/计划里也只有口径、没有逐条清单。

本批先完成**清单重建**（见下"已核实清单"），再按交接文档的硬口径挑一组能核实、能测试、收益明确的 minor 落地。共同特征：**不改默认 DOM、不新增 public prop**（需要新 prop 的 `errorLabels.error` 前缀、`branch.count<=1` 展示明确排除）。目的不是凑满历史约 70 条，而是把"review 反复提到、一直没修"的重复代码、无界输入、重复滚动与测试脆弱性清掉，同时不改变两条安装路线渲染出的 DOM。

## 已核实清单（2026-12-26，逐条对齐当前代码）

不可复现：原始约 70 条逐条理由（rollups / ledger 缺失）；`git log --all --not main` 只有版本提交，无 review 笔记分支；`/tmp/p2c-sdd-progress.md` 只覆盖 P2-c，且其中多数 minor 已由 `03137cf` 修掉。以下均为**当前代码**中仍在的项：

1. 嵌套 `MotetProvider` 无 `labels` 回落到英文默认：`src/components/foundation/provider.tsx:24` 无条件 `labels ?? DEFAULT_MOTET_LABELS`，`src/lib/motet-labels.ts` 的 context 默认也是英文常量；`content/{en,zh}/components/foundation/motet-provider.mdx:36-38,46` 与 theming 页未说明这个限制。→ 只文档化 + 钉住行为，不改合并语义。
2. 8 处逐字相同的局部 `labelText(label: ReactNode, fallback: string): string`：`components/ai/{chat-message.tsx:163, conversation.tsx:19, process-timeline.tsx:110, tool-approval.tsx:41}`、`components/console/{data-table.tsx:65, pagination.tsx:20}`、`components/foundation/{api-key-input.tsx:25, dropdown-menu.tsx:51}`；八处都已 import `../../lib/motet-labels`。
3. `Skeleton` 大 `lines` 未 clamp：`components/foundation/skeleton.tsx:29` 只有 `Math.max(1, Math.floor(lines))` + `Number.isFinite`，`lines={1e6}` 会生成百万节点。
4. `DropdownMenu.focusMenu` 依赖 `active` 造成重复滚动：`components/foundation/dropdown-menu.tsx:118-124` 的 ref callback 依赖 `[active, itemId]`，每次方向键改 `active` 会重挂并再次 `focus()` + 滚动，`:144-146` 的 effect 又滚一次；正确范式在 `components/console/select.tsx:86-88,119-122`。同构缺陷：`components/ai/model-selector.tsx:156-159,200-202`。
5. preview 的 Reload 在 loading 期间可点：`apps/docs/components/previews/foundation.tsx:554-579` 的按钮无 `disabled`。
6. 测试与类名/注释措辞耦合：`apps/docs/tests/foundation-previews.test.tsx:110-119`、`tests/ai-previews.test.tsx:609`、`tests/console-previews.test.tsx:301,384-385,403-409`、`tests/docs-furniture.test.tsx:115,338`、`tests/home.test.tsx:636-637`、`tests/blocks.test.tsx:129-132`；`packages/motet-ui/tests/foundation/skeleton.test.tsx:7`、`dropdown-menu.test.tsx:230`。**`responsive-classes.test.tsx` 与 `styles-pipeline.test.ts` 的类名/源码断言是刻意的样式管线契约，不动。**
7. P2-c 残留：`apps/docs/components/previews/guides.tsx:401-404` 用 locale 级 `t.diff`/`t.output`，而 `step.detail` 已存同样字符串（`:339-340,355-356`）；`apps/docs/tests/agent-entrypoints.test.ts:164-172` 的安装命令 guard 只扫单行、只覆盖 3 个入口 + `apps/docs/package.json`；`content/{en,zh}/agent-runtimes.mdx:137-146` 的 display-only 片段里 `parts` 未声明；`tests/content-coverage.test.tsx:431-442` 的交叉链接断言只做 substring；`skills/motet/SKILL.md:73` 措辞与 `:71` 惯例不一致。
8. 已失效 / 越界：`errorLabels` 现只有 `retry`（`chat-message.tsx:153`），"Error" 前缀由 `providerLabels.error` 提供（`chat-message.tsx:593`），历史条目失效；`branch.count > 1` 门控仍在 `chat-message.tsx:255`，属需新 prop 的越界项。

## 目标

1. 本设计文档即为重建后的清单起点；`chore/p2d-deferred-minors` 提交它 + 实施计划。
2. 8 处 `labelText` 提取到 `src/lib/motet-labels.ts` 内部（不进任何 barrel），删除局部定义；`pnpm registry:build` + sync 后 `registry:lib/motet-labels` 内容随之更新，项数仍 62。
3. `Skeleton.lines` 加内部上界（默认范围内的 DOM 逐字不变），补库测试与中英组件页各一句说明。
4. `DropdownMenu` 与 `ModelSelector` 的 focus/滚动回调稳定化，用 `scrollIntoView` spy 钉住"每次 `active` 变化只滚一次且焦点不丢"；不改默认 DOM 与 public prop。
5. 嵌套 `MotetProvider` 的限制写进中英 provider 页，并用库测试钉住"外层有 labels、内层无 labels 回落到英文默认"的既有行为。
6. preview Reload 在 loading 期间禁用并补测试；`guides.tsx` preview 改用 `step.detail` 去掉重复数据源。
7. 精选的测试断言解耦（改成 role / `data-*` / 文本断言，**强度不降低**），并强化 P2-c 的两处弱断言（guard 覆盖面、交叉链接锚点）；`skills/motet/SKILL.md` 一处措辞对齐。
8. 全量校验通过；docs-only + 内部改动不加 changeset；组件计数 39、registry 62 项不变，`check-export` 仍 100 docs pages / 63 registry files。

## 非目标

- 不重建约 70 条原始逐条理由的"全量复刻"，不做无法在当前代码里核实的条目。
- 不加 public prop / 类型 / 导出；`labelText` 是内部函数；`Skeleton` 上界是内部常量；不改 `errorLabels` 与 `branch.count<=1` 等越界项。
- 不改嵌套 Provider 的 labels 合并语义（会改变已有行为），只文档化 + 测试钉住。
- 不动 `responsive-classes.test.tsx` / `styles-pipeline.test.ts` 的样式管线契约，不削弱 `REGISTRY_URL` 与 `check-export.mjs` 检查。
- 不做 P2-a2、starter 批次；不发版本、不 push、不改 GitHub 描述、不发帖。
- 不加 changeset（docs-only + 内部行为等价修复）；不动 `apps/docs/public/r/*.json` 手改。

## 反目标

- `lines` / `active` / `labels` 任一改动改变默认 DOM、可见文案、`aria-label` 或 npm 与 shadcn 两条路线的渲染一致性。
- 把 `labelText` 提成公开导出，或让 `registry:build` 生成第 63 个 registry 项。
- 借"解耦"之名删断言、放宽 guard、弱化样式管线检查；改测试必须换成等强度或更强的行为断言。
- 英文页改了中文页没改，中文页复制英文；组件页 en/zh props 不一致。
- 为了清 minor 引入状态管理器、网络层、高亮器或新依赖。

## 约束

- `AGENTS.md` 硬规则全部沿用；`'use client'`、SSR 不碰 `window`/`document`、键盘/ARIA、单色 `--mt-*`。
- Public API 未变，因此 `props-sources.test.tsx` 的 props 表断言面不扩；双语 heading id 成对、页面/标题/链接一一对应。
- Registry 内容由 `pnpm registry:build` + sync 生成；`registry:lib/motet-labels` 内容变化属正常，项数仍 62、63 个 JSON。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`（含 `check-export.mjs`）、`pnpm --filter docs test`；提交信息无 Co-Authored-By / attribution 行。
- 执行方式沿用交接文档：先 `chore/p2d-deferred-minors` 提交 design/plan，平台工具建 `.claude/worktrees/p2d-exec` 并快进到基线，`pnpm install --frozen-lockfile` + `pnpm --filter motet-ui build`，按计划逐任务 TDD + 独立 review，整分支 review 后本地合并回 `main`。

## 方案

**A（用户按推荐选）清单重建 + 一组可验证 minor**：以当前代码为准重建清单，按"不改默认 DOM、不加 public prop"挑上面目标 2–7 的一组修复，走既有 SDD 流程。理由：只有能核实的条目才能写测试与 review；一次清掉重复代码、无界输入、重复滚动、预览状态与测试脆弱性，收益集中且可回归。

**B 全量复刻约 70 条**：排除 —— 清单与理由不可复现，硬凑会产出无法验证的改动。

**C 只做文档/测试、不碰库源码**：排除 —— `labelText` 重复、`Skeleton` 无界输入、重复滚动都在库源码里，正是本批的主要价值。

## 具体设计

- **共享 helper**：`src/lib/motet-labels.ts` 加 `export function labelText(label: ReactNode, fallback: string): string`（内部使用，不进 `index.ts` / group barrels）；8 个组件删局部定义、把该函数名加入已有 `../../lib/motet-labels` import。函数体与现有逐字相同，行为等价。
- **Skeleton 上界**：`skeleton.tsx` 加内部常量（如 `MAX_SKELETON_LINES = 20`），`count` 表达式在同一处 clamp；`lines<=20` 时 DOM 不变。库测试补 `lines={1e6}` 边界用例；`content/{en,zh}/components/foundation/skeleton.mdx` 各补一句有界说明（props 表不必改，缺省值不变）。
- **focus/滚动**：`dropdown-menu.tsx` 的 ref callback 稳定为只负责 `focus()`（对齐 `select.tsx`），mount 时的滚动交给现有 effect；`model-selector.tsx` 同构处理。测试用 jsdom `scrollIntoView` stub（参考 `model-selector.test.tsx`）：每次 `active` 变化只滚动一次、焦点仍在当前项。
- **嵌套 provider**：`content/{en,zh}/components/foundation/motet-provider.mdx` 在嵌套主题说明旁补一句"内层不传 `labels` 时回落英文默认，不会继承外层"；`packages/motet-ui/tests/foundation/provider.test.tsx` 补一个钉住该行为的用例（外层有 labels、内层无 labels）。
- **preview 与 P2-c 残留**：Reload 按钮加 `disabled={loading}`（Button 已有 disabled/aria-busy 合成），`foundation-previews.test.tsx` 补 loading 期 `toBeDisabled()`；`guides.tsx` 的 `DiffBody` / `TerminalBody` 改 `code={step.detail ?? ''}` 并删 `RuntimeTurnCopy` 的 `diff` / `output` 字段，保持 `runtime-recipes.test.tsx` 的文本断言不变；display-only 片段给 `parts` 加一句来源说明（en/zh 成对）。
- **测试卫生**：把精选的类名/源码措辞断言换成 role / `data-*` / 文本断言，保持等强度；`agent-entrypoints.test.ts` 的 guard 纳入两个指南页并放宽到多行；`content-coverage.test.tsx` 的交叉链接断言补锚点 id 与中文锚文本；`SKILL.md:73` 措辞与 `:71` 对齐。不动样式管线契约测试。
- **changeset / registry**：不加 changeset；`registry:build` 由生成器重建（内容变化、项数不变），`apps/docs/public/r/*.json` 不手改。

## 我的设计决定

1. 清单以"当前代码能核实"为准，不把历史约 70 条当验收清单；本设计文档即重建产物。
2. 嵌套 Provider 只文档化并测试钉住，不改合并语义 —— 改语义会改变已发布行为，且需要 public API 层面的讨论。
3. `labelText` 内部化，不新增导出；`Skeleton` 上界为内部常量，不进 props 表。
4. 测试解耦是"换等强度断言"而不是删断言；样式管线相关断言明确排除。
5. P2-c 残留的少数非阻塞 minor 一并纳入，避免再开一批。

## 留给 builder 的决定

- `MAX_SKELETON_LINES` 的具体数值（以 20 为默认）、`labelText` 在 lib 文件里的位置。
- 各测试文件的断言改写方式与 spy stub 细节、任务拆分粒度。
- 中英文档补句的具体措辞（短而描述性、成对）。
- display-only 片段里 `parts` 来源说明的写法。
