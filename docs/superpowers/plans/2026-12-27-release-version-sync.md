# 发版版本同步收口 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让版本发布不再需要手工同步近十处文件/文档/截图：删掉装饰性版本号，用一个生成脚本收口所有可推导事实，挂到版本 PR 流程上。

**Architecture:** 先改守护测试使其版本无关、并为新脚本写契约测试（RED）；再删 eyebrow / bug 模板里的装饰版本并重录两张截图；随后实现 `scripts/sync-version.mjs --check|--write|--root`；最后接 workflow / CI / 文档并做临时副本的"模拟 0.9.0"演练。库源码、public API、安装命令、registry 生成链都不动。

**Tech Stack:** Node 22 / pnpm 10.34.3、Vitest（`apps/docs` 套件，`spawnSync` + `mkdtempSync` 惯例）、changesets/action v2.1.2、GitHub Actions、Fumadocs MDX、headless Chrome + CDP（截图）。

**Spec:** `docs/superpowers/specs/2026-12-27-release-version-sync-design.md`（执行者两份都要读）。

## Global Constraints

- 不提交、不 push、不开 PR、不跑 `changeset publish` / `pnpm release`、不改 tag / npm dist-tag / `package.json` 的 `version`（用户未要求；本批直接在前一批未提交的工作树上继续）。
- 不改 `packages/motet-ui` 源码 / props / 导出 / `./ai-sdk` 边界 / `ai` optional peer；不新增消费端安装命令、CLI、包依赖或 changeset。
- `apps/docs/lib/changelog.ts` parser 形状固定：`## <version> — <status>`、`### <section>`、单行 `- item`；`changelog.test.tsx` 要求最新 release = `package.json` 版本、status 为日期或 `unreleased`、双语页含 `**<version>**` 且不含任何 bullet。
- `--check` 只比较可推导事实；根 `CHANGELOG.md` 只校验"最新版本段存在"，`--write` 只做一次性插入、幂等、不覆盖人工润色或日期。
- 双语配对、组件页 props 一致、agent 三入口（AGENTS.md / SKILL.md / llms.txt）、`check-export.mjs` 已有检查项、`REGISTRY_URL` 都不改。
- CI 检查顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm version:check`、`pnpm --filter motet-ui test:packaging`、`pnpm --filter motet-ui build`、`pnpm registry:build`、`pnpm --filter docs build`、`pnpm --filter docs test`；`CONTRIBUTING.md` 的 Checks 列表必须与此一致。
- 版本 PR 例外（最终审查后补定）：`.github/workflows/ci.yml` 的 `Build examples/starter` 探测 npm 上是否存在 `packages/motet-ui/package.json` 的版本，未发布则跳过 install/build（覆盖版本 PR 与合并 push 的发布竞速窗口）；`CONTRIBUTING.md` 必须写明理由；其余 CI 步骤（含 `pnpm version:check`）始终执行。
- 校验输出必须真实读取；本批的演练只做本地临时副本，不新增 changeset、不触发真实版本 PR。

## Review Focus

1. **下一个版本（0.9.0 / 1.0.0）**：脚本不得只对 0.8.0 有效 → Task 3 的 `sync-version.test.ts` 临时副本演练 + Task 5 的 0.9.0 演练。
2. **人工润色过的发布说明**：`--write` 不得重写已有版本段的导语 / bullet / 日期，`--check` 不得因 prose 改动变红 → Task 3 幂等断言。
3. **版本 PR 上 npm 无新版本**：starter 安装检查必须只在该 PR 上跳过，合并发布后照常跑 → Task 4 的 workflow 条件与 `CONTRIBUTING.md` 说明，Task 5 检查 workflow 文本。
4. **CI 只校验、不静默改写**：`pnpm version:check` 必须是 `--check`，不一致时非零退出并列出文件 → Task 3 的 check 契约、Task 4 的脚本接线。
5. **截图与版本解耦**：eyebrow 与两张截图不得再出现 `v<数字>`，OG alt 仍描述当前标题 → Task 2 的测试断言与素材核对、Task 5 的导出检查。

---

### Task 1: 守护测试改为版本无关 + 脚本契约测试（RED）

**Files:**
- Modify: `apps/docs/tests/launch-readiness.test.tsx`、`apps/docs/tests/starter.test.ts`
- Create: `apps/docs/tests/sync-version.test.ts`

**Interfaces:**
- Consumes: `apps/docs/tests/sync-registry.test.ts` 的 `spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' })` + `mkdtempSync` 模式；`packages/motet-ui/package.json` 的 `version`。
- Produces: `scripts/sync-version.mjs`（Task 3 实现）的命令行契约：`--check` / `--write` / `--root <dir>`；`--check` 不一致时 `status !== 0` 且 stderr 含不一致文件路径；`--write` 只写派生文件；两者都支持 `--root` 指向临时副本。

