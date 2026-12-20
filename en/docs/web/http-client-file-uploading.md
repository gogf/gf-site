---
title: "HTTPClient - File Uploading"
url: "https://goframe.org/en/docs/web/http-client-file-uploading"
markdown_url: "https://goframe.org/en/docs/web/http-client-file-uploading.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to HTTP client and server file uploading in the GoFrame framework, covering single and multiple file uploads using the @file: syntax. Explains ClientMaxBodySize limits, customizing saved filenames via UploadFile.Filename, and standardized routing with *ghttp.UploadFile and ghttp.UploadFiles which are automatically recognized as file types in OpenAPIv3."
keywords: ["GoFrame", "GoFrame Framework", "HTTPClient", "gclient", "HTTP Client", "File Uploading", "Single File Upload", "Multiple File Upload", "UploadFile", "UploadFiles", "Standardized Router", "multipart/form-data", "ClientMaxBodySize", "Custom Filename", "OpenAPI"]
---

# HTTPClient - File Uploading

`GoFrame` provides very convenient form file uploading support, and its `HTTP` client (`gclient`) encapsulates the upload logic to greatly simplify file upload requests.

:::warning
Note: The maximum uploaded file size accepted by the server is controlled by the `ClientMaxBodySize` setting on `ghttp.Server` ([ServerConfig documentation](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig)). The default maximum request body size is `8MB`.
:::

## Server

On the server side, retrieve uploaded files through the `Request` object:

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

This server exposes three endpoints:

1. [http://127.0.0.1:8199/upload/show](http://127.0.0.1:8199/upload/show) displays an HTML page for uploading a single file;
2. [http://127.0.0.1:8199/upload/batch](http://127.0.0.1:8199/upload/batch) displays an HTML page for uploading multiple files;
3. [http://127.0.0.1:8199/upload](http://127.0.0.1:8199/upload) handles the actual form file upload, supporting both single and multiple files.

Open [http://127.0.0.1:8199/upload/show](http://127.0.0.1:8199/upload/show), select a file, and submit to verify that the file is uploaded to the server.

**Key Code Explanation**

1. On the server side, use `r.GetUploadFiles` to obtain all uploaded files for a form field, or `r.GetUploadFile` to obtain a single uploaded file.
2. The argument `"upload-file"` in `r.GetUploadFiles("upload-file")` is the form field name used by the client. Frontend and backend can agree on any field name.
3. `files.Save` saves multiple uploaded files to the specified directory and returns the saved filenames. During a batch save, if any file fails to save, an error is returned immediately. The optional second argument to `Save` enables random auto-renaming.
4. The route registered via `group.POST("/", Upload)` only accepts `POST` requests.

## Client

### Single File Upload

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

Notice the upload parameter syntax `field-name=@file:file-path`. `gclient` automatically reads the file at **file-path** and sends it as a multipart upload to the server. Use an absolute local file path after `@file:`.

Start the server first, then run this client (updating `path` to an actual file on your machine) to see the file uploaded to the server.

### Multiple File Upload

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

Multiple files can be passed using `field-name=@file:xxx&field-name=@file:xxx...` or `field-name[]=@file:xxx&field-name[]=@file:xxx...`.

Start the server first, then run this client (updating the file paths to existing local files) to upload multiple files at once.

## Custom File Name

Simply modify the `Filename` field on the `ghttp.UploadFile` object (inherited from the embedded `*multipart.FileHeader`):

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

## Standardized Routing to Receive Uploaded Files

When using standardized routing on the server, you can receive uploaded files directly through request struct fields:

- Use `*ghttp.UploadFile` for a single uploaded file;
- Use `ghttp.UploadFiles` (alias for `[]*ghttp.UploadFile`) for multiple uploaded files;
- Specify `mime:"multipart/form-data"` on `g.Meta`;
- When generating `OpenAPIv3` documentation, `GoFrame`'s `goai` package automatically recognizes `*ghttp.UploadFile` as `type: "file"` and `ghttp.UploadFiles` / `[]*ghttp.UploadFile` as an `array` of `file` items—**you no longer need to manually add `type:"file"` to the field tag**.

Complete example:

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
	g.Meta `path:"/upload/single" method:"post" mime:"multipart/form-data" tags:"Upload" summary:"Single file upload"`
	File   *ghttp.UploadFile `json:"file" v:"required" dc:"Single uploaded file"`
}

type FileUploadRes struct {
	Name string `json:"name" dc:"Saved filename"`
}

type FilesUploadReq struct {
	g.Meta `path:"/upload/batch" method:"post" mime:"multipart/form-data" tags:"Upload" summary:"Batch file upload"`
	Files  ghttp.UploadFiles `json:"files" v:"required" dc:"Multiple uploaded files"`
}

type FilesUploadRes struct {
	Names []string `json:"names" dc:"List of saved filenames"`
}

type UploadController struct{}

func (c *UploadController) Single(ctx context.Context, req *FileUploadReq) (res *FileUploadRes, err error) {
	if req.File == nil {
		return nil, gerror.NewCode(gcode.CodeMissingParameter, "please select a file to upload")
	}
	name, err := req.File.Save(gfile.Temp())
	if err != nil {
		return nil, err
	}
	return &FileUploadRes{Name: name}, nil
}

func (c *UploadController) Batch(ctx context.Context, req *FilesUploadReq) (res *FilesUploadRes, err error) {
	if len(req.Files) == 0 {
		return nil, gerror.NewCode(gcode.CodeMissingParameter, "please select files to upload")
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
