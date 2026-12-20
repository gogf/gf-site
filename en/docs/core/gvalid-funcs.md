---
title: "Data Validation - Methods"
url: "https://goframe.org/en/docs/core/gvalid-funcs"
markdown_url: "https://goframe.org/en/docs/core/gvalid-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive reference to all Validator chaining methods and package-level exported functions in GoFrame gvalid. Covers New(cached ...bool), Run, Clone, I18n, Bail, Foreach, Ci, Data, Assoc, Rules, Messages, RuleFunc, RuleFuncMap, as well as package-level ParseTagValue, GetTags, RegisterRule, RegisterRuleByMap, GetRegisteredRuleMap, and DeleteRule with runnable Go examples."
keywords: ["GoFrame", "GoFrame framework", "gvalid", "Validator", "data validation", "validation rules", "custom validation", "Foreach", "Clone", "Bail", "Ci", "I18n", "Assoc", "Messages", "ParseTagValue", "GetTags", "RegisterRule", "DeleteRule"]
---

# Data Validation - Methods

:::tip
The method and package-level function reference below is verified against `GoFrame v2.10.6`. For complete API documentation, see [https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid](https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid).
:::

## `New`

- Description: `New` creates and returns a new `Validator` instance. The optional `cached` parameter controls whether to enable the parsed validation tag cache (disabled by default): pass `true` when validation rules are static (such as struct tags) to cache parsed results and significantly improve performance; leave it `false` when rules are dynamically constructed at runtime to avoid unbounded process-level cache growth.

- Signature:

```go
func New(cached ...bool) *Validator
```

- Example:

```go
func ExampleNew() {
	// Default: tag parse cache disabled
	validator := gvalid.New()
	if err := validator.Data(16).Rules("min:18").Run(context.Background()); err != nil {
		fmt.Println(err)
	}

	// Pass true for static struct tag validation to cache parsed tags and boost performance
	cachedValidator := gvalid.New(true)
	type User struct {
		Age int `v:"min:18"`
	}
	if err := cachedValidator.Data(&User{Age: 16}).Run(context.Background()); err != nil {
		fmt.Println(err)
	}

	// Output:
	// The value `16` must be equal or greater than 18
	// The Age value `16` must be equal or greater than 18
}
```

## `Run`

- Description: `Run` executes validation using the configured rules, data, and messages.

- Signature:

```go
func (v *Validator) Run(ctx context.Context) Error
```

- Example:

```go
func ExampleValidator_Run() {
	// check value mode
	if err := g.Validator().Data(16).Rules("min:18").Run(context.Background()); err != nil {
		fmt.Println("check value err:", err)
	}
	// check map mode
	data := map[string]any{
		"passport":  "",
		"password":  "123456",
		"password2": "1234567",
	}
	rules := map[string]string{
		"passport":  "required|length:6,16",
		"password":  "required|length:6,16|same:password2",
		"password2": "required|length:6,16",
	}
	if err := g.Validator().Data(data).Rules(rules).Run(context.Background()); err != nil {
		fmt.Println("check map err:", err)
	}
	// check struct mode
	type Params struct {
		Page      int    `v:"required|min:1"`
		Size      int    `v:"required|between:1,100"`
		ProjectId string `v:"between:1,10000"`
	}
	obj := &Params{
		Page: 0,
		Size: 101,
	}
	if err := g.Validator().Data(obj).Run(context.Background()); err != nil {
		fmt.Println("check struct err:", err)
	}

	// May Output:
	// check value err: The value `16` must be equal or greater than 18
	// check map err: The passport field is required; The passport value `` length must be between 6 and 16; The password value `123456` must be the same as field password2 value `1234567`
	// check struct err: The Page value `0` must be equal or greater than 1; The Size value `101` must be between 1 and 100
}
```

## `Clone`

- Description: `Clone` creates and returns a shallow copy of the current `Validator`, allowing you to reuse preconfigured rules or options independently across multiple validations.

- Signature:

