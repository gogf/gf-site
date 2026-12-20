---
title: "Data Validation - Object"
url: "https://goframe.org/en/docs/core/gvalid-validator"
markdown_url: "https://goframe.org/en/docs/core/gvalid-validator.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive overview of the Validator object and its complete chaining API in GoFrame gvalid. Covers New(cached ...bool) with optional tag parse caching, Assoc, Bail, Ci, Clone, Data, Foreach, I18n, Messages, RuleFunc, RuleFuncMap, Rules, and Run, accompanied by single-value, struct, and map validation examples."
keywords: ["GoFrame", "GoFrame framework", "gvalid", "data validation", "Validator object", "Validator", "chained operations", "New", "cached", "tag cache", "Foreach", "Bail", "Ci", "I18n", "Assoc", "custom validation"]
---

# Data Validation - Object

## Validator Object

The data validation component provides the `Validator` object for unified configuration management and fluent chained validation operations.

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid](https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid)

```go
type Validator
    func New(cached ...bool) *Validator
    func (v *Validator) Assoc(assoc any) *Validator
    func (v *Validator) Bail() *Validator
    func (v *Validator) Ci() *Validator
    func (v *Validator) Clone() *Validator
    func (v *Validator) Data(data any) *Validator
    func (v *Validator) Foreach() *Validator
    func (v *Validator) I18n(i18nManager *gi18n.Manager) *Validator
    func (v *Validator) Messages(messages any) *Validator
    func (v *Validator) RuleFunc(rule string, f RuleFunc) *Validator
    func (v *Validator) RuleFuncMap(m map[string]RuleFunc) *Validator
    func (v *Validator) Rules(rules any) *Validator
    func (v *Validator) Run(ctx context.Context) Error
```

**Brief Explanation:**

1. `New(cached ...bool)`: Creates and returns a new `Validator` instance. The optional `cached` parameter enables caching of parsed validation tag values (disabled by default): pass `true` when validation rules are static (such as struct tags) to significantly improve validation performance; leave it `false` when rules are dynamically constructed at runtime to avoid unbounded cache growth.
2. `Assoc`: Attaches associated raw data for union validation; see subsequent sections for details.
3. `Bail`: Stops validation immediately and returns the error as soon as any rule fails.
4. `Ci`: Enables case-insensitive comparison for validation rules that compare values.
5. `Clone`: Creates and returns a shallow copy of the current `Validator` to reuse existing rule configurations.
6. `Data`: Sets the data to validate (single value, `map`, or `struct`).
7. `Foreach`: Instructs the validator to treat the current value as an array/slice and validate each element against the next validation rule (takes effect only once for the immediately following functional rule).
8. `I18n`: Sets the `gi18n.Manager` internationalization instance for the current validator; defaults to the framework's global `gi18n.Instance()`.
9. `Messages`: Sets custom error messages for the current chained operation (`string`, `[]string`, or `map`).
10. `RuleFunc` / `RuleFuncMap`: Registers one or multiple local custom validation rule functions on the current validator.
11. `Rules`: Sets custom validation rules for the current chained operation (`string`, `[]string`, or `map[string]string`).
12. `Run`: Executes validation with the configured rules, data, and messages, returning a `gvalid.Error` result.

:::tip
Because the validator object is used frequently, the `g` package provides the `g.Validator()` shortcut (equivalent to `gvalid.New()`). For most cases, `g.Validator()` is recommended; when you want to explicitly enable parsed-tag caching for static struct tag validation, call `gvalid.New(true)`. For more details on the `g` module, refer to [Objects](https://goframe.org/en/docs/core/g).
:::

## Usage Examples

### Single Data Validation

```go
var (
	err error
	ctx = gctx.New()
)
err = g.Validator().
	Rules("min:18").
	Data(16).
	Messages("Minors are not allowed to register").
	Run(ctx)
fmt.Println(err.Error())

// Output:
// Minors are not allowed to register
```

```go
var (
	err  error
	ctx  = gctx.New()
	data = g.Map{
		"password": "123",
	}
)

err = g.Validator().Data("").Assoc(data).
	Rules("required-with:password").
	Messages("Please enter the confirmation password").
	Run(ctx)

fmt.Println(err.Error())
```

### `Struct` Data Validation

```go
type User struct {
	Name string `v:"required#Please enter the user name"`
	Type int    `v:"required#Please select the user type"`
}
var (
	err  error
	ctx  = gctx.New()
	user = User{}
	data = g.Map{
		"name": "john",
	}
)
if err = gconv.Scan(data, &user); err != nil {
	panic(err)
}
err = g.Validator().Assoc(data).Data(user).Run(ctx)
if err != nil {
	fmt.Println(err.(gvalid.Error).Items())
}

// Output:
// [map[Type:map[required:Please select the user type]]]
```

### `Map` Data Validation

```go
params := map[string]any{
	"passport":  "",
	"password":  "123456",
	"password2": "1234567",
}
rules := map[string]string{
	"passport":  "required|length:6,16",
	"password":  "required|length:6,16|same:password2",
	"password2": "required|length:6,16",
}
messages := map[string]any{
	"passport": "Account cannot be empty|Account length should be between {min} and {max}",
	"password": map[string]string{
		"required": "Password cannot be empty",
		"same":     "The passwords entered are not the same",
	},
}
err := g.Validator().Messages(messages).Rules(rules).Data(params).Run(gctx.New())
if err != nil {
	g.Dump(err.Maps())
}
```

After execution, the terminal output is:

```text
{
    "passport": {
        "length": "Account length should be between 6 and 16",
        "required": "Account cannot be empty"
    },
    "password": {
        "same": "The passwords entered are not the same"
    }
}
```
