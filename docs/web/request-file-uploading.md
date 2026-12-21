---
title: "请求输入-文件上传"
url: "https://goframe.org/docs/web/request-file-uploading"
markdown_url: "https://goframe.org/docs/web/request-file-uploading.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 请求输入"
published: "2024-10-21"
updated: "2026-12-21"
description: "本文从服务端请求输入视角详细介绍在 GoFrame 框架中处理多部分表单文件上传的完整方式，涵盖 r.GetUploadFile 与 r.GetUploadFiles 方法、UploadFile 和 UploadFiles 对象的保存目录自动创建、同名覆盖与随机重命名能力、规范路由中使用 *ghttp.UploadFile 与 ghttp.UploadFiles 配合 type:\"file\" 标签结构化接收单文件与多文件，以及 ClientMaxBodySize 与 FormParsingMemory 服务端配置项详解。"
keywords: ["GoFrame", "GoFrame框架", "文件上传", "请求输入", "UploadFile", "UploadFiles", "GetUploadFile", "GetUploadFiles", "multipart", "规范路由", "type标签", "ClientMaxBodySize", "FormParsingMemory", "单文件上传", "多文件上传", "Save方法"]
---

# 请求输入-文件上传

`GoFrame` 框架为 `HTTP` 服务端提供了开箱即用的 `multipart/form-data` 文件上传接收能力，既支持在**规范路由**中通过结构体字段（`*ghttp.UploadFile` / `ghttp.UploadFiles`）自动绑定和校验上传文件，也支持在普通路由中通过 `Request` 对象的 `GetUploadFile` / `GetUploadFiles` 方法直接获取并保存文件。

:::tip
如果需要了解使用 `g.Client()` 发起单文件/多文件上传（`@file:` 语法）以及 `HTML` 表单演示，请参考 [HTTPClient-文件上传](https://goframe.org/docs/web/http-client-file-uploading) 章节。
:::

## 常用类型与方法

`net/ghttp` 围绕服务端文件上传提供了以下核心类型与方法：

| 类型 / 方法 | 签名 | 说明 |
| --- | --- | --- |
| `ghttp.UploadFile` | `type UploadFile struct { *multipart.FileHeader; ... }` | 单个上传文件封装类型，内嵌 `*multipart.FileHeader`（可直接访问 `Filename`、`Size`、`Header`、`Open()`），并实现 `MarshalJSON`。 |
| `ghttp.UploadFiles` | `type UploadFiles []*UploadFile` | 多个上传文件切片类型，支持统一批量保存。 |
| `r.GetUploadFile` | `GetUploadFile(name string) *UploadFile` | 根据表单文件域名称 `name` 获取单个上传文件；若未上传对应文件则返回 `nil`。 |
| `r.GetUploadFiles` | `GetUploadFiles(name string) UploadFiles` | 根据表单文件域名称 `name` 获取多个上传文件；底层支持 `name`、`name[]` 以及带索引的 `name[0]`、`name[1]` 等表单字段命名；未上传则返回 `nil`。 |
| `UploadFile.Save` | `Save(dirPath string, randomlyRename ...bool) (filename string, err error)` | 将单个文件保存到指定目录 `dirPath`（目录不存在会自动创建）并返回保存后的文件名；`randomlyRename` 为 `true` 时会生成随机文件名并保留原扩展名。**注意：若目标路径已存在同名文件将会直接覆盖。** |
| `UploadFiles.Save` | `Save(dirPath string, randomlyRename ...bool) (filenames []string, err error)` | 按顺序保存切片中的所有文件并返回已保存文件名列表；若切片为空返回缺失参数错误，保存过程中任意文件失败会立即中止并返回错误。 |

## 规范路由接收文件（推荐）

在规范路由中，可以通过请求结构体字段直接接收上传文件，无需手动调用 `r.GetUploadFile` / `r.GetUploadFiles`：

- **单文件接收**：字段类型使用 `*ghttp.UploadFile`（推荐，便于判空及配合 `v:"required"` 校验）或 `ghttp.UploadFile`。
- **多文件接收**：字段类型使用 `ghttp.UploadFiles`（或 `[]*ghttp.UploadFile`），同一个接口兼容客户端上传 1 个或多个文件。
- **接口文档标记**：在 `g.Meta` 中声明 `mime:"multipart/form-data"`，并为文件字段添加 `type:"file"` 标签，以便 `OpenAPIv3` / `Swagger UI` 正确识别为文件上传参数。

:::note
1. 上传文件通过 `multipart/form-data` 作为请求结构体的普通字段接收，**不要**在 `*ghttp.UploadFile` 或 `ghttp.UploadFiles` 字段上添加 `body:"*"` 标签（`body:"*"` 仅用于接收顶层 `JSON` 数组请求体，若标注在文件字段上会在路由注册期直接报错）。
2. 自 `v2.10.7` 起，若客户端向 `*ghttp.UploadFile` 或 `ghttp.UploadFiles` 对应字段提交了空字符串等非文件参数，框架在结构体参数绑定阶段会自动过滤该非文件值并保持字段为空（交由 `v:"required"` 等后续校验规则处理），不再触发结构体转换 `panic`。
:::

### 使用示例

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gfile"
)