```go
func (v *Validator) Clone() *Validator
```

- Example:

```go
func ExampleValidator_Clone() {
	baseValidator := g.Validator().Rules("min:18")

	if err := baseValidator.Clone().Data(16).Run(context.Background()); err != nil {
		fmt.Println(err)
	}

	if err := baseValidator.Clone().Data(20).Run(context.Background()); err != nil {
		fmt.Println(err)
	} else {
		fmt.Println("Check Success!")
	}

	// Output:
	// The value `16` must be equal or greater than 18
	// Check Success!
}
```

## `I18n`

- Description: `I18n` configures the `gi18n.Manager` internationalization instance for the current validator. By default, the validator uses the framework's global default `gi18n.Instance()`.

- Signature:

```go
func (v *Validator) I18n(i18nManager *gi18n.Manager) *Validator
```

- Example:

```go
func ExampleValidator_I18n() {
	var (
		i18nManager = gi18n.New()
		ctxCn       = gi18n.WithLanguage(context.Background(), "cn")
		validator   = gvalid.New()
	)

	validator = validator.Data(16).Rules("min:18")

	if err := validator.Run(context.Background()); err != nil {
		fmt.Println(err)
	}

	if err := validator.I18n(i18nManager).Run(ctxCn); err != nil {
		fmt.Println(err)
	}

	// Output:
	// The value `16` must be equal or greater than 18
	// 字段值`16`字段最小值应当为18
}
```

## `Bail`

- Description: `Bail` stops validation immediately and returns the error as soon as any rule fails.

- Signature:

```go
func (v *Validator) Bail() *Validator
```

- Example:

```go
func ExampleValidator_Bail() {
	type BizReq struct {
		Account   string `v:"required|length:6,16|same:QQ"`
		QQ        string
		Password  string `v:"required|same:Password2"`
		Password2 string `v:"required"`
	}
	var (
		ctx = context.Background()
		req = BizReq{
			Account:   "gf",
			QQ:        "123456",
			Password:  "goframe.org",
			Password2: "goframe.org",
		}
	)

	if err := g.Validator().Bail().Data(req).Run(ctx); err != nil {
		fmt.Println("Use Bail Error:", err)
	}

	if err := g.Validator().Data(req).Run(ctx); err != nil {
		fmt.Println("Not Use Bail Error:", err)
	}

	// Output:
	// Use Bail Error: The Account value `gf` length must be between 6 and 16
	// Not Use Bail Error: The Account value `gf` length must be between 6 and 16; The Account value `gf` must be the same as field QQ value `123456`
}
```

## `Foreach`

- Description: `Foreach` instructs the validator to treat the current value as an array/slice and validate each of its elements against the next validation rule. Note that this modifier takes effect only once for the next functional validation rule and is especially useful for single-value slice validation.

- Signature:

```go
func (v *Validator) Foreach() *Validator
```

- Example:

```go
func ExampleValidator_Foreach() {
	ctx := context.Background()
	values := []int{18, 25, 16}

	if err := g.Validator().Foreach().Data(values).Rules("min:18").Run(ctx); err != nil {
		fmt.Println(err)
	}

	// Output:
	// The value `16` must be equal or greater than 18
}
```

## `Ci`

- Description: `Ci` enables case-insensitive comparison for validation rules that compare values (such as `same`, `different`, `in`, and `not-in`).

- Signature:

```go
func (v *Validator) Ci() *Validator
```

- Example:

```go
func ExampleValidator_Ci() {
	type BizReq struct {
		Account   string `v:"required"`
		Password  string `v:"required|same:Password2"`
		Password2 string `v:"required"`
	}

	var (
		ctx = context.Background()
		req = BizReq{
			Account:   "gf",
			Password:  "Goframe.org", // Diff from Password2, but because of "ci", rule check passed
			Password2: "goframe.org",
		}
	)

	if err := g.Validator().Data(req).Run(ctx); err != nil {
		fmt.Println("Not Use CI Error:", err)
	}

	if err := g.Validator().Ci().Data(req).Run(ctx); err == nil {
		fmt.Println("Use CI Passed!")
	}

	// Output:
	// Not Use CI Error: The Password value `Goframe.org` must be the same as field Password2 value `goframe.org`
	// Use CI Passed!
}
```

