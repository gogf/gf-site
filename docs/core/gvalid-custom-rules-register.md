---
title: "自定义规则-规则注册"
url: "https://goframe.org/docs/core/gvalid-custom-rules-register"
markdown_url: "https://goframe.org/docs/core/gvalid-custom-rules-register.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验 / 数据校验-自定义规则"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面讲解 `GoFrame` 框架数据校验组件 `gvalid` 的自定义校验规则注册与管理机制，完整呈现 `RuleFunc` 函数签名与 `RuleFuncInput` 输入参数结构体全部导出字段（`Rule`、`Message`、`Field`、`ValueType`、`Value`、`Data`）。详细介绍全局自定义规则注册查询与删除函数（`RegisterRule`、`RegisterRuleByMap`、`GetRegisteredRuleMap`、`DeleteRule`）以及局部校验对象注册方法（`RuleFunc`、`RuleFuncMap`），阐明全局规则与局部规则在并发安全及空值触发机制上的关键差异，并提供完整可编译的业务校验代码示例。"
keywords: ["GoFrame", "GoFrame框架", "自定义规则", "数据校验", "gvalid", "规则注册", "全局校验规则", "局部校验规则", "RuleFunc", "RuleFuncInput", "RegisterRule", "RegisterRuleByMap", "GetRegisteredRuleMap", "DeleteRule", "RuleFuncMap", "i18n特性"]
---

# 自定义规则-规则注册

## 相关数据结构

自定义规则方法定义以及对应的输入参数数据结构如下（源码位于 `util/gvalid/gvalid_register.go`）：

```go
// RuleFunc is the custom function for data validation.
type RuleFunc func(ctx context.Context, in RuleFuncInput) error

// RuleFuncInput holds the input parameters that passed to custom rule function RuleFunc.
type RuleFuncInput struct {
	// Rule specifies the validation rule string, like "required", "between:1,100", etc.
	Rule string

	// Message specifies the custom error message or configured i18n message for this rule.
	Message string

	// Field specifies the field for this rule to validate.
	Field string

	// ValueType specifies the type of the value, which might be nil.
	ValueType reflect.Type

	// Value specifies the value for this rule to validate.
	Value *gvar.Var

	// Data specifies the `data` which is passed to the Validator. It might be a type of map/struct or a nil value.
	// You can ignore the parameter `Data` if you do not really need it in your custom validation rule.
	Data *gvar.Var
}
```

参数说明：

1. 上下文参数 `ctx` 是必须的。
2. `RuleFuncInput` 数据结构字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `Rule` | `string` | 当前的校验规则字符串，包含规则参数，例如 `required`、`between:1,100`、`length:6` 等 |
| `Message` | `string` | 当前规则对应的自定义错误提示信息或 `i18n` 配置转译信息 |
| `Field` | `string` | 当前被校验的字段名称（单值校验未指定字段名时可能为空字符串） |
| `ValueType` | `reflect.Type` | 当前被校验值的反射类型，可能为 `nil` |
| `Value` | `*gvar.Var` | 当前被校验的数据值，采用 `*gvar.Var` 泛型封装，便于按需转换与读取任意类型 |
| `Data` | `*gvar.Var` | 传递给 `Validator` 的完整数据（如 `map` 或 `struct`），常用于多字段联合校验；运行时传入，值可能为 `nil` |

:::tip
自定义错误默认情况下已支持 `i18n` 特性，您只需要按照 `gf.gvalid.rule.自定义规则名称` 配置 `i18n` 转译信息即可，该信息在执行自定义规则时会自动从 `i18n` 管理器获取，并通过 `in.Message` 参数传入您注册的自定义校验方法中。
:::

## 全局校验规则注册与管理

自定义规则分为两种：**全局规则注册** 和 **局部规则注册**。

全局规则是全局生效的规则，注册之后无论是使用 `gvalid.New()` 还是 `g.Validator()` 执行数据校验都可以直接使用该自定义规则。

