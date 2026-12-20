---
title: "静态文件服务"
url: "https://goframe.org/docs/web/senior-static-server"
markdown_url: "https://goframe.org/docs/web/senior-static-server.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中配置与使用HTTP Server静态文件服务的完整能力，涵盖SetServerRoot、AddSearchPath、AddStaticPath、SetIndexFiles与GetIndexFiles、SetIndexFolder、URI重写等配置方法，完整说明请求处理与文件检索优先级、v2.10.6新增的os.OpenRoot搜索根目录安全锚定（防路径穿越与符号链接逃逸）和目录列表XSS安全转义，并提供基础服务、路径映射、重写及跨域等完整示例。"
keywords: ["GoFrame", "GoFrame框架", "ghttp", "静态文件服务", "SetServerRoot", "AddSearchPath", "AddStaticPath", "GetIndexFiles", "SetIndexFiles", "SetIndexFolder", "SetFileServerEnabled", "URI重写", "检索优先级", "os.OpenRoot", "目录安全锚定", "XSS转义", "gres资源管理"]
---

# 静态文件服务

## 静态文件服务配置

默认情况下，`GoFrame Server` 关闭了静态文件服务功能；当开发者通过 `SetServerRoot`、`AddSearchPath` 或 `AddStaticPath` 配置了**静态文件目录**时，静态文件服务总开关（`FileServerEnabled`）将会自动开启。

静态文件服务涉及的常用配置方法如下：

```go
// 设置 HTTP Server 静态文件根目录（会重置 SearchPaths 为该目录）
func (s *Server) SetServerRoot(root string)

// 添加静态文件搜索目录，支持绝对路径、相对路径及 gres 资源路径
func (s *Server) AddSearchPath(path string)

// 设置访问目录时默认检索的首页文件列表，如：index.html, index.htm
func (s *Server) SetIndexFiles(indexFiles []string)

// 获取当前配置的默认首页文件列表
func (s *Server) GetIndexFiles() []string

// 设置在访问目录且未找到首页文件时，是否允许展示目录文件列表
func (s *Server) SetIndexFolder(enabled bool)

// 添加自定义 URI 前缀与静态目录路径的映射关系
func (s *Server) AddStaticPath(prefix string, path string)

// 静态文件服务总开关：开启或关闭静态文件服务
func (s *Server) SetFileServerEnabled(enabled bool)

// 设置单条 URI 重写规则
func (s *Server) SetRewrite(uri string, rewrite string)

// 批量设置 URI 重写规则
func (s *Server) SetRewriteMap(rewrites map[string]string)
```

简要说明：

1. `SetIndexFiles` / `GetIndexFiles` 用于设置和获取访问目录时默认检索的首页文件名列表（按 slice 顺序依次查找）。若命中首页文件则直接返回文件内容，否则依据 `SetIndexFolder` 决定展示目录列表（`true`）或返回 `403 Forbidden`（`false`）。默认 `IndexFiles` 为：`[]string{"index.html", "index.htm"}`。
2. `SetIndexFolder` 控制在访问目录且未匹配到 `IndexFiles` 时是否输出目录文件列表页面，默认关闭（`false`）。
3. `SetServerRoot` 设置静态文件服务的根目录，会自动将 `SearchPaths` 重置为仅包含该目录，并开启 `FileServerEnabled`。
4. `AddSearchPath` 用于追加额外的静态文件搜索目录，可多次调用，按添加顺序依次检索。
5. `AddStaticPath` 用于添加自定义 `URI` 前缀与静态目录的映射关系，便于灵活规划静态资源访问路径。
6. `SetRewrite` / `SetRewriteMap` 用于设置精确 `URI` 重写规则（类似 `Nginx` 的 `rewrite`），在请求入口即改写 `r.URL.Path`，既适用于静态文件服务，也适用于动态路由。