## `Data`

- Description: `Data` sets the target data to validate (accepts a single value, `map`, or `struct`).

- Signature:

```go
func (v *Validator) Data(data any) *Validator
```

- Example:

```go
func ExampleValidator_Data() {
	type BizReq struct {
		Password1 string `v:"password"`
		Password2 string `v:"password"`
	}

	var (
		ctx = context.Background()
		req = BizReq{
			Password1: "goframe",
			Password2: "gofra", // error length between 6 and 18
		}
	)
	if err := g.Validator().Data(req).Run(ctx); err != nil {
		fmt.Print(err)
	}

	// Output:
	// The Password2 value `gofra` is not a valid password format
}
```

## `Assoc`

- Description: `Assoc` is a chaining method that attaches associated validation data (typically a `map`) to the current `Validator` for union validation against raw input parameters.

- Note: Calling `Assoc` with a non-`nil` argument also sets the internal `useAssocInsteadOfObjectAttributes` flag to `true`.

- Signature:

```go
func (v *Validator) Assoc(assoc any) *Validator
```

- Example:

```go
func ExampleValidator_Assoc() {
	type User struct {
		Name string `v:"required"`
		Type int    `v:"required"`
	}

	data := g.Map{
		"name": "john",
	}

	user := User{}

	if err := gconv.Scan(data, &user); err != nil {
		panic(err)
	}

	if err := g.Validator().Data(user).Assoc(data).Run(context.Background()); err != nil {
		fmt.Print(err)
	}

	// Output:
	// The Type field is required
}
```

## `Rules`

- Description: `Rules` sets custom validation rules for the current chained operation (accepts `string`, `[]string`, or `map[string]string`).

- Signature:

```go
func (v *Validator) Rules(rules any) *Validator
```

- Example:

```go
func ExampleValidator_Rules() {
	if err := g.Validator().Data(16).Rules("min:18").Run(context.Background()); err != nil {
		fmt.Println(err)
	}

	// Output:
	// The value `16` must be equal or greater than 18
}
```

## `Messages`

- Description: `Messages` sets custom error messages for the current chained validation (accepts `string`, `[]string`, or `map` / `gvalid.CustomMsg`).

- Signature:

```go
func (v *Validator) Messages(messages any) *Validator
```

- Example:

```go
func ExampleValidator_Messages() {
	if err := g.Validator().Data(16).Rules("min:18").Messages("Cannot register: age is less than 18!").Run(context.Background()); err != nil {
		fmt.Println(err)
	}

	// Output:
	// Cannot register: age is less than 18!
}
```

## `RuleFunc`

- Description: `RuleFunc` registers a single local custom validation rule function on the current `Validator`.

- Signature:

```go
func (v *Validator) RuleFunc(rule string, f RuleFunc) *Validator
```

- Example:

```go
func ExampleValidator_RuleFunc() {
	var (
		ctx             = context.Background()
		lenErrRuleName  = "LenErr"
		passErrRuleName = "PassErr"
		lenErrRuleFunc  = func(ctx context.Context, in gvalid.RuleFuncInput) error {
			pass := in.Value.String()
			if len(pass) != 6 {
				return errors.New(in.Message)
			}
			return nil
		}
		passErrRuleFunc = func(ctx context.Context, in gvalid.RuleFuncInput) error {
			pass := in.Value.String()
			if m := in.Data.Map(); m["data"] != pass {
				return errors.New(in.Message)
			}
			return nil
		}
	)

	type LenErrStruct struct {
		Value string `v:"uid@LenErr#Value Length Error!"`
		Data  string `p:"data"`
	}

	st := &LenErrStruct{
		Value: "123",
		Data:  "123456",
	}
	// single error sample
	if err := g.Validator().RuleFunc(lenErrRuleName, lenErrRuleFunc).Data(st).Run(ctx); err != nil {
		fmt.Println(err)
	}

	type MultiErrorStruct struct {
		Value string `v:"uid@LenErr|PassErr#Value Length Error!|Pass is not Same!"`
		Data  string `p:"data"`
	}

	multi := &MultiErrorStruct{
		Value: "123",
		Data:  "123456",
	}
	// multi error sample
	if err := g.Validator().RuleFunc(lenErrRuleName, lenErrRuleFunc).RuleFunc(passErrRuleName, passErrRuleFunc).Data(multi).Run(ctx); err != nil {
		fmt.Println(err)
	}

	// Output:
	// Value Length Error!
	// Value Length Error!; Pass is not Same!
}
```

