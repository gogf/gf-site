---
title: "模板引擎"
url: "https://goframe.org/docs/core/gview"
markdown_url: "https://goframe.org/docs/core/gview.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 模板引擎"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 GoFrame 框架模板引擎 gview 的核心特性与通用视图管理方式。详细说明如何通过 gview.Instance、g.View 和 gview.New 获取与创建视图对象，使用 Parse、ParseDefault、ParseContent、ParseWithOptions（及 gview.ParseContent 包级函数）解析模板文件与内容，以及默认多目录搜索规则（包含 template 与 resource/template 子目录及 gres 资源管理支持）、模板目录与错误日志输出环境变量配置和自动缓存更新机制。"
keywords: ["GoFrame", "GoFrame框架", "模板引擎", "gview", "gview.Instance", "gview.New", "Parse", "ParseDefault", "ParseContent", "ParseWithOptions", "SetPath", "AddPath", "SetDelimiters", "GF_GVIEW_PATH", "GF_GVIEW_ERRORPRINT", "模板目录", "缓存机制", "自动检测更新"]
---

# 模板引擎

## 模板引擎特点

1. 简单、易用、强大；
2. 支持多模板目录搜索及 `gres` 资源管理集成；
3. 支持 `layout` 模板设计；
4. 支持模板视图对象单例模式；
5. 与配置管理模块原生集成，使用方便；
6. 底层采用了二级缓存设计，性能高效；
7. 新增模板标签及大量的内置模板变量、模板函数；
8. 支持模板文件修改后自动更新缓存机制，对开发过程更友好；
9. `define` / `template` 标签支持跨模板调用（同一模板路径包括子目录下的模板文件）；
10. `include` 标签支持任意路径的模板文件引入。

## 通用视图管理

通用视图管理即使用原生的模板引擎 `gview` 模块来实现模板管理，包括模板读取展示、模板变量渲染等。可以通过 `gview.Instance(name ...string)` 按单例名称获取视图单例对象，也可以通过对象管理器 `g.View(name ...string)` 获取对应的单例 `gview` 对象（与配置管理自动集成）。

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gview](https://pkg.go.dev/github.com/gogf/gf/v2/os/gview)

**核心方法说明**：

1. `gview.Instance(name ...string) *View` / `g.View(name ...string) *gview.View`：按实例名称获取对应的单例模板引擎对象（默认名称为 `"default"`）；
2. `gview.New(path ...string) *View`：创建一个新的独立模板引擎对象（不受单例管理），可选传入初始模板目录路径 `path`；
3. `SetPath` / `AddPath`：用于设置或添加当前模板引擎对象的模板目录路径，其中 `SetPath` 会覆盖已有的全部搜索目录，多目录场景推荐使用 `AddPath`；
4. `Assign` / `Assigns`：用于设置全局模板变量，通过该模板引擎解析的所有模板均可以使用这些模板变量；
5. `BindFunc` / `BindFuncMap`：用于向模板引擎绑定自定义全局模板函数，具体使用方法参考 [模板函数-自定义函数](https://goframe.org/docs/core/gview-funcs-custom)；
6. 模板解析方法（解析时仅支持传入临时模板变量 `params ...Params`，自定义模板函数需提前通过 `BindFunc` / `BindFuncMap` 注册）：
   - `Parse(ctx context.Context, file string, params ...Params) (string, error)`：解析指定模板文件；
   - `ParseDefault(ctx context.Context, params ...Params) (string, error)`：解析配置的默认模板文件（`DefaultFile`，默认为 `index.html`）；
   - `ParseContent(ctx context.Context, content string, params ...Params) (string, error)`：直接解析模板内容字符串（同时提供包级便捷函数 `gview.ParseContent(ctx, content, params...)` 使用默认视图对象解析）；
   - `ParseWithOptions(ctx context.Context, opts Options) (string, error)`：通过 `gview.Options` 精细控制模板解析行为（注：旧版 `Option` 别名与 `ParseOption` 方法已标记 `Deprecated`，请使用 `Options` 与 `ParseWithOptions`）：

```go
type Options struct {
    File    string // 模板文件路径（绝对路径或相对于搜索目录的路径）
    Content string // 模板内容；若非空则忽略 File 直接解析该内容
    Orphan  bool   // 为 true 时仅解析单个 File 文件，不递归解析同目录下的其他模板文件
    Params  Params // 本次解析的模板变量
}
```

7. `SetDelimiters(left, right string)`：用于设置该模板引擎对象的模板解析分隔符号，默认为 `{{` 和 `}}`（与 `Vue` 前端框架语法冲突时可自定义）。

:::warning
需要注意，在 `GoFrame v2` 中，所有模板解析方法的第一个输入参数均为 `context.Context` 上下文变量。
:::

### 示例 1：解析模板文件

`index.tpl`

```html
id:{{.id}}, name:{{.name}}
```

`main.go`

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/template", func(r *ghttp.Request) {
        _ = r.Response.WriteTpl("index.tpl", g.Map{
            "id":   123,
            "name": "john",
        })
    })
    s.SetPort(8199)
    s.Run()
}
```

执行后，访问 [http://127.0.0.1:8199/template](http://127.0.0.1:8199/template) 可以看到解析后的内容为：`id:123, name:john`。

### 示例 2：解析模板内容

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/template", func(r *ghttp.Request) {
        tplContent := `id:{{.id}}, name:{{.name}}`
        _ = r.Response.WriteTplContent(tplContent, g.Map{
            "id":   123,
            "name": "john",
        })
    })
    s.SetPort(8199)
    s.Run()
}
```