:::tip
- `SetServerRoot`、`AddSearchPath`、`AddStaticPath` 均优先检查 `gres` 内存资源（详见 [资源管理](https://goframe.org/docs/core/gres)），未命中时通过 `gfile.Search` 查找磁盘目录，因此**支持绝对路径、相对路径以及 `gres` 资源路径**（例如使用 `SetServerRoot(".")` 将当前运行目录作为静态根目录）。
- 一旦通过 `SetFileServerEnabled(false)` 关闭静态文件服务总开关，所有静态文件与静态目录访问都会失效。
:::

## 请求与文件检索优先级

### 请求处理优先级

在 `ServeHTTP` 的核心调度流程中，静态服务与动态路由的匹配优先级为：

**`静态文件` > `动态路由` > `静态目录列表`**

具体规则如下：

1. 当 `FileServerEnabled` 开启时，优先按请求 `URI` 检索静态资源；若命中**具体静态文件**（包含访问目录时自动匹配到的 `IndexFiles` 首页文件），直接返回该文件内容。
2. 若请求路径命中了**静态目录**（且目录下无 `IndexFiles`），同时又存在匹配的动态路由处理器，则**动态路由优先执行**。
3. 若既未命中具体静态文件也未命中动态路由，且路径指向一个静态目录，则按 `SetIndexFolder` 开关返回目录列表页面或 `403 Forbidden`。

### 静态文件检索优先级

在 `searchStaticFile` 内部，静态文件的搜索顺序严格遵循以下优先级：

**`StaticPaths（gres > 磁盘）` > `ServerRoot / SearchPaths（gres > 磁盘）` > `gres 根目录`**

1. **自定义静态路径映射 `StaticPaths`（`AddStaticPath`）**：按绑定前缀 `Prefix` 长度从长到短（精确度优先）依次匹配，且校验路径边界（避免 `/static/style` 误匹配 `/static/style.css`）。命中前缀后，先查找 `gres` 内存资源，未命中再查找本地磁盘目录。
2. **根目录与搜索路径 `ServerRoot` / `SearchPaths`（`SetServerRoot` / `AddSearchPath`）**：按配置顺序依次查找，每条路径同样优先检索 `gres` 资源，再检索本地磁盘目录。
3. **`gres` 根目录回退**：仅当未配置任何 `StaticPaths` 和 `SearchPaths`、但手动开启了 `SetFileServerEnabled(true)` 时，直接按请求 `URI` 从 `gres` 根目录检索内存资源。

## 安全特性（`v2.10.6+`）

### 搜索根目录安全锚定（防路径穿越与符号链接逃逸）

从 `v2.10.6` 起，通过 `SetServerRoot`、`AddSearchPath`、`AddStaticPath` 检索到的磁盘静态文件均会记录其所属的搜索根目录，打开文件前先通过 `filepath.Rel` 与 `filepath.IsLocal` 校验目标是否位于根目录内，再使用 Go 标准库的 **`os.OpenRoot(rootPath)`** 锚定根目录打开文件：

- **阻止同前缀兄弟目录穿越**：例如静态根目录为 `/srv/static` 时，即使客户端发送未规范化的 `/../static-evil/secret.txt` 请求，也会被拦截并直接返回 **`403 Forbidden`**。
- **阻止符号链接逃逸**：搜索根目录内指向根外部的符号链接（无论是相对路径还是绝对路径符号链接）均会被 `os.Root` 拒绝并返回 **`403 Forbidden`**。

:::note
- 搜索根目录内部、且目标仍位于同一根目录内的**相对路径符号链接**可正常访问；但**绝对路径符号链接**（即使目标恰好在根目录内）会按 `os.Root` 的安全约束被拒绝。
- `r.Response.ServeFile`、`r.Response.ServeFileDownload` 属于业务代码显式指定路径的接口，以及 `gres` 内存资源读取，均不受磁盘搜索目录锚定规则影响。
:::

### 目录列表页 URL 与 HTML 安全转义（防 XSS 注入）

从 `v2.10.6` 起，当开启 `SetIndexFolder(true)` 生成静态目录列表 HTML 页面时：

- 页面标题（`Index of ...`）与文件/目录显示名称均通过 `html.EscapeString` 进行 HTML 实体转义；
- 目录项链接与上级目录（`..`）链接的 `href` 属性均先经 `url.URL` 百分号编码，再经 `html.EscapeString` 转义。

该机制可防止恶意构造的目录名或包含特殊字符（如 `<`、`>`、`"`、`&`、空格、`#`、`?`）的文件名引发 XSS 注入或链接截断。

:::tip
如需为静态文件目录增加访问鉴权，可结合 `HookBeforeServe` 与 [BasicAuth基础认证](https://goframe.org/docs/web/senior-basic-auth) 进行统一拦截保护。
:::

## 示例 1：基本使用

```go
package main

import "github.com/gogf/gf/v2/frame/g"

// 静态文件服务器基本使用
func main() {
	s := g.Server()
	s.SetIndexFolder(true)
	s.SetServerRoot("/Users/john/Temp")
	s.AddSearchPath("/Users/john/Documents")
	s.SetPort(8199)
	s.Run()
}
```

## 示例 2：静态目录映射

```go
package main

import "github.com/gogf/gf/v2/frame/g"

// 静态文件服务器，支持自定义静态目录映射
func main() {
	s := g.Server()
	s.SetIndexFolder(true)
	s.SetServerRoot("/Users/john/Temp")
	s.AddSearchPath("/Users/john/Documents")
	s.AddStaticPath("/my-doc", "/Users/john/Documents")
	s.SetPort(8199)
	s.Run()
}
```

## 示例 3：静态目录映射，优先级控制

静态目录映射的优先级按照绑定的 `URI` 精准度（前缀长度从长到短）进行控制，绑定的 `URI` 越精准，优先级越高。

```go
package main

import "github.com/gogf/gf/v2/frame/g"

// 静态文件服务器，支持自定义静态目录映射优先级
func main() {
	s := g.Server()
	s.SetIndexFolder(true)
	s.SetServerRoot("/Users/john/Temp")
	s.AddSearchPath("/Users/john/Documents")
	s.AddStaticPath("/my-doc", "/Users/john/Documents")
	s.AddStaticPath("/my-doc/test", "/Users/john/Temp")
	s.SetPort(8199)
	s.Run()
}
```

其中，访问 `/my-doc/test` 的优先级高于 `/my-doc`。因此即使 `/Users/john/Documents` 目录下也存在 `test` 子目录（与自定义的 `/my-doc/test` 映射冲突），请求 `/my-doc/test` 仍会优先映射到 `/Users/john/Temp`。

## 示例 4：`URI` 重写

`GoFrame` 框架支持使用 `SetRewrite` / `SetRewriteMap` 将指定的 `URI` 重写为目标 `URI`。

假设 `/Users/john/Temp` 目录下存在两个文件 `test1.html` 与 `test2.html`：

```go
package main

import "github.com/gogf/gf/v2/frame/g"

func main() {
	s := g.Server()
	s.SetServerRoot("/Users/john/Temp")
	s.SetRewrite("/test.html", "/test1.html")
	s.SetRewriteMap(g.MapStrStr{
		"/my-test1": "/test1.html",
		"/my-test2": "/test2.html",
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后：

1. 访问 `/test.html`，最终会被重写到 `/test1.html`，返回 `test1.html` 的内容；
2. 访问 `/my-test1`，最终会被重写到 `/test1.html`，返回 `test1.html` 的内容；
3. 访问 `/my-test2`，最终会被重写到 `/test2.html`，返回 `test2.html` 的内容。

## 示例 5：静态资源跨域

静态资源请求同样会触发 `HookBeforeServe` 等事件回调，因此可以通过 `Hook` 为静态文件统一注入跨域响应头（更多跨域说明请参考 [CORS跨域处理](https://goframe.org/docs/web/senior-cors)）：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/glog"
)

func beforeServeHook(r *ghttp.Request) {
	glog.Debugf(r.GetCtx(), "beforeServeHook [is file:%v] URI:%s", r.IsFileRequest(), r.RequestURI)
	r.Response.CORSDefault()
}

// 利用 Hook 注入跨域配置
func main() {
	s := g.Server()
	s.BindHookHandler("/*", ghttp.HookBeforeServe, beforeServeHook)
	s.SetServerRoot(".")
	s.SetFileServerEnabled(true)
	s.SetAddr(":8080")
	s.Run()
}
```
