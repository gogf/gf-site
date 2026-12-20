---
title: "HTTPClient-文件上传"
url: "https://goframe.org/docs/web/http-client-file-uploading"
markdown_url: "https://goframe.org/docs/web/http-client-file-uploading.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中HTTP客户端与服务端的文件上传实现方案，涵盖单文件上传、多文件批量上传以及@file:参数语法。同时讲解了通过UploadFile.Filename自定义保存文件名、ClientMaxBodySize大小限制，以及规范路由通过*ghttp.UploadFile与ghttp.UploadFiles自动识别OpenAPI文件类型的完整示例。"
keywords: ["GoFrame", "GoFrame框架", "HTTPClient", "gclient", "HTTP客户端", "文件上传", "单文件上传", "多文件上传", "UploadFile", "UploadFiles", "规范路由", "multipart/form-data", "ClientMaxBodySize", "自定义文件名", "OpenAPI"]
---

# HTTPClient-文件上传

`GoFrame` 支持非常方便的表单文件上传功能，并且 `HTTP` 客户端（`gclient`）对上传功能进行了必要的封装，极大简化了文件上传调用。

:::warning
注意：服务端允许上传的文件大小受到 `ghttp.Server` 的 `ClientMaxBodySize` 配置影响（[ServerConfig 文档](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig)），默认支持的最大请求体大小为 `8MB`。
:::

## 服务端

在服务端通过 `Request` 对象获取上传文件：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

// Upload uploads files to /tmp .
func Upload(r *ghttp.Request) {
	files := r.GetUploadFiles("upload-file")
	names, err := files.Save("/tmp/")
	if err != nil {
		r.Response.WriteExit(err)
	}
	r.Response.WriteExit("upload successfully: ", names)
}

// UploadShow shows uploading single file page.
func UploadShow(r *ghttp.Request) {
	r.Response.Write(`
	<html>
	<head>
		<title>GoFrame Upload File Demo</title>
	</head>
		<body>
			<form enctype="multipart/form-data" action="/upload" method="post">
				<input type="file" name="upload-file" />
				<input type="submit" value="upload" />
			</form>
		</body>
	</html>
	`)
}

// UploadShowBatch shows uploading multiple files page.
func UploadShowBatch(r *ghttp.Request) {
	r.Response.Write(`
	<html>
	<head>
		<title>GoFrame Upload Files Demo</title>
	</head>
		<body>
			<form enctype="multipart/form-data" action="/upload" method="post">
				<input type="file" name="upload-file" />
				<input type="file" name="upload-file" />
				<input type="submit" value="upload" />
			</form>
		</body>
	</html>
	`)
}

func main() {
	s := g.Server()
	s.Group("/upload", func(group *ghttp.RouterGroup) {
		group.POST("/", Upload)
		group.ALL("/show", UploadShow)
		group.ALL("/batch", UploadShowBatch)
	})
	s.SetPort(8199)
	s.Run()
}
```

该服务端提供了 3 个接口：

1. [http://127.0.0.1:8199/upload/show](http://127.0.0.1:8199/upload/show) 地址用于展示单个文件上传的 H5 页面；
2. [http://127.0.0.1:8199/upload/batch](http://127.0.0.1:8199/upload/batch) 地址用于展示多个文件上传的 H5 页面；
3. [http://127.0.0.1:8199/upload](http://127.0.0.1:8199/upload) 接口用于真实的表单文件上传，该接口同时支持单个文件或者多个文件上传。

访问 [http://127.0.0.1:8199/upload/show](http://127.0.0.1:8199/upload/show) 选择需要上传的单个文件，提交之后可以看到文件上传成功到服务器上。

**关键代码说明**

1. 我们在服务端可以通过 `r.GetUploadFiles` 方法获得上传的所有文件对象，也可以通过 `r.GetUploadFile` 获取单个上传的文件对象。
2. 在 `r.GetUploadFiles("upload-file")` 中的参数 `"upload-file"` 为本示例中客户端上传时的表单文件域名称，开发者可以根据前后端约定在客户端中定义，以方便服务端接收表单文件域参数。
3. 通过 `files.Save` 可以将上传的多个文件方便地保存到指定的目录下，并返回保存成功的文件名。如果是批量保存，只要任意一个文件保存失败，都将会立即返回错误。此外，`Save` 方法的第二个参数支持随机自动命名上传文件。
4. 通过 `group.POST("/", Upload)` 注册的路由仅支持 `POST` 方式访问。

## 客户端

### 单文件上传

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	var (
		ctx  = gctx.New()
		path = "/home/john/Workspace/Go/github.com/gogf/gf/v2/version.go"
	)
	result, err := g.Client().Post(ctx, "http://127.0.0.1:8199/upload", "upload-file=@file:"+path)
	if err != nil {
		glog.Fatalf(ctx, `%+v`, err)
	}
	defer result.Close()
	fmt.Println(result.ReadAllString())
}
```