执行后，访问 [http://127.0.0.1:8199/template](http://127.0.0.1:8199/template) 可以看到解析后的内容为：`id:123, name:john`。

也可以不依赖 `WebServer`，直接调用包级函数 `gview.ParseContent` 解析模板字符串：

```go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/os/gview"
)

func main() {
    content := `id:{{.id}}, name:{{.name}}`
    result, err := gview.ParseContent(context.Background(), content, gview.Params{
        "id":   123,
        "name": "john",
    })
    if err != nil {
        panic(err)
    }
    fmt.Println(result)
}
```

### 示例 3：自定义模板分隔符

在项目中经常会遇到 `Golang` 默认模板变量分隔符号与 `Vue` 模板分隔符号冲突的情况（默认都使用 `{{ }}`），可以使用 `SetDelimiters` 方法来自定义模板引擎的分隔符号：

```go
// main.go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    v := g.View()
    v.SetDelimiters("${", "}")
    b, err := v.Parse(
        context.TODO(),
        "gview_delimiters.tpl",
        g.Map{
            "k": "v",
        })
    fmt.Println(err)
    fmt.Println(b)
}
```

```html
<!-- gview_delimiters.tpl -->
test.tpl content, k: ${.k}
```

执行后，输出结果为：

```text
<nil>
test.tpl content, k: v
```

## 目录配置方法

`GoFrame` 框架的模板引擎支持灵活的多目录自动搜索功能。通过 `SetPath` 可以将模板搜索目录修改为单一指定目录，通过 `AddPath` 可以追加多个搜索目录。模板引擎底层会按照目录添加顺序作为优先级依次自动检索，直到找到首个匹配的模板文件；若所有搜索目录下均找不到该模板文件，则返回错误。

**默认目录搜索规则**：

1. **优先检索 `gres` 资源管理器**：当程序打包了资源文件（`!gres.IsEmpty()`）时，会优先在资源管理器中按已配置的搜索路径以及内置子目录（`template/`、`resource/template/` 等）查找模板文件。
2. **本地文件系统检索**：`gview` 视图对象初始化时（未指定 `path` 且未设置 `gf.gview.path` / `GF_GVIEW_PATH` 时），默认会自动添加以下搜索根路径，并在每个根路径下依次尝试查找目录本身、`template/` 以及 `resource/template` 子目录：
   - **当前工作目录**：例如当前工作目录为 `/home/www` 时，将依次搜索 `/home/www`、`/home/www/template`、`/home/www/resource/template`；
   - **当前可执行文件所在目录**：例如二进制文件所在目录为 `/tmp` 时，将依次搜索 `/tmp`、`/tmp/template`、`/tmp/resource/template`；
   - **当前 `main` 源代码包所在目录**（仅对源码开发环境有效）：例如 `main` 包所在目录为 `/home/john/workspace/gf-app` 时，将依次搜索 `/home/john/workspace/gf-app`、`/home/john/workspace/gf-app/template`、`/home/john/workspace/gf-app/resource/template`。

## 修改模板目录与错误日志开关

### 修改模板目录

可以通过以下方式修改视图对象的模板文件搜索目录，视图对象将仅在指定目录下检索模板文件：

1. （推荐）获取单例 `View` 对象，通过 `SetPath` 方法手动修改；
2. 通过命令行启动参数 `gf.gview.path` 指定；
3. 通过环境变量 `GF_GVIEW_PATH` 指定。

例如，可执行程序为 `main`，在 `Linux` / `macOS` 下可通过以下方式修改模板目录：

1. （推荐）通过单例对象代码设置：

```go
_ = g.View().SetPath("/opt/template")
```

2. 通过命令行参数：

```bash
./main --gf.gview.path=/opt/template
```

3. 通过环境变量：
   - 启动时为进程传入临时环境变量（注意变量赋值与命令之间使用空格分隔，不要加分号 `;`）：

     ```bash
     GF_GVIEW_PATH=/opt/template ./main
     ```

   - 或先通过 `export` 导出环境变量后再启动：

     ```bash
     export GF_GVIEW_PATH=/opt/template
     ./main
     ```

   - 或在代码中使用 `genv` 模块在视图初始化前设置环境变量：

     ```go
     _ = genv.Set("GF_GVIEW_PATH", "/opt/template")
     ```

### 控制错误日志打印

默认情况下，当模板目录不存在或模板文件未找到时，`gview` 除了向调用方返回 `error` 外，还会通过 `glog.Error` 输出详细检索路径日志。可以通过命令行参数 `gf.gview.errorprint` 或环境变量 `GF_GVIEW_ERRORPRINT`（默认为 `true`）关闭该标准输出错误日志：

```bash
# 命令行参数关闭
./main --gf.gview.errorprint=false

# 环境变量关闭
GF_GVIEW_ERRORPRINT=false ./main
```

## 自动检测更新

模板引擎使用了精心设计的**缓存机制**。当模板文件第一次被读取后会被缓存到内存中，后续读取将直接从缓存获取以提高执行效率。同时，模板引擎对本地文件系统中的模板文件提供了**自动检测更新机制**（基于 `gfsnotify`），当模板文件在外部被修改后，模板引擎能够即时感知并自动清理刷新缓存内容。

## 相关文档

## 目录导航

- **[模板引擎-模板函数](https://goframe.org/docs/core/gview-funcs.md)** (3 篇)：介绍`GoFrame`框架`gview`模板引擎的模板函数系统，作为文档导航页面引导开发者掌握模板函数的使用。涵盖基础函数、内置函数和自定义函数三大类别，通过丰富的模板函数实现动态模板渲染和视图处理，支持函数扩展提升Web应用程序开发的灵…
- [模板引擎-模板配置](https://goframe.org/docs/core/gview-config.md)：详细介绍 `GoFrame` 框架 `gview` 视图模板引擎的配置对象 `Config` 结构体定义、`DefaultConfig` 默认配置构造函数以及配置文件管理方式。全面涵盖单实例与多 `View` 单例对象配置、通过 `Set…
- [模板引擎-模板标签](https://goframe.org/docs/core/gview-tags.md)：全面讲解 `GoFrame` 框架 `gview` 模板引擎的标签语法、上下文变量与使用方法。介绍如何通过视图实例方法 `SetDelimiters` 自定义左右模板闭合标签，使用 `.` 访问当前局部变量、`$` 访问模板根级全局变量。…
- [模板引擎-模板变量](https://goframe.org/docs/core/gview-variable.md)：详细讲解 GoFrame 框架模板引擎 gview 中的内置模板变量与自定义变量对象用法。介绍 gview 自动注入的框架版本号变量 {{.version}} 和国际化语言变量 {{.I18nLanguage}}，并链接…
- [模板引擎-模板布局](https://goframe.org/docs/core/gview-layout.md)：全面介绍`GoFrame`框架`gview`模板引擎的两种布局方式。第一种是使用`define`和`template`标签组合，通过`define`定义模板内容块、`template`标签跨文件引入内容块实现模块化布局。第二种是使用`in…
- [模板引擎-XSS处理](https://goframe.org/docs/core/gview-xss.md)：在使用GoFrame框架的模板引擎时进行XSS处理。默认情况下，输出变量未进行HTML转码，可能导致XSS漏洞，但GoFrame框架提供了灵活的配置参数，通过AutoEncode或SetAutoEncode方法控制转义效果，以增强输出安全…
- [模板引擎-其他使用](https://goframe.org/docs/core/gview-more.md)：详细介绍 GoFrame 框架模板引擎 gview 在国际化和 WebServer 中的高级使用场景。涵盖 I18N 多语言渲染支持、通过 view.SetI18n 绑定自定义国际化管理器以及保留模板变量 I18nLanguage 的单页…
