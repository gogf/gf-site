---
title: "ORM模型生成"
url: "https://goframe.org/docs/core/gdb-model-generating"
markdown_url: "https://goframe.org/docs/core/gdb-model-generating.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍GoFrame框架基于gf gen dao工具链命令的ORM数据表模型自动生成能力，涵盖自动生成的dao数据访问对象、do数据转化模型、entity数据实体以及通过-genTable选项生成的表字段元数据定义，并关联详细CLI工具文档与表字段元数据手动注册指南。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "模型生成", "数据表", "gf工具链", "gf gen dao", "gen dao", "DAO", "DO", "Entity", "genTable", "表字段元数据", "代码生成", "数据库"]
---

# ORM模型生成

## 模型自动生成

`GoFrame` 框架提供了非常便捷的数据表模型代码自动生成能力，通过 `CLI` 工具链的 **`gf gen dao`** 命令统一实现（`GoFrame v2` 工具链已统一由 `gf gen dao` 完成生成，不再提供早期的 `gf gen model` 子命令）。

执行 `gf gen dao` 后，工具会根据数据库表结构自动生成以下规范化代码文件：

- **`dao`**（数据访问对象）：封装针对每张表的模型操作与列名常量。
- **`do`**（数据转化模型）：用于向 ORM 传递字段全为 `any`（`interface{}`）的查询/写入条件，精准区分零值与未赋值字段。
- **`entity`**（数据实体模型）：与数据库表结构一一对应的强类型 Go 结构体，用于接收查询结果与数据流转。
- **`table`**（表字段元数据定义，可选）：通过 `-gt` / `--genTable` 参数（或在 `hack/config.yaml` 中配置 `genTable: true`）额外生成各表的 `map[string]*gdb.TableField` 结构定义，便于配合 `Core.SetTableFields` 实现离线元数据注册、跳过运行时数据库元数据查询。

### 快速使用

```bash
# 使用 hack/config.yaml 配置生成 dao / do / entity
gf gen dao

# 额外生成表字段元数据定义（用于 Core.SetTableFields 手动注册）
gf gen dao --genTable
```

### 相关文档

- 详细命令参数、配置文件规范（含 `typeMapping`、`fieldMapping`、`shardingPattern`、`genTable` 等）：[数据规范-gen dao](https://goframe.org/docs/cli/gen-dao)
- 结合 `genTable` 预注册表字段元数据：[ORM高级特性-表字段元数据注册](https://goframe.org/docs/core/gdb-senior-table-fields)
- `gf` CLI 工具安装与总览：[开发工具](https://goframe.org/docs/cli)
