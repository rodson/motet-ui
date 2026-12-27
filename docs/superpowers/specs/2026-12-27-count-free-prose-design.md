# 2026-12-27 计数收口设计（短设计）

## 意图与为什么

上一批把"版本号"从近十处手工同步收口到 `package.json` 一个真值。加组件时有同一类问题：42 组件（20/9/13）、65 registry 项、106 文档页等硬数字散落在 AGENTS.md、SKILL.md、llms.txt、两份 README、包 README、中英 index / getting-started / contributing 约 12 处。`packages/motet-ui/README.md:22` 已经实际陈旧（写 39 / 20-9-10），证明 prose 里的数字会漂移。

## 目标 / 非目标 / 反目标

- 目标：加一个组件时不再需要改任何"数量描述"；精确数量只留在机器可读的生成面（`r/registry.json`、`check-export.mjs` 输出、`page-manifest.ts`、`content-coverage.test.tsx` 的清单）和必然要改的组件文档/registry。
- 非目标：不改 public API、安装命令、边界、`REGISTRY_URL`；不动 `check-export.mjs` 已有检查；不做真实发版、demo.gif 重录、已明确延期的 ARIA/工程项；不新增 changeset。
- 反目标：为了"数字准确"引入对 12 个文件的正则重写脚本（脆弱且仍要多跑一步）；或把 AGENTS.md / SKILL.md / llms.txt 三个 agent 入口里的边界描述与安装命令改掉。

## 方案

**A. 生成数字**：新增 `sync-counts.mjs`，从 manifest 与 registry index 算数字并正则改写 12 处 prose。排除：每次加组件仍要跑脚本，且正则要区分时间戳（`10:42`）、示例数值（`0.42%`）与真正的计数，容易误伤。

**B（采用）**：prose 去掉硬数字，生成面保留精确值并把首页组件卡从 `COMPONENT_PAGES` 派生；新增一个守护测试禁止陈旧计数短语回到公共 prose。理由：数字在散文里没有信息价值（"三组"已足够），在机器可读面才有价值；已有 `check-export.mjs`、`content-coverage.test.tsx`、`launch-readiness.test.tsx` 分别守护导出页、manifest 与首页卡片。

## 实施顺序（TDD）

1. 新增 `apps/docs/tests/count-free-prose.test.ts`：枚举公共 prose 文件，断言不含 `42 components` / `39 in three groups` / `65 items` / `全部 42 个组件` / `全部 65 个条目` / `13 console component pages` 等陈旧短语；先跑 RED。
2. 改上述 12+ 处文案（en/zh 成对），修掉 `packages/motet-ui/README.md` 的陈旧计数；`home-copy.ts` 的 `FOUNDATION` / `AI` / `CONSOLE` 改为从 `COMPONENT_PAGES` 过滤派生。
3. 全量校验（CI 顺序九条）、`HANDOFF.md` 记本批、按仓库约定提交。
