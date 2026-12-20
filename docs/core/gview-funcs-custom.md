---
title: "模板函数-自定义函数"
url: "https://goframe.org/docs/core/gview-funcs-custom"
markdown_url: "https://goframe.org/docs/core/gview-funcs-custom.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 模板引擎 / 模板引擎-模板函数"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 `GoFrame` 框架 `gview` 模板引擎中自定义模板函数的注册与使用方法，包括单个绑定的 `BindFunc` 与通过 `gview.FuncMap` 批量绑定的 `BindFuncMap` 方法。说明自定义模板函数支持返回 1 个值或 `(any, error)` 2 个值的签名规范，提醒注册方法非并发安全需在程序启动阶段调用，并提供普通传参、管道传参及错误返回的完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "模板引擎", "gview", "模板函数", "自定义函数", "BindFunc", "BindFuncMap", "FuncMap", "视图对象", "全局绑定", "对象赋值", "方法调用", "管道传参", "模板解析", "错误返回"]
---

# 模板函数-自定义函数

## 基本介绍

开发者可以自定义模板函数，通过 `BindFunc` 或 `BindFuncMap` 将自定义函数全局绑定到指定的 `View` 视图对象中。

```go
type FuncMap = map[string]any

// 绑定单个自定义全局模板函数
func (view *View) BindFunc(name string, function any)

// 通过 FuncMap 批量绑定多个自定义全局模板函数
func (view *View) BindFuncMap(funcMap FuncMap)
```

自定义模板函数遵循 `Go` 标准库 `text/template` / `html/template` 的签名约束：

- 可以接收任意数量和类型的输入参数；
- 返回值必须为 **1 个值**，或者 **2 个值且第 2 个值为 `error` 类型**（即 `(any, error)`）。当返回 2 个值且 `error != nil` 时，模板解析会立即中止并将该错误向上返回。

:::tip
也可以将自定义的对象作为模板变量赋值给模板，随后在模板中直接通过对象调用其导出的成员方法。
:::

:::warning 并发安全提示
`BindFunc` 与 `BindFuncMap` 内部会直接修改视图对象的函数映射表并清空全局模板缓存，**非并发安全**。请在程序启动初始化阶段（执行模板渲染前）完成自定义模板函数的绑定，切勿在运行时并发调用。
:::

## 使用示例

### 示例 1：使用 `BindFunc` 绑定单个函数

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
)

// 用于测试的带参数的自定义模板函数
func funcHello(name string) string {
	return fmt.Sprintf(`Hello %s`, name)
}

func main() {
	// 绑定全局的模板函数
	g.View().BindFunc("hello", funcHello)

	// 普通方式传参
	parsed1, err := g.View().ParseContent(context.TODO(), `{{hello "GoFrame"}}`, nil)
	if err != nil {
		panic(err)
	}
	fmt.Println(parsed1)

	// 通过管道传参
	parsed2, err := g.View().ParseContent(context.TODO(), `{{"GoFrame" | hello}}`, nil)
	if err != nil {
		panic(err)
	}
	fmt.Println(parsed2)
}
```

执行后，输出结果为：

```
Hello GoFrame
Hello GoFrame
```

### 示例 2：使用 `BindFuncMap` 批量绑定函数（含错误返回）

```go
package main

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/gogf/gf/v2/os/gview"
)

// 返回 1 个值的模板函数
func funcGreeting(name string) string {
	return fmt.Sprintf("Welcome, %s!", name)
}

// 返回 (any, error) 2 个值的模板函数
func funcSafeUpper(s string) (string, error) {
	if s == "" {
		return "", errors.New("input string cannot be empty")
	}
	return strings.ToUpper(s), nil
}

func main() {
	view := gview.New()
	// 通过 BindFuncMap 一次性批量注册多个自定义模板函数
	view.BindFuncMap(gview.FuncMap{
		"greeting":  funcGreeting,
		"safeUpper": funcSafeUpper,
	})

	result, err := view.ParseContent(context.TODO(), `{{greeting ("goframe" | safeUpper)}}`)
	if err != nil {
		panic(err)
	}
	fmt.Println(result)

	// 当自定义函数返回非 nil error 时，模板解析中止并返回错误
	_, err = view.ParseContent(context.TODO(), `{{safeUpper ""}}`)
	if err != nil {
		fmt.Println("parse error:", err)
	}
}
```

执行后，输出结果类似：

```
Welcome, GOFRAME!
parse error: template parsing failed: template: TemplateContent:1:2: executing "TemplateContent" at <safeUpper "">: error calling safeUpper: input string cannot be empty
```
