---
title: "ORM链式操作-Hook特性"
url: "https://goframe.org/docs/core/gdb-chaining-hook"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-hook.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架中使用 ORM Hook 特性为指定 Model 绑定 Select/Insert/Update/Delete 钩子函数，完整列出四个钩子输入结构体字段及 IsTransaction 方法，深入解析 SelectType 查询类型判断、动态修改 Table 与 Schema 路由以及 Update/Delete 条件 WHERE 前缀自动处理机制。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "ORM链式操作", "Hook特性", "CRUD钩子", "HookHandler", "HookSelectInput", "HookInsertInput", "HookUpdateInput", "HookDeleteInput", "SelectType", "IsTransaction", "动态分表分库", "数据库拦截", "gdb"]
---

# ORM链式操作-Hook特性

`Hook` 特性允许我们为特定的 `Model` 绑定 `CRUD`（`Select`、`Insert`、`Update`、`Delete`）事件钩子函数，在 `SQL` 执行前后拦截并改写查询语句、数据、条件、目标库表或查询结果。

## 相关定义

### 钩子函数与注册方法

```go
type (
    HookFuncSelect func(ctx context.Context, in *HookSelectInput) (result Result, err error)
    HookFuncInsert func(ctx context.Context, in *HookInsertInput) (result sql.Result, err error)
    HookFuncUpdate func(ctx context.Context, in *HookUpdateInput) (result sql.Result, err error)
    HookFuncDelete func(ctx context.Context, in *HookDeleteInput) (result sql.Result, err error)
)

// HookHandler manages all supported hook functions for Model.
type HookHandler struct {
    Select HookFuncSelect
    Insert HookFuncInsert
    Update HookFuncUpdate
    Delete HookFuncDelete
}

// Hook sets the hook functions for current model.
func (m *Model) Hook(hook HookHandler) *Model
```

:::note
- 对同一个 `Model` 多次调用 `Hook` 是**覆盖**而非链式叠加，后注册的 `HookHandler` 会替换先前注册的处理器。
- 当 `Model` 未调用 `Safe()` 开启链式安全模式时，`Hook` 会在原 `Model` 对象上原地设置钩子并返回自身；若需要复用基础 `Model` 且不互相影响，请先调用 `.Safe()`。
:::

### 钩子输入结构体

四个钩子函数的输入参数分别定义如下（均内嵌了 `IsTransaction() bool` 方法，用于判断当前数据库操作是否处于事务中）：

```go
// HookSelectInput holds the parameters for select hook operation.
type HookSelectInput struct {
    internalParamHookSelect
    Model      *Model     // 当前操作的 Model 对象
    Table      string     // 目标表名，修改该字段可动态切换本次查询的表名
    Schema     string     // 目标数据库（Schema）名，修改该字段可动态切换本次查询的库名
    Sql        string     // 即将提交执行的 SQL 语句
    Args       []any      // SQL 对应的占位参数
    SelectType SelectType // 当前 SELECT 操作的类型
}

// HookInsertInput holds the parameters for insert hook operation.
type HookInsertInput struct {
    internalParamHookInsert
    Model  *Model         // 当前操作的 Model 对象
    Table  string         // 目标表名，修改该字段可动态切换写入的表名
    Schema string         // 目标数据库（Schema）名，修改该字段可动态切换写入的库名
    Data   List           // 待写入/保存的数据记录列表
    Option DoInsertOption // 写入操作的附加选项（如 InsertOption、BatchCount、OnConflict 等）
}

// HookUpdateInput holds the parameters for update hook operation.
type HookUpdateInput struct {
    internalParamHookUpdate
    Model     *Model // 当前操作的 Model 对象
    Table     string // 目标表名，修改该字段可动态切换更新的表名
    Schema    string // 目标数据库（Schema）名，修改该字段可动态切换更新的库名
    Data      any    // 待更新数据，类型为 map[string]any 或 string，可通过类型断言处理
    Condition string // 更新条件字符串（不含开头的 " WHERE " 前缀）
    Args      []any  // SQL 对应的占位参数
}

// HookDeleteInput holds the parameters for delete hook operation.
type HookDeleteInput struct {
    internalParamHookDelete
    Model     *Model // 当前操作的 Model 对象
    Table     string // 目标表名，修改该字段可动态切换删除的表名
    Schema    string // 目标数据库（Schema）名，修改该字段可动态切换删除的库名
    Condition string // 删除条件字符串（不含开头的 " WHERE " 前缀）
    Args      []any  // SQL 对应的占位参数
}
```

四个输入结构体均提供以下两个核心方法：

| 方法签名 | 说明 |
| --- | --- |
| `in.Next(ctx context.Context)` | 继续执行后续底层数据库操作；若在钩子中直接返回错误且不调用 `in.Next(ctx)`，可中止当前操作 |
| `in.IsTransaction() bool` | 判断当前数据库操作是否正在事务中执行 |