相关管理方法（源码位于 `util/gvalid/gvalid_register.go`）：

```go
// RegisterRule registers custom validation rule and function for package.
func RegisterRule(rule string, f RuleFunc)

// RegisterRuleByMap registers custom validation rules using map for package.
func RegisterRuleByMap(m map[string]RuleFunc)

// GetRegisteredRuleMap returns all the custom registered rules and associated functions.
func GetRegisteredRuleMap() map[string]RuleFunc

// DeleteRule deletes custom defined validation one or more rules and associated functions from global package.
func DeleteRule(rules ...string)
```

方法说明：

| 方法 | 说明 |
| --- | --- |
| `RegisterRule` | 注册单个全局自定义校验规则；若同名规则已存在则会覆盖原函数 |
| `RegisterRuleByMap` | 通过 `map[string]RuleFunc` 批量注册多个全局自定义校验规则 |
| `GetRegisteredRuleMap` | 返回当前已注册的所有全局自定义规则及其函数映射的浅拷贝（无已注册规则时返回 `nil`） |
| `DeleteRule` | 从全局规则表中移除一个或多个已注册的自定义校验规则 |

您需要按照 `RuleFunc` 类型的方法定义实现校验逻辑，随后使用 `RegisterRule` 或 `RegisterRuleByMap` 注册到 `gvalid` 模块中全局管理。方法返回 `nil` 表示校验通过，否则应当返回一个非空的 `error` 值。

:::warning 并发安全与空值触发机制注意事项
1. **并发安全**：全局规则的注册与删除方法（`RegisterRule`、`RegisterRuleByMap`、`DeleteRule`）**不支持并发调用**，请在程序初始化阶段（例如 `init()` 或 `boot` 包中）完成注册，不要在业务请求处理期间动态并发修改。
2. **空值触发行为差异（全局规则 vs 局部规则）**：在 `struct` / `map` 校验中，`gvalid` 会通过 `checkRuleRequired` 判断字段值为 `nil` 或空字符串 `""` 时是否跳过非必填规则：
   - **全局注册的自定义规则** 默认被视为 `required` 类规则——**即使字段值为 `nil` 或空字符串，全局自定义规则返回的错误也会生效**；
   - **通过 `Validator.RuleFunc` / `Validator.RuleFuncMap` 注册的局部自定义规则** **不属于** `required` 类规则——**当字段值为 `nil` 或空字符串且该字段未配置 `required*` 规则时，局部自定义规则的校验错误会被跳过**。若希望局部规则在字段为空时也生效，请显式配合 `required` 规则使用（例如 `v:"required|order-exist"`）。
:::

### 示例 1：订单 ID 存在校验

在电商业务中，当我们对订单进行操作时，可以通过自定义规则校验给定的订单 ID 是否存在，因此可以注册一个 `order-exist` 全局规则来实现：

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gvalid"
)

type Request struct {
	OrderId     int64 `v:"required|order-exist"`
	ProductName string
	Amount      int64
	// ...
}

func init() {
	rule := "order-exist"
	gvalid.RegisterRule(rule, RuleOrderExist)
}

func RuleOrderExist(ctx context.Context, in gvalid.RuleFuncInput) error {
	// SELECT COUNT(*) FROM `order` WHERE `id` = xxx
	count, err := g.Model("order").
		Ctx(ctx).
		Cache(gdb.CacheOption{
			Duration: time.Hour,
			Name:     "",
			Force:    false,
		}).
		Where("id", in.Value.Int64()).
		Count()
	if err != nil {
		return err
	}
	if count == 0 {
		if in.Message != "" {
			return gerror.New(in.Message)
		}
		return gerror.Newf(`invalid order id "%d"`, in.Value.Int64())
	}
	return nil
}

