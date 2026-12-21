---
name: gf-release
description: >
  对比 GoFrame 框架（gogf/gf）本地源码仓库两个版本之间的代码差异、Git Commit 与 GitHub PR 记录，在 gf-site 中生成结构化的版本发布说明文档（docs/release/ 或对应次版本子目录如 docs/release/v2.10.x/），并同步在 temp/ 目录生成受影响组件的文档更新任务清单，供后续批量更新官网组件使用文档。
  当用户要求整理 GoFrame 新版本发布记录、生成版本发布文档或 Release Notes、对比两个版本号（如 v2.9.0 到 v2.10.0、v2.10.6 到 v2.10.7）梳理组件变更与兼容提示、生成组件文档更新任务清单，或使用 /gf-release 时必须使用本 skill。
argument-hint: "<gf源码路径> <旧版本号> <新版本号> [发布日期 YYYY-MM-DD]"
---

# GoFrame 版本发布文档与组件更新任务生成

基于本地 GoFrame 框架源码仓库（`gogf/gf`）的版本差异，为 `gf-site` 生成规范的版本发布说明文档，并同步产出受影响组件的文档更新任务清单（复选框格式），实现代码发布与官网文档的同步演进。

## 必要输入（前置校验）

执行前必须明确以下 3 项信息（可选提供发布日期，默认取当天 `YYYY-MM-DD`）：

1. **GoFrame 本地源码路径**：例如 `/path/to/gogf/gf`，用于读取两个版本间的 Git 提交记录与源码差异。
2. **旧版本号（对比基线）**：例如 `v2.9.0` 或 `v2.10.6`，必须是该仓库中存在的 Git Tag 或 Commit 引用，用于与当前发布分支（默认 `master` / `HEAD`）或目标 Tag 做对比。
3. **新版本号（目标版本）**：例如 `v2.10.0` 或 `v2.10.7`，用于发布文档命名、frontmatter、GitHub Release / Compare 链接及任务清单命名。

如果用户输入缺少上述任一项必要信息，先向用户询问补全，不要猜测版本号或仓库路径。

## 执行边界与异常处理

- **前置核验失败立即停止**：如果本地 `gf` 仓库路径不存在、不是有效 Git 仓库、或旧版本号在 `git rev-parse` 中不存在，必须立即停止并把具体错误反馈给用户，等待修正后再继续，严禁编造变更内容。
- **只收录框架组件与工具变更**：版本发布文档与组件更新任务清单只展示核心组件、社区组件（`contrib/`）与开发工具（`cmd/`）的实际变更；仓库 CI/CD 配置（`.github/`）、`.agents/`、仓库根 `README`、纯测试或构建脚本微调等非用户可感知改动不要混入发布文档。
- **版本前置编写约定**：文档通常先于正式打 Tag 编写，因此文中所有版本号、GitHub Tag 链接（`https://github.com/gogf/gf/releases/tag/<新版本号>`）与 Compare 链接（`https://github.com/gogf/gf/compare/<旧版本号>...<新版本号>`）都应按目标新版本号准确填写。

## 执行步骤

### 1. 校验环境并提取版本差异

在本地 GoFrame 源码仓库中核验基线引用，并提取提交日志与改动目录概览（默认对比 `<旧版本号>..HEAD`，若目标 Tag 已存在则对比 `<旧版本号>..<新版本号>`）：

```bash
git -C <gf源码路径> rev-parse --verify <旧版本号>
git -C <gf源码路径> log --oneline <旧版本号>..HEAD
git -C <gf源码路径> diff --stat <旧版本号>..HEAD
```

按完整包路径维度整理改动，例如 `database/gdb`、`net/ghttp`、`container/garray`、`contrib/drivers/pgsql`、`cmd/gf`，不要简写成 `gdb` 或 `ghttp`。从提交标题、正文及 PR 编号（`#1234`）中提炼：
- 新特性与重要增强
- 不兼容变更 / 废弃提示（Breaking Changes / Deprecations）
- 安全修复与关键 Bug Fix
- 按完整组件路径归类的详细变更点与对应 PR 链接

