---
title: "数据校验-方法介绍"
url: "https://goframe.org/docs/core/gvalid-funcs"
markdown_url: "https://goframe.org/docs/core/gvalid-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 `GoFrame` 框架数据校验组件 `gvalid` 的校验对象链式操作方法与全部包级导出函数。详细说明支持可选静态标签解析缓存开关的构造方法 `New(cached ...bool)`，逐一讲解执行校验、对象克隆、国际化消息配置、遇错即停、数组元素遍历、忽略大小写比较、数据绑定、关联校验数据、自定义规则与错误提示及局部自定义规则函数注册等核心方法，并补充标签解析函数 `ParseTagValue`、`GetTags` 与全局规则管理函数说明及可运行示例代码。"
keywords: ["GoFrame", "GoFrame框架", "gvalid", "Validator", "数据校验", "校验规则", "自定义校验", "Foreach", "Clone", "Bail", "Ci", "I18n", "Assoc", "Messages", "ParseTagValue", "GetTags", "RegisterRule", "DeleteRule"]
---

# 数据校验-方法介绍

:::tip
以下常用方法与包级函数说明对照 `GoFrame v2.10.6` 源码整理，更多细节请参考接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid](https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid)
:::

## `New`

- 说明：`New` 创建并返回一个新的 `Validator` 对象。可选参数 `cached` 用于控制是否开启校验标签解析结果缓存（默认 `false`）：当校验规则为静态定义（如结构体标签）时传入 `true` 可缓存标签解析结果，显著提升重复校验性能；若规则字符串在运行时动态拼接生成，则应保持默认 `false` 以避免进程级缓存无限增长。

- 格式：

```go
func New(cached ...bool) *Validator
```

- 示例：

```go
func ExampleNew() {
	// 默认不开启标签解析缓存
	validator := gvalid.New()
	if err := validator.Data(16).Rules("min:18").Run(context.Background()); err != nil {
		fmt.Println(err)
	}

	// 静态结构体标签校验场景可传入 true 开启标签解析缓存以提升性能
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

- 说明：`Run` 根据已配置的规则、数据与提示信息执行校验操作。

- 格式：

```go
func (v *Validator) Run(ctx context.Context) Error
```

- 示例：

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

- 说明：`Clone` 创建并返回当前 `Validator` 的浅拷贝对象，便于复用已配置好的规则或选项并针对不同数据进行独立校验。

- 格式：

```go
func (v *Validator) Clone() *Validator
```

- 示例：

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

- 说明：`I18n` 方法用于设置当前校验对象的 `I18N` 国际化组件。默认情况下，校验组件使用的是框架全局默认的 `gi18n.Instance()` 组件对象。

- 格式：

```go
func (v *Validator) I18n(i18nManager *gi18n.Manager) *Validator
```

- 示例：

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

- 说明：`Bail` 方法用于设定只要后续的多个校验中有一个规则校验失败，则立即停止校验并返回错误结果。

- 格式：

```go
func (v *Validator) Bail() *Validator
```

- 示例：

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

- 说明：`Foreach` 方法告知校验器将当前待校验值视为数组/切片，并对其中的每个元素依次执行下一条校验规则。注意该修饰标记仅对紧随其后的一条功能校验规则生效一次，尤其常用于单值切片校验场景。

- 格式：

```go
func (v *Validator) Foreach() *Validator
```

- 示例：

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

- 说明：`Ci` 方法用于设置需要比较数值的规则时，不区分字段值的大小写（Case-Insensitive）。

- 格式：

```go
func (v *Validator) Ci() *Validator
```

- 示例：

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

- 说明：`Data` 方法用于传递待校验的数据（支持单值、`map` 或 `struct`）。

- 格式：

```go
func (v *Validator) Data(data any) *Validator
```

- 示例：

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

- 说明：`Assoc` 是一个链式操作函数，用于为当前 `Validator` 设置联合校验所关联的原始数据。参数 `assoc` 通常为 `map` 类型，用于联合校验时按原始入参检查字段存在性与取值。

- 注意：传入非 `nil` 的 `assoc` 参数时，内部会将 `useAssocInsteadOfObjectAttributes` 属性设置为 `true`。

- 格式：

```go
func (v *Validator) Assoc(assoc any) *Validator
```

- 示例：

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

- 说明：`Rules` 方法用于传递当前链式操作校验的自定义校验规则（支持 `string`、`[]string` 或 `map[string]string`）。

- 格式：

```go
func (v *Validator) Rules(rules any) *Validator
```

- 示例：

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

- 说明：`Messages` 方法用于传递当前链式操作校验的自定义错误提示信息（支持 `string`、`[]string` 或 `map` / `gvalid.CustomMsg`）。

- 格式：

```go
func (v *Validator) Messages(messages any) *Validator
```

- 示例：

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

- 说明：`RuleFunc` 向当前的 `Validator` 注册一个局部自定义校验规则函数。

- 格式：

```go
func (v *Validator) RuleFunc(rule string, f RuleFunc) *Validator
```

- 示例：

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

- 说明：`RuleFuncMap` 向当前的 `Validator` 批量注册多个局部自定义校验规则函数。

- 格式：

```go
func (v *Validator) RuleFuncMap(m map[string]RuleFunc) *Validator
```

- 示例：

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

## 包级导出函数

除 `Validator` 对象方法外，`gvalid` 包还提供了标签解析与全局自定义规则管理的包级函数：

### `ParseTagValue`

- 说明：解析单条顺序校验标签字符串（格式如 `[alias@]rule[#msg]`），提取并返回字段别名 `field`、规则串 `rule` 和自定义错误提示 `msg`。

- 格式：

```go
func ParseTagValue(tag string) (field, rule, msg string)
```

- 示例：

```go
field, rule, msg := gvalid.ParseTagValue("name@required|length:2,20#名称不能为空|长度需在2到20之间")
fmt.Println(field) // name
fmt.Println(rule)  // required|length:2,20
fmt.Println(msg)   // 名称不能为空|长度需在2到20之间
```

### `GetTags`

- 说明：返回 `gvalid` 识别的结构体校验标签名称优先级列表（默认为 `[]string{"valid", "v"}`）。

- 格式：

```go
func GetTags() []string
```

### 全局自定义规则管理函数

用于注册、查询与删除全局自定义校验规则，详细用法与并发/空值注意事项请参考 [自定义规则-规则注册](https://goframe.org/docs/core/gvalid-custom-rules-register)：

```go
// 注册单个全局自定义校验规则
func RegisterRule(rule string, f RuleFunc)

// 批量注册全局自定义校验规则
func RegisterRuleByMap(m map[string]RuleFunc)

// 获取当前所有已注册的全局自定义校验规则映射（返回拷贝，无规则时返回 nil）
func GetRegisteredRuleMap() map[string]RuleFunc

// 删除一个或多个全局自定义校验规则
func DeleteRule(rules ...string)
```
