---
title: "ORM高级特性"
url: "https://goframe.org/docs/core/gdb-senior"
markdown_url: "https://goframe.org/docs/core/gdb-senior.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM高级特性"
published: "2024-11-01"
updated: "2024-11-11"
description: "GoFrame框架的ORM高级特性，主要包括数据库管理和操作的高级功能。这些特性能帮助开发者更高效地处理数据建模、优化查询性能以及简化数据操作流程，进而提高使用GoFrame框架进行开发的效率和质量。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "高级特性", "数据库管理", "gdb", "Go开发", "数据操作", "建模", "查询优化"]
---

# ORM高级特性

## 目录导航

- [ORM高级特性-RawSQL](https://goframe.org/docs/core/gdb-senior-raw-sql.md)：在GoFrame框架中使用ORM的RawSQL特性，通过使用gdb.Raw类型，可以在生成的SQL语句中嵌入自定义的SQL片段，实现更灵活的数据库操作。详细讲解了在Insert、Update和Select操作中使用RawSQL的方法及其示…
- [ORM高级特性-SQL捕获](https://goframe.org/docs/core/gdb-senior-catch-sql.md)：GoFrame框架中ORM的高级特性，主要关注SQL捕获和转换功能。通过CatchSQL和ToSQL方法，能够在执行SQL语句前捕获或预估SQL操作，并配合上下文对象实现操作记录与调试。这些功能有助于开发者高效调试和测试数据库操作。
- [ORM高级特性-调试模式](https://goframe.org/docs/core/gdb-senior-debugging.md)：在GoFrame框架中使用ORM高级特性的调试模式。在开发阶段，通过Debug配置文件配置项或SetDebug配置方式，可以开启调试模式，使数据库SQL操作语句以DEBUG级别输出到终端或日志文件中，便于开发者进行问题排查和性能优化。
- [ORM高级特性-日志输出](https://goframe.org/docs/core/gdb-senior-logging.md)：GoFrame框架中ORM组件的日志输出功能，重点讲解了如何通过SetLogger和GetLogger方法设置日志，以及如何在配置文件中启用日志输出功能。文中示例展示了SQL语句的调试过程，包括日志级别、执行耗时、SQL语句等详细信息，帮…
- [ORM高级特性-字段映射](https://goframe.org/docs/core/gdb-senior-fields-mapping.md)：通过GoFrame框架的ORM高级特性，可实现自动化字段映射和识别。使用Map或Struct类型参数时，可自动匹配数据表字段名称，大幅减少开发者在数据字段与业务属性间人工匹配的工作量。此外，通过设计接口并在内存中缓存字段信息，提升数据操作…
- [ORM高级特性-空跑特性](https://goframe.org/docs/core/gdb-senior-dry-run.md)：GoFrame框架中的ORM空跑特性，该特性通过DryRun配置项启用，可以在不开启实际写入、更新、删除操作的情况下调试SQL语句。本文提供了详细的配置示例以及如何利用命令行参数和环境变量全局修改该特性的使用方法，帮助开发者在开发过程中验…
- [ORM高级特性-类型识别](https://goframe.org/docs/core/gdb-senior-type-recognization.md)：在使用GoFrame框架进行ORM查询时的高级特性——类型识别。通过GoFrame框架，查询结果中的字段值会自动识别并映射为对应的Go语言变量类型，例如int类型或string类型。这一功能对于将查询结果编码并通过JSON等方式直接返回给…
- [ORM高级特性-类型转换](https://goframe.org/docs/core/gdb-senior-type-converting.md)：使用GoFrame框架中的gdb模块进行ORM高级特性实现，重点是在数据库记录结果的数据类型转换功能。gdb模块灵活支持多种数据类型的转换，并通过示例展示了如何在Go代码中实现对数据库表中商品信息的获取和处理。
- [ORM高级特性-连接池状态](https://goframe.org/docs/core/gdb-senior-connection-pool.md)：使用GoFrame框架的DB.Stats方法获取ORM对象的连接池状态。通过示例代码，开发者可以了解如何配置数据库连接，并通过GoFrame获取连接池的详细状态信息。同时，介绍了连接池状态输出的具体字段及其意义。
- [ORM高级特性-内嵌结构支持](https://goframe.org/docs/core/gdb-senior-nested-struct-support.md)：GoFrame框架中ORM组件对内嵌结构的高级特性支持，包括结构体的参数传递和结果处理。通过示例讲解了如何在实践中应用这些功能，支持多层级的struct嵌套，提高开发效率。
- [ORM高级特性-自定义类型转换](https://goframe.org/docs/core/gdb-senior-custom-type-converting.md)：在GoFrame框架中使用ORM的自定义类型转换特性，通过特定接口将查询结果转换为所需类型，无论是直接类型还是struct属性。此功能增强了GoFrame框架的灵活性，提供高效解决方案，助力开发者实现更高级的数据库交互。