注意到了吗？文件上传参数格式使用了 `参数名=@file:文件路径`，HTTP 客户端将会自动解析**文件路径**对应的文件内容并读取提交给服务端。原本复杂的文件上传操作被 `gclient` 进行了封装处理，用户只需要使用 `@file:` + 文件路径来构成参数值即可。其中，`文件路径` 请使用本地文件绝对路径。

首先运行服务端程序之后，再运行这个上传客户端（注意修改上传的文件路径为本地真实文件路径），执行后可以看到文件被成功上传到服务器的指定路径下。

### 多文件上传

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	var (
		ctx   = gctx.New()
		path1 = "/Users/john/Pictures/logo1.png"
		path2 = "/Users/john/Pictures/logo2.png"
	)
	result, err := g.Client().Post(
		ctx,
		"http://127.0.0.1:8199/upload",
		fmt.Sprintf(`upload-file=@file:%s&upload-file=@file:%s`, path1, path2),
	)
	if err != nil {
		glog.Fatalf(ctx, `%+v`, err)
	}
	defer result.Close()
	fmt.Println(result.ReadAllString())
}
```

可以看到，多个文件上传提交参数格式为 `参数名=@file:xxx&参数名=@file:xxx...`，也可以使用 `参数名[]=@file:xxx&参数名[]=@file:xxx...` 的形式。

首先运行服务端程序之后，再运行这个上传客户端（注意修改上传的文件路径为本地真实文件路径），执行后可以看到文件被成功上传到服务器的指定路径下。

## 自定义文件名称

很简单，修改 `ghttp.UploadFile` 对象的 `Filename` 属性（继承自 `*multipart.FileHeader`）即可：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	s := g.Server()
	s.BindHandler("/upload", func(r *ghttp.Request) {
		file := r.GetUploadFile("TestFile")
		if file == nil {
			r.Response.Write("empty file")
			return
		}
		file.Filename = "MyCustomFileName.txt"
		fileName, err := file.Save(gfile.Temp())
		if err != nil {
			r.Response.Write(err)
			return
		}
		r.Response.Write(fileName)
	})
	s.SetPort(8999)
	s.Run()
}
```

## 规范路由接收上传文件

服务端使用规范路由时，可以直接在请求结构体中定义文件字段来接收上传的文件：

- 单文件上传使用 `*ghttp.UploadFile` 类型；
- 多文件上传使用 `ghttp.UploadFiles`（即 `[]*ghttp.UploadFile`）类型；
- 在 `g.Meta` 中通过 `mime:"multipart/form-data"` 指定请求的 `MIME` 类型；
- `GoFrame` 的 `goai` 组件在生成 `OpenAPIv3` 接口文档时，已内置自动将 `*ghttp.UploadFile` 识别为 `type: "file"`、将 `ghttp.UploadFiles` / `[]*ghttp.UploadFile` 识别为元素类型为 `file` 的 `array`，**无需再手动在字段标签上设置 `type:"file"`**。

完整示例：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/errors/gcode"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gfile"
)

type FileUploadReq struct {
	g.Meta `path:"/upload/single" method:"post" mime:"multipart/form-data" tags:"Upload" summary:"单文件上传"`
	File   *ghttp.UploadFile `json:"file" v:"required" dc:"上传的单个文件"`
}

type FileUploadRes struct {
	Name string `json:"name" dc:"保存后的文件名"`
}

type FilesUploadReq struct {
	g.Meta `path:"/upload/batch" method:"post" mime:"multipart/form-data" tags:"Upload" summary:"多文件上传"`
	Files  ghttp.UploadFiles `json:"files" v:"required" dc:"上传的多个文件"`
}

type FilesUploadRes struct {
	Names []string `json:"names" dc:"保存后的文件名列表"`
}

type UploadController struct{}

func (c *UploadController) Single(ctx context.Context, req *FileUploadReq) (res *FileUploadRes, err error) {
	if req.File == nil {
		return nil, gerror.NewCode(gcode.CodeMissingParameter, "请选择需要上传的文件")
	}
	name, err := req.File.Save(gfile.Temp())
	if err != nil {
		return nil, err
	}
	return &FileUploadRes{Name: name}, nil
}

func (c *UploadController) Batch(ctx context.Context, req *FilesUploadReq) (res *FilesUploadRes, err error) {
	if len(req.Files) == 0 {
		return nil, gerror.NewCode(gcode.CodeMissingParameter, "请选择需要上传的文件")
	}
	names, err := req.Files.Save(gfile.Temp())
	if err != nil {
		return nil, err
	}
	return &FilesUploadRes{Names: names}, nil
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Bind(new(UploadController))
	})
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	s.SetPort(8199)
	s.Run()
}
```
