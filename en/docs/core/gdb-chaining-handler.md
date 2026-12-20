---
title: "ORM Model - Handler"
url: "https://goframe.org/en/docs/core/gdb-chaining-handler"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-handler.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on using the ORM Model Handler feature in GoFrame to reuse common query filters and pagination logic. Includes ModelHandler definitions, composable query and pagination examples, and an important warning about enabling Safe() chain mode when reusing a Model variable across multiple Handler calls."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "ORM Chaining Operation", "Handler Feature", "ModelHandler", "Safe Chain Mode", "Query Reuse", "Query Example", "Pagination Example", "Code Reuse", "Database Operations", "Go Language", "gdb", "DAO", "Query Composition"]
---

# ORM Model - Handler

The `Handler` feature allows you to encapsulate common chaining logic (such as shared query filters, multi-tenant scoping, or pagination parameter parsing) into reusable functions and compose them cleanly onto a `Model`, reducing duplicated code and improving maintainability.

## Definitions

```go
// ModelHandler is a function that handles given Model and returns a new Model that is custom modified.
type ModelHandler func(m *Model) *Model

// Handler calls each of `handlers` on current Model and returns a new Model.
// ModelHandler is a function that handles given Model and returns a new Model that is custom modified.
func (m *Model) Handler(handlers ...ModelHandler) *Model
```

:::warning
By default, `g.Model("table")` is **not** chain-safe (`safe = false`), meaning chained methods mutate the `*gdb.Model` receiver in place. When reusing the same `Model` variable across multiple `Handler(...)` calls, you **must** call `.Safe()` (so each chained call clones a new `Model`) or obtain a fresh `Model` instance via `dao.Xxx.Ctx(ctx)` each time; otherwise, conditions added by earlier handlers remain on the variable and pollute subsequent queries.
:::

## Example 1: Composable Queries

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

// Enable Safe() when reusing the same Model variable across multiple Handler calls to avoid condition pollution
var m = g.Model("product_order").Ctx(ctx).Safe()

// SELECT * FROM `product_order` WHERE `amount`>1000 AND `pay_mode_sign`='credit_card'
// Find all credit card orders with an amount greater than 1000
err = m.Handler(AmountGreaterThan1000, PaidWithCreditCard).Scan(&orders)

// SELECT * FROM `product_order` WHERE `amount`>1000 AND `pay_mode_sign`='cod'
// Find all COD orders with an amount greater than 1000
err = m.Handler(AmountGreaterThan1000, PaidWithCod).Scan(&orders)

// SELECT * FROM `product_order` WHERE `amount`>1000 AND `status` IN('paid','shipped')
// Find all paid or shipped orders with an amount greater than 1000
err = m.Handler(AmountGreaterThan1000, OrderStatus([]string{"paid", "shipped"})).Scan(&orders)
```

:::tip
Alternatively, instead of reusing `m`, you can obtain an independent `Model` instance on each call via generated `DAO` objects:
```go
err = dao.ProductOrder.Ctx(ctx).Handler(AmountGreaterThan1000, PaidWithCreditCard).Scan(&orders)
err = dao.ProductOrder.Ctx(ctx).Handler(AmountGreaterThan1000, PaidWithCod).Scan(&orders)
```
:::

## Example 2: Reusable Pagination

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
