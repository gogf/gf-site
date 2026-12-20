---
title: "I18N国际化-使用介绍"
url: "https://goframe.org/docs/core/gi18n-example"
markdown_url: "https://goframe.org/docs/core/gi18n-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / I18N国际化"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍在 GoFrame 框架中使用 gi18n 国际化组件的方法，涵盖单例对象（g.I18n / gi18n.Instance）、独立对象（gi18n.New）与包级快捷函数，SetLanguage/WithLanguage/LanguageFromCtx 语言控制，T/Translate、Tf/TranslateFormat、GetContent、SetDelimiters 等全部公开 API 的精确签名与完整可运行示例，以及与 gview 视图引擎的集成用法。"
keywords: ["GoFrame", "i18n", "gi18n", "国际化", "多语言", "上下文", "模板转译", "Context", "T方法", "Tf方法", "GetContent", "SetLanguage", "WithLanguage", "LanguageFromCtx", "SetDelimiters", "Instance", "视图引擎"]
---

# I18N国际化-使用介绍

## 对象创建

### 单例对象

大多数场景下，推荐使用 `g.I18n()` 或 `gi18n.Instance()` 单例对象，两者均支持传入可选的实例名称以隔离不同的单例对象（默认名称为 `gi18n.DefaultName`，即 `"default"`）。需要注意的是，单例对象的配置修改对该名称的单例全局生效。

```go
// 方法签名
func Instance(name ...string) *Manager
```

使用示例：

```go
// 使用 g 包单例（底层调用 gi18n.Instance()）
g.I18n().T(context.TODO(), "{#hello} {#world}")

// 使用独立命名单例
g.I18n("admin").T(context.TODO(), "{#hello} {#world}")

// 直接使用 gi18n.Instance
gi18n.Instance().T(context.TODO(), "{#hello} {#world}")
```

:::tip
在所有的转译与读取方法中，第一个参数都要求传入 `context.Context` 上下文变量，用于上下文变量传递、请求级转译语言指定以及后续扩展能力。虽然传入 `nil` 也不会报错，但为保证程序严谨性，建议在没有请求上下文时传入 `context.TODO()` 或 `context.Background()`。
:::

### 独立对象

如果需要完全独立地管理多语言实例（例如在初始化时传入自定义 `Options`），可以通过 `gi18n.New` 创建独立的 `*gi18n.Manager` 对象：

```go
// 方法签名
func New(options ...Options) *Manager
```

使用示例：

```go
// 使用默认配置创建（自动搜索 manifest/i18n、manifest/config/i18n、i18n）
i18n := gi18n.New()
i18n.T(context.TODO(), "{#hello} {#world}")

// 使用自定义 Options 创建
customI18n := gi18n.New(gi18n.Options{
	Path:       "manifest/i18n",
	Language:   "zh-CN",
	Delimiters: []string{"{#", "}"},
})
customI18n.T(context.TODO(), "{#hello} {#world}")
```

### 包级快捷函数

`gi18n` 包同时提供了一组与 `*Manager` 同名的包级快捷函数，它们内部直接操作默认单例 `gi18n.Instance()`，便于快速调用：

- `gi18n.SetPath(path string) error`
- `gi18n.SetLanguage(language string)`
- `gi18n.SetDelimiters(left, right string)`
- `gi18n.T(ctx context.Context, content string) string`
- `gi18n.Translate(ctx context.Context, content string) string`
- `gi18n.Tf(ctx context.Context, format string, values ...any) string`
- `gi18n.TranslateFormat(ctx context.Context, format string, values ...any) string`
- `gi18n.GetContent(ctx context.Context, key string) string`

## 语言设置

设置转译语言有两种方式：一是通过 `SetLanguage` 方法设置当前 `Manager` 对象默认的转译语言，二是通过 `Context` 上下文设置当前请求/单次调用的转译语言。当上下文中设置了语言时，会优先使用上下文中的语言；否则回退使用 `Manager` 配置的默认语言（默认为 `"en"`）。

### `SetLanguage`

```go
// 方法签名
func (m *Manager) SetLanguage(language string)
func SetLanguage(language string)
```