type UploadSingleReq struct {
	g.Meta `path:"/upload/single" method:"post" mime:"multipart/form-data"`
	File   *ghttp.UploadFile `json:"file" type:"file" v:"required#请选择上传文件" dc:"单个上传文件"`
}

type UploadSingleRes struct {
	Name string `json:"name"`
	Size int64  `json:"size"`
}

type UploadBatchReq struct {
	g.Meta `path:"/upload/batch" method:"post" mime:"multipart/form-data"`
	Files  ghttp.UploadFiles `json:"files" type:"file" v:"required#请选择上传文件" dc:"多个上传文件"`
}

type UploadBatchRes struct {
	Names []string `json:"names"`
}

type UploadController struct{}

func (c *UploadController) Single(ctx context.Context, req *UploadSingleReq) (res *UploadSingleRes, err error) {
	// 保存到临时目录，第二个参数为 true 表示随机重命名（保留原始文件扩展名）
	name, err := req.File.Save(gfile.Temp("upload"), true)
	if err != nil {
		return nil, err
	}
	return &UploadSingleRes{
		Name: name,
		Size: req.File.Size,
	}, nil
}

func (c *UploadController) Batch(ctx context.Context, req *UploadBatchReq) (res *UploadBatchRes, err error) {
	names, err := req.Files.Save(gfile.Temp("upload"), true)
	if err != nil {
		return nil, err
	}
	return &UploadBatchRes{
		Names: names,
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(UploadController))
	})
	s.SetPort(8199)
	s.Run()
}
```

启动服务后，可以通过 `curl` 测试单文件与多文件上传：

```bash
# 单文件上传
$ curl -X POST -F "file=@/path/to/demo.txt" "http://127.0.0.1:8199/upload/single"

# 多文件上传（同一字段名重复传入，或传入单个文件同样兼容）
$ curl -X POST -F "files=@/path/to/a.txt" -F "files=@/path/to/b.txt" "http://127.0.0.1:8199/upload/batch"
```

## `Request` 对象直接接收文件

在普通回调路由中，可以直接调用 `r.GetUploadFile` 与 `r.GetUploadFiles` 接收文件；如需自定义保存文件名，在调用 `Save` 前修改 `file.Filename` 即可：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	s := g.Server()
	// 单文件上传并自定义文件名
	s.BindHandler("POST:/upload/single", func(r *ghttp.Request) {
		file := r.GetUploadFile("file")
		if file == nil {
			r.Response.WriteExit("upload file cannot be empty")
		}
		file.Filename = "custom_" + gfile.Basename(file.Filename)
		name, err := file.Save(gfile.Temp("upload"))
		if err != nil {
			r.Response.WriteExit(err)
		}
		r.Response.WriteExit("upload successfully: ", name)
	})
	// 多文件上传并自动随机重命名
	s.BindHandler("POST:/upload/batch", func(r *ghttp.Request) {
		files := r.GetUploadFiles("files")
		if len(files) == 0 {
			r.Response.WriteExit("upload files cannot be empty")
		}
		names, err := files.Save(gfile.Temp("upload"), true)
		if err != nil {
			r.Response.WriteExit(err)
		}
		r.Response.WriteJsonExit(g.Map{
			"names": names,
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

## 服务端上传配置

处理文件上传（尤其是大文件上传）时，需要重点关注 `ghttp.ServerConfig` 中以下两个配置项：

| 配置项 | `YAML` 配置键 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `ClientMaxBodySize` | `clientMaxBodySize` | `8MB`（`8 * 1024 * 1024`） | 限制客户端单次请求体的最大字节数（当大于 `0` 时通过 `http.MaxBytesReader` 生效）。超过该限制的上传请求会被服务端拒绝。 |
| `FormParsingMemory` | `formParsingMemory` | `1MB`（`1024 * 1024`） | 解析 `multipart/form-data` 表单时允许使用的最大内存缓冲大小（传递给 `r.ParseMultipartForm`）。超出部分会自动写入操作系统临时磁盘文件，而非全部驻留内存，从而避免大文件上传引发内存飙升。 |

### 代码方式配置

```go
s := g.Server()
s.SetClientMaxBodySize(64 * 1024 * 1024) // 单次请求体最大 64MB
s.SetFormParsingMemory(10 * 1024 * 1024) // Multipart 表单内存缓冲 10MB
```

### 配置文件方式配置

在配置文件中可以直接使用带单位的大小字符串（如 `10MB`、`64m`、`512kb`，底层通过 `gfile.StrToSize` 解析）：

```yaml
server:
  address: ":8199"
  clientMaxBodySize: "64MB"
  formParsingMemory: "10MB"
```

更多服务端配置项请参考 [服务配置](https://goframe.org/docs/web/server-config) 章节。
