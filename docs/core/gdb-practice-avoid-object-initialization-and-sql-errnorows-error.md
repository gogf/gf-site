---
title: "查询时避免返回对象初始化及sql.ErrNoRows判断"
url: "https://goframe.org/docs/core/gdb-practice-avoid-object-initialization-and-sql-errnorows-error"
markdown_url: "https://goframe.org/docs/core/gdb-practice-avoid-object-initialization-and-sql-errnorows-error.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM最佳实践"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍在使用GoFrame框架ORM执行SQL查询时的最佳实践：避免提前初始化返回的结构体对象，直接传递空指针地址(&out)给Scan方法，并通过out == nil统一判断空结果，从而避免sql.ErrNoRows判断带来的错误处理复杂度与不必要的内存分配。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "SQL查询", "对象初始化", "Scan", "sql.ErrNoRows", "errors.Is", "错误处理", "空指针判断", "ORM结果处理", "内存分配", "代码复杂度", "最佳实践"]
---

# 查询时避免返回对象初始化及sql.ErrNoRows判断

## 查询时避免返回对象初始化及 `sql.ErrNoRows` 判断

执行 `SQL` 查询并将结果 `Scan` 到结构体时，请避免提前将返回结果对象初始化，以避免未查到数据时返回带零值默认字段的对象，同时避免不必要的对象内存分配。通过直接向 `Scan` 传入空指针的地址（`**Struct`）并结合 `out == nil` 判空，可以省去 `sql.ErrNoRows` 判断，降低代码对 `error` 处理的复杂度，并统一项目中对空查询结果的处理逻辑。

一个反面例子：

```go
func (s *Service) GetOne(ctx context.Context, id uint64) (out *entity.ResourceTask, err error) {
    out = new(entity.ResourceTask)
    err = dao.ResourceTask.Ctx(ctx).WherePri(id).Scan(out)
    if err != nil {
        if errors.Is(err, sql.ErrNoRows) {
            err = gerror.Newf(`record not found for "%d"`, id)
        }
        return
    }
    return
}
```

在该例子中，由于提前执行了 `out = new(entity.ResourceTask)`，无论 `SQL` 是否查询到数据，`out` 均已指向一个带零值的已初始化对象，且必须额外通过 `errors.Is(err, sql.ErrNoRows)` 判断空结果（注意：若确需判断 `sql.ErrNoRows`，也应优先使用 `errors.Is` 而非 `==`），增加了 `error` 处理的复杂度。

建议改进如下：

```go
func (s *Service) GetOne(ctx context.Context, id uint64) (out *entity.ResourceTask, err error) {
    err = dao.ResourceTask.Ctx(ctx).WherePri(id).Scan(&out)
    if err != nil {
        return
    }
    if out == nil {
        err = gerror.Newf(`record not found for "%d"`, id)
    }
    return
}
```

:::warning
注意代码中向 `Scan` 传递的是 `&out`（`**entity.ResourceTask` 类型），而非 `out`。当未查询到记录时，`Scan(&out)` 返回 `nil` 错误且保持 `out == nil`；当查询到记录时，`ORM` 会自动分配并填充 `out`。
:::

更多结果判空规则请参考：[ORM结果处理-为空判断](https://goframe.org/docs/core/gdb-result-empty-check)