- [ ] **Step 1: 改 `launch-readiness.test.tsx` 的两条断言** — eyebrow 从 `toContain('v${minor}')` 改为 `not.toMatch(/v\d+\.\d+/)`；bug 模板从 `toContain('placeholder: ${version}')` 改为断言 `bug_report.yml` 不含 `placeholder:`，并新增一条"eyebrow 中英都不含版本号"的说明性断言。删掉不再使用的 `minor` 变量前先确认 `SECURITY.md` 表格断言仍用它。
- [ ] **Step 2: 改 `starter.test.ts` 的硬编码版本** — 从 `packages/motet-ui/package.json` 读 `version`，断言 `pkg().dependencies?.['motet-ui']` 等于 `'^' + version`；测试名不再写具体版本。
- [ ] **Step 3: 写 `sync-version.test.ts` 的契约用例** — 临时目录里放最小副本（`packages/motet-ui/package.json`、`apps/docs/content/{en,zh}/changelog.mdx`、`examples/starter/package.json`、`SECURITY.md`、`CHANGELOG.md`、`packages/motet-ui/CHANGELOG.md`）；把 `package.json` 版本设为 `0.9.0` 后断言：
  - `--check --root <tmp>` 非零退出、stderr 列出 `changelog.mdx`、`examples/starter/package.json`、`SECURITY.md` 与 `CHANGELOG.md`；
  - `--write --root <tmp>` 后所有派生文件含 `0.9.0`，根 CHANGELOG 新增 `## 0.9.0 — unreleased` 且含至少一条单行 `- item`；
  - 幂等：人工把 `unreleased` 改成 `2027-01-05` 并改一句导语后，`--check` 通过、`--write` 不改变该段；
  - `--write` 不动旧版本段与旧 minor 的 `| No |` 语义。
- [ ] **Step 4: 跑 RED** — `pnpm --filter docs test tests/launch-readiness.test.tsx tests/starter.test.ts tests/sync-version.test.ts`；预期：eyebrow / placeholder 断言红、脚本不存在导致 `sync-version.test.ts` 红，且失败原因是"缺少功能"而不是语法错误。

### Task 2: 删装饰性版本号并重录截图

**Files:**
- Modify: `apps/docs/lib/home-copy.ts`、`.github/ISSUE_TEMPLATE/bug_report.yml`、`docs/assets/hero.png`、`apps/docs/public/og.png`

**Interfaces:**
- Consumes: Task 1 的 RED 断言；`docs/assets/README.md` 的截图构图规范。
- Produces: eyebrow 中英短文案各一条（不含版本号）；bug 模板无 `placeholder`；两张截图不含 `v<数字>`，`og.png` 1200×630、`hero.png` 2880×1800。

- [ ] **Step 1: eyebrow 改短文案** — en `MIT · React 18 and 19`、zh `MIT · React 18 / 19`（与旧串只去掉 `v0.8 ·`），其余 `HomeCopy` 字段不动。
- [ ] **Step 2: 删 bug 模板的 `placeholder: 0.8.0` 行** — `version` input 仍有 `label` / `validations.required`，不删整段。
- [ ] **Step 3: 跑 GREEN（部分）** — `pnpm --filter docs test tests/launch-readiness.test.tsx tests/starter.test.ts`；预期全绿（脚本相关测试仍红，留到 Task 3）。
- [ ] **Step 4: 重录截图** — `pnpm --filter docs build` 后用 `/tmp/motet-capture/www/motet-ui` 的本地静态服务、headless Chrome + CDP（P0 批次用过的 `/tmp/motet-hero-capture.py`），按 `docs/assets/README.md` 构图（hero 停在 "Calling a tool" + 700ms、Obsidian、2x；og 1200×630）写入 `docs/assets/hero.png` 与 `apps/docs/public/og.png`；用 Read 看两张图确认无版本号、标题与按钮正确。

### Task 3: `scripts/sync-version.mjs`

**Files:**
- Create: `scripts/sync-version.mjs`
- Test: `apps/docs/tests/sync-version.test.ts`（Task 1 已写）

**Interfaces:**
- Consumes: `packages/motet-ui/package.json` 的 `version`；`packages/motet-ui/CHANGELOG.md` 的 `## <version>` 段（`### Minor Changes` / `### Patch Changes` 下顶层 `- ` 首行 bullet）；`apps/docs/lib/changelog.ts` 的 parser 形状。
- Produces: `node scripts/sync-version.mjs --check [--root <dir>]` 与 `--write [--root <dir>]`；导出无需（纯 CLI 脚本）。