## `RuleFuncMap`

- Description: `RuleFuncMap` registers multiple local custom validation rule functions on the current `Validator`.

- Signature:

```go
func (v *Validator) RuleFuncMap(m map[string]RuleFunc) *Validator
```

- Example:

```go
func ExampleValidator_RuleFuncMap() {
	var (
		ctx             = context.Background()
		lenErrRuleName  = "LenErr"
		passErrRuleName = "PassErr"
		lenErrRuleFunc  = func(ctx context.Context, in gvalid.RuleFuncInput) error {
			pass := in.Value.String()
			if len(pass) != 6 {
				return errors.New(in.Message)
			}
			return nil
		}
		passErrRuleFunc = func(ctx context.Context, in gvalid.RuleFuncInput) error {
			pass := in.Value.String()
			if m := in.Data.Map(); m["data"] != pass {
				return errors.New(in.Message)
			}
			return nil
		}
		ruleMap = map[string]gvalid.RuleFunc{
			lenErrRuleName:  lenErrRuleFunc,
			passErrRuleName: passErrRuleFunc,
		}
	)

	type MultiErrorStruct struct {
		Value string `v:"uid@LenErr|PassErr#Value Length Error!|Pass is not Same!"`
		Data  string `p:"data"`
	}

	multi := &MultiErrorStruct{
		Value: "123",
		Data:  "123456",
	}

	if err := g.Validator().RuleFuncMap(ruleMap).Data(multi).Run(ctx); err != nil {
		fmt.Println(err)
	}

	// Output:
	// Value Length Error!; Pass is not Same!
}
```

## Package-Level Exported Functions

In addition to `Validator` methods, the `gvalid` package exports helper functions for tag parsing and global custom rule management:

### `ParseTagValue`

- Description: Parses a single sequence validation tag string (formatted as `[alias@]rule[#msg]`) into its field alias `field`, rule string `rule`, and custom error message `msg`.

- Signature:

```go
func ParseTagValue(tag string) (field, rule, msg string)
```

- Example:

```go
field, rule, msg := gvalid.ParseTagValue("name@required|length:2,20#Name is required|Length must be between 2 and 20")
fmt.Println(field) // name
fmt.Println(rule)  // required|length:2,20
fmt.Println(msg)   // Name is required|Length must be between 2 and 20
```

### `GetTags`

- Description: Returns the struct validation tag names recognized by `gvalid` in priority order (default: `[]string{"valid", "v"}`).

- Signature:

```go
func GetTags() []string
```

### Global Custom Rule Management Functions

Used to register, inspect, and remove global custom validation rules. For complete usage and concurrency/empty-value notes, see [Custom Rule - Registration](https://goframe.org/en/docs/core/gvalid-custom-rules-register):

```go
// Register a single global custom validation rule
func RegisterRule(rule string, f RuleFunc)

// Batch-register multiple global custom validation rules
func RegisterRuleByMap(m map[string]RuleFunc)

// Return a copy of all globally registered custom rules and functions (or nil if none)
func GetRegisteredRuleMap() map[string]RuleFunc

// Remove one or more globally registered custom validation rules
func DeleteRule(rules ...string)
```
