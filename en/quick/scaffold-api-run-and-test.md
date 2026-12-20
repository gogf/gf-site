---
title: "Step7 - Run and Test"
url: "https://goframe.org/en/quick/scaffold-api-run-and-test"
markdown_url: "https://goframe.org/en/quick/scaffold-api-run-and-test.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Project Scaffold"
category: "Project Scaffold / 接口开发"
published: "2024-11-24"
updated: "2026-12-18"
description: "Start the GoFrame HTTP server from the command line, inspect the auto-generated OpenAPI and Swagger UI documentation, and test all RESTful CRUD endpoints—create, validation error handling, single-record query, filtered list query, update, and delete—using standard curl commands with Content-Type: application/json headers."
keywords: ["GoFrame", "GoFrame framework", "start service", "API documentation", "Swagger UI", "OpenAPI", "API testing", "curl", "Content-Type", "RESTful API", "CRUD", "parameter validation", "error codes", "AutoDecodingBodyDisabled", "HTTP Server"]
---

# Step7 - Run and Test

## Start the Service

You can start the server from your `IDE` or the command line. For simplicity, run `go run main.go` (or `gf run main.go`) directly in the terminal:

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

All `CRUD` endpoints are registered on the `Web Server` and displayed clearly in the startup route table. Because API documentation is enabled by default, let's check the generated Swagger UI next.

## API Documentation

Open the address printed in the terminal: [http://127.0.0.1:8000/swagger/](http://127.0.0.1:8000/swagger/)

![goframe api swagger](https://goframe.org/en/assets/images/QQ_1731747246720-f2489dd99ba279ed07a0796d1630a45a.png)

:::tip
Automatic `OpenAPI` documentation generation is one of `GoFrame`'s signature features. For full details, see [API Document](https://goframe.org/en/docs/web/api-document).
:::

## API Testing

We will use `curl` to test each endpoint, sending `JSON` request bodies and inspecting the `JSON` responses.

:::tip
- The leading `$` symbol in the commands below represents the terminal shell prompt and is not part of the command you type.
- Always include `-H "Content-Type: application/json"` when sending a `JSON` request body. While `GoFrame` automatically detects and decodes common `JSON`/`XML` bodies by default, `v2.10.6` introduced the `AutoDecodingBodyDisabled` server option for strict `Content-Type` enforcement—setting the header explicitly follows HTTP best practices and works under every server configuration.
:::

### `Create`

A creation request is submitted using the `POST` method.

```bash
$ curl -X POST 'http://127.0.0.1:8000/user' -H 'Content-Type: application/json' -d '{"name":"john","age":20}'
{"code":0,"message":"","data":{"id":1}}

$ curl -X POST 'http://127.0.0.1:8000/user' -H 'Content-Type: application/json' -d '{"name":"alice","age":18}'
{"code":0,"message":"","data":{"id":2}}
```

A returned `code` of `0` indicates success.

Now let's send invalid payloads to verify automatic parameter validation:

```bash
$ curl -X POST 'http://127.0.0.1:8000/user' -H 'Content-Type: application/json' -d '{"name":"smith","age":16}'
{"code":51,"message":"The Age value `16` must be between 18 and 200","data":null}

$ curl -X POST 'http://127.0.0.1:8000/user' -H 'Content-Type: application/json' -d '{"name":"sm","age":18}'
{"code":51,"message":"The Name value `sm` length must be between 3 and 10","data":null}
```

The validation rules take effect automatically and return descriptive error messages. Error code `51` is `GoFrame`'s built-in validation error code, and you can also define custom error codes for your business domain.

### Query API

#### `GetOne`

```bash
$ curl -X GET 'http://127.0.0.1:8000/user/1'
{"code":0,"message":"","data":{"id":1,"name":"john","status":0,"age":20}}

$ curl -X GET 'http://127.0.0.1:8000/user/2'
{"code":0,"message":"","data":{"id":2,"name":"alice","status":0,"age":18}}
```

#### `GetList`

```bash
$ curl -X GET 'http://127.0.0.1:8000/user'
{"code":0,"message":"","data":{"list":[{"id":1,"name":"john","status":0,"age":20},{"id":2,"name":"alice","status":0,"age":18}]}}

$ curl -X GET 'http://127.0.0.1:8000/user?age=18'
{"code":0,"message":"","data":{"list":[{"id":2,"name":"alice","status":0,"age":18}]}}
```

### `Update`

An update request is submitted using the `PUT` method.

```bash
$ curl -X PUT 'http://127.0.0.1:8000/user/1' -H 'Content-Type: application/json' -d '{"age":26}'
{"code":0,"message":"","data":null}
```

Query the record again to confirm the update took effect:

```bash
$ curl -X GET 'http://127.0.0.1:8000/user/1'
{"code":0,"message":"","data":{"id":1,"name":"john","status":0,"age":26}}
```

### `Delete`

A deletion request is submitted using the `DELETE` method.

```bash
$ curl -X DELETE 'http://127.0.0.1:8000/user/1'
{"code":0,"message":"","data":null}
```

Query the user list again to verify the record was removed:

```bash
$ curl -X GET 'http://127.0.0.1:8000/user'
{"code":0,"message":"","data":{"list":[{"id":2,"name":"alice","status":0,"age":18}]}}
```

As shown above, the user record has been deleted successfully.

## Learning Summary

With `GoFrame`'s scaffold template, building a standardized `RESTful` API with automatic `OpenAPI` / `Swagger UI` documentation is fast and clean, making frontend-backend collaboration effortless.

You have now built and verified a complete `CRUD` API project with `GoFrame`. Many more engineering capabilities await your exploration across the rest of the documentation.
