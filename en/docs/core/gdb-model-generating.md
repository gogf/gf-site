---
title: "ORM - Model Generation"
url: "https://goframe.org/en/docs/core/gdb-model-generating"
markdown_url: "https://goframe.org/en/docs/core/gdb-model-generating.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of automatic ORM database model generation in GoFrame via the gf gen dao CLI command, covering generated dao, do, entity, and optional table field metadata files (--genTable), with links to full CLI documentation and manual table metadata registration."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "Model Generation", "Database Table", "gf CLI", "gf gen dao", "gen dao", "DAO", "DO", "Entity", "genTable", "Table Field Metadata", "Code Generation", "Database"]
---

# ORM - Model Generation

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

- Complete CLI flags and configuration options (`typeMapping`, `fieldMapping`, `shardingPattern`, `genTable`, etc.): [Dao/Do/Entity Generating](https://goframe.org/en/docs/cli/gen-dao)
- Registering generated table metadata via `SetTableFields`: [ORM Senior - Table Fields Registration](https://goframe.org/en/docs/core/gdb-senior-table-fields)
- Installing and using the `gf` CLI toolchain: [CLI Tool](https://goframe.org/en/docs/cli)
