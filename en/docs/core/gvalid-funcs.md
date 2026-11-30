---
title: "Data Validation - Methods"
url: "https://goframe.org/en/docs/core/gvalid-funcs"
markdown_url: "https://goframe.org/en/docs/core/gvalid-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation"
published: "2024-11-24"
updated: "2024-11-24"
description: "The data validation function in the GoFrame framework, detailing the use of common validation methods including New, Run, Clone, I18n, Bail, and Ci. Through specific examples, it explains how to effectively use these methods for data validation and provides ways to customize validation rules and error messages to help developers better complete data validation tasks for their applications."
keywords: ["GoFrame Framework", "Validator", "Data Validation", "Validation Rules", "Custom Validation", "I18N Internationalization", "Field Comparison", "Validation Methods", "Validation Examples", "Error Messages"]
---

# Data Validation - Methods

:::tip
The following list of common methods in the document may be delayed compared to new features in the code. For more methods and examples, please refer to the code documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid](https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid)
:::
## `New`

- Description: `New` creates and returns a new object of `Validator`.

- Format:

```go
New() *Validator
```

- Example:

```go
func ExampleNew() {
      validator := gvalid.New()

      if err := validator.Data(16).Rules("min:18").Run(context.Background()); err != nil {
          fmt.Print(err)
      }

      // Output:
      // The value `16` must be equal or greater than 18
}
```

## `Run`

- Description: `Run` performs validation operations on data with given rules and information.

- Format:

```go
Run(ctx context.Context) Error
```

- Example:

```go
func ExampleValidator_Run() {
      // check value mode
      if err := g.Validator().Data(16).Rules("min:18").Run(context.Background()); err != nil {
          fmt.Println("check value err:", err)
      }
      // check map mode
      data := map[string]interface{}{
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
      rules = map[string]string{
          "Page":      "required|min:1",
          "Size":      "required|between:1,100",
          "ProjectId": "between:1,10000",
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
      // check map err: The passport field is required; The passport value `` length must be between 6 and 16; The password value `123456` must be the same as field password2
      // check struct err: The Page value `0` must be equal or greater than 1; The Size value `101` must be between 1 and 100
}
```

## `Clone`

- Description: Clone creates and returns a value copy object of the current Validator.

- Format:

```
(v *Validator) Clone() *Validator
```

- Example:

```go
func ExampleValidator_Clone() {
      if err := g.Validator().Data(16).Rules("min:18").Run(context.Background()); err != nil {
          fmt.Println(err)
      }

      if err := g.Validator().Clone().Data(20).Run(context.Background()); err != nil {
          fmt.Println(err)
      } else {
          fmt.Println("Check Success!")
      }

      // Output:
      // The value `16` must be equal or greater than 18
      // Check Success!
}
```

## I18n

- Description: The `I18n` method is used to set the `I18N` internationalization component for the current validation object. By default, the validation component uses the framework's global default `i18n` component object.

- Format:

```go
I18n(i18nManager *gi18n.Manager) *Validator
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

## Bail

- Description: The `Bail` method is used to set that if any rule fails in subsequent validations, it stops validation immediately and returns the error result.

- Format:

```go
Bail() *Validator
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

      // output:
      // Use Bail Error: The Account value `gf` length must be between 6 and 16
      // Not Use Bail Error: The Account value `gf` length must be between 6 and 16; The Account value `gf` must be the same as field QQ
}
```

## `Ci`

- Description: The `Ci` method is used to set case-insensitive comparison when requiring value comparison in rules.

- Format:

```go
Ci() *Validator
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

      // output:
      // Not Use CI Error: The Password value `Goframe.org` must be the same as field Password2
      // Use CI Passed!
}
```

## Data

- Description: The `Data` method is used to provide data that needs to be jointly validated.

- Format:

```go
Data(data interface{}) *Validator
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

## Assoc

- Description: `Assoc` is a chain operation function that sets validation data for the current `Validator`. The parameter `assoc` is usually of type `map`, specifying the value of `union validator` in the `map`.

- Note: Using a non-`nil` `assoc` parameter will set the `useDataInsteadOfObjectAttributes` attribute to `true`.
- Format:

```go
Assoc(assoc interface{}) *Validator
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

## Rules

- Description: The `Rules` method is used to provide custom validation rules for the current chain operation validation.

- Format:

```go
Rules(rules interface{}) *Validator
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

## `Message`

- Description: The `Messages` method is used to provide custom error messages for the current chain operation validation.

- Format:

```go
Messages(messages interface{}) *Validator
```

- Example:

```go
func ExampleValidator_Messages() {
      if err := g.Validator().Data(16).Rules("min:18").Messages("Can not regist, Age is less then 18!").Run(context.Background()); err != nil {
          fmt.Println(err)
      }

      // Output:
      // Can not regist, Age is less then 18!
}
```

## RuleFunc

- Description: `RuleFunc` registers a custom validation rule function to the current `Validator`.

- Format:

```go
RuleFunc(rule string, f RuleFunc) *Validator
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

## RuleFuncMap

- Description: `RuleFuncMap` registers multiple custom validation rule functions to the current `Validator`.

- Format:

```go
RuleFuncMap(m map[string]RuleFunc) *Validator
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