## 关键机制说明

### 1. `SelectType` 查询类型判断

`HookSelectInput.SelectType` 用于标识当前查询操作的类型，枚举常量定义如下：

```go
type SelectType int

const (
    SelectTypeDefault SelectType = iota // 常规记录查询，如 All、One、Scan、Exist 等
    SelectTypeCount                     // 计数查询，如 Count、CountColumn 等
    SelectTypeValue                     // 单字段单值查询，如 Value、Min、Max、Avg、Sum 等
    SelectTypeArray                     // 单字段数组查询，如 Array
)
```

:::warning
`Count`、`Value`、`Array`、`Exist` 等查询操作同样会触发 `Select` 钩子。如果在 `Select` 钩子中向 `result` 的每条记录追加自定义计算列，请务必先检查 `in.SelectType == gdb.SelectTypeDefault`（同时结合业务字段是否存在判断），避免给 `Count`、`Value`、`Array` 等仅期望单列结果的查询额外增加列而引发解析异常。
:::

### 2. 动态修改 `Table` 与 `Schema` 路由

在调用 `in.Next(ctx)` 之前修改 `in.Table` 或 `in.Schema`，可以实现动态表路由或跨库路由：

- 修改 `in.Table`：对于 `Insert`/`Update`/`Delete` 直接使用新表名执行；对于 `Select`，`in.Next(ctx)` 会自动将待执行 `SQL` 中的 `FROM <table>` 替换为修改后的表名。
- 修改 `in.Schema`：`in.Next(ctx)` 会自动获取目标 `Schema` 的主/从连接（`Select` 使用从库连接，`Insert`/`Update`/`Delete` 使用主库连接）执行操作，并在返回后自动恢复原 `Schema`。

### 3. `Update`/`Delete` 条件 `WHERE` 前缀自动处理

在进入自定义 `Update` 或 `Delete` 钩子函数之前，`gdb` 会自动剥离 `in.Condition` 开头自带的 `" WHERE "` 前缀；在钩子内调用 `in.Next(ctx)` 提交底层执行时，`gdb` 又会自动将 `" WHERE "` 前缀还原。

因此，在钩子中可以直接对 `in.Condition` 进行条件拼接（例如 `in.Condition += " AND tenant_id = ?"` 并向 `in.Args` 追加参数），或者直接将 `in.Condition` 传入另一个 `Model` 的 `.Where(in.Condition, in.Args...)` 中使用，无需手动处理 `WHERE` 关键字。

## 使用示例

### 示例1：查询结果动态追加计算字段

查询 `birth_day` 字段时，同时计算出当前用户的年龄，并通过 `in.SelectType` 避免影响 `Count`/`Value`/`Array` 等查询：

```go
// 定义 Hook 处理器
var hook = gdb.HookHandler{
    Select: func(ctx context.Context, in *gdb.HookSelectInput) (result gdb.Result, err error) {
        result, err = in.Next(ctx)
        if err != nil {
            return
        }
        // 仅在常规记录查询时追加计算列，避免影响 Count/Value/Array 等查询
        if in.SelectType != gdb.SelectTypeDefault {
            return
        }
        for i, record := range result {
            if !record["birth_day"].IsEmpty() {
                age := gtime.Now().Sub(record["birth_day"].GTime()).Hours() / 24 / 365
                record["age"] = gvar.New(age)
            }
            result[i] = record
        }
        return
    },
}

// 开启 Safe() 后注册钩子函数，返回一个链式安全的 Model，可安全复用
model := g.Model("user").Ctx(ctx).Safe().Hook(hook)

// 每次通过该 model 执行查询操作时，Select 钩子都会生效
all, err := model.Where("status", "online").OrderAsc("id").All()
```

### 示例2：写入前校验与动态路由表/库

```go
var hook = gdb.HookHandler{
    Insert: func(ctx context.Context, in *gdb.HookInsertInput) (result sql.Result, err error) {
        // 判断是否在事务中执行
        if !in.IsTransaction() {
            g.Log().Debug(ctx, "inserting outside transaction")
        }
        // 动态路由目标库与表（例如按业务维度切换）
        in.Schema = "archive_db"
        in.Table = "user_log_2026"
        return in.Next(ctx)
    },
    Update: func(ctx context.Context, in *gdb.HookUpdateInput) (result sql.Result, err error) {
        // in.Condition 已自动剥离 " WHERE " 前缀，可直接追加租户隔离条件
        in.Condition = fmt.Sprintf("(%s) AND `tenant_id`=?", in.Condition)
        in.Args = append(in.Args, ctx.Value("tenant_id"))
        return in.Next(ctx)
    },
}

_, err := g.Model("user_log").Ctx(ctx).Hook(hook).Insert(g.Map{
    "uid":    10001,
    "action": "login",
})
```
