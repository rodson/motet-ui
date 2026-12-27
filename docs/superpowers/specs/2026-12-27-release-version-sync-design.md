# 2026-12-27 发版版本同步收口设计

## 意图与为什么

目标是让一次版本发布不再需要人工同步近十处文件、文档描述与两张截图。当前状态（2026-12-27，P0 落地转化批次之后）：`packages/motet-ui/package.json` 的 `version` 是唯一真值，changesets 的 Version Packages PR 会自动更新它与 `packages/motet-ui/CHANGELOG.md`；但发布后仍需手工同步：

| 类别 | 位置 |
| --- | --- |
| 必须人写 | 根 `CHANGELOG.md` 的发布说明与日期 |
| 可推导 | `apps/docs/content/{en,zh}/changelog.mdx` 的 `**<版本>**`、`examples/starter/package.json` 的 `^<版本>`、`SECURITY.md` 版本表、首页 eyebrow 的 `v0.x`、bug 模板 placeholder、`apps/docs/tests/starter.test.ts` 里硬编码的 `^0.8.0` |
| 因装饰性版本号被迫做 | `docs/assets/hero.png` 与 `apps/docs/public/og.png` 的重录（截图里含 eyebrow `v0.8`） |

`CONTRIBUTING.md` 用四步清单描述这些同步，并明确写"Steps 3 and 4 have no test guarding them"。P0 批次新增的 `apps/docs/tests/launch-readiness.test.tsx` 把"静默漏改"变成"红灯"，但没有减少工作量：守护测试本身（`starter.test.ts`）还硬编码了一个版本号，成为新的同步点。

上一轮评估的结论：**9 处里只有 1 处是真值、1 处是必须人写的发布说明，其余都是从真值派生或纯装饰**。因此优化方向不是"再加测试"，而是"删掉装饰性事实 + 把可推导事实交给一个生成脚本"，并让所有守护测试变成版本无关。

## 目标

1. 发版时人的动作收缩为：合并自动生成的 Version Packages PR，按需润色根 `CHANGELOG.md` 的发布说明与日期；不再手工改 eyebrow、bug 模板、`SECURITY.md`、双语 changelog 页、starter 依赖或测试里的版本号。
2. `hero.png` / `og.png` 与版本号解耦：只有首页可见文案/构图变化时才需要重录，版本发布不需要。
3. 生成逻辑有一个入口 `scripts/sync-version.mjs`，两种模式：`--check`（CI/本地校验，列出所有不一致并以非零码退出）与 `--write`（生成/改写）；挂到 `changesets/action` 的 `version-script`，让版本 PR 自带全部派生改动。
4. 现有守护不削弱：`check-export.mjs` 的检查项、`changelog.test.tsx`、`starter.test.ts`、`launch-readiness.test.tsx`、双语配对与 registry 生成链都保留；新增脚本自身行为有测试。
5. `CONTRIBUTING.md` 的发布清单与 CI 检查顺序同步到新流程；`HANDOFF.md` 记录本批。

## 非目标

- 不做"计数"那一批（42 组件 / 65 registry 项 / 106 页等硬数字散落在 AGENTS.md、SKILL.md、llms.txt、README、中英文档约 12 处）。同一原则可用，但会碰到 agent 入口同步与 `check-export.mjs` 的检查项，另起一批。
- 不把根 `CHANGELOG.md` 变成纯生成物：脚本只生成新版本的**起步段**（标题 + 单行条目），人工仍可润色导语、改 `unreleased` 为发布日。
- 不改 `packages/motet-ui` 源码、props、导出、`./ai-sdk` 边界或 `ai` optional peer；不新增消费端安装命令或 CLI；不新增运行时依赖、包依赖或 changeset（内部工具 + 文档）。
- 不发布版本、不跑 `changeset publish` / `pnpm release`、不动 tag / npm dist-tag、不改 GitHub 描述、不发帖、不 push。
- 不自动重录截图：本批一次性把截图里的版本号去掉（成本只付一次），之后无需自动化截图。
- 不改 `REGISTRY_URL`，不手改 `apps/docs/public/r/*.json`，不削弱 `check-export.mjs` 已有检查。

## 反目标（技术上完成但算失败）

- 为了让脚本"能跑"而在 CI 里静默 `--write` 覆盖人的改动；CI 只能 `--check`。
- 生成脚本重写了人工润色过的根 CHANGELOG 导语或已有版本段。
- 首页 eyebrow 变成从远端拉版本号的图片/徽章（文档站承诺无远程字体/资源，且 `check-export.mjs` 会检查导出）。
- 新增一个需要用户安装的命令、包或 CLI，或让 `motet-ui/ai-sdk` 以外的入口依赖 `ai`。
- 守护测试被删除或改成恒真断言来"减少同步点"；中英文档任一侧漏改。

## 约束

