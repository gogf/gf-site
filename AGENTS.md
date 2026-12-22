# GoFrame 官网 (gf-site) AI 协作规范

你正在协助开发和维护 GoFrame 官方文档网站（基于 `Docusaurus v3`）。本文件与 `.agents/` 目录共同构成项目级 AI 工程规范的唯一事实源。

## 关键约束

- **中英文文档必须同步**：新增、修改或删除 `docs/` 下的中文文档时，**必须**同步更新 `i18n/en/docusaurus-plugin-content-docs/current/` 下同路径的英文文档，并通过 `make check` 校验，否则无法通过 CI 双向一致性检查。
- **遵循领域编写规范**：
  - 编写或修改 `docs/**/*.md` 文档时，遵循 `.agents/instructions/doc-format.instructions.md`。
  - 编写或更新 `docs/release/golang/**/*.md`（Go 官方版本发布说明）时，遵循 `.agents/instructions/go.instructions.md`。
- **生产构建必须走 `make build`**：**不要**直接运行 `yarn build` 生成正式产物；`make build` 会通过 `trap` 保护临时用 `versions.build.json` 覆盖 `versions.json` 以构建完整历史版本列表，构建结束后自动恢复。

## 架构与目录结构

- **框架**：`Docusaurus v3`（`React`、`TypeScript`、`MDX`）。
- **文档内容目录**：
  - `docs/`：当前（`Next`）版本的中文文档，按站点板块组织：
    - `docs/docs/`：框架核心文档、组件列表、开发工具、微服务与可观测性等
    - `docs/release/`：GoFrame 版本发布说明（如 `docs/release/v2.10.x/`）与 Go 版本发布说明（`docs/release/golang/`）
    - `docs/quick/`：快速开始文档
    - `docs/course/`：实战教程文档
    - `docs/examples/`：由 `make examples` 从 `gogf/examples` 同步生成的示例文档
    - `docs/ai/`：AI 编程、GoFrame Skills、`gf agents` 与 GEO/LLMs 专栏
    - `docs/community/`：社区动态与投稿
  - `versioned_docs/` 与 `versioned_sidebars/`：归档的历史版本文档（如 `version-2.9.x/`）。
  - `i18n/en/`：英文站本地化资源（当前版本文档位于 `i18n/en/docusaurus-plugin-content-docs/current/`）。
- **站点定制与 AI 资产**：
  - `src/components/`：自定义 React 组件（如 `AdBanner`、`Comments`、`CopyMarkdownButton`、`SearchPage`、`SearchMatchLocator`）。
  - `src/theme/`：Swizzled 主题组件（含 `SearchBar`、`TOCItems/Tree`、`Layout` 等）。
  - `src/data/`：站点结构化配置数据（含 AI 辅助维护的搜索词库 `search-lexicon.json`）。
  - `src/css/`：自定义样式（`custom.css`、`output.css`）。
  - `plugins/`：自定义 Docusaurus 插件（包含 `ai-ready.js`、`site-search-builder.js`、`search-lexicon.js` 生成 `llms.txt`、多级栏目 `.llms.txt`、`.md` 原文镜像与 BM25F 分片站内搜索索引 `search-data/`，以及 `article-dates.js`、`version-filter-plugin.js` 等）。
  - `scripts/`：开发与校验脚本（`dev-server.sh`、`verify-ai-assets.js`、`prune-lite-build.js`、`sync-search-lexicon.js`）。

## 关键工作流

以根目录 `Makefile` 作为构建与维护命令的单一事实来源：

- **本地开发**：
  - 前台启动：`yarn start` 或 `make run`（支持 `LOCALE=zh-Hans|en`、`DEV_PORT=3001`）。
  - 后台启停：`make dev` / `make stop`（默认端口 `3001`，日志与 PID 写入被 git 忽略的 `temp/`）。
