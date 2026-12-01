---
title: "ORM链式操作-数据查询"
url: "https://goframe.org/docs/core/gdb-chaining-query"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "使用GoFrame框架进行数据库操作时的ORM链式数据查询方法。通过链式操作，开发者可以更加方便地构建查询语句，提高查询效率和代码可读性。这些功能为开发者提供了更丰富的查询能力。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "链式操作", "数据查询", "gdb", "数据库", "查询方法", "关系映射", "开发者指南"]
---

# ORM链式操作-数据查询

## 目录导航

- [ORM查询-Where/WhereOr/WhereNot](https://goframe.org/docs/core/gdb-chaining-query-where.md)：GoFrame框架中ORM组件提供的多种条件查询方法，详细阐述了Where、WhereOr、Wheref等方法的使用方式，及它们如何进行条件组合作用。通过示例展示了如何利用这些方法进行复杂数据库查询，并探讨了使用主键查询的优势。
- [ORM查询-All/One/Array/Value/Count](https://goframe.org/docs/core/gdb-chaining-query-all-one-array-value-count.md)：使用GoFrame框架中的五个常用数据查询方法：All、One、Array、Value和Count。这些方法允许您轻松地从数据库中获取多条或单条记录，并支持条件参数的直接输入。通过示例代码，您将学习如何在GoFrame中有效地进行数据库操…
- [ORM查询-AllAndCount](https://goframe.org/docs/core/gdb-chaining-query-all-and-count.md)：该文档介绍了GoFrame框架中从v2.5.0版本开始提供的AllAndCount方法，该方法用于在分页查询场景中同时检索数据记录列表及总数量，简化查询逻辑。通过在查询时忽略Limit/Page操作，AllAndCount方法能够提供一种…
- [ORM查询-Exist](https://goframe.org/docs/core/gdb-chaining-query-exist.md)：使用GoFrame框架的Exist方法能够有效判断满足特定条件的数据是否存在而无需获取完整数据结果。配合MySQL表结构，通过SELECT 1方式提升查询效率，降低不必要的数据传输。本文包含方法定义、MySQL表结构示例及实际使用情境，帮…
- [ORM查询-Scan](https://goframe.org/docs/core/gdb-chaining-query-scan.md)：在GoFrame框架中使用Scan方法进行ORM查询的技巧，主要包括如何将查询结果转换为struct对象和struct数组。通过示例代码说明了Scan方法的用法，如单条记录转换为struct对象、多条记录转换为struct数组等，帮助用户…
- [ORM查询-ScanAndCount](https://goframe.org/docs/core/gdb-chaining-query-scan-and-count.md)：在使用GoFrame框架进行ORM查询时简化分页查询场景。通过ScanAndCount方法，可以在一次操作中完成数据查询和总数量查询，有效减少代码冗余，提高开发效率。适用于需要同时获取数据和其总数量的情况，如分页查询。
- [ORM查询-LeftJoin/RightJoin/InnerJoin](https://goframe.org/docs/core/gdb-chaining-query-join.md)：在GoFrame框架中如何使用ORM进行LeftJoin、RightJoin和InnerJoin查询，包括使用不同的关联查询方法及其应用场景。文中强调在大数据量和高并发环境中谨慎使用Join操作，推荐使用代码实现数据聚合。此外，还提供了通…
- [ORM查询-Group/Order/Having](https://goframe.org/docs/core/gdb-chaining-query-group-order-having.md)：使用GoFrame框架的ORM进行查询操作，包括分组、排序和条件过滤。通过Group方法实现数据分组，通过Order方法进行排序，以及通过Having方法对查询结果进行条件过滤，提供了详细的代码示例和方法说明，帮助用户更好地掌握数据库操作…
- [ORM查询-Union/UnionAll](https://goframe.org/docs/core/gdb-chaining-query-union.md)：使用GoFrame框架中的ORM组件进行Union和UnionAll查询操作。使用Union操作符可以删除重复数据，而UnionAll操作符则保留所有数据。通过链式操作或者方法操作可以轻松实现这两种查询方式。文章还介绍了如何在MySQL中…
- [ORM查询-子查询特性](https://goframe.org/docs/core/gdb-chaining-query-sub-query.md)：GoFrame框架中ORM组件支持的三种子查询特性：Where子查询、Having子查询及From子查询。通过示例讲解如何在Where、Having条件以及使用Model方法创建模型时利用子查询提升数据库查询效率。
- [ORM查询-常用操作示例](https://goframe.org/docs/core/gdb-chaining-query-example.md)：使用GoFrame框架进行ORM查询的常用操作示例，包括IN、LIKE、MIN/MAX/AVG/SUM等操作，同时介绍了WhereIn、WhereNotIn、WhereBetween等链式查询方法的使用，通过案例帮助理解不同的查询策略和参…
