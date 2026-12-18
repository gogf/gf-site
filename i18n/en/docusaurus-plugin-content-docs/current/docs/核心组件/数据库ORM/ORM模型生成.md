---
slug: '/docs/core/gdb-model-generating'
title: 'ORM - Model Generation'
sidebar_position: 6
hide_title: true
keywords: [GoFrame, GoFrame Framework, ORM, Model Generation, Database Table, gf CLI, gf gen dao, gen dao, DAO, DO, Entity, genTable, Table Field Metadata, Code Generation, Database]
description: 'Overview of automatic ORM database model generation in GoFrame via the gf gen dao CLI command, covering generated dao, do, entity, and optional table field metadata files (--genTable), with links to full CLI documentation and manual table metadata registration.'
---

## Automatic Model Generation

`GoFrame` provides streamlined automatic code generation for database tables through the unified **`gf gen dao`** CLI command (the legacy `gf gen model` subcommand was removed in `GoFrame v2` and consolidated into `gf gen dao`).

Running `gf gen dao` introspects your database schema and automatically generates structured Go source files:

- **`dao`** (Data Access Object): Encapsulates table-level model access and column name constants.
- **`do`** (Data Transformation Object): Uses `any` fields for ORM query/write inputs so zero values and omitted fields are cleanly distinguished.
- **`entity`** (Entity Model): Strongly typed Go structs mirroring table columns for scanning query results and passing domain records.
- **`table`** (Table Field Metadata, optional): Enabled with `-gt` / `--genTable` (or `genTable: true` in `hack/config.yaml`) to generate `map[string]*gdb.TableField` definitions for pre-registration with `Core.SetTableFields`, avoiding runtime catalog queries.

### Quick Usage

```bash
# Generate dao / do / entity using hack/config.yaml
gf gen dao

# Also generate table field metadata definitions (for Core.SetTableFields registration)
gf gen dao --genTable
```

### Related Documentation

- Complete CLI flags and configuration options (`typeMapping`, `fieldMapping`, `shardingPattern`, `genTable`, etc.): [Dao/Do/Entity Generating](../../开发工具/代码生成-gen/数据规范-gen%20dao.md)
- Registering generated table metadata via `SetTableFields`: [ORM Senior - Table Fields Registration](./ORM高级特性/ORM高级特性-表字段元数据注册.md)
- Installing and using the `gf` CLI toolchain: [CLI Tool](../../开发工具/开发工具.md)
