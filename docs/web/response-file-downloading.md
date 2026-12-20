---
title: "数据返回-文件下载"
url: "https://goframe.org/docs/web/response-file-downloading"
markdown_url: "https://goframe.org/docs/web/response-file-downloading.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 数据返回"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中通过ghttp.Response响应对象实现静态文件在线展示、附件流式下载与内存字节流输出的完整能力。全面覆盖ServeFile、ServeFileDownload和ServeContent三个核心方法，解析内置内存资源管理器与本地磁盘文件的查找优先级、遵循RFC 6266标准的UTF-8中文文件名编码与路径穿越安全清洗、自动暴露跨域下载响应头以及HTTP分段断点续传和条件缓存协商特性。"
keywords: ["GoFrame", "GoFrame框架", "文件下载", "ServeFile", "ServeFileDownload", "ServeContent", "gres", "Content-Disposition", "RFC 6266", "中文文件名", "Access-Control-Expose-Headers", "断点续传", "Range请求", "ghttp.Response", "流式下载"]
---

# 数据返回-文件下载

## 相关方法

`Response` 对象提供了完善的文件展示、附件下载与流式内容输出能力：

```go
func (r *Response) ServeFile(path string, allowIndex ...bool)
func (r *Response) ServeFileDownload(path string, name ...string)
func (r *Response) ServeContent(name string, modTime time.Time, content io.ReadSeeker)
```

:::tip
`ServeFile` 与 `ServeFileDownload` 均会**优先从 `gres` 资源管理器中读取已打包到内存中的静态文件**，若内存资源中未找到，再检索本地磁盘文件系统（`gfile.Search`）；若均不存在，则自动返回 `404 Not Found`。
:::

## `ServeFile`

通过给定文件路径 `path`，`ServeFile` 方法会自动识别文件格式（MIME 类型）：若是浏览器可直接渲染的文本、图片、PDF 等类型，将在页面中直接展示；若 `path` 指向目录，可通过第二个可选参数 `allowIndex` 控制是否允许展示目录下的文件列表（默认跟随服务端配置 `IndexFolder`，为 `false` 时返回 `403 Forbidden`）。

使用示例：

![](https://goframe.org/markdown/2bb757548c004e021cf802495fe8d2be.png)

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.ServeFile("test.txt")
	})
	s.SetPort(8999)
	s.Run()
}
```

访问 [http://127.0.0.1:8999](http://127.0.0.1:8999) 可以看到文件内容被直接展示在页面中。

## `ServeFileDownload`

`ServeFileDownload` 是实际业务中使用频率最高的文件下载方法，用于引导客户端将指定文件作为附件下载，并支持通过第二个可选参数 `name` 自定义下载后的文件名。底层基于流式传输（`ServeContent`），内存占用低且支持 `Range` 分段请求。

`ServeFileDownload` 在响应头处理上内置了以下增强特性：

1. **UTF-8 中文文件名与安全清洗（RFC 6266）**：底层通过 `mime.FormatMediaType("attachment", ...)` 生成标准的 `Content-Disposition` 响应头，原生支持中文及任意 UTF-8 文件名（自动编码为 `filename*=utf-8''...` 格式，避免浏览器乱码）；同时会自动清洗路径穿越字符（统一斜杠并取 `path.Base`）、剔除 Unicode 控制字符（防止响应头注入），若清洗后为空或 `.`/`..` 则安全回退为 `download`。
2. **自动暴露跨域下载响应头**：框架会自动设置 `Access-Control-Expose-Headers: Content-Disposition`，方便前后端分离场景下前端通过 `Fetch` / `Axios` 直接读取响应头中的下载文件名。

使用示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		// 使用原文件名下载
		r.Response.ServeFileDownload("test.txt")
	})
	s.BindHandler("/report", func(r *ghttp.Request) {
		// 自定义中文下载文件名（自动遵循 RFC 6266 编码并暴露 Content-Disposition）
		r.Response.ServeFileDownload("test.txt", "年度财务报表.txt")
	})
	s.SetPort(8999)
	s.Run()
}
```

访问 [http://127.0.0.1:8999](http://127.0.0.1:8999) 或 [http://127.0.0.1:8999/report](http://127.0.0.1:8999/report) 可以看到浏览器触发了文件下载，而不是直接展示文本内容。

## `ServeContent`

当文件内容并非来自本地文件，而是动态生成在内存中（如导出 `Excel`/`CSV`、生成二进制字节流）或来自任意实现 `io.ReadSeeker` 的数据源时，可以直接使用 `ServeContent` 方法：

```go
func (r *Response) ServeContent(name string, modTime time.Time, content io.ReadSeeker)
```

`ServeContent` 底层调用标准库 `http.ServeContent`，相比直接 `Write` 或 `io.Copy`，具有以下优势：

- **支持 `Range` 断点续传**：自动解析并响应 HTTP `Range` 请求头，支持大文件分片下载与音视频拖拽播放。
- **自动识别 MIME 类型**：根据 `name` 的扩展名（或内容嗅探）自动设置 `Content-Type`。
- **支持 HTTP 条件缓存协商**：自动处理 `If-Match`、`If-Unmodified-Since`、`If-None-Match`、`If-Modified-Since` 与 `If-Range` 等请求头（命中时自动返回 `304 Not Modified`）。

使用示例（从内存字节流触发下载）：

```go
package main

import (
	"bytes"
	"mime"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/export", func(r *ghttp.Request) {
		data := []byte("id,name\n1,john\n2,smith\n")
		fileName := "用户列表.csv"

		r.Response.Header().Set(
			ghttp.HeaderContentDisposition,
			mime.FormatMediaType("attachment", map[string]string{"filename": fileName}),
		)
		r.Response.Header().Set(
			ghttp.HeaderAccessControlExposeHeaders,
			ghttp.HeaderContentDisposition,
		)
		r.Response.ServeContent(fileName, time.Now(), bytes.NewReader(data))
	})
	s.SetPort(8999)
	s.Run()
}
```
