---
title: "Step7 - 启动与测试"
url: "https://goframe.org/quick/scaffold-api-run-and-test"
markdown_url: "https://goframe.org/quick/scaffold-api-run-and-test.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "项目脚手架"
category: "项目脚手架 / 接口开发"
published: "2024-11-16"
updated: "2026-12-18"
description: "通过命令行启动 GoFrame HTTP 服务并查看自动生成的 OpenAPI 与 Swagger UI 接口文档，随后使用规范的 curl 命令（携带 Content-Type: application/json 请求头）逐一测试用户创建、参数校验失败提示、单条查询、列表过滤查询、数据修改与删除等完整 RESTful CRUD 接口。"
keywords: ["GoFrame", "GoFrame框架", "启动服务", "接口文档", "Swagger UI", "OpenAPI", "接口测试", "curl", "Content-Type", "RESTful API", "CRUD", "参数校验", "错误码", "AutoDecodingBodyDisabled", "HTTP Server"]
---

# Step7 - 启动与测试

## 启动服务

我们可以使用命令行或 `IDE` 自带的启动工具来启动服务。为了简化示例，这里直接在命令行中执行 `go run main.go`（或 `gf run main.go`）启动服务：

```text
$ go run main.go
2026-04-15 10:40:07.394 [INFO] pid[39511]: http server started listening on [:8000]
2026-04-15 10:40:07.394 [INFO] {18594fad2e66081870e88c6e1440060b} swagger ui is serving at address: http://127.0.0.1:8000/swagger/
2026-04-15 10:40:07.394 [INFO] {18594fad2e66081870e88c6e1440060b} openapi specification is serving at address: http://127.0.0.1:8000/api.json

  ADDRESS | METHOD |   ROUTE    |                        HANDLER                        |           MIDDLEWARE
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /api.json  | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec |
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | GET    | /hello     | demo/internal/controller/hello.(*ControllerV1).Hello  | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /swagger/* | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI   | HOOK_BEFORE_SERVE
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | GET    | /user      | demo/internal/controller/user.(*ControllerV1).GetList | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | POST   | /user      | demo/internal/controller/user.(*ControllerV1).Create  | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | DELETE | /user/{id} | demo/internal/controller/user.(*ControllerV1).Delete  | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | GET    | /user/{id} | demo/internal/controller/user.(*ControllerV1).GetOne  | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | PUT    | /user/{id} | demo/internal/controller/user.(*ControllerV1).Update  | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-------------------------------------------------------|----------------------------------
```

可以看到，我们开发的 `CRUD` 接口已经全部成功注册到 `Web Server` 上，并清晰地展示在终端路由表中。同时接口文档特性已默认启用，下面我们查看自动生成的接口文档。

## 接口文档

根据终端打印的地址，在浏览器中访问：[http://127.0.0.1:8000/swagger/](http://127.0.0.1:8000/swagger/)

![goframe api swagger](https://goframe.org/assets/images/QQ_1731747246720-f2489dd99ba279ed07a0796d1630a45a.png)

:::tip
自动化的接口文档生成是 `GoFrame` 框架非常实用的核心特性之一，这里不做展开介绍，感兴趣的朋友可以参考章节：[接口文档](https://goframe.org/docs/web/api-document)。
:::

## 接口测试

为了便于演示，我们使用 `curl` 命令逐一测试接口，并以 `JSON` 格式提交请求体与接收响应数据。

:::tip
- 以下执行命令中前面的 `$` 符号表示终端命令行提示符，并不是需要输入的命令内容，不同终端的提示符可能有所不同。
- 发送 `JSON` 请求体时，建议始终显式携带 `-H "Content-Type: application/json"` 请求头。虽然 `GoFrame` 默认会自动探测并解析常见的 `JSON`/`XML` 请求体，但自 `v2.10.6` 起服务端新增了 `AutoDecodingBodyDisabled` 配置项以支持严格按 `Content-Type` 解析；显式声明请求头既符合 `HTTP` 规范，也能兼容所有服务端配置。
:::

### 创建接口

创建请求需要使用 `POST` 方式提交。

```bash
$ curl -X POST 'http://127.0.0.1:8000/user' -H 'Content-Type: application/json' -d '{"name":"john","age":20}'
{"code":0,"message":"","data":{"id":1}}

$ curl -X POST 'http://127.0.0.1:8000/user' -H 'Content-Type: application/json' -d '{"name":"alice","age":18}'
{"code":0,"message":"","data":{"id":2}}
```

这里返回的 `code` 为 `0` 表示执行成功。

接下来我们构造不符合校验规则的请求，看看参数校验的效果：

```bash
$ curl -X POST 'http://127.0.0.1:8000/user' -H 'Content-Type: application/json' -d '{"name":"smith","age":16}'
{"code":51,"message":"The Age value `16` must be between 18 and 200","data":null}

$ curl -X POST 'http://127.0.0.1:8000/user' -H 'Content-Type: application/json' -d '{"name":"sm","age":18}'
{"code":51,"message":"The Name value `sm` length must be between 3 and 10","data":null}
```

可以看到，校验规则自动生效并返回了清晰的校验错误信息；其中错误码 `code` 为 `51`，是框架内置的参数校验错误码，开发者也可以根据需要自定义业务错误码。更多关于错误码的介绍请查看开发手册相关章节。

### 查询接口

#### 查询单条数据

```bash
$ curl -X GET 'http://127.0.0.1:8000/user/1'
{"code":0,"message":"","data":{"id":1,"name":"john","status":0,"age":20}}

$ curl -X GET 'http://127.0.0.1:8000/user/2'
{"code":0,"message":"","data":{"id":2,"name":"alice","status":0,"age":18}}
```

#### 查询数据列表

```bash
$ curl -X GET 'http://127.0.0.1:8000/user'
{"code":0,"message":"","data":{"list":[{"id":1,"name":"john","status":0,"age":20},{"id":2,"name":"alice","status":0,"age":18}]}}

$ curl -X GET 'http://127.0.0.1:8000/user?age=18'
{"code":0,"message":"","data":{"list":[{"id":2,"name":"alice","status":0,"age":18}]}}
```

### 修改接口

修改请求需要使用 `PUT` 方式提交。

```bash
$ curl -X PUT 'http://127.0.0.1:8000/user/1' -H 'Content-Type: application/json' -d '{"age":26}'
{"code":0,"message":"","data":null}
```

执行成功后，再次查询对应记录，确认数据已经修改成功：

```bash
$ curl -X GET 'http://127.0.0.1:8000/user/1'
{"code":0,"message":"","data":{"id":1,"name":"john","status":0,"age":26}}
```

### 删除接口

删除请求需要使用 `DELETE` 方式提交。

```bash
$ curl -X DELETE 'http://127.0.0.1:8000/user/1'
{"code":0,"message":"","data":null}
```

执行成功后，再次查询用户列表，确认目标记录已经被删除：

```bash
$ curl -X GET 'http://127.0.0.1:8000/user'
{"code":0,"message":"","data":{"list":[{"id":2,"name":"alice","status":0,"age":18}]}}
```

可以看到，数据已经被成功删除。

## 学习小结

通过 `GoFrame` 脚手架生成的项目模板，我们可以高效、规范地完成 `RESTful` 接口开发，同时自动生成 `OpenAPI` / `Swagger UI` 文档，极大方便前后端协作与联调。

到此为止，一个完整的 `GoFrame` `CRUD` 接口项目已经开发并验证完成。而 `GoFrame` 的更多工程化特性，正等待您的进一步探索。
