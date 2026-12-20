---
title: "ORM查询-分区查询"
url: "https://goframe.org/docs/core/gdb-chaining-query-partition"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-partition.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2026-12-18"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM模块中Model.Partition分区查询特性的使用方法、单分区与多分区SQL生成规则、与表别名As/Join/Count/Group/Clone组合时的子句插入机制、驱动方言FormatPartitionClause差异以及Partition仅限SELECT查询的重要安全约束。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "分区查询", "Partition", "分区表", "分区裁剪", "FormatPartitionClause", "MySQL分区", "链式操作", "数据查询", "checkPartitionForWrite", "CodeNotSupported", "SQL安全"]
---

# ORM查询-分区查询

## 基本介绍

当单表数据量达到千万甚至亿级时，数据库通常采用**分区表（Partitioned Table）**按时间范围（`RANGE`）、哈希（`HASH`）或列表（`LIST`）将数据分散存储到多个物理分区中。在查询时显式指定目标分区名称，可以直接触发数据库的分区裁剪（Partition Pruning），跳过无关分区扫描，大幅降低 I/O 开销。

`GoFrame` 的 `gdb` 模块通过 `Model.Partition()` 方法支持在链式查询中指定一个或多个分区名称。

### 方法定义

```go
// Partition sets Partition name.
// Example:
// dao.User.Ctx(ctx).Partition("p1", "p2", "p3").All()
func (m *Model) Partition(partitions ...string) *Model
```

**参数说明：**

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `partitions` | `...string` | 一个或多个裸分区名称（例如 `"p0"`、`"p2024"`）。请直接传入裸标识符名称，**不要**手动包裹反引号（如 ``"`p0`"``），驱动会自动进行安全引用和转义。若不传参数，表示不指定分区。 |

:::tip
`Partition()` 支持对 `Model` 的链式调用；若同一模型需要多次重复调用且互不干扰，请结合 `Safe()` 或 `Clone()` 使用。
:::

## 基础使用示例

### 分区表结构示例

以 `MySQL` 按年份划分的 `RANGE` 分区表为例：

```sql
CREATE TABLE `sales` (
    `id`         int(11) NOT NULL,
    `sales_date` date DEFAULT NULL,
    `amount`     decimal(10,2) DEFAULT NULL,
    `region`     varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
PARTITION BY RANGE (YEAR(`sales_date`)) (
    PARTITION p2022 VALUES LESS THAN (2023),
    PARTITION p2023 VALUES LESS THAN (2024),
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);
```

### 单分区与多分区查询

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()

    // 单分区查询
    // SELECT * FROM `sales` PARTITION (`p2024`)
    res1, err := g.Model("sales").Ctx(ctx).Partition("p2024").All()
    if err != nil {
        panic(err)
    }
    fmt.Println("p2024 count:", len(res1))

    // 多分区查询并结合条件与排序
    // SELECT * FROM `sales` PARTITION (`p2023`,`p2024`) WHERE `region`='North' ORDER BY `id` ASC
    res2, err := g.Model("sales").Ctx(ctx).
        Partition("p2023", "p2024").
        Where("region", "North").
        OrderAsc("id").
        All()
    if err != nil {
        panic(err)
    }
    fmt.Println("p2023+p2024 count:", len(res2))
}
```

## 复杂查询中的子句插入规则

`gdb` 在构建 `SELECT` 语句时，内部通过 `Model.getPartitionedTableExpression()` 将驱动生成的分区子句精准插入到**第一个表名之后**，位于表别名（`AS`）、`JOIN` 子句或逗号分隔的后续表名之前，从而保证各种组合查询的 SQL 语法合法有效。

下表展示了 `MySQL` 驱动下不同链式组合生成的 SQL 示例：

| 组合场景 | 链式调用示例 | 生成的 SQL（MySQL） |
| --- | --- | --- |
| 单分区查询 | `g.Model("user").Partition("p0").All()` | ``SELECT * FROM `user` PARTITION (`p0`)`` |
| 多分区查询 | `g.Model("user").Partition("p0", "p1").All()` | ``SELECT * FROM `user` PARTITION (`p0`,`p1`)`` |
| 搭配表别名 `As` | `g.Model("user").Partition("p0").As("u").All()` | ``SELECT * FROM `user` PARTITION (`p0`) AS u`` |
| 搭配 `LeftJoin` 等联表 | `g.Model("user").Partition("p0").As("u").LeftJoin("user_detail", "d", "d.uid=u.id").All()` | ``SELECT * FROM `user` PARTITION (`p0`) AS u LEFT JOIN `user_detail` AS `d` ON (d.uid=u.id)`` |
| 搭配逗号多表 | `g.Model("user,user_detail").Partition("p0").All()` | ``SELECT * FROM `user` PARTITION (`p0`),`user_detail` `` |
| 搭配 `Count` | `g.Model("user").Partition("p0").Count()` | ``SELECT COUNT(1) FROM `user` PARTITION (`p0`)`` |
| 搭配 `Group` + `Count` | `g.Model("user").Partition("p0").Group("status").Count()` | ``SELECT COUNT(1) FROM (SELECT COUNT(1) FROM `user` PARTITION (`p0`) GROUP BY `status`) count_alias`` |

### 联表查询与 `Clone` / `Safe` 示例

```go
// 1. 搭配 As 与 LeftJoin（分区子句自动位于主表名之后、AS 别名之前）
// SELECT u.*, d.profile FROM `user` PARTITION (`p0`,`p1`) AS u LEFT JOIN `user_detail` AS `d` ON (d.uid=u.id)
res, err := g.Model("user").Ctx(ctx).
    Partition("p0", "p1").
    As("u").
    LeftJoin("user_detail", "d", "d.uid=u.id").
    Fields("u.*, d.profile").
    All()

