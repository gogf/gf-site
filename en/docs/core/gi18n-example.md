---
title: "I18N - Example"
url: "https://goframe.org/en/docs/core/gi18n-example"
markdown_url: "https://goframe.org/en/docs/core/gi18n-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / I18N"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to using the gi18n internationalization component in GoFrame, covering singleton instances (g.I18n / gi18n.Instance), independent instances (gi18n.New), package-level shortcuts, language control via SetLanguage/WithLanguage/LanguageFromCtx, full API signatures and runnable examples for T/Translate, Tf/TranslateFormat, GetContent, and SetDelimiters, plus gview template engine integration."
keywords: ["GoFrame", "i18n", "gi18n", "Internationalization", "Multilingual", "Context", "Template Translation", "T Method", "Tf Method", "GetContent", "SetLanguage", "WithLanguage", "LanguageFromCtx", "SetDelimiters", "Instance", "View Engine"]
---

# I18N - Example

## Object Creation

### Singleton Object

In most scenarios, we recommend using the `g.I18n()` or `gi18n.Instance()` singleton object. Both accept an optional instance name to isolate different singleton managers (defaulting to `gi18n.DefaultName`, which is `"default"`). Note that configuration changes on a singleton take effect globally for that named instance.

```go
// Function signature
func Instance(name ...string) *Manager
```

Example usage:

```go
// Using the g package singleton (internally calls gi18n.Instance())
g.I18n().T(context.TODO(), "{#hello} {#world}")

// Using a separate named singleton
g.I18n("admin").T(context.TODO(), "{#hello} {#world}")

// Using gi18n.Instance directly
gi18n.Instance().T(context.TODO(), "{#hello} {#world}")
```

:::tip
All translation and lookup methods require a `context.Context` as the first parameter for context propagation, per-request translation language selection, and future extensibility. Although passing `nil` is tolerated, for program rigor it is recommended to pass `context.TODO()` or `context.Background()` when no request context is available.
:::

### Independent Object

If you need an independently managed i18n instance (for example, initialized with custom `Options`), create a standalone `*gi18n.Manager` via `gi18n.New`:

```go
// Function signature
func New(options ...Options) *Manager
```

Example usage:

```go
// Create with default options (auto-searches manifest/i18n, manifest/config/i18n, i18n)
i18n := gi18n.New()
i18n.T(context.TODO(), "{#hello} {#world}")

// Create with custom Options
customI18n := gi18n.New(gi18n.Options{
	Path:       "manifest/i18n",
	Language:   "zh-CN",
	Delimiters: []string{"{#", "}"},
})
customI18n.T(context.TODO(), "{#hello} {#world}")
```

### Package-Level Shortcut Functions

The `gi18n` package also provides package-level shortcut functions with the same names as `*Manager` methods, operating directly on the default singleton `gi18n.Instance()`:

- `gi18n.SetPath(path string) error`
- `gi18n.SetLanguage(language string)`
- `gi18n.SetDelimiters(left, right string)`
- `gi18n.T(ctx context.Context, content string) string`
- `gi18n.Translate(ctx context.Context, content string) string`
- `gi18n.Tf(ctx context.Context, format string, values ...any) string`
- `gi18n.TranslateFormat(ctx context.Context, format string, values ...any) string`
- `gi18n.GetContent(ctx context.Context, key string) string`

## Language Setting

There are two ways to configure the translation language: setting a default language on the `Manager` instance via `SetLanguage`, or setting the language per request/call via `Context`. When a language is present in the `Context`, it takes precedence; otherwise, the `Manager`'s configured default language (`"en"` by default) is used.

### `SetLanguage`

```go
// Method signatures
func (m *Manager) SetLanguage(language string)
func SetLanguage(language string)
```

For example, calling `g.I18n().SetLanguage("zh-CN")` configures the default singleton to translate using `zh-CN` by default. Note that configuration methods are not concurrency-safe; `SetLanguage` should only be called during application initialization and never mutated concurrently at runtime.

### `WithLanguage` and `LanguageFromCtx`

`WithLanguage` attaches a translation language to a context and returns a new `context.Context`. `LanguageFromCtx` retrieves the language previously stored in the context (returning `""` if unset or if `ctx == nil`). Because this relies on `Context` propagation, it is **concurrency-safe** and is the standard way to switch languages dynamically per request at runtime.