func main() {
	var (
		ctx = gctx.New()
		req = &Request{
			OrderId:     65535,
			ProductName: "HikingShoe",
			Amount:      10000,
		}
	)
	err := g.Validator().Data(req).Run(ctx)
	fmt.Println(err)
}
```

### 示例 2：用户唯一性规则

在用户注册或资料更新时，我们往往需要校验当前用户提交的名称/账号是否已被其他用户占用，因此可以注册一个 `unique-name` 全局规则，并结合 `in.Data` 读取完整结构体信息完成联合校验：

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gvalid"
)

type User struct {
	Id   int
	Name string `v:"required|unique-name#请输入用户名称|用户名称已被占用"`
	Pass string `v:"required|length:6,18"`
}

func init() {
	rule := "unique-name"
	gvalid.RegisterRule(rule, RuleUniqueName)
}

func RuleUniqueName(ctx context.Context, in gvalid.RuleFuncInput) error {
	var user *User
	if err := in.Data.Scan(&user); err != nil {
		return gerror.Wrap(err, `Scan data to user failed`)
	}
	// SELECT COUNT(*) FROM `user` WHERE `id` != xxx AND `name` = xxx
	count, err := g.Model("user").
		Ctx(ctx).
		Cache(gdb.CacheOption{
			Duration: time.Hour,
			Name:     "",
			Force:    false,
		}).
		WhereNot("id", user.Id).
		Where("name", user.Name).
		Count()
	if err != nil {
		return err
	}
	if count > 0 {
		if in.Message != "" {
			return gerror.New(in.Message)
		}
		return gerror.Newf(`user name "%s" is already taken by others`, user.Name)
	}
	return nil
}

func main() {
	var (
		ctx  = gctx.New()
		user = &User{
			Id:   1,
			Name: "john",
			Pass: "123456",
		}
	)
	err := g.Validator().Data(user).Run(ctx)
	fmt.Println(err)
}
```

## 局部校验规则注册

局部规则仅在当前校验对象（`Validator`）实例及其克隆链中生效，校验规则注册到当前链式操作对象中，不会影响全局规则表。

注册方法：

```go
// RuleFunc registers one custom rule function to current Validator.
func (v *Validator) RuleFunc(rule string, f RuleFunc) *Validator

// RuleFuncMap registers multiple custom rule functions to current Validator.
func (v *Validator) RuleFuncMap(m map[string]RuleFunc) *Validator
```

简要说明：

- `RuleFunc` 方法用于注册单个自定义校验规则到当前校验对象。
- `RuleFuncMap` 方法用于批量注册多个自定义校验规则到当前校验对象。
- 若同时存在同名的局部规则与全局规则，当前校验对象优先使用局部规则（`v.ruleFuncMap` 优先于 `customRuleFuncMap`）。

使用示例：

我们将上面的订单存在性校验改为局部校验规则注册（注意在 `Request.OrderId` 上通过 `v` 标签声明 `required|order-exist` 规则，或通过 `.Rules(...)` 显式指定规则）：

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gvalid"
)

type Request struct {
	OrderId     int64 `v:"required|order-exist"`
	ProductName string
	Amount      int64
	// ...
}

func RuleOrderExist(ctx context.Context, in gvalid.RuleFuncInput) error {
	// SELECT COUNT(*) FROM `order` WHERE `id` = xxx
	count, err := g.Model("order").
		Ctx(ctx).
		Cache(gdb.CacheOption{
			Duration: time.Hour,
			Name:     "",
			Force:    false,
		}).
		Where("id", in.Value.Int64()).
		Count()
	if err != nil {
		return err
	}
	if count == 0 {
		if in.Message != "" {
			return gerror.New(in.Message)
		}
		return gerror.Newf(`invalid order id "%d"`, in.Value.Int64())
	}
	return nil
}

func main() {
	var (
		ctx = gctx.New()
		req = &Request{
			OrderId:     65535,
			ProductName: "HikingShoe",
			Amount:      10000,
		}
	)
	err := g.Validator().
		RuleFunc("order-exist", RuleOrderExist).
		Data(req).
		Run(ctx)
	fmt.Println(err)
}
```