// 2. Clone / Safe 深拷贝语义：克隆后修改分区不会影响原模型
baseModel := g.Model("user").Ctx(ctx).Safe().Partition("p0")
p1Model := baseModel.Clone().Partition("p1")

// SELECT * FROM `user` PARTITION (`p0`)
resP0, err := baseModel.All()
// SELECT * FROM `user` PARTITION (`p1`)
resP1, err := p1Model.All()
```

:::note
在执行 `SELECT` 钩子（`HookSelectInput`）时，`HookSelectInput.Table` 字段仍保留不含 `PARTITION` 子句的原始逻辑表表达式（`PARTITION` 子句位于 `HookSelectInput.Sql` 中），确保钩子内部基于表名执行元数据查询（如 `TableFields`）时不受分区语法干扰。
:::

## 驱动方言差异（`FormatPartitionClause`）

不同数据库引擎对分区选择语法的支持存在显著差异，因此 `gdb.DB` 接口抽象了方言方法 `FormatPartitionClause`：

```go
// FormatPartitionClause returns the SQL clause that restricts a statement to the
// table partitions named by Model.Partition(), like "PARTITION (p0,p1)" on MySQL,
// or an empty string if the dialect has no such clause.
FormatPartitionClause(partitions []string) string
```

各驱动行为对照如下：

| 驱动类型 | `FormatPartitionClause` 行为 | 说明 |
| --- | --- | --- |
| `mysql`、`mariadb`、`tidb`、`oceanbase`（MySQL 协议族） | 返回 ``PARTITION (`p0`,`p1`)`` | `mariadb`、`tidb`、`oceanbase` 均内嵌 `*mysql.Driver`，自动继承该实现。每个分区名会先去除首尾空白（`Trim`），并将内部反引号双写转义（`` ` `` 转为 `` `` ``）后再用反引号包裹，防止通过分区名闭合括号或注入任意 SQL。 |
| 其他驱动（`pgsql`、`gaussdb`、`dm`、`mssql`、`oracle`、`sqlite`、`sqlitecgo`、`clickhouse` 等） | 沿用 `Core` 默认实现，返回空字符串 `""` | 分区名在 SQL 构建时被安全忽略，不输出 `PARTITION (...)` 子句。例如在 `PostgreSQL` 中，`FROM t PARTITION (p0)` 会被误解析为表别名 `PARTITION` 及其列别名 `p0` 从而静默读取全部分区；默认返回空串可避免此类语法误解析风险。 |

