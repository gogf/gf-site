---
title: "ORM高级特性-类型转换"
url: "https://goframe.org/docs/core/gdb-senior-type-converting"
markdown_url: "https://goframe.org/docs/core/gdb-senior-type-converting.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架 gdb 模块的数据记录结果类型转换特性。gdb.Value 是 *gvar.Var 的类型别名，支持将数据库查询记录灵活转换为整型、浮点型、字符串、时间对象等数十种常用类型，并通过完整的商品表建表 SQL 与 GoFrame v2 链式查询代码演示安全判空与字段类型转换。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "类型转换", "Value", "Record", "Result", "gvar.Var", "WherePri", "One", "IsEmpty", "Float64", "Float32", "Int", "String", "数据类型转换"]
---

# ORM高级特性-类型转换

## 基本介绍

`gdb` 的查询结果由以下基础类型组成（定义位于 `database/gdb/gdb.go`）：

- `gdb.Value`：`*gvar.Var` 的类型别名，表示单列字段值；
- `gdb.Record`：`map[string]Value`，表示单条数据记录；
- `gdb.Result`：`[]Record`，表示多条数据记录集合。

由于 `Value` 本质上是 `*gvar.Var` 类型，因此可以直接调用 `gvar.Var` 提供的数十种类型转换方法（如 `Int()`、`Int64()`、`Uint()`、`Float32()`、`Float64()`、`String()`、`Bool()`、`GTime()`、`Bytes()`、`Struct()` 等），详细方法列表请参考 [泛型类型-gvar](https://goframe.org/docs/components/container-gvar) 章节。

:::tip
关于查询结果在底层被自动识别为何种 Go 类型（例如 `decimal` 保持 `string` 以防浮点精度丢失），请参考 [ORM高级特性-类型识别](https://goframe.org/docs/core/gdb-senior-type-recognization)；如需定制自定义业务类型的双向转换，请参考 [ORM高级特性-自定义类型转换](https://goframe.org/docs/core/gdb-senior-custom-type-converting)。
:::

## 使用示例

### 数据表结构

```sql
CREATE TABLE `goods` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(300) NOT NULL DEFAULT '' COMMENT '商品名称',
  `price` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT '商品价格',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4;
```

假设表中存在如下测试数据：

```text
id   title     price
1    IPhoneX   5999.99
```

### 示例代码

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var ctx = gctx.New()

	r, err := g.Model("goods").Ctx(ctx).WherePri(1).One()
	if err != nil {
		g.Log().Error(ctx, err)
		return
	}
	if !r.IsEmpty() {
		fmt.Printf("goods    id: %d\n", r["id"].Int())
		fmt.Printf("goods title: %s\n", r["title"].String())
		fmt.Printf("goods price: %.2f\n", r["price"].Float64())
	}
}
```

执行后，输出结果为：

```text
goods    id: 1
goods title: IPhoneX
goods price: 5999.99
```

:::note
1. 当记录不存在时，`One()` 会返回 `(nil, nil)`，因此在访问 `r["id"]` 等字段前务必使用 `!r.IsEmpty()` 进行判空处理。
2. 数据库中的 `decimal` 列在 `gdb` 内部默认识别为 `string` 以保留精确数值；上述示例中通过 `r["price"].Float64()` 按需转换为浮点数展示，在涉及金额精确计算场景中可直接通过 `r["price"].String()` 交给高精度十进制库处理。
:::
