---
title: "Response"
url: "https://goframe.org/en/docs/web/response"
markdown_url: "https://goframe.org/en/docs/web/response.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Response Output"
published: "2024-11-24"
updated: "2024-11-27"
description: "In the GoFrame framework, the HTTP Server's data return processing is handled through the ghttp.Response object and its various Write methods. These allow for efficient data output, including JSON and XML format returns, as well as template output. Additionally, the document covers the use of data buffers and setting HTTP header information to help developers better manage HTTP responses."
keywords: ["GoFrame", "GoFrame Framework", "HTTP Server", "ghttp.Response", "Data Return", "Buffer Mechanism", "Write Method", "WriteJson", "WriteTpl", "Header Operations"]
---

# Response

## Introduction

The data return of the `HTTP Server` is implemented through the `ghttp.Response` object, which implements the standard library's `http.ResponseWriter` API. Data output is achieved using the `Write*` related methods, and the data output utilizes a `Buffer` mechanism, thus the processing efficiency of the data is relatively high. At any time, you can output buffered data to the client and clear buffer data through the `OutputBuffer` method.

Common methods: For a more detailed list of APIs, please refer to [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Response](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Response)

```go
func (r *Response) Write(content ...interface{})
func (r *Response) WriteExit(content ...interface{})
func (r *Response) WriteJson(content interface{}) error
func (r *Response) WriteJsonExit(content interface{}) error
func (r *Response) WriteJsonP(content interface{}) error
func (r *Response) WriteJsonPExit(content interface{}) error
func (r *Response) WriteOver(content ...interface{})
func (r *Response) WriteOverExit(content ...interface{})
func (r *Response) WriteStatus(status int, content ...interface{})
func (r *Response) WriteStatusExit(status int, content ...interface{})
func (r *Response) WriteTpl(tpl string, params ...gview.Params) error
func (r *Response) WriteTplContent(content string, params ...gview.Params) error
func (r *Response) WriteTplDefault(params ...gview.Params) error
func (r *Response) WriteXml(content interface{}, rootTag ...string) error
func (r *Response) WriteXmlExit(content interface{}, rootTag ...string) error
func (r *Response) Writef(format string, params ...interface{})
func (r *Response) WritefExit(format string, params ...interface{})
func (r *Response) Writefln(format string, params ...interface{})
func (r *Response) WriteflnExit(format string, params ...interface{})
func (r *Response) Writeln(content ...interface{})
func (r *Response) WritelnExit(content ...interface{})
```

Brief Explanation:

1. The `Write*` methods are used to append data to the return data buffer. The parameters can be of any data format, and they are automatically analyzed through assertions.
2. The `Write*Exit` methods append data to the return data buffer and then exit the currently executing `HTTP Handler` method, which can be used as an alternative to the `return` method.
3. The `WriteOver*` methods are used for buffer overwrite, and the original buffer data will be overwritten with the newly written data.
4. The `WriteStatus*` methods are used to set the status code for the current request execution return.
5. The `WriteJson*`/ `WriteXml` methods are used for specific data format output, providing a convenient method for developers.
6. The `WriteTpl*` methods are used for template output, parsing and outputting template files, or parsing and outputting the given template content directly.
7. For other methods, see the API documentation;

Additionally, it is worth mentioning that `Header` operations can be implemented using standard library methods, for example:

```
Response.Header().Set("Content-Type", "text/plain; charset=utf-8")
```

## Documentation

## Directory Index

- [Response - Buffering](https://goframe.org/en/docs/web/response-buffering.md): How to achieve data response buffering control in the GoFrame framework. Using a buffer can improve execution…
- [Response - JSON/XML](https://goframe.org/en/docs/web/response-json-xml.md): Using the Response object of the GoFrame framework to implement data return functions, supporting JSON and XML format…
- [Response - Redirect](https://goframe.org/en/docs/web/response-redirect.md): Using RedirectTo and RedirectBack methods in the GoFrame framework to implement page redirect functions. It realizes…
- [Response - Exit](https://goframe.org/en/docs/web/response-exit-exitall-exithook.md): Data return control methods in the GoFrame framework, including Exit, ExitAll, and ExitHook. Exit is used to exit the…
- [Response - File Downloading](https://goframe.org/en/docs/web/response-file-downloading.md): Implement file downloading in applications built with the GoFrame framework through the Response object. The ServeFile…
- [Response - Template Parsing](https://goframe.org/en/docs/web/response-template.md): The operation of using Response methods for template parsing and data returns in the GoFrame framework, including…
- [Response - Streaming](https://goframe.org/en/docs/web/response-stream.md): Implement HTTP streaming data returns using the GoFrame framework, suitable for framework versions less than v2.4 and…
