---
title: "Response - File Downloading"
url: "https://goframe.org/en/docs/web/response-file-downloading"
markdown_url: "https://goframe.org/en/docs/web/response-file-downloading.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Response Output"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to serving static files, attachment downloads, and in-memory streaming downloads via ghttp.Response in GoFrame. Covers ServeFile, ServeFileDownload, and ServeContent, gres memory-resource vs. local-disk lookup order, RFC 6266 UTF-8 filename encoding and path sanitization, CORS header exposure, and HTTP Range resumable downloads."
keywords: ["GoFrame", "GoFrame Framework", "File Downloading", "ServeFile", "ServeFileDownload", "ServeContent", "gres", "Content-Disposition", "RFC 6266", "UTF-8 Filename", "Access-Control-Expose-Headers", "Range Requests", "ghttp.Response", "Streaming Download", "Resumable Download"]
---

# Response - File Downloading

## Related Methods

The `Response` object provides full support for file serving, attachment downloading, and streaming content delivery:

```go
func (r *Response) ServeFile(path string, allowIndex ...bool)
func (r *Response) ServeFileDownload(path string, name ...string)
func (r *Response) ServeContent(name string, modTime time.Time, content io.ReadSeeker)
```

:::tip
Both `ServeFile` and `ServeFileDownload` **first look up static files packed in memory via the `gres` resource manager**, and fall back to searching the local filesystem (`gfile.Search`) if not found. If the file does not exist in either location, `404 Not Found` is returned automatically.
:::

## `ServeFile`

Given a file `path`, `ServeFile` automatically detects the MIME type and serves the content inline when supported by the browser (such as plain text, images, or PDFs). If `path` refers to a directory, the optional `allowIndex` parameter controls whether directory listing is enabled (defaulting to the server's `IndexFolder` setting; returns `403 Forbidden` when disabled).

Example usage:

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

Visit [http://127.0.0.1:8999](http://127.0.0.1:8999) to see the file contents rendered directly in the browser.

## `ServeFileDownload`

`ServeFileDownload` is the most commonly used method for prompting clients to download a file as an attachment, with an optional second parameter `name` to override the downloaded filename. Internally it streams the file via `ServeContent`, keeping memory usage low and supporting `Range` requests.

`ServeFileDownload` includes built-in header enhancements and security protections:

1. **UTF-8 filename encoding and sanitization (RFC 6266)**: Uses `mime.FormatMediaType("attachment", ...)` to produce a compliant `Content-Disposition` header that natively supports UTF-8 and non-ASCII filenames (such as Chinese characters via `filename*=utf-8''...`). It also sanitizes filenames against path traversal and header injection by normalizing backslashes, taking `path.Base`, stripping Unicode control characters, trimming slashes/spaces, and safely falling back to `download` if empty or `.`/`..`.
2. **Automatic CORS header exposure**: Automatically sets `Access-Control-Expose-Headers: Content-Disposition`, allowing cross-origin browser clients (`Fetch` / `Axios`) to read the `Content-Disposition` header and extract the filename.

Example usage:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		// Download using the original filename
		r.Response.ServeFileDownload("test.txt")
	})
	s.BindHandler("/report", func(r *ghttp.Request) {
		// Download with a custom UTF-8 filename (RFC 6266 encoded with Content-Disposition exposed)
		r.Response.ServeFileDownload("test.txt", "annual-report-résumé.txt")
	})
	s.SetPort(8999)
	s.Run()
}
```

Visiting [http://127.0.0.1:8999](http://127.0.0.1:8999) or [http://127.0.0.1:8999/report](http://127.0.0.1:8999/report) triggers a file download instead of displaying the content inline.

## `ServeContent`

When the file content is generated dynamically in memory (such as exported `Excel`/`CSV` data or binary buffers) or comes from any `io.ReadSeeker` data source rather than a disk file, use `ServeContent`:

```go
func (r *Response) ServeContent(name string, modTime time.Time, content io.ReadSeeker)
```

`ServeContent` delegates to Go's standard `http.ServeContent`, offering key advantages over plain `Write` or `io.Copy`:

- **`Range` / resumable download support**: Properly handles HTTP `Range` requests for partial downloads and media seeking.
- **Automatic MIME type detection**: Infers `Content-Type` from `name`'s file extension (or content sniffing).
- **HTTP conditional caching**: Automatically evaluates `If-Match`, `If-Unmodified-Since`, `If-None-Match`, `If-Modified-Since`, and `If-Range` headers (returning `304 Not Modified` when applicable).

Example (streaming an in-memory CSV as a download):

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
		fileName := "users.csv"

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
