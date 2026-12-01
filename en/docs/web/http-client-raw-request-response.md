---
title: "HTTPClient - Raw"
url: "https://goframe.org/en/docs/web/http-client-raw-request-response"
markdown_url: "https://goframe.org/en/docs/web/http-client-raw-request-response.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2024-11-24"
description: "Use the HTTP client feature in the GoFrame framework to obtain and print raw input and output information of HTTP requests. The main methods include Raw, RawDump, RawRequest, and RawResponse, which are useful for debugging HTTP requests. The example demonstrates the method of sending POST requests using the GoFrame framework and printing the request and response."
keywords: ["GoFrame", "GoFrame Framework", "HTTP Client", "Request Information Printing", "Raw Request", "Debugging", "Response Information", "HTTP Request", "Go Language", "Web Development"]
---

# HTTPClient - Raw

## Introduction

The `http` client supports obtaining and printing the raw input and output information of HTTP requests, which is convenient for debugging. The related methods are as follows:

```go
func (r *Response) Raw() string
func (r *Response) RawDump()
func (r *Response) RawRequest() string
func (r *Response) RawResponse() string
```

As you can see, all methods are bound to the `Response` object, which means they can only be printed after the request is completed.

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
    response.RawDump()
}
```

After execution, the terminal output is:

```
+---------------------------------------------+
|                   REQUEST                   |
+---------------------------------------------+
POST / HTTP/1.1
Host: goframe.org
User-Agent: GoFrameHTTPClient v2.0.0-beta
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
