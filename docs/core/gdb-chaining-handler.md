---
title: "ORM链式操作-Handler特性"
url: "https://goframe.org/docs/core/gdb-chaining-handler"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-handler.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架中使用 ORM 链式操作的 Handler 特性来复用常见查询与分页逻辑，提供 ModelHandler 函数定义、多条件组合查询与通用分页封装示例，并重点说明复用模型变量时必须启用 Safe() 链式安全模式以避免条件原地污染的注意事项。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "ORM链式操作", "Handler特性", "ModelHandler", "Safe链式安全", "条件复用", "查询示例", "分页示例", "代码复用", "数据库操作", "Go语言", "gdb", "DAO", "查询封装"]
---

# ORM链式操作-Handler特性

`Handler` 特性允许我们将常见的链式操作逻辑（如通用过滤条件、多租户隔离、分页参数解析等）封装为可复用的处理函数，并在需要时灵活组合到 `Model` 链式调用中，从而减少重复代码并提升可维护性。

## 相关定义

```go
// ModelHandler is a function that handles given Model and returns a new Model that is custom modified.
type ModelHandler func(m *Model) *Model

// Handler calls each of `handlers` on current Model and returns a new Model.
// ModelHandler is a function that handles given Model and returns a new Model that is custom modified.
func (m *Model) Handler(handlers ...ModelHandler) *Model
```

:::warning
`g.Model("table")` 默认是非链式安全的（`safe = false`），链式方法会原地修改当前 `*gdb.Model` 对象。如果需要反复复用同一个 `Model` 变量多次调用 `Handler(...)`，**必须**在创建时调用 `.Safe()` 开启链式安全模式（每次链式调用都会克隆新的 `Model`），或者每次通过 `dao.Xxx.Ctx(ctx)` 获取全新的 `Model` 实例，否则前一次 `Handler` 附加的条件会残留在原变量中污染后续查询。
:::

## 示例1：条件组合查询

```go
func AmountGreaterThan1000(m *gdb.Model) *gdb.Model {
    return m.WhereGT("amount", 1000)
}

func PaidWithCreditCard(m *gdb.Model) *gdb.Model {
    return m.Where("pay_mode_sign", "credit_card")
}

func PaidWithCod(m *gdb.Model) *gdb.Model {
    return m.Where("pay_mode_sign", "cod")
}

func OrderStatus(statuses []string) gdb.ModelHandler {
    return func(m *gdb.Model) *gdb.Model {
        return m.Where("status", statuses)
    }
}

// 复用同一个 Model 变量多次调用 Handler 时，需要开启 Safe() 避免条件污染
var m = g.Model("product_order").Ctx(ctx).Safe()

// SELECT * FROM `product_order` WHERE `amount`>1000 AND `pay_mode_sign`='credit_card'
// 查找所有金额大于 1000 的信用卡订单
err = m.Handler(AmountGreaterThan1000, PaidWithCreditCard).Scan(&orders)

// SELECT * FROM `product_order` WHERE `amount`>1000 AND `pay_mode_sign`='cod'
// 查找所有金额大于 1000 的 COD 订单
err = m.Handler(AmountGreaterThan1000, PaidWithCod).Scan(&orders)

// SELECT * FROM `product_order` WHERE `amount`>1000 AND `status` IN('paid','shipped')
// 查找所有金额大于 1000 的已付款或已发货订单
err = m.Handler(AmountGreaterThan1000, OrderStatus([]string{"paid", "shipped"})).Scan(&orders)
```

:::tip
如果不复用 `m`，也可以通过代码生成的 `DAO` 对象每次获取独立的 `Model` 实例，例如：
```go
err = dao.ProductOrder.Ctx(ctx).Handler(AmountGreaterThan1000, PaidWithCreditCard).Scan(&orders)
err = dao.ProductOrder.Ctx(ctx).Handler(AmountGreaterThan1000, PaidWithCod).Scan(&orders)
```
:::

## 示例2：通用分页封装

```go
func Paginate(r *ghttp.Request) gdb.ModelHandler {
    return func(m *gdb.Model) *gdb.Model {
        type Pagination struct {
            Page int
            Size int
        }
        var pagination Pagination
        _ = r.Parse(&pagination)
        if pagination.Page <= 0 {
            pagination.Page = 1
        }
        switch {
        case pagination.Size > 100:
            pagination.Size = 100
        case pagination.Size <= 0:
            pagination.Size = 10
        }
        return m.Page(pagination.Page, pagination.Size)
    }
}

err = g.Model("user").Ctx(ctx).Handler(Paginate(r)).Scan(&users)
err = g.Model("article").Ctx(ctx).Handler(Paginate(r)).Scan(&articles)
```