- AGENTS.md 硬规则：核心 entries 无 runtime / 状态管理 / 网络层 / AI SDK 依赖；组件只渲染 props；单色 `--mt-*`；`'use client'`、SSR 安全、键盘/ARIA；用户可见文案短而描述性。
- 双语：`content/en/` 的改动要在 `content/zh/` 有对应译文；组件页 en/zh props 一致（`props-sources.test.tsx` 强制）。本批的 MDX 改动只有 changelog 页的版本号，由脚本同时写两侧。
- agent 入口 `AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt` 在**安装命令或边界**变化时才要同步；本批不改这两类内容，因此不动三个入口。
- `apps/docs/lib/changelog.ts` parser 形状固定：`## <version> — <status>`、`### <section>`、单行 `- item`（行内只允许反引号与链接）；`changelog.test.tsx` 要求最新 release = `package.json` 版本、`status` 为日期或 `unreleased`、双语页含 `**<version>**` 且不重复任何 bullet、渲染时 `li code` 含 `ApiKeyInput`。
- `check-export.mjs` 依赖 `llms.txt` 与 registry index；本批不改它们。
- CI 顺序与 `CONTRIBUTING.md` 的 Checks 列表必须一致；校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm --filter motet-ui test:packaging`、`pnpm --filter motet-ui build`、`pnpm registry:build`、`pnpm --filter docs build`、`pnpm --filter docs test`。
- 已核实：changesets/action v2.1.2 的输入名是 `version-script`（默认 `changeset version`）与 `publish-script`；其 `pushChanges` 会把版本脚本产生的工作区改动提交进版本 PR（`src/github.ts` 的 CLI 路径用 `git add .`，REST 路径用 `commitChangesSinceBase`）。首次落地仍需用一次"演练"验证 PR 内容。

## 方案

**A. 只删装饰性事实**：eyebrow 去掉 `v0.x`、bug 模板删 placeholder、`SECURITY.md` 改成版本无关的散文。无新工具，发版从 ~10 处降到 ~5 处且不必重录截图；但双语 changelog 页、starter 依赖、根 CHANGELOG 与测试里的硬编码版本仍要人工改。排除：只解决最贵的一处，不解决"每次发版必错的几处"。

**B. 只做单点生成**：新增 `scripts/sync-version.mjs --check|--write`，从 `package.json` 读版本，改写全部可推导位置，并给根 CHANGELOG 生成起步段；`version-script` 挂到 release workflow。发版≈合并一个已生成好的 PR；但 eyebrow 仍含版本号，**两张截图每次都要重录**，剩下最贵的人工步骤没解决。排除。

**C. A + B（用户已选，本次采用）**：先让截图与版本解耦，再用一个生成脚本收口所有可推导项，守护测试保留为版本无关的契约，`CONTRIBUTING.md` 清单收缩到两步。理由：#装饰链是唯一"纯装饰却代价最高"的部分，B 单独做会留下它；A 单独做留下 4–5 处必错手工编辑；两者的工具成本几乎是同一份脚本。代价是一个约百行脚本 + 一处 workflow 配置 + 一次性的截图重录。

## 实施顺序

1. **守护测试先行（TDD RED）**：把 `launch-readiness.test.tsx` 的 eyebrow 断言从"含 `v<minor>`"改成"不含任何 `v<数字>`"，把 bug 模板断言改成"没有 placeholder"；把 `starter.test.ts` 的 `^0.8.0` 改成从 `packages/motet-ui/package.json` 读版本；新增 `apps/docs/tests/sync-version.test.ts`，用临时目录副本（沿用 `sync-registry.test.ts` 的 `spawnSync` + `mkdtempSync` 惯例）验证脚本：`--check` 面对不一致副本会非零退出并列出文件、`--write` 会把所有派生文件改到目标版本、`--write` 不动人工润色的导语与旧版本段、`--check` 在写后通过。先跑出红灯。
2. **装饰性事实删除**：`apps/docs/lib/home-copy.ts` 中英 eyebrow 改为不含版本的短文案；`.github/ISSUE_TEMPLATE/bug_report.yml` 删 placeholder；按 `docs/assets/README.md` 构图重录 `hero.png` / `og.png`（一次性），让截图不再含版本号。
3. **`scripts/sync-version.mjs`**：读取 `packages/motet-ui/package.json` 的 `version`；目标文件与改写规则：
   - `apps/docs/content/{en,zh}/changelog.mdx`：`**<旧版本>**` → `**<版本>**`；
   - `examples/starter/package.json`：`"motet-ui": "^<版本>"`；
   - `SECURITY.md`：版本表只保留一行 `| <major>.<minor>.x | Yes |`，其余行由脚本维护（旧 minor `| No |` 可留作历史，脚本保证最新行在最上）；
   - 根 `CHANGELOG.md`：若最新 release 版本落后于 `package.json`，在 intro 之后插入 `## <版本> — unreleased` 起步段，`### Added` / `### Fixed` 等单行条目从 `packages/motet-ui/CHANGELOG.md` 对应版本的 `### Minor Changes` / `### Patch Changes` 首行 bullet 提取（去掉 `[hash](url) Thanks [@user](url)! - ` 前缀、保留行内代码），满足 parser 与 `changelog.test.tsx`；已有段落、导语、日期不动。
   - `--check` **只**比较上述可推导事实；对根 `CHANGELOG.md` 只要求"存在版本等于 `package.json` 的最新段"（status 是否 `unreleased` / ISO 日期由 `changelog.test.tsx` 守护），不比较导语、bullet 措辞或日期。`--write` 是一次性插入：只在缺少该版本段时插入，永不重写已存在的版本段，因此人工润色或把 `unreleased` 改成发布日后 `--check` 仍通过、`--write` 幂等。输出每个不一致文件的路径与期望值；`--write` 只写发生变化的文件。
   - 支持 `--root <dir>` 供测试在临时副本上运行；默认仓库根。