Function definitions:

```go
// WithLanguage append language setting to the context and returns a new context.
func WithLanguage(ctx context.Context, language string) context.Context

// LanguageFromCtx retrieves and returns language name from context.
// It returns an empty string if it is not set previously.
func LanguageFromCtx(ctx context.Context) string
```

Example usage:

```go
ctx := gi18n.WithLanguage(context.TODO(), "zh-CN")
fmt.Println(gi18n.LanguageFromCtx(ctx)) // zh-CN
fmt.Println(g.I18n().T(ctx, `hello`))
```

## Common Methods

### `T` / `Translate` Method

`T` is an alias for `Translate` and is the recommended method name in most cases. `T` accepts either a translation key directly or a template string containing variable tags, automatically translating and returning the translated string.

To specify the target language (such as `en`, `ja`, `ru`, `zh-CN`, `zh-TW`) for a single call or request, inject it into `ctx` via `gi18n.WithLanguage(ctx, lang)`. If no language is set in `ctx`, the `Manager`'s default configured language (`"en"` by default) is used.

Method definitions:

```go
// T is alias of Translate for convenience.
func (m *Manager) T(ctx context.Context, content string) string
func (m *Manager) Translate(ctx context.Context, content string) string

// Package-level shortcuts
func T(ctx context.Context, content string) string
func Translate(ctx context.Context, content string) string
```

**Keyword Translation**

Pass a translation key directly to `T`, such as `T(ctx, "hello")` or `T(ctx, "world")`. `gi18n` first looks up the exact key in the target language dictionary and returns its translation if found; otherwise it proceeds to template tag replacement, and returns the original input unchanged if nothing matches.

**Template Content Translation**

`T` supports translating template strings where keys are enclosed in `{#` and `}` delimiters by default (e.g., `{#hello}`). Matching keys are replaced automatically; if a key inside a tag does not exist in the target language, the original tag (e.g., `{#unknown}`) is preserved.

Example usage:

#### 1) Directory Structure

```text
├── main.go
└── i18n
    ├── en.toml
    ├── ja.toml
    ├── ru.toml
    └── zh-CN.toml
```

#### 2) Translation Files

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

#### 3) Sample Code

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

After execution, the terminal output is:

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

### `Tf` / `TranslateFormat` Method

When translated text contains dynamic formatting placeholders, use the `Tf` method. `Tf` is an alias for `TranslateFormat`: it first translates `format` via `Translate(ctx, format)` and then formats the result with `values` using standard library `fmt.Sprintf`.

Consequently, the `format` parameter supports both template tag syntax (e.g., `"{#OrderPaid}"`) and **passing a translation key directly** (e.g., `"OrderPaid"`).

**Method definitions:**

```go
// Tf is alias of TranslateFormat for convenience.
func (m *Manager) Tf(ctx context.Context, format string, values ...any) string
func (m *Manager) TranslateFormat(ctx context.Context, format string, values ...any) string

// Package-level shortcuts
func Tf(ctx context.Context, format string, values ...any) string
func TranslateFormat(ctx context.Context, format string, values ...any) string
```

Let's look at a simple example.

#### 1) Directory Structure

```text
├── main.go
└── i18n
    ├── en.toml
    └── zh-CN.toml
```

#### 2) Translation Files

`en.toml`

```toml
OrderPaid = "You have successfully complete order #%d payment, paid amount: ￥%0.2f."
```

`zh-CN.toml`

```toml
OrderPaid = "您已成功完成订单号 #%d 支付，支付金额￥%.2f。"
```