- [ ] **Step 1: 实现参数与派生事实计算** — `--root` 默认仓库根（脚本所在目录的上一级），`--check` / `--write` 二选一，其他参数报错退出；读取 version 与 `<major>.<minor>`；列出 4 类目标文件的期望文本。
- [ ] **Step 2: 实现 `--check`** — 逐文件比较期望文本，收集不一致（路径 + 期望值），全部一致时打印一行 `version sync: <version> ok` 并退出 0；否则打印全部不一致并退出 1；**只读，不写文件**。
- [ ] **Step 3: 实现 `--write`** — 只改写不一致的可推导位置；根 CHANGELOG 缺最新段时，在 intro 之后插入 `## <version> — unreleased` + 一句英文导语 + `### Added` / `### Fixed` 的单行条目（从 `packages/motet-ui/CHANGELOG.md` 顶层 bullet 去掉 `` [`hash`](url) Thanks [@user](url)! - `` 前缀，保留行内代码，映射 Minor→Added / Patch→Fixed）；已有版本段一律不动。
- [ ] **Step 4: 跑 GREEN** — `pnpm --filter docs test tests/sync-version.test.ts`；预期全部通过，含幂等与"不覆盖人工润色"用例。
- [ ] **Step 5: 对真实仓库跑 check** — `node scripts/sync-version.mjs --check`；预期 `version sync: 0.8.0 ok`（`launch-readiness.test.tsx` 的 `SECURITY.md` 表格断言仍成立）。

### Task 4: 接入版本 PR 流程与 CI

**Files:**
- Modify: `package.json`、`.github/workflows/release.yml`、`.github/workflows/ci.yml`、`CONTRIBUTING.md`

**Interfaces:**
- Consumes: Task 3 的 CLI；changesets/action v2.1.2 的 `version-script` 输入。
- Produces: `pnpm version:check`（`node scripts/sync-version.mjs --check`）、`pnpm version:sync`（`changeset version && node scripts/sync-version.mjs --write`）；release workflow 两个 action step 的 `version-script`；CI 的 `pnpm version:check` step 与 starter 版本 PR 例外。

- [ ] **Step 1: 加两条根脚本** — `version:check`、`version:sync`；不改其他 scripts 与依赖。
- [ ] **Step 2: release.yml 两个 action step 加 `version-script: pnpm version:sync`** — 带 token 与不带 token 的 step 都加，保持既有 `if` 与 `publish-script` 不变。
- [ ] **Step 3: ci.yml 加 `pnpm version:check` 与 starter 例外** — 在 `pnpm test` 之后加 `- run: pnpm version:check`；`Build examples/starter` 的 `run` 开头用 `node -p "require('../../packages/motet-ui/package.json').version"` 取版本，`pnpm view "motet-ui@$version" version` 失败时打印一句说明并 `exit 0`，成功才跑原有两条命令；旁注解释版本 PR 与合并 push 的发布竞速。
- [ ] **Step 4: 改 `CONTRIBUTING.md`** — Checks 列表加 `pnpm version:check` 并保持与 CI 同序；Releasing 段落改成"版本 PR 自带全部派生改动（双语 changelog 页、starter 依赖、SECURITY 表、根 CHANGELOG 起步段）；人工只润色发布说明、把 `unreleased` 改成发布日；截图不因发版重录；版本 PR 上跳过 starter 安装检查的理由"；删掉旧四步清单里"无测试守护"的表述，明确 `pnpm version:check` 与 `changelog.test.tsx` 守护什么。
- [ ] **Step 5: 验证接线** — `pnpm version:check` 退出 0；`node -e` 或文本检查确认两个 workflow 的 `version-script` / `if` 条件与 CONTRIBUTING 的 Checks 顺序一致；`pnpm lint` 通过（新 `.mjs` 在 `eslint .` 覆盖范围内）。

### Task 5: 交接文档、演练与全量校验

**Files:**
- Modify: `docs/superpowers/HANDOFF.md`

**Interfaces:**
- Consumes: 全部前序任务；`--root` 临时副本演练。
- Produces: 交接文档记录本批与残余风险；全量校验输出。

- [ ] **Step 1: 更新 HANDOFF** — "当前状态"补本批：装饰版本删除、`sync-version.mjs` 与两条脚本、workflow / CI 条件、守护测试版本无关、截图一次性重录、docs 测试数；"剩余优化点"与"待办"里与发版同步相关的旧表述改成新流程；写明"真实版本 PR 的端到端行为尚未演练，首次发版时确认 PR 自带派生改动"这一残余风险。
- [ ] **Step 2: 本地模拟 0.9.0 演练** — 用临时目录复制真实相关文件、把副本的 `package.json` 版本改为 `0.9.0` 并准备一份 `packages/motet-ui/CHANGELOG.md` 的 0.9.0 段，依次跑 `--check`（预期失败并列出文件）→ `--write`（预期写入）→ `--check`（预期通过）；真实仓库版本与文件不变。
- [ ] **Step 3: 全量校验** — 按 Global Constraints 顺序跑完九条命令并逐条读输出；`check-export.mjs` 输出不得丢失检查项；`git status --short` 核对改动文件清单与本计划一致，且 `package.json` 的 `version` 仍为 `0.8.0`、无新增 changeset 文件。
