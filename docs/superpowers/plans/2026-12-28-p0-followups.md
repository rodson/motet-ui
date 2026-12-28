# P0 后续批次 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 收掉复核留下的 deferred minors 与 P0 剩余项，让新门禁与升级/版本口径在仓库内可自动验证，然后 push 并开 PR 观察 CI。

**Architecture:** 不改组件源码。新增 `scripts/check-workflows.mjs`（无依赖、可 `--root` 注入 fixture）；扩 `check-export.mjs` 的 registry/元数据检查；修双语文档口径；最后提交、push、开 PR。

**Tech Stack:** Node 22、pnpm 10、Vitest、Next 16 Metadata API、GitHub Actions、gh CLI。

**Spec:** 上一轮分析报告的 P0 剩余项 + 复核 deferred minors 前三条 + 建议顺序第 0 步。

## Global Constraints

- 核心入口不得引入 runtime/网络层/AI SDK 依赖。
- 双语：en/zh heading id、props、链接一一对应；中文不抄英文。
- `check-export.mjs` 不得丢现有检查；`REGISTRY_URL` 不得改。
- 不新增不存在的安装命令或 CLI 选项。
- docs-only / internal / CI 改动不需要 changeset。
- 提交信息不加 attribution 行；只在用户要求时 push / 开 PR。

## Review Focus

1. workflow 的 `needs` 被删或 `workflow_call` 消失时必须红。
2. 导出的 `r/registry.json.version` 与包版本不一致时必须红。
3. zh frontmatter title 未译时必须红。
4. llms.txt 新链接必须有对应 MDX 页面。
5. canonical/hreflang 必须在静态导出的每一页 HTML 中出现。

---

### Task 1: workflow job-graph 断言

**Files:** Create `scripts/check-workflows.mjs`, Test `apps/docs/tests/workflows.test.ts`, Modify `package.json`, `.github/workflows/ci.yml`

- [ ] Step 1: 写失败测试（真实仓库 EXIT=0；fixture 删除 `needs: check` 后 EXIT!=0 且带明确错误）。
- [ ] Step 2: 跑测试确认失败。
- [ ] Step 3: 实现脚本（无 YAML 依赖，按缩进解析 jobs/`needs`/`uses`/`on.workflow_call`）。
- [ ] Step 4: 加 `pnpm workflows:check` 与 CI 步骤，跑测试确认通过。

### Task 2: check-export 版本等值与 registry 完整性

**Files:** Modify `apps/docs/scripts/check-export.mjs`, Test `apps/docs/tests/agent-entrypoints.test.ts`

- [ ] Step 1: 写失败测试（fixture `r/registry.json` 带错误 version；缺 item 文件；index 与 install.ts 命令不一致）。
- [ ] Step 2: 跑测试确认失败。
- [ ] Step 3: 实现检查（版本等值、每个 index item 有同名 JSON 且 name 相同、`@motet` 命名空间 URL 模板在导出页面可达）。
- [ ] Step 4: 跑测试确认通过。

### Task 3: 文档口径

**Files:** `apps/docs/content/{en,zh}/ai-sdk.mdx`、3 个 zh blocks、`apps/docs/public/llms.txt`、`skills/motet/SKILL.md`、`README.md`、`README.zh-CN.md`、`apps/docs/tests/content-coverage.test.tsx`、`apps/docs/tests/agent-entrypoints.test.ts`

- [ ] Step 1: 写失败测试（ai-sdk 顺序/`rules.answer` 口径；zh blocks title 含中文；llms/SKILL 含 favicon 例外与 tokenizer）。
- [ ] Step 2: 跑测试确认失败 → Step 3: 修文档 → Step 4: 跑测试确认通过；补 README 两个链接与 llms.txt `## Optional` 区。

### Task 4: canonical / hreflang

**Files:** `apps/docs/app/[lang]/docs/[[...slug]]/page.tsx`、`apps/docs/scripts/check-export.mjs`

- [ ] Step 1: 在 check-export 加"每个导出 docs 页 HTML 必须有 canonical 与 en/zh-CN hreflang"检查，跑 docs build 确认失败。
- [ ] Step 2: 在 `generateMetadata` 加 `alternates`，跑 docs build 确认通过。

### Task 5: 示例

**Files:** `examples/ai-sdk-chat/package.json`、可能新增 `examples/*` 的 mapper 示例

- [ ] Step 1: 调查 `file:` → `link:` 在 `--ignore-workspace` 下的行为，实测 `pnpm build`。
- [ ] Step 2: 若可行则改并验证；否则记录为待办，不动。

### Task 6: 提交与 PR

- [ ] Step 1: 全套验证绿灯。
- [ ] Step 2: 按逻辑分组提交到 `chore/adoption-p0`。
- [ ] Step 3: push 分支、开 PR（用户已在本轮授权"按建议进行"）。
- [ ] Step 4: 用 gh 观察 CI 结论，报告哪些门禁仍需合并到 main 才能实证。