例如，通过 `g.I18n().SetLanguage("zh-CN")` 即可设置默认单例对象的转译语言，随后使用该对象都将默认以 `zh-CN` 进行转译。需要注意的是，组件的配置方法并非并发安全，`SetLanguage` 仅应在程序初始化阶段调用，不应在运行时并发更改。

### `WithLanguage` 与 `LanguageFromCtx`

`WithLanguage` 可以将转译语言写入上下文并返回一个新的 `context.Context`；`LanguageFromCtx` 则用于从上下文中读取此前设置的转译语言名称（若未设置或 `ctx == nil` 则返回空字符串 `""`）。由于基于 `Context` 传递，这种方式天然**并发安全**，是运行时按请求动态切换语言的标准做法。

方法定义：

```go
// WithLanguage append language setting to the context and returns a new context.
func WithLanguage(ctx context.Context, language string) context.Context

// LanguageFromCtx retrieves and returns language name from context.
// It returns an empty string if it is not set previously.
func LanguageFromCtx(ctx context.Context) string
```

使用示例：

```go
ctx := gi18n.WithLanguage(context.TODO(), "zh-CN")
fmt.Println(gi18n.LanguageFromCtx(ctx)) // zh-CN
fmt.Println(g.I18n().T(ctx, `hello`))
```

## 常用方法

### `T` / `Translate` 方法

`T` 方法为 `Translate` 方法的别名，也是大多数场景下推荐使用的方法名。`T` 既可以直接接收词条关键字名称，也可以接收包含变量标签的模板内容，自动完成转译并返回转译后的字符串。

如果需要在单次调用或某个请求中指定目标语言（如 `en`、`ja`、`ru`、`zh-CN`、`zh-TW` 等），必须通过 `gi18n.WithLanguage(ctx, lang)` 将目标语言注入 `ctx` 后传入；若 `ctx` 中未指定语言，则自动使用 `Manager` 当前配置的默认语言（默认为 `"en"`）。

方法定义：

```go
// T is alias of Translate for convenience.
func (m *Manager) T(ctx context.Context, content string) string
func (m *Manager) Translate(ctx context.Context, content string) string

// 包级快捷函数
func T(ctx context.Context, content string) string
func Translate(ctx context.Context, content string) string
```

**关键字转译**

直接向 `T` 传入词条键名即可，例如 `T(ctx, "hello")`、`T(ctx, "world")`。`gi18n` 会优先在目标语言词典中按完整键名查找，若命中则直接返回译文；否则进入模板标签解析流程，若仍无匹配则原样返回输入内容。

**模板内容转译**

`T` 支持模板内容转译，模板中的词条关键字默认使用 `{#` 和 `}` 定界符包裹（如 `{#hello}`），解析时会自动替换匹配到的关键字内容；若某个标签内的键名在当前语言中不存在，则保留原始标签（如 `{#unknown}`）。

使用示例：

#### 1）目录结构

```text
├── main.go
└── i18n
    ├── en.toml
    ├── ja.toml
    ├── ru.toml
    └── zh-CN.toml
```

#### 2）转译文件

`en.toml`

```toml
hello = "Hello"
world = "World"
```

`ja.toml`

```toml
hello = "こんにちは"
world = "世界"
```

`ru.toml`

```toml
hello = "Привет"
world = "мир"
```

`zh-CN.toml`

```toml
hello = "你好"
world = "世界"
```