### 2. 确定发布文档路径与参考格式

先检查 `docs/release/` 现有结构与同系列历史文档：
- 如果存在对应次版本系列目录（例如 `docs/release/v2.10.x/`），则将新版本文档保存到该子目录下；若为全新次版本系列，先观察同级命名惯例决定目录或顶层位置。
- 文件命名遵循既有格式：`vX.Y.Z YYYY-MM-DD.md`（例如 `docs/release/v2.10.x/v2.10.7 2026-12-07.md`、`docs/release/v2.10.x/v2.10.0 2026-01-28.md`）。
- 检查同目录最新一篇文档的 `sidebar_position`，使新版本排在最前面（例如按同目录递减顺序取值，如 `v2.10.6` 为 `94`、`v2.10.7` 为 `93`）。

可供参考的站内样例文档：
- 次版本大发布样式：`docs/release/v2.10.x/v2.10.0 2026-01-28.md`、`docs/release/v2.9 2025-03-18.md`
- 修订版本发布样式：`docs/release/v2.10.x/v2.10.7 2026-12-07.md`

### 3. 生成版本发布文档

阅读 [版本发布文档模板](./references/release-template.md) 和 [GoFrame 官网文档格式规范](../../instructions/doc-format.instructions.md)，严格按要求编写中文版本发布文档：

- **Frontmatter 完整**：包含 `slug`（如 `'/release/v2.10.8'`）、`title`（如 `'v2.10.8 2026-12-21'`）、`sidebar_position`、`hide_title: true`、`keywords`（不少于 15 个词）和 `description`（不少于 100 字）。
- **主要内容要求**：在「主要内容」中详细概括本次版本的亮点与核心改进，**字数不少于 350 字**，且**不要**出现具体的代码变更行数、提交数或改动文件数。
- **组件归类与排序**：
  - 「组件改进」仅收录核心组件，按完整组件路径的字母顺序递增排列；每个变更点附完整描述与 PR 链接（如 `[#4611](https://github.com/gogf/gf/pull/4611)`，多 PR 用逗号分隔）。
  - 「社区组件」收录 `contrib/` 下各模块变更。
  - 「开发工具」收录 `cmd/` 下命令行工具（如 `cmd/gf`）变更。
- **格式规范**：不要编写一级标题 `#`；技术关键字、组件路径与标识符使用行内代码；中文正文优先使用全角标点；确保技术事实与源码一致。

### 4. 生成组件文档更新任务清单

阅读 [组件文档更新任务模板](./references/release-package-update-tasks.md)，将本次版本涉及变动的全部组件按包维度输出到：

`temp/<新版本号>-component-updates.md`（例如 `temp/v2.10.8-component-updates.md`）。

编写要点：
- 按组件分组编号，每个具体变更项前使用未勾选复选框 `- [ ]`，便于后续执行 `gf-release-docs-update` 时逐项勾选跟踪。
- 每个变更项结合 Git Commit、PR 说明及实际代码改动写出详尽的变更摘要（含涉及的新增 API、配置项、行为变化或 PR 编号），避免只写空泛的一句话标题。
- 同样过滤掉与组件使用无关的 CI/CD、README 等仓库维护提交。

### 5. 校验与后续衔接

1. 检查生成的发布文档是否存在 Markdown / MDX 语法问题、失效相对路径或遗漏的 frontmatter 字段。
2. 提醒用户（或在用户要求一并完成时直接衔接）：
   - 同步新增发布文档对应的英文镜像（位于 `i18n/en/docusaurus-plugin-content-docs/current/release/...`），可通过 `gf-i18n-sync` 完成，并用 `make check` 验证通过。
   - 使用 `gf-release-docs-update` 技能基于 `temp/<新版本号>-component-updates.md` 分批更新 `docs/docs/` 下的组件使用文档。

## 参考模板

- [版本发布文档模板](./references/release-template.md)
- [组件文档更新任务模板](./references/release-package-update-tasks.md)
- [GoFrame 官网文档格式规范](../../instructions/doc-format.instructions.md)