- **一致性检查**：运行 `make check`（调用 `.github/workflows/consistency-check.sh` 双向检查 `docs/` 与 `i18n/en/docusaurus-plugin-content-docs/current/`，发现缺失英文翻译或英文侧孤儿文件即报错）。
- **生产构建**：运行 `make build` 生成全版本生产产物。
- **轻量单版本构建**：运行 `make build-lite LOCALE=zh|en|zh-en VERSION=current|<archived version>`。
- **AI 资产与搜索校验**：运行 `make verify-ai`（执行 `scripts/verify-ai-assets.js` 校验 `./build` 下的 `llms.txt`、`.md` 镜像、`search-data/` 分片搜索索引、检索索引与结构化数据）。
- **站内搜索词库维护**：`src/data/search-lexicon.json` 维护 GoFrame 基础领域专词、双向同义词组与误报黑名单，全站分词词典在编译期由 `plugins/search-lexicon.js` 实时聚合生成（无需提交派生词典文件）。新增或修订大量文档后可运行 `make sync-search`（或 `yarn sync:search` / `make check-search`）扫描并校验双语同义词候选。
- **示例生成**：运行 `make examples`（执行 `./make-examples.sh` 从 `gogf/examples` 重新拉取并生成中英文示例文档）。

## 语言与编写规范

- **对话语言**：使用**简体中文**回复用户。
- **代码注释**：源代码（`TypeScript`、`JavaScript`、`Shell`、`Go` 等）中使用**英文**编写注释。
- **文档默认语言**：`docs/` 下默认内容为简体中文（`zh-Hans`），同步维护英文翻译（`en`）。
- **版本区分**：编辑时请注意区分 `docs/`（当前版本）与 `versioned_docs/`（历史归档版本）；`versions.json` 仅保留少量版本以加速本地开发，`versions.build.json` 跟踪所有归档版本并用于正式生产构建。
- **Frontmatter**：保留标准的 Docusaurus frontmatter（`slug`、`title`、`sidebar_position`、`hide_title`、`keywords`、`description`）。
- **Markdown / MDX 校验**：每次修改文档后，检查是否存在语法错误（如未闭合的 JSX/HTML 标签、MDX 中未转义的 `<` / `{`、错误的链接格式等）。
- **Mermaid**：站点已启用 Mermaid 图表（`markdown: { mermaid: true }`）。

## AI 工程目录与多工具适配

本仓库以 `AGENTS.md` 和 `.agents/` 作为跨 AI 工具的统一规范源：

- `.agents/instructions/`：按目录与文件范围生效的编写规范：
  - `.agents/instructions/doc-format.instructions.md`：官网 Markdown 文档格式规范
  - `.agents/instructions/go.instructions.md`：Go 官方版本发布说明编写规范
- `.agents/skills/`：可复用的标准 Agent Skills：
  - `gf-release`：对比 GoFrame 源码版本差异，先输出版本变更摘要并生成进度清单，随后直接完成 `docs/release/` 发布说明与 `docs/docs/` 组件使用文档同步更新
  - `gf-i18n-sync`：基于 `make check` 补齐缺失英文文档并清理英文侧孤儿文件
  - `gf-i18n-update`：将指定日期或提交之后修改的中文文档增量同步至英文文档

原生读取 `AGENTS.md` 与 `.agents/skills/` 的工具（如 `Cursor`、`Codex`、`GitHub Copilot`、`Antigravity`、`Cline`、`OpenCode` 等）开箱即用；使用需要私有配置路径的工具（如 `Claude Code`、`Gemini CLI`、`Windsurf`、`Trae`、`Roo Code` 等）时，可在本地运行 `gf agents` 或 `gf agents --agent=<tool>` 建立相对符号链接。各工具私有本地软链路径已纳入 `.gitignore`，请勿提交到版本库。

## 关键文件

- `docusaurus.config.ts`：站点主配置（插件、导航栏、页脚、多语言、Algolia、Mermaid）。
- `sidebars.ts`：当前版本的侧边栏导航结构。
- `Makefile`：构建、校验与本地预览命令入口。
- `versions.json` / `versions.build.json`：本地开发版本列表与生产全量归档版本列表。
- `src/css/custom.css`：全局样式覆盖。

## 常见陷阱

- **绕过 `make build`**：直接执行 `yarn build` 会仅使用 `versions.json`，导致生产构建中的版本下拉菜单缺失历史版本。
- **漏删英文侧孤儿文件**：删除或重命名 `docs/` 下的中文文档时，必须同步删除或重命名 `i18n/en/docusaurus-plugin-content-docs/current/` 下对应文件，否则不仅 `make check` 失败，还可能造成英文站 `slug` 路由冲突。
- **UI 国际化键值**：修改或新增前端组件文案时，请检查 `i18n/en/` 下的 JSON 翻译键值是否需要同步更新。
