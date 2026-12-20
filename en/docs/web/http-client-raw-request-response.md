---
title: "HTTPClient - Raw"
url: "https://goframe.org/en/docs/web/http-client-raw-request-response"
markdown_url: "https://goframe.org/en/docs/web/http-client-raw-request-response.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2026-12-18"
description: "A guide to inspecting and dumping raw HTTP request and response payloads using GoFrame's gclient HTTP client, covering Raw, RawDump, RawRequest, and RawResponse for debugging. Includes a complete POST request example with proper response closing and up-to-date terminal output reflecting the default GClient User-Agent format."
keywords: ["GoFrame", "GoFrame Framework", "HTTPClient", "gclient", "HTTP Client", "Request Information Printing", "Raw Request", "Raw Response", "Raw", "RawDump", "RawRequest", "RawResponse", "Debugging", "User-Agent", "HTTP Request", "Web Development"]
---

# HTTPClient - Raw

## Introduction

The `HTTP` client (`gclient`) supports retrieving and printing the raw request and response details of an `HTTP` call for convenient debugging. The related methods are:

```go
func (r *Response) Raw() string
func (r *Response) RawDump()
func (r *Response) RawRequest() string
func (r *Response) RawResponse() string
```

All of these methods are bound to the `Response` object, meaning they are called after the request completes. Internally, reading the response body for `RawResponse`, `Raw`, or `RawDump` re-wraps `Response.Body` so subsequent reads of the response body continue to work normally.

## Usage Example

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	response, err := g.Client().Post(
		gctx.New(),
		"https://goframe.org",
		g.Map{
			"name": "john",
		},
	)
	if err != nil {
		panic(err)
	}
	defer response.Close()
	response.RawDump()
}
```

After execution, the terminal output looks similar to:

```text
+---------------------------------------------+
|                   REQUEST                   |
+---------------------------------------------+
POST / HTTP/1.1
Host: goframe.org
User-Agent: GClient v2.10.6 at my-hostname
Content-Length: 9
Content-Type: application/x-www-form-urlencoded
Accept-Encoding: gzip

name=john

+---------------------------------------------+
|                   RESPONSE                  |
+---------------------------------------------+
HTTP/1.1 405 Method Not Allowed
Connection: close
Transfer-Encoding: chunked
Allow: GET
Cache-Control: no-store
Content-Security-Policy: frame-ancestors 'self'
Content-Type: text/html;charset=UTF-8
Date: Fri, 03 Dec 2021 09:43:29 GMT
Expires: Thu, 01 Jan 1970 00:00:00 GMT
Server: nginx
...
```

:::tip
By default, `gclient` formats the `User-Agent` header as `GClient <gf.VERSION> at <hostname>` (for example, `GClient v2.10.6 at my-hostname`). You can override it with `SetAgent` or `SetHeader("User-Agent", ...)`.
:::
