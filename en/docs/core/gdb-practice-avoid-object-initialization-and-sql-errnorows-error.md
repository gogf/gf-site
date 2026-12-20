---
title: "Avoid Object Initialization and sql.ErrNoRows Judgment in Queries"
url: "https://goframe.org/en/docs/core/gdb-practice-avoid-object-initialization-and-sql-errnorows-error"
markdown_url: "https://goframe.org/en/docs/core/gdb-practice-avoid-object-initialization-and-sql-errnorows-error.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM最佳实践"
published: "2024-11-24"
updated: "2026-12-18"
description: "Best practices for executing SQL queries in GoFrame ORM: avoid pre-initializing the returned struct object, pass the address of a nil pointer (&out) to Scan, and detect empty results uniformly via out == nil to eliminate unnecessary allocations and sql.ErrNoRows error-handling complexity."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "SQL Queries", "Object Initialization", "Scan", "sql.ErrNoRows", "errors.Is", "Error Handling", "Nil Pointer Check", "ORM Result Handling", "Memory Allocation", "Code Complexity", "Best Practices"]
---

# Avoid Object Initialization and sql.ErrNoRows Judgment in Queries

## Avoid Object Initialization and `sql.ErrNoRows` Judgment in Queries

When executing `SQL` queries and scanning results into a struct, avoid pre-initializing the returned result object. Doing so prevents returning a zero-valued struct when no record matches and avoids unnecessary memory allocation. Passing the address of a nil pointer (`**Struct`) to `Scan` and checking `out == nil` eliminates the need to check `sql.ErrNoRows`, simplifies `error` handling, and standardizes empty-result handling across the codebase.

A counterexample:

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

In this example, pre-allocating `out = new(entity.ResourceTask)` leaves `out` pointing to a zero-valued struct regardless of whether the query matched any row, and forces extra `errors.Is(err, sql.ErrNoRows)` branching (note that if you do ever check `sql.ErrNoRows`, prefer `errors.Is` over `==`), unnecessarily complicating error handling.

Recommended improvement:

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
Note the use of `&out` (`**entity.ResourceTask`) rather than `out` when calling `Scan`. When no row is found, `Scan(&out)` returns a `nil` error and leaves `out == nil`; when a row is found, the `ORM` automatically allocates and populates `out`.
:::

For more empty-result handling rules, please refer to: [ORM Result - Empty Check](https://goframe.org/en/docs/core/gdb-result-empty-check)