#### 3）示例代码

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/i18n/gi18n"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx  = gctx.New()
		i18n = gi18n.New()
	)

	i18n.SetLanguage("en")
	fmt.Println(i18n.Translate(ctx, `hello`))
	fmt.Println(i18n.Translate(ctx, `GF says: {#hello}{#world}!`))

	i18n.SetLanguage("ja")
	fmt.Println(i18n.Translate(ctx, `hello`))
	fmt.Println(i18n.Translate(ctx, `GF says: {#hello}{#world}!`))

	i18n.SetLanguage("ru")
	fmt.Println(i18n.Translate(ctx, `hello`))
	fmt.Println(i18n.Translate(ctx, `GF says: {#hello}{#world}!`))

	ctx = gi18n.WithLanguage(ctx, "zh-CN")
	fmt.Println(i18n.Translate(ctx, `hello`))
	fmt.Println(i18n.Translate(ctx, `GF says: {#hello}{#world}!`))
}
```

执行后，终端输出为：

```text
Hello
GF says: HelloWorld!
こんにちは
GF says: こんにちは世界!
Привет
GF says: Приветмир!
你好
GF says: 你好世界!
```

### `Tf` / `TranslateFormat` 方法

当转译内容中包含动态变量参数时，可以使用 `Tf` 方法。`Tf` 为 `TranslateFormat` 的别名，其内部先对 `format` 执行 `Translate(ctx, format)` 转译，再调用标准库 `fmt.Sprintf` 使用 `values` 完成格式化。

因此，`format` 参数既可以使用模板标签形式（如 `"{#OrderPaid}"`），也可以**直接传入词条键名**（如 `"OrderPaid"`）。

**方法定义：**

```go
// Tf is alias of TranslateFormat for convenience.
func (m *Manager) Tf(ctx context.Context, format string, values ...any) string
func (m *Manager) TranslateFormat(ctx context.Context, format string, values ...any) string

// 包级快捷函数
func Tf(ctx context.Context, format string, values ...any) string
func TranslateFormat(ctx context.Context, format string, values ...any) string
```

我们来看一个简单的示例。

#### 1）目录结构

```text
├── main.go
└── i18n
    ├── en.toml
    └── zh-CN.toml
```

#### 2）转译文件

`en.toml`

```toml
OrderPaid = "You have successfully complete order #%d payment, paid amount: ￥%0.2f."
```

`zh-CN.toml`

```toml
OrderPaid = "您已成功完成订单号 #%d 支付，支付金额￥%.2f。"
```

#### 3）示例代码

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/i18n/gi18n"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx         = gctx.New()
		orderId     = 865271654
		orderAmount = 99.8
	)

	i18n := gi18n.New()
	i18n.SetLanguage("en")
	// 支持模板标签形式
	fmt.Println(i18n.Tf(ctx, `{#OrderPaid}`, orderId, orderAmount))

	i18n.SetLanguage("zh-CN")
	// 同样支持直接传入词条键名
	fmt.Println(i18n.Tf(ctx, `OrderPaid`, orderId, orderAmount))
}
```

执行后，终端输出为：

```text
You have successfully complete order #865271654 payment, paid amount: ￥99.80.
您已成功完成订单号 #865271654 支付，支付金额￥99.80。
```

:::note
为方便演示，该示例中对支付金额的处理比较简单，在实际项目中往往需要在业务代码中对支付金额的币种与单位按区域做自动转换，再渲染 `i18n` 显示内容。
:::

### `GetContent` 方法

`GetContent` 用于根据指定键名 `key` 直接查询对应语言词典中的配置内容。与 `T` / `Translate` 在找不到键或语言时原样返回输入字符串不同，**`GetContent` 在找不到对应语言或键名时返回空字符串 `""`**，并且不做模板标签替换，非常适合用于判断某个词条是否存在或实现自定义语言回退逻辑。

**方法定义：**

```go
// GetContent retrieves and returns the configured content for given key and specified language.
// It returns an empty string if not found.
func (m *Manager) GetContent(ctx context.Context, key string) string

// 包级快捷函数
func GetContent(ctx context.Context, key string) string
```

使用示例（复用上文 `en.toml` 与 `zh-CN.toml`）：

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/i18n/gi18n"
)

func main() {
	i18n := gi18n.New()

	// 默认语言为 en
	fmt.Printf("en hello: %q\n", i18n.GetContent(context.Background(), "hello"))

	// 通过 Context 指定语言
	ctx := gi18n.WithLanguage(context.Background(), "zh-CN")
	fmt.Printf("zh-CN hello: %q\n", i18n.GetContent(ctx, "hello"))

	// 不存在的键名或语言均返回 ""
	fmt.Printf("missing key: %q\n", i18n.GetContent(ctx, "not_exist"))
	unknownCtx := gi18n.WithLanguage(context.Background(), "unknown")
	fmt.Printf("unknown lang: %q\n", i18n.GetContent(unknownCtx, "hello"))
}
```