4. **接入流程**：根 `package.json` 加 `version:check`（`node scripts/sync-version.mjs --check`）与 `version:sync`（`changeset version && node scripts/sync-version.mjs --write`）；`.github/workflows/release.yml` 的两个 `changesets/action` step 都加 `version-script: pnpm version:sync`；`.github/workflows/ci.yml` 的 `Build examples/starter` 加"版本 PR 跳过"条件（见上，用户已选）；CI 在 `pnpm test` 之后加 `pnpm version:check`；`CONTRIBUTING.md` 的 Checks 列表、版本 PR 例外与 Releasing 段落同步，明确"版本 PR 自带派生改动，人工只润色发布说明/补日期，截图不因发版重录"。
5. **文档与交接**：`HANDOFF.md` 记本批；`CONTRIBUTING.md` 的发布清单不再列"无测试守护"的步骤；`docs/assets/README.md` 若构图描述含版本信息则去掉（实际不含，仅重录素材）。
6. **全量校验**：按 CONTRIBUTING 顺序跑完所有命令并读输出；另外用 `--root` 的临时副本做一次本地"模拟升级到 0.9.0"演练（`--check` 失败 → `--write` → `--check` 通过），确认脚本对下一个版本可用，但不改真实仓库版本；`pnpm --filter docs build` 的 `check-export.mjs` 不得丢失检查项。**本批的演练只到这一步**：不新增 changeset、不 push、不触发真实版本 PR；`version-script` 的端到端行为由 workflow 配置审查 + 本地 dry-run 覆盖，第一次真实版本 PR 才是线上确认点，这个残余风险写进交接文档。

## reviewer 检查后由我补定的决定

独立 builder 检查提出 5 处空白，按"对话/项目已回答""可以由我决定""只能用户回答"分三堆：

**已由对话或项目回答**：本批直接在当前工作树（含上一批未提交的 P0 改动、未跟踪的 `launch-readiness.test.tsx` 与两份截图）上执行，不另建 worktree、不提交；P0 的守护测试与素材正是本批的 RED 基线。用户没有要求 worktree，`EnterWorktree` 不适用。

**我的决定（builder 可自行判断的工程细节）**：
1. "演练"只做本地临时副本的 `--check` → `--write` → `--check`，不做需要 push / changeset / 发布的真实版本 PR 演练（属非目标）；残余风险明示。
2. `--check` 对根 CHANGELOG 只校验最新段版本；`--write` 只做一次性插入且幂等，人工润色与日期不受影响（见实施顺序 3）。
3. `SECURITY.md` 在 C 里**保留表格**并由脚本维护（最新 minor 一行 `Yes`，旧 minor 行 `No`），不采用 A 里的散文形式；`launch-readiness.test.tsx` 的表格断言保留。`方案 A` 的"散文"只描述 A 自身。
4. 截图重录沿用本机 headless Chrome + CDP；起步段导语措辞、脚本替换实现、CI step 位置、测试粒度按"留给 builder 的决定"处理。

**用户已回答**：选"版本 PR 跳过 starter 检查"。**最终审查后的补定（Ruling）**：把"按 `head_ref` 跳过"改成"探测 npm 上是否存在 `package.json` 的版本，未发布则跳过 install/build"，因为合并版本 PR 的那次 main push 会与 Release workflow 的 publish 竞速，只看 head_ref 会把无意义红灯从 PR 挪到合并提交。`.github/workflows/ci.yml` 的 `Build examples/starter` 用 `pnpm view "motet-ui@<version>" version` 探测，成功才跑安装与构建；`pnpm version:check` 与其余 CI 步骤始终运行。`CONTRIBUTING.md` 写明这条例外与理由，不默默放宽；目标 1（不再手工改 starter 依赖）完整成立。

## 留给 builder 的决定

- 脚本的替换实现（正则 / 定点字符串）、错误输出的具体措辞、起步段导语的一句英文说明、CI step 的确切插入位置、测试文件粒度与临时副本的构造方式。
- eyebrow 的最终短文案（只要不含版本号且中英成对、保持短描述性）。
- `SECURITY.md` 旧版本行的保留形式，只要"最新 minor 受支持"可读且由脚本维护。
- 截图重录仍用本机 headless Chrome + CDP（与 P0 批次一致），构图对齐 `docs/assets/README.md`。

## 已确认事项

- 用户选方案 C（"按推荐执行"）。
- "计数"那一批不在本批范围，另排。
- 本批不改库源码 / public API / 安装命令，不新增 changeset。
