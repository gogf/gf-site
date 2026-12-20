---
title: "Custom Rule - Registration"
url: "https://goframe.org/en/docs/core/gvalid-custom-rules-register"
markdown_url: "https://goframe.org/en/docs/core/gvalid-custom-rules-register.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation / 数据校验-自定义规则"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to custom validation rule registration and management in GoFrame gvalid. Covers the RuleFunc signature and full RuleFuncInput struct (Rule, Message, Field, ValueType, Value, Data), global registration APIs (RegisterRule, RegisterRuleByMap, GetRegisteredRuleMap, DeleteRule), local validator methods (RuleFunc, RuleFuncMap), empty-value triggering differences between global and local rules, and runnable Go examples."
keywords: ["GoFrame", "GoFrame framework", "custom rules", "data validation", "gvalid", "rule registration", "global validation rules", "local validation rules", "RuleFunc", "RuleFuncInput", "RegisterRule", "RegisterRuleByMap", "GetRegisteredRuleMap", "DeleteRule", "RuleFuncMap", "i18n"]
---

# Custom Rule - Registration

## Relevant Data Structures

The custom rule function type and its input parameter struct are defined as follows (in `util/gvalid/gvalid_register.go`):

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

Parameter descriptions:

1. The context parameter `ctx` is required.
2. `RuleFuncInput` field reference:

| Field | Type | Description |
| --- | --- | --- |
| `Rule` | `string` | The current validation rule string including parameters, e.g., `required`, `between:1,100`, `length:6` |
| `Message` | `string` | Custom error message or configured `i18n` translation message for this rule |
| `Field` | `string` | Name of the field currently being validated (may be empty in single-value validation) |
| `ValueType` | `reflect.Type` | Reflection type of the value being validated; may be `nil` |
| `Value` | `*gvar.Var` | Value being validated, wrapped in `*gvar.Var` for convenient type conversion |
| `Data` | `*gvar.Var` | Full dataset (such as a `map` or `struct`) passed to the `Validator`, useful for cross-field validation; may be `nil` |

:::tip
Custom validation rules natively support `i18n`. Simply configure the translation entry under `gf.gvalid.rule.<custom_rule_name>`, and the translated text will automatically be fetched from the `i18n` manager and passed into your custom rule function via `in.Message`.
:::

## Global Validation Rule Registration and Management

Custom rules can be registered in two scopes: **global rule registration** and **local rule registration**.

Global rules take effect across the entire process; once registered, any validator created via `gvalid.New()` or `g.Validator()` can use them.

Global rule management functions (in `util/gvalid/gvalid_register.go`):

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

Function summary:

| Function | Description |
| --- | --- |
| `RegisterRule` | Registers a single global custom validation rule; overwrites any existing function registered under the same rule name |
| `RegisterRuleByMap` | Batch-registers multiple global custom validation rules from a `map[string]RuleFunc` |
| `GetRegisteredRuleMap` | Returns a shallow copy of all globally registered custom rules and functions (or `nil` if none are registered) |
| `DeleteRule` | Removes one or more globally registered custom validation rules from the global registry |

Implement your validation logic following the `RuleFunc` signature and register it with `RegisterRule` or `RegisterRuleByMap`. Returning `nil` indicates that validation passed; returning a non-nil `error` indicates validation failure.

:::warning Concurrency Safety and Empty-Value Triggering Differences
1. **Concurrency safety**: Global rule registration and deletion functions (`RegisterRule`, `RegisterRuleByMap`, `DeleteRule`) are **NOT concurrency-safe**. Register your global rules during application startup (for example, in `init()` or a `boot` package) rather than mutating them concurrently at runtime.
2. **Empty-value behavior (Global vs. Local rules)**: During `struct` / `map` validation, `gvalid` checks `checkRuleRequired` to decide whether errors on `nil` or empty-string `""` values should be kept:
   - **Globally registered custom rules** are treated as `required`-class rules by default—**errors returned by a global custom rule take effect even when the field value is `nil` or `""`**;
   - **Locally registered custom rules** (`Validator.RuleFunc` / `Validator.RuleFuncMap`) are **NOT** treated as `required`-class rules—**if a field is `nil` or `""` and has no `required*` rule, errors from a local custom rule are skipped**. If you want a local custom rule to trigger on empty values, pair it with `required` (e.g., `v:"required|order-exist"`).
:::

### Example 1: Order ID Existence Validation

In an e-commerce service, you can register a global `order-exist` rule to verify that a submitted order ID exists in the database:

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

### Example 2: User Name Uniqueness Validation

During user registration or profile updates, you can register a global `unique-name` rule that reads the full struct via `in.Data` to check whether another user already uses the submitted name:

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
	Name string `v:"required|unique-name#Please enter the user name|User name is already taken"`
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

## Local Validation Rule Registration

Local rules apply only to the current `Validator` instance (and validators chained/cloned from it) without modifying the global rule registry.

Registration methods:

```go
// RuleFunc registers one custom rule function to current Validator.
func (v *Validator) RuleFunc(rule string, f RuleFunc) *Validator

// RuleFuncMap registers multiple custom rule functions to current Validator.
func (v *Validator) RuleFuncMap(m map[string]RuleFunc) *Validator
```

Summary:

- `RuleFunc` registers a single custom validation rule on the current `Validator`.
- `RuleFuncMap` registers multiple custom validation rules on the current `Validator`.
- If a local rule and a global rule share the same name, the local rule on the current `Validator` takes precedence.

Usage example:

Below is the order-existence example rewritten with local rule registration (note that `Request.OrderId` declares the `v:"required|order-exist"` tag—or you may alternatively pass rules via `.Rules(...)`):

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
