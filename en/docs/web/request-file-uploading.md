---
title: "Request - File Uploading"
url: "https://goframe.org/en/docs/web/request-file-uploading"
markdown_url: "https://goframe.org/en/docs/web/request-file-uploading.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Request Input"
published: "2024-11-24"
updated: "2026-12-21"
description: "This document provides a server-side guide to handling multipart file uploads in GoFrame, covering r.GetUploadFile and r.GetUploadFiles, UploadFile and UploadFiles Save methods with optional random renaming, structured single and multiple file receiving in standard routing using *ghttp.UploadFile and ghttp.UploadFiles with the type:\"file\" tag, and ClientMaxBodySize and FormParsingMemory server settings."
keywords: ["GoFrame", "GoFrame framework", "File Uploading", "Request Input", "UploadFile", "UploadFiles", "GetUploadFile", "GetUploadFiles", "multipart", "standard router", "type tag", "ClientMaxBodySize", "FormParsingMemory", "single file upload", "multiple file upload", "Save method"]
---

# Request - File Uploading

The `GoFrame` framework provides out-of-the-box `multipart/form-data` file upload support on the `HTTP` server side. You can bind and validate uploaded files automatically via struct fields (`*ghttp.UploadFile` / `ghttp.UploadFiles`) in **standard routes**, or retrieve and save files directly using `r.GetUploadFile` / `r.GetUploadFiles` in regular handlers.

:::tip
For client-side single/multiple file upload examples using `g.Client()` (the `@file:` syntax) and `HTML` form demos, please refer to the [HTTPClient - File Uploading](https://goframe.org/en/docs/web/http-client-file-uploading) section.
:::

## Common Types and Methods

`net/ghttp` provides the following core types and methods for server-side file uploads:

| Type / Method | Signature | Description |
| --- | --- | --- |
| `ghttp.UploadFile` | `type UploadFile struct { *multipart.FileHeader; ... }` | Wrapper for a single uploaded file, embedding `*multipart.FileHeader` (providing direct access to `Filename`, `Size`, `Header`, and `Open()`) and implementing `MarshalJSON`. |
| `ghttp.UploadFiles` | `type UploadFiles []*UploadFile` | Slice type representing multiple uploaded files with batch saving support. |
| `r.GetUploadFile` | `GetUploadFile(name string) *UploadFile` | Retrieves a single uploaded file by its multipart form field `name`; returns `nil` if no matching file was uploaded. |
| `r.GetUploadFiles` | `GetUploadFiles(name string) UploadFiles` | Retrieves multiple uploaded files by form field `name`; supports `name`, `name[]`, and indexed `name[0]`, `name[1]` field naming patterns; returns `nil` if no matching files exist. |
| `UploadFile.Save` | `Save(dirPath string, randomlyRename ...bool) (filename string, err error)` | Saves a single file into directory `dirPath` (auto-creating the directory if needed) and returns the saved filename. When `randomlyRename` is `true`, generates a random filename while preserving the original extension. **Note: an existing file with the same name is overwritten.** |
| `UploadFiles.Save` | `Save(dirPath string, randomlyRename ...bool) (filenames []string, err error)` | Saves all files in the slice sequentially and returns the saved filenames. Returns a missing-parameter error if the slice is empty, and stops immediately returning an error if any file fails to save. |

## Receiving Files with Standard Router (Recommended)

In standard routing, you can receive uploaded files directly through request struct fields without manually calling `r.GetUploadFile` or `r.GetUploadFiles`:

- **Single file**: Use `*ghttp.UploadFile` (recommended for easy `nil` checks and `v:"required"` validation) or `ghttp.UploadFile`.
- **Multiple files**: Use `ghttp.UploadFiles` (or `[]*ghttp.UploadFile`), which seamlessly accepts either a single file or multiple files on the same endpoint.
- **API documentation tags**: Declare `mime:"multipart/form-data"` in `g.Meta` and add `type:"file"` on file fields so `OpenAPIv3` / `Swagger UI` renders file upload controls properly.

:::note
1. Uploaded files are received via `multipart/form-data` as ordinary request struct fields. Do **not** put `body:"*"` on `*ghttp.UploadFile` or `ghttp.UploadFiles` fields (`body:"*"` is strictly for top-level `JSON` array request bodies and rejects upload file types at route registration).
2. Starting from `v2.10.7`, if a client submits a non-file parameter (such as an empty string) under the name of a `*ghttp.UploadFile` or `ghttp.UploadFiles` field, the framework automatically filters out the non-file value during struct binding and leaves the field empty for subsequent validation (such as `v:"required"`), instead of panicking during struct conversion.
:::

### Usage Example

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
	File   *ghttp.UploadFile `json:"file" type:"file" v:"required#Please select a file to upload" dc:"Single upload file"`
}

type UploadSingleRes struct {
	Name string `json:"name"`
	Size int64  `json:"size"`
}

type UploadBatchReq struct {
	g.Meta `path:"/upload/batch" method:"post" mime:"multipart/form-data"`
	Files  ghttp.UploadFiles `json:"files" type:"file" v:"required#Please select files to upload" dc:"Multiple upload files"`
}

type UploadBatchRes struct {
	Names []string `json:"names"`
}

type UploadController struct{}

func (c *UploadController) Single(ctx context.Context, req *UploadSingleReq) (res *UploadSingleRes, err error) {
	// Save to temp directory; passing true automatically generates a random filename while keeping the extension.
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

Start the server and test single and batch uploads with `curl`:

```bash
# Single file upload
$ curl -X POST -F "file=@/path/to/demo.txt" "http://127.0.0.1:8199/upload/single"

# Multiple file upload (repeating the same field name; a single file is also accepted)
$ curl -X POST -F "files=@/path/to/a.txt" -F "files=@/path/to/b.txt" "http://127.0.0.1:8199/upload/batch"
```

## Receiving Files Directly via `Request`

In plain callback handlers, you can call `r.GetUploadFile` and `r.GetUploadFiles` directly. To customize the saved filename, modify `file.Filename` before calling `Save`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	s := g.Server()
	// Single file upload with custom filename.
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
	// Multiple file upload with random renaming.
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

## Server Upload Configuration

When handling file uploads (especially large files), pay attention to these two settings in `ghttp.ServerConfig`:

| Option | `YAML` Key | Default | Description |
| --- | --- | --- | --- |
| `ClientMaxBodySize` | `clientMaxBodySize` | `8MB` (`8 * 1024 * 1024`) | Maximum allowed client request body size in bytes (enforced via `http.MaxBytesReader` when greater than `0`). Requests exceeding this limit are rejected. |
| `FormParsingMemory` | `formParsingMemory` | `1MB` (`1024 * 1024`) | Maximum memory buffer size used when parsing `multipart/form-data` requests (passed to `r.ParseMultipartForm`). Data exceeding this threshold is buffered in OS temporary files on disk rather than RAM, preventing memory spikes during large uploads. |

### Configuring in Code

```go
s := g.Server()
s.SetClientMaxBodySize(64 * 1024 * 1024) // Max 64MB request body size
s.SetFormParsingMemory(10 * 1024 * 1024) // 10MB multipart form parsing memory buffer
```

### Configuring via Configuration File

In configuration files, size strings with units are supported (such as `10MB`, `64m`, `512kb`, parsed via `gfile.StrToSize`):

```yaml
server:
  address: ":8199"
  clientMaxBodySize: "64MB"
  formParsingMemory: "10MB"
```

For additional server configuration options, please refer to the [Server Configuration](https://goframe.org/en/docs/web/server-config) chapter.