执行后，终端输出为：

```text
en hello: "Hello"
zh-CN hello: "你好"
missing key: ""
unknown lang: ""
```

### `SetDelimiters` 方法

默认情况下，模板内容转译使用 `{#` 和 `}` 作为词条变量的左右定界符。如果模板中需要避免与其他语法冲突，可以通过 `SetDelimiters`（或初始化时的 `Options.Delimiters`）自定义左右定界符。

**方法定义：**

```go
// SetDelimiters sets the delimiters for translator.
func (m *Manager) SetDelimiters(left, right string)

// 包级快捷函数
func SetDelimiters(left, right string)
```

使用示例：

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/i18n/gi18n"
)

func main() {
	i18n := gi18n.New()
	i18n.SetDelimiters("${", "}")

	ctx := gi18n.WithLanguage(context.Background(), "zh-CN")
	fmt.Println(i18n.T(ctx, "GF says: ${hello}${world}!"))
}
```

执行后，终端输出为：

```text
GF says: 你好世界!
```

### 上下文设置转译语言

在并发请求或需要使用全局单例 `g.I18n()` 时，推荐通过 `gi18n.WithLanguage` 在 `Context` 中指定转译语言。

#### 1）目录结构

```text
├── main.go
└── i18n
    ├── en.toml
    └── zh-CN.toml
```

#### 2）转译文件

`en.toml`

```toml
OrderPaid = "You have successfully complete order #%d payment, paid amount: ￥%0.2f."
```

`zh-CN.toml`

```toml
OrderPaid = "您已成功完成订单号 #%d 支付，支付金额￥%.2f。"
```

#### 3）示例代码

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/i18n/gi18n"
)

func main() {
	var (
		orderId     = 865271654
		orderAmount = 99.8
	)
	fmt.Println(g.I18n().Tf(
		gi18n.WithLanguage(context.TODO(), `en`),
		`{#OrderPaid}`, orderId, orderAmount,
	))
	fmt.Println(g.I18n().Tf(
		gi18n.WithLanguage(context.TODO(), `zh-CN`),
		`{#OrderPaid}`, orderId, orderAmount,
	))
}
```

执行后，终端输出为：

```text
You have successfully complete order #865271654 payment, paid amount: ￥99.80.
您已成功完成订单号 #865271654 支付，支付金额￥99.80。
```

:::note
为方便演示，该示例中对支付金额的处理比较简单，在实际项目中往往需要在业务代码中对支付金额的币种与单位按区域做自动转换，再渲染 `i18n` 显示内容。
:::

## `I18N` 与视图引擎

`gi18n` 默认已经集成到了 `GoFrame` 框架的视图引擎（`gview`）中，直接在模板文件/内容中使用 `gi18n` 的关键字标签即可。我们同样可以通过上下文变量来设置当前请求的转译语言。

:::tip
此外，也可以在渲染模板时通过保留模板变量 `I18nLanguage` 指定当前模板的解析语言（优先级高于 `Context` 中的语言设置），从而灵活控制不同模板内容按照不同的国际化语言进行渲染。如果希望在业务错误返回中也实现多语言转译，还可以结合 `gerror.ITextArgs` 接口使用，详见 [错误处理-国际化支持](https://goframe.org/docs/core/gerror-i18n)。
:::

使用示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/i18n/gi18n"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(func(r *ghttp.Request) {
			r.SetCtx(gi18n.WithLanguage(r.Context(), r.Get("lang", "zh-CN").String()))
			r.Middleware.Next()
		})
		group.ALL("/", func(r *ghttp.Request) {
			_ = r.Response.WriteTplContent(`{#hello}{#world}!`)
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，访问以下页面，将会输出：

1. [http://127.0.0.1:8199](http://127.0.0.1:8199/)

```text
你好世界!
```

2. [http://127.0.0.1:8199/?lang=ja](http://127.0.0.1:8199/?lang=ja)

```text
こんにちは世界!
```
