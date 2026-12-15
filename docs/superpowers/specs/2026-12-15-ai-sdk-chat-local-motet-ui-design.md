# ai-sdk-chat 示例改为直接依赖本地 motet-ui

日期：2026-12-15

## 意图与原因

`examples/ai-sdk-chat` 目前装的是 npm 上的 `motet-ui@0.5.0`。用户希望这个示例用上仓库里尚未发布的本地改动（比如待发版的功能），而不是等下一个 npm 版本。

## 目标 / 非目标 / 反目标

- 目标：示例的 `motet-ui` 解析到 `packages/motet-ui` 的本地构建产物；现有独立安装方式、typecheck、build、CI 保持可用；文档说明同步更新。
- 非目标：不改动 `examples/starter`，不改库本身的构建与发布流程，不引入新依赖。
- 反目标：即使技术上能跑，也不能让示例变得必须先做根 workspace 安装，或让示例在 CI 里拿到两份 React。

## 约束

- `examples/*` 刻意不在根 `pnpm-workspace.yaml` 中；示例用 `pnpm install --ignore-workspace --no-frozen-lockfile` 独立安装，其 `pnpm-lock.yaml` 被 gitignore。
- 库的 `exports` / `typesVersions` 全部指向 `./dist/*`，而 `dist/` 不入库，必须先 `pnpm --filter motet-ui build`。
- `.github/workflows/ci.yml` 已在该示例的检查之前执行 `pnpm --filter motet-ui build`，顺序无需改动。
- `CONTRIBUTING.md` 发版清单第 3 步要求同步本示例的依赖版本；改成路径依赖后这一步不再适用于本示例。
- 示例 README 声明「独立项目、无 lockfile、安装为 standalone」，并写死了 `motet-ui@0.5.0` 的版本说明。

## 方案（已与用户确认）

1. **`file:../../packages/motet-ui`（选定）**：安装时把本地目录连同 `dist/` 打包进示例自己的 store，并正常安装库的依赖。依赖解析、React 单例与发布包一致，示例仍可独立安装，CI 现有顺序直接可用。代价是每次改库要「重新 build + 重新 install」才生效。
2. `link:../../packages/motet-ui`：软链到本地目录，重新 build 即刻生效；但库的依赖要从根 workspace 的 `node_modules` 解析，破坏「独立项目」约定，且 Vite 有把 React 解析成两份的风险。未选。
3. `workspace:*`：需先把示例加入根 workspace，与 README/AGENTS.md 的明确定位冲突。未选。

用户确认按推荐方案，即 `file:`。

## 改动范围

- `examples/ai-sdk-chat/package.json`：`"motet-ui": "0.5.0"` → `"motet-ui": "file:../../packages/motet-ui"`。
- `examples/ai-sdk-chat/README.md`：运行步骤前补「先在根目录 `pnpm --filter motet-ui build`」；把 `motet-ui@0.5.0` 的固定版本说明改为本地路径依赖说明；保留「独立安装、无 lockfile」及 `--ignore-workspace` / `--no-frozen-lockfile` 的说明，并说明改库后要重新 build + install。
- `CONTRIBUTING.md`：发版清单第 3 步只保留 `examples/starter/package.json` 与 issue 模板占位符。
- 不动：根 `pnpm-lock.yaml`、`.github/workflows/ci.yml`、`AGENTS.md`、`examples/starter/`。示例自己的 lockfile 是 gitignore，不入库。

## 留给实现者

按选定方案改完后，在示例目录实际跑一次独立安装 + `pnpm typecheck` + `pnpm build`（无需 API key），并确认 `node_modules/motet-ui` 解析到本地包、`dist/` 是最新构建产物。文档属于示例与贡献指南同步，不需要 changeset。