:::tip
在 `MySQL` 协议族驱动中，若误传入空字符串分区名（例如 `Partition("")` 或 `Partition("p0", "")`），`FormatPartitionClause` 会保留空的反引号标识符（输出 ``PARTITION (``)`` 或 ``PARTITION (`p0`,``)``）交由数据库服务端报错拒绝，而不会静默丢弃空名称——避免本意只查单个分区却意外退化为全表全分区扫描。
:::

## 重要安全约束：仅限 `SELECT` 查询

:::danger 易踩坑点：禁止在写操作上使用 `Model.Partition()`
在 `GoFrame` 源码中，`Model.Partition()` **仅对 `SELECT` 类查询语句生效**，**不支持**在 `INSERT`、`UPDATE`、`DELETE` 等 DML 写语句中输出 `PARTITION (...)` 子句。

为了防止开发者误以为写操作同样受限于指定分区、进而导致不带分区子句的写语句静默修改或删除**全表所有分区**的数据，在支持分区子句的驱动（如 `MySQL` 系列驱动）上，只要模型携带了 `Partition(...)` 参数，执行任意写入/更新/删除方法都会被内部安全检查 `checkPartitionForWrite` 主动拦截并拒绝执行，直接返回错误码 `gcode.CodeNotSupported`！
:::

### 被安全拦截的写操作列表

在支持分区子句的驱动上，对已调用 `Partition("p0")` 的 `Model` 执行以下任意方法，均会返回 `gcode.CodeNotSupported` 错误（不会向数据库发送任何 SQL）：

| 操作分类 | 被拒绝的方法 | 报错提示中的操作名 |
| --- | --- | --- |
| 插入类 | `Insert()` / `InsertAndGetId()` | `INSERT` |
| 忽略冲突插入 | `InsertIgnore()` | `INSERT IGNORE` |
| 替换写入 | `Replace()` | `REPLACE` |
| 保存（Upsert） | `Save()` | `SAVE` |
| 更新 | `Update()` / `UpdateAndGetAffected()` / `Increment()` / `Decrement()` | `UPDATE` |
| 删除 | `Delete()` | `DELETE` |

错误示例与校验代码：

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/errors/gcode"
    "github.com/gogf/gf/v2/errors/gerror"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()

    // 错误用法：在 MySQL 上携带 Partition() 执行 Delete/Update/Insert 等写操作会被主动拒绝
    _, err := g.Model("sales").Ctx(ctx).Partition("p2024").Where("id", 1).Delete()
    if err != nil {
        fmt.Println("code:", gerror.Code(err) == gcode.CodeNotSupported) // true
        fmt.Println("err :", err)
        // 输出类似：Model.Partition() names the partitions of a SELECT statement only,
        // DELETE is emitted without the clause and would affect every partition
    }
}
```

### 正确处理分区写入与模型复用

1. **写入/更新/删除数据**：
   - 推荐通过 `Where` 条件明确限定分区键范围（例如 `Where("sales_date >= ? AND sales_date < ?", "2024-01-01", "2025-01-01")`），由数据库优化器自动执行分区裁剪，同时保证业务过滤条件严密。
   - 若确需使用数据库原生 `DELETE FROM table PARTITION (p2024) ...` 或 `UPDATE table PARTITION (p2024) ...` 语法，请通过原生方法 `g.DB().Exec(ctx, ...)` 执行。
2. **复用带有 `Partition` 的模型对象**：
   - 如需基于同一表执行写操作，请新建一个 `Model` 实例，或显式调用无参 `Partition()` 清空分区列表后再执行写操作：
     ```go
     // 清空分区设置后再执行写入
     _, err := model.Clone().Partition().Where("id", 1).Data(g.Map{"amount": 200}).Update()
     ```
3. **不支持分区子句的驱动说明**：
   - 在 `FormatPartitionClause` 返回空字符串的驱动（如 `PostgreSQL`、`SQLite`）上，`Partition()` 对 `SELECT` 和写操作均为无操作（inert），因此不会触发 `checkPartitionForWrite` 报错。

## 相关文档

- [ORM查询-常用查询方法](https://goframe.org/docs/core/gdb-chaining-query-all-one-array-value-count)
- [ORM查询-Join查询](https://goframe.org/docs/core/gdb-chaining-query-join)
- [ORM驱动支持与特性说明](https://goframe.org/docs/core/gdb-drivers)
