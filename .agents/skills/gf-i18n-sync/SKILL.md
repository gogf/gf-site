---
name: gf-i18n-sync
description: >
  在 gf-site 中运行 make check（.github/workflows/consistency-check.sh）执行中英文文档双向一致性检查，将 docs/ 下缺失英文镜像的中文文档高质量翻译到 i18n/en/docusaurus-plugin-content-docs/current/ 对应路径，并排查清理英文侧孤儿文件，直至 make check 完全通过。
  当用户要求同步缺失的英文文档、修复 CI 或 make check 报出的 Missing English translation / Orphan English file 错误、补齐中英文文档镜像，或使用 /gf-i18n-sync 时必须使用本 skill。
argument-hint: "[可选：限定目录路径]"
---

# 中英文文档双向一致性同步

通过 `make check` 扫描 `docs/` 与 `i18n/en/docusaurus-plugin-content-docs/current/` 之间的文件差异，补齐缺失的英文文档翻译并妥善处理英文侧孤儿文件，确保站点满足 CI 双向一致性要求。

## 核心工作流

### 1. 运行双向一致性检查

在仓库根目录执行：

```bash
make check
```

该命令调用 `.github/workflows/consistency-check.sh`，输出两类差异：
- `Missing English translation for: <rel_path>`：中文文档 `docs/<rel_path>` 存在，但英文镜像 `i18n/en/docusaurus-plugin-content-docs/current/<rel_path>` 缺失。
- `Orphan English file without Chinese counterpart: <rel_path>`：英文侧存在孤儿文件，但中文侧 `docs/<rel_path>` 已删除或重命名（可能引发英文站 `slug` 路由冲突）。

如果 `make check` 退出码为 `0` 且无任何输出，直接告知用户当前中英文文件结构已完全一致（若用户要同步**已存在文件的内容改动**，请改用 `gf-i18n-update`）。

### 2. 处理英文侧孤儿文件（如有）

对每一条 `Orphan English file`：
1. 使用 `git log --stat -n 5 -- "docs/<rel_path>"` 或搜索同目录文件，确认对应中文文档是被**删除**还是被**重命名**。
2. 若中文文档已删除或已由新文件替代（例如重复 `slug`），删除该孤儿英文文件（必要时先核对其内容是否已在新英文文件中体现）；若不确定，向用户说明后确认处理。

### 3. 翻译缺失的英文文档

对每一条 `Missing English translation for: <rel_path>`，读取中文源文件 `docs/<rel_path>`，翻译后写入到完全一致的相对路径：

`i18n/en/docusaurus-plugin-content-docs/current/<rel_path>`

（当缺失文件较多时，分批稳步处理，确保每篇翻译质量，不要省略段落或偷懒截断。）

## 翻译与格式规范

编写英文镜像文档时必须严格遵守以下要求：

1. **目录与文件名保持完全一致**：英文侧目录名和文件名必须与中文侧 `docs/` 下的相对路径逐字一致，以便 Docusaurus 路由映射与 `consistency-check.sh` 路径比对。
   - 示例：中文文档为 `docs/docs/核心组件/类型转换/类型转换-自定义类型转换.md`，则英文文档路径必须为 `i18n/en/docusaurus-plugin-content-docs/current/docs/核心组件/类型转换/类型转换-自定义类型转换.md`。
2. **相对链接路径保留中文，链接文字译为英文**：Markdown 相对链接指向同级或其他中文文件名文档时，**保留链接 URL 中的中文路径不变**，仅翻译方括号中的显示文本；否则 Docusaurus 构建时会报断链。
   - 示例：`[文档](./文档.md)` -> `[Document](./文档.md)`。
3. **Frontmatter 规范**：
   - `slug`、`sidebar_position`、`hide_title` 必须与中文源文档保持一致；
   - `title` 翻译为地道英文，并先查看同级目录下已有英文文档的 `title` 命名风格保持一致；
   - `keywords` 与 `description` 必须翻译为自然、准确的英文。
4. **结构与代码保真**：
   - 保持文档章节层级（`##`/`###`）、表格结构、列表层级、图片引用路径与 Docusaurus 提示块（`:::tip`、`:::note`、`:::warning` 等）不变；
   - 保持 Go 示例代码与命令可直接运行（标识符、包路径、API 名保持原样；代码中的中文注释可翻译为清晰英文注释）；
   - 如包含 Mermaid 图表，可翻译节点展示文案，但务必保持 Mermaid 语法合法；
   - 使用地道、自然的技术英语表达，避免生硬直译。

### 4. 最终验证与汇报

完成翻译和清理后，重新在仓库根目录运行：

```bash
make check
```

确认命令退出码为 `0`（零缺失、零孤儿文件），并检查新增/修改文档的 Markdown / MDX 语法无误，最后汇总本次新增翻译与清理的英文文件列表。