#### 3) Sample Code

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
	// Supports template tag syntax
	fmt.Println(i18n.Tf(ctx, `{#OrderPaid}`, orderId, orderAmount))

	i18n.SetLanguage("zh-CN")
	// Also supports passing the translation key directly
	fmt.Println(i18n.Tf(ctx, `OrderPaid`, orderId, orderAmount))
}
```

After execution, the terminal output is:

```text
You have successfully complete order #865271654 payment, paid amount: ￥99.80.
您已成功完成订单号 #865271654 支付，支付金额￥99.80。
```

:::note
For demonstration purposes, currency formatting in this example is simplified. In real-world applications, business logic typically converts currency units according to the target locale before rendering the `i18n` message.
:::

### `GetContent` Method

`GetContent` looks up the configured translation entry directly by `key` in the target language dictionary. Unlike `T` / `Translate`, which return the original input string when a key or language is missing, **`GetContent` returns an empty string `""` when the language or key is not found** and does not perform template delimiter replacement. This makes it ideal for checking whether a translation key exists or implementing custom fallback logic.

**Method definitions:**

```go
// GetContent retrieves and returns the configured content for given key and specified language.
// It returns an empty string if not found.
func (m *Manager) GetContent(ctx context.Context, key string) string

// Package-level shortcut
func GetContent(ctx context.Context, key string) string
```

Example usage (reusing `en.toml` and `zh-CN.toml` above):

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/i18n/gi18n"
)

func main() {
	i18n := gi18n.New()

	// Default language is en
	fmt.Printf("en hello: %q\n", i18n.GetContent(context.Background(), "hello"))

	// Specify language via Context
	ctx := gi18n.WithLanguage(context.Background(), "zh-CN")
	fmt.Printf("zh-CN hello: %q\n", i18n.GetContent(ctx, "hello"))

	// Missing keys or unknown languages return ""
	fmt.Printf("missing key: %q\n", i18n.GetContent(ctx, "not_exist"))
	unknownCtx := gi18n.WithLanguage(context.Background(), "unknown")
	fmt.Printf("unknown lang: %q\n", i18n.GetContent(unknownCtx, "hello"))
}
```

After execution, the terminal output is:

```text
en hello: "Hello"
zh-CN hello: "你好"
missing key: ""
unknown lang: ""
```

### `SetDelimiters` Method

By default, template translation uses `{#` and `}` as the left and right delimiters for translation keys. If you need to avoid syntax collisions in templates, customize them via `SetDelimiters` (or `Options.Delimiters` during initialization).

**Method definitions:**

```go
// SetDelimiters sets the delimiters for translator.
func (m *Manager) SetDelimiters(left, right string)

// Package-level shortcut
func SetDelimiters(left, right string)
```

Example usage:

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

After execution, the terminal output is:

```text
GF says: 你好世界!
```

### Setting Translation Language via Context

In concurrent request handlers or when using the global singleton `g.I18n()`, always specify the translation language via `gi18n.WithLanguage` in `Context`.

#### 1) Directory Structure

```text
├── main.go
└── i18n
    ├── en.toml
    └── zh-CN.toml
```

#### 2) Translation Files

`en.toml`

```toml
OrderPaid = "You have successfully complete order #%d payment, paid amount: ￥%0.2f."
```

`zh-CN.toml`

```toml
OrderPaid = "您已成功完成订单号 #%d 支付，支付金额￥%.2f。"
```

#### 3) Sample Code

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

After execution, the terminal output is:

```text
You have successfully complete order #865271654 payment, paid amount: ￥99.80.
您已成功完成订单号 #865271654 支付，支付金额￥99.80。
```

:::note
For demonstration purposes, currency formatting in this example is simplified. In real-world applications, business logic typically converts currency units according to the target locale before rendering the `i18n` message.
:::

## `I18N` and the View Engine

`gi18n` is integrated into `GoFrame`'s view engine (`gview`) by default, allowing you to use `gi18n` keyword tags directly in template files or template content. You can also control the translation language for each request via `Context`.

:::tip
Additionally, you can pass the reserved template variable `I18nLanguage` when rendering a template (which takes precedence over the language in `Context`), enabling fine-grained control over the parsing language of different template blocks. To translate structured business error messages, you can also combine `gi18n` with the `gerror.ITextArgs` interface—see [Error Handling - I18N Support](https://goframe.org/en/docs/core/gerror-i18n).
:::

Example usage:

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

After execution, visit the following URLs to see the output:

1. [http://127.0.0.1:8199](http://127.0.0.1:8199/)

```text
你好世界!
```

2. [http://127.0.0.1:8199/?lang=ja](http://127.0.0.1:8199/?lang=ja)

```text
こんにちは世界!
```
