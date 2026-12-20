---
title: "数据校验-自定义错误"
url: "https://goframe.org/docs/core/gvalid-custom-validating-message"
markdown_url: "https://goframe.org/docs/core/gvalid-custom-validating-message.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架 `gvalid` 数据校验组件自定义错误提示及 `i18n` 国际化配置机制。包含错误消息查找优先级、内置规则全局国际化键名规范 `gf.gvalid.rule.<规则名>` 与兜底键 `gf.gvalid.rule.__default__`、全部模板占位符说明、中英文 `TOML` 配置示例以及结合 `gi18n.WithLanguage` 动态切换语言的完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "数据校验", "gvalid", "自定义错误", "i18n", "gi18n", "国际化", "验证消息", "错误提示配置", "gf.gvalid.rule", "__default__", "模板占位符", "中文错误提示", "英文错误提示", "多语言校验"]
---

# 数据校验-自定义错误

数据校验组件支持 `i18n` 特性，内部使用了 `GoFrame` 框架统一的 `i18n` 组件实现。默认使用全局默认 `i18n` 单例对象，即 `g.I18n()` 对象；也可以通过链式方法 `Validator.I18n(i18nManager)` 为单个校验器指定自定义的 `*gi18n.Manager` 实例。

在进一步使用之前，关于 `i18n` 国际化功能配置及使用请参考章节：[I18N国际化](https://goframe.org/docs/core/gi18n)。

## 错误消息查找优先级

当校验规则执行失败时，`gvalid` 按以下优先级顺序获取错误提示模板（源码见 `util/gvalid/gvalid_validator_message.go`）：

1. **字段/规则级自定义消息**：来自结构体标签 `#自定义提示` 或链式方法 `.Messages(...)`。如果该自定义文本同时命中 `i18n` 配置中的键名，框架会自动通过 `i18n` 翻译为当前语言文案，否则直接使用原文本；
2. **内置规则全局 `i18n` 键**：按 `gf.gvalid.rule.<规则名>` 格式（例如 `gf.gvalid.rule.required`、`gf.gvalid.rule.length`）从 `i18n` 管理器查找当前语言的全局覆盖文案；
3. **内置规则默认英文提示**：若未配置全局 `i18n` 键，则使用 `util/gvalid/internal/builtin/builtin_*.go` 中各内置规则 `Message()` 方法定义的默认英文文案；
4. **兜底 `i18n` 键**：当上述均未找到（常见于未设置错误文案的自定义规则）时，查找 `gf.gvalid.rule.__default__` 对应的国际化文案；
5. **内置最终兜底文案**：`` "The {field} value `{value}` is invalid" ``。

## 配置规范与示例

### 内置规则全局 `i18n` 键名规范

在 `GoFrame v2` 中，各内置规则的默认英文提示已直接定义在 `util/gvalid/internal/builtin/builtin_*.go` 源码的 `Message()` 方法中。若需要全局覆盖内置规则的默认提示（例如将全部错误提示本地化为中文），只需在项目的 `i18n` 配置文件中按 `gf.gvalid.rule.<规则名>` 前缀进行配置即可（兜底键为 `gf.gvalid.rule.__default__`）。

以下给出常用的中文配置参考（`i18n/zh-CN/validation.toml`，更多键值可参考仓库测试用例 `util/gvalid/testdata/i18n/cn/validation.toml`）：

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

### 错误消息模板占位符

无论是通过结构体标签、`.Messages(...)` 还是 `i18n` 配置文件自定义错误提示，均支持使用以下内置模板占位符：

| 占位符 | 含义 | 适用规则 |
| --- | --- | --- |
| `{field}` | 当前被校验字段的名称或别名 | 所有规则 |
| `{value}` | 当前被校验字段的值（转换为字符串） | 所有规则 |
| `{pattern}` | 规则冒号后的参数/模式部分（如 `date-format:Y-m-d` 中的 `Y-m-d`、`in:1,2,3` 中的 `1,2,3`） | 所有带参数规则（含 `date-format`、`in`、`not-in`、`regex`、`not-regex` 等） |
| `{min}` | 最小值或最小长度 | `length`、`min-length`、`between`、`min` |
| `{max}` | 最大值或最大长度 | `length`、`max-length`、`between`、`max` |
| `{size}` | 目标长度 | `size` |
| `{field1}` | 联合校验中目标对比字段的名称 | `same`、`different`、`eq`、`not-eq`、`gt`、`gte`、`lt`、`lte`、`before`、`before-equal`、`after`、`after-equal` |
| `{value1}` | 联合校验中目标对比字段的值 | `same`、`different`、`eq`、`not-eq`、`gt`、`gte`、`lt`、`lte`、`before`、`before-equal`、`after`、`after-equal` |
| `{enums}` | 合法枚举值列表（`JSON` 数组字符串） | `enums` |

:::info
早期版本中的 `{attribute}` 占位符已废弃（建议统一使用 `{field}`）；`date-format` 规则的旧占位符 `{format}` 亦已清理，请统一使用 `{pattern}`。
:::

## 开发示例

在 Web 服务中，通常可通过中间件结合 `gi18n.WithLanguage` 统一设置当前请求的 `i18n` 语言。下面演示在代码中按语言上下文返回不同语言的校验错误提示。

### 目录结构

:::warning
注意工程目录结构，以便默认的 `g.I18n()` 对象能够自动发现并加载 `i18n` 目录下的语言文件。
:::

```text
├── main.go
└── i18n
    ├── en.toml
    └── zh-CN.toml
```

### `i18n` 文件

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

### 示例代码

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
	// 英文
	if err := g.Validator().Assoc(data).Data(user).Run(ctxEn); err != nil {
		fmt.Println(err.String())
	}
	// 中文
	if err := g.Validator().Assoc(data).Data(user).Run(ctxCh); err != nil {
		fmt.Println(err.String())
	}
}
```

执行后，终端输出：

```text
Please select user type
请选择用户类型
```
