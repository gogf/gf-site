# 版本发布文档模板与编写要求

以下为 GoFrame 版本发布文档的标准结构，编写时请结合目标版本号与同级目录最新文档保持风格统一。

## Frontmatter 模板

```yaml
---
slug: '/release/vX.Y.Z'
title: 'vX.Y.Z YYYY-MM-DD'
sidebar_position: 92
hide_title: true
keywords: ['GoFrame', 'vX.Y.Z', '版本发布', '...（不少于 15 个关键词）']
description: '不少于 100 字的版本发布内容概述，涵盖本版本核心特性、重要组件改进与关键修复。'
---
```

> 说明：`sidebar_position` 请参考同目录中最新一篇发布文档的数值并递减，使新版本展示在侧边栏顶部。

## 正文结构模板

```markdown
## 主要内容

（此处详尽描述本次版本变更的亮点内容、核心特性与重要优化，不少于 350 字；不要展示具体提交数、变更文件数或增删代码行数。）

以下为本次版本的主要内容，详细的`Change Log`请参考：
[https://github.com/gogf/gf/releases/tag/vX.Y.Z](https://github.com/gogf/gf/releases/tag/vX.Y.Z)

完整的代码变更请参考：[https://github.com/gogf/gf/compare/vA.B.C...vX.Y.Z](https://github.com/gogf/gf/compare/vA.B.C...vX.Y.Z)

## 特别致谢

💖💖💖 感谢所有参与本次版本贡献的开发者们 💖💖💖

## 兼容提示

列出本次版本中涉及的所有不兼容变更、行为调整或废弃（Deprecated）声明，并给出推荐迁移方式，帮助用户平滑升级。如无不兼容变更，可说明本版本保持完全向后兼容或按同系列修订版惯例省略。

## 组件改进

仅收录除社区组件和开发工具之外的核心组件（如 `container/garray`、`database/gdb`、`net/ghttp`、`util/gconv` 等）。

按完整组件路径的字母顺序递增排列，每项变更需给出清晰详尽的描述并附对应 PR 链接，例如：
- 修复`Model`使用原始`SQL`查询时`Count`方法忽略`Where`条件的问题。[#4611](https://github.com/gogf/gf/pull/4611)

如单条变更涉及多个 PR，将多个 PR 链接放在同一行并用逗号分隔。

## 社区组件

收录 `contrib/` 目录下的所有组件变更，例如 `contrib/drivers/pgsql`、`contrib/config/polaris`、`contrib/rpc/grpcx` 等，同样按组件路径字母顺序排列并附 PR 链接。

## 开发工具

收录 `cmd/` 目录下的命令行工具变更，例如 `cmd/gf`。
```
