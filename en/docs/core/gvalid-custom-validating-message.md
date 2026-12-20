---
title: "Data Validation - Error Msg"
url: "https://goframe.org/en/docs/core/gvalid-custom-validating-message"
markdown_url: "https://goframe.org/en/docs/core/gvalid-custom-validating-message.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to customizing validation error messages and i18n internationalization in the GoFrame gvalid component. Covers error message resolution priority, global built-in rule key conventions (gf.gvalid.rule.<rule> and fallback gf.gvalid.rule.__default__), all supported template placeholders, TOML configuration examples, and runnable Go code switching languages dynamically via gi18n.WithLanguage."
keywords: ["GoFrame", "GoFrame Framework", "Data Validation", "gvalid", "Custom Error", "i18n", "gi18n", "Internationalization", "Validation Message", "Error Message Configuration", "gf.gvalid.rule", "__default__", "Template Placeholders", "Chinese Error Message", "English Error Message", "Multilingual Validation"]
---

# Data Validation - Error Msg

The data validation component supports `i18n`, implemented internally with GoFrame's unified `i18n` component. By default, it uses the default `i18n` singleton object (`g.I18n()`); you can also specify a custom `*gi18n.Manager` instance for a validator via the chained method `Validator.I18n(i18nManager)`.

Before going further, please refer to the chapter on configuring and using the `i18n` internationalization feature: [I18N](https://goframe.org/en/docs/core/gi18n).

## Error Message Resolution Priority

When a validation rule fails, `gvalid` resolves the error message template in the following priority order (see `util/gvalid/gvalid_validator_message.go`):

1. **Field/rule custom message**: provided via struct tag `#custom-message` or the chained `.Messages(...)` method. If the custom message string matches a key in the `i18n` manager, it is automatically translated for the current context language; otherwise the raw text is used directly;
2. **Global built-in rule `i18n` key**: looks up `gf.gvalid.rule.<rule-name>` (for example, `gf.gvalid.rule.required` or `gf.gvalid.rule.length`) in the `i18n` manager to override built-in messages globally;
3. **Built-in rule default English message**: falls back to the `Message()` method defined on each built-in rule under `util/gvalid/internal/builtin/builtin_*.go`;
4. **Fallback `i18n` key**: if none of the above is found (commonly for custom rules without explicit messages), looks up `gf.gvalid.rule.__default__` in the `i18n` manager;
5. **Built-in hardcoded fallback**: `` "The {field} value `{value}` is invalid" ``.

## Configuration Conventions and Examples

### Global `i18n` Key Format for Built-in Rules

In `GoFrame v2`, default English error messages for built-in rules are defined directly in each rule's `Message()` method under `util/gvalid/internal/builtin/builtin_*.go`. To override built-in rule messages globally (for example, to localize all validation messages into Chinese or another language), define entries prefixed with `gf.gvalid.rule.<rule-name>` in your project's `i18n` files (and `gf.gvalid.rule.__default__` as the fallback key).

Below is a sample Chinese configuration (`i18n/zh-CN/validation.toml`; for more keys see the test fixture `util/gvalid/testdata/i18n/cn/validation.toml` in the repository):

```toml
"gf.gvalid.rule.required"             = "{field}字段不能为空"
"gf.gvalid.rule.required-if"          = "{field}字段不能为空"
"gf.gvalid.rule.required-if-all"      = "{field}字段不能为空"
"gf.gvalid.rule.required-unless"      = "{field}字段不能为空"
"gf.gvalid.rule.required-with"        = "{field}字段不能为空"
"gf.gvalid.rule.required-with-all"    = "{field}字段不能为空"
"gf.gvalid.rule.required-without"     = "{field}字段不能为空"
"gf.gvalid.rule.required-without-all" = "{field}字段不能为空"
"gf.gvalid.rule.date"                 = "{field}字段值`{value}`不是有效的日期格式"
"gf.gvalid.rule.datetime"             = "{field}字段值`{value}`不是有效的日期时间格式"
"gf.gvalid.rule.date-format"          = "{field}字段值`{value}`日期格式不满足{pattern}"
"gf.gvalid.rule.email"                = "{field}字段值`{value}`邮箱地址格式不正确"
"gf.gvalid.rule.phone"                = "{field}字段值`{value}`手机号码格式不正确"
"gf.gvalid.rule.phone-loose"          = "{field}字段值`{value}`手机号码格式不正确"
"gf.gvalid.rule.length"               = "{field}字段值`{value}`长度应当在{min}到{max}之间"
"gf.gvalid.rule.min-length"           = "{field}字段值`{value}`最小长度应当为{min}"
"gf.gvalid.rule.max-length"           = "{field}字段值`{value}`最大长度应当为{max}"
"gf.gvalid.rule.size"                 = "{field}字段值`{value}`长度必须为{size}"
"gf.gvalid.rule.between"              = "{field}字段值`{value}`大小应当在{min}到{max}之间"
"gf.gvalid.rule.min"                  = "{field}字段值`{value}`最小值应当为{min}"
"gf.gvalid.rule.max"                  = "{field}字段值`{value}`最大值应当为{max}"
"gf.gvalid.rule.same"                 = "{field}字段值`{value}`必须与{field1}字段值`{value1}`相同"
"gf.gvalid.rule.different"            = "{field}字段值`{value}`不能与{field1}字段值`{value1}`相同"
"gf.gvalid.rule.in"                   = "{field}字段值`{value}`应当在取值范围:{pattern}内"
"gf.gvalid.rule.not-in"               = "{field}字段值`{value}`不应当在取值范围:{pattern}内"
"gf.gvalid.rule.enums"                = "{field}字段值`{value}`应当在枚举值:{enums}中"
"gf.gvalid.rule.regex"                = "{field}字段值`{value}`不满足正则规则:{pattern}"
"gf.gvalid.rule.__default__"          = "{field}字段值`{value}`不合法"
```

### Error Message Template Placeholders

Whether you define custom messages via struct tags, `.Messages(...)`, or `i18n` files, the following built-in template placeholders are supported:

| Placeholder | Meaning | Applicable Rules |
| --- | --- | --- |
| `{field}` | Name or alias of the field being validated | All rules |
| `{value}` | Current value being validated (converted to string) | All rules |
| `{pattern}` | Parameter/pattern portion after `:` in the rule (e.g., `Y-m-d` in `date-format:Y-m-d`, `1,2,3` in `in:1,2,3`) | All parameterized rules (`date-format`, `in`, `not-in`, `regex`, `not-regex`, etc.) |
| `{min}` | Minimum value or minimum length | `length`, `min-length`, `between`, `min` |
| `{max}` | Maximum value or maximum length | `length`, `max-length`, `between`, `max` |
| `{size}` | Target length | `size` |
| `{field1}` | Target comparison field name in cross-field rules | `same`, `different`, `eq`, `not-eq`, `gt`, `gte`, `lt`, `lte`, `before`, `before-equal`, `after`, `after-equal` |
| `{value1}` | Target comparison field value in cross-field rules | `same`, `different`, `eq`, `not-eq`, `gt`, `gte`, `lt`, `lte`, `before`, `before-equal`, `after`, `after-equal` |
| `{enums}` | Valid enum value list (`JSON` array string) | `enums` |

:::info
The legacy `{attribute}` placeholder is deprecated (use `{field}` instead), and the old `{format}` placeholder for `date-format` has been removed—use `{pattern}` instead.
:::

## Development Example

In web applications, you can typically set the request `i18n` language uniformly via middleware using `gi18n.WithLanguage`. The following example demonstrates returning localized validation error messages based on context language.

### Directory Structure

:::warning
Pay attention to the project directory structure so that the default `g.I18n()` object can automatically discover and load language files under the `i18n` directory.
:::

```text
├── main.go
└── i18n
    ├── en.toml
    └── zh-CN.toml
```

### `i18n` Files

`en.toml`

```toml
"RequiredUserName" = "Please input user name"
"RequiredUserType" = "Please select user type"
```

`zh-CN.toml`

```toml
"RequiredUserName" = "请输入用户名称"
"RequiredUserType" = "请选择用户类型"
```

### Example Code

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/i18n/gi18n"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Name string `v:"required#RequiredUserName"`
		Type int    `v:"required#RequiredUserType"`
	}
	var (
		ctx  = gctx.New()
		data = g.Map{
			"name": "john",
		}
		user  = User{}
		ctxEn = gi18n.WithLanguage(ctx, "en")
		ctxCh = gi18n.WithLanguage(ctx, "zh-CN")
	)

	if err := gconv.Scan(data, &user); err != nil {
		panic(err)
	}
	// English
	if err := g.Validator().Assoc(data).Data(user).Run(ctxEn); err != nil {
		fmt.Println(err.String())
	}
	// Chinese
	if err := g.Validator().Assoc(data).Data(user).Run(ctxCh); err != nil {
		fmt.Println(err.String())
	}
}
```

After execution, the terminal output:

```text
Please select user type
请选择用户类型
```
