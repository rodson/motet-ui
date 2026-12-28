# 采用侧：试用路径与反馈入口 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans。

**Goal:** 把"有人愿意试"变成"试完知道往哪反馈、做成项目知道往哪提交"，不编造使用案例、不擅自联系外部人。

**Architecture:** 仓库内新增两个 GitHub issue form + `config.yml` 联系链接；双 README 增加"试用与反馈"章节并指向表单；starter README 与 CONTRIBUTING 补反馈指引。用 `apps/docs/tests/onboarding.test.ts` 把这些入口与 YAML 语法钉成测试。

**Tech Stack:** GitHub Issue Forms（YAML）、双语 README、Vitest、Fumadocs 导出检查。

**Spec:** 本会话分析报告"最大的采用障碍是零社会证明、零反馈入口" + 用户选择的「保持 0.x 快速迭代」路线。

## Global Constraints

- 不发明安装命令或 CLI；只复用 `pnpm add motet-ui`、StackBlitz 链接与已验证的 shadcn 命令。
- 不编造第三方案例；showcase 只列仓库内真实示例，外部案例由表单征集。
- 双语 README 保持中文用中文；`content/` 双语规则不变。
- 不擅自对外发消息/开 issue/联系真人；只改仓库内文件与 GitHub 标签配置。
- 提交信息无 attribution 行；仅用户明确要求时 push / 开 PR。

## Review Focus

1. 两个表单与 `config.yml` 必须是可解析 YAML、字段齐全。
2. 双 README 的试用章节必须指向真实存在的表单 URL 与 StackBlitz 链接。
3. starter README 与 CONTRIBUTING 必须给出反馈入口。
4. 既有 `launch-readiness` 的 README 首屏/showcase 断言不回归。
5. 改动不得触发版本发布（docs/ISSUE_TEMPLATE 属于 docs-only，无需 changeset）。

---

### Task 1: 反馈与案例入口

- [x] RED：`apps/docs/tests/onboarding.test.ts` 4 个失败断言。
- [x] GREEN：创建 `feedback` / `showcase` 标签；新增 `config.yml`、`try_it_feedback.yml`、`showcase.yml`。
- [x] 双 README 的 `## Try it` / `## 试用与反馈`、showcase 收尾句；starter README 与 CONTRIBUTING 指引。

### Task 2: YAML 门禁

- [x] 实测 `yaml@2.9.1` 解析发现 `showcase.yml` 未加引号的冒号值 → 修为引号字符串。
- [x] 新增"标量值含冒号必须引号"断言，并用临时注入验证 RED → 恢复 GREEN。

### Task 3: 交付

- [x] 全套验证：typecheck / lint / test（48 + 792 + 959）/ registry:build / docs build / version:check / workflows:check / packaging（39）全 EXIT=0。
- [ ] 提交 → push 分支、开 PR → 观察 CI。

## 执行记录

- 0.11.0 发布后进行；本批无 changeset，合并后不触发 Version Packages PR。
- 无法从仓库内"找真实用户"：能做的是把试用门槛降到两条五分钟路径、把反馈/案例入口做成表单，并把"第一个摩擦点"结构化收集。真正招募用户仍需维护者对外发布。
