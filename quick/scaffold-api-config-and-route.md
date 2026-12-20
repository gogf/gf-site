---
title: "Step6 - 配置与路由"
url: "https://goframe.org/quick/scaffold-api-config-and-route"
markdown_url: "https://goframe.org/quick/scaffold-api-config-and-route.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "项目脚手架"
category: "项目脚手架 / 接口开发"
published: "2024-11-16"
updated: "2026-12-18"
description: "介绍在 GoFrame 脚手架项目中引入 MySQL 数据库驱动、区分 hack/config.yaml 工具配置与 manifest/config/config.yaml 业务配置，以及通过 internal/cmd/cmd.go 完成控制器路由注册的完整步骤。同时说明最新脚手架已移除默认 internal/packed 导入，按需使用 gf pack/gf build 打包资源后再引入。"
keywords: ["GoFrame", "GoFrame框架", "数据库驱动", "MySQL驱动", "main.go", "路由注册", "group.Bind", "manifest/config/config.yaml", "hack/config.yaml", "资源打包", "gf pack", "服务器配置", "日志配置", "ORM配置", "CRUD"]
---

# Step6 - 配置与路由

## 引入数据库驱动

`GoFrame` 的数据库组件采用接口化设计，接口与底层驱动实现完全分离，以提供更好的抽象与扩展能力。本示例使用 `MySQL` 数据库，因此需要在 `main.go` 中匿名引入 `MySQL` 驱动包 `_ "github.com/gogf/gf/contrib/drivers/mysql/v2"`：

示例源码：[https://github.com/gogf/quick-demo/blob/main/main.go](https://github.com/gogf/quick-demo/blob/main/main.go)

```go title="main.go"
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"github.com/gogf/gf/v2/os/gctx"

	"demo/internal/cmd"
)

func main() {
	cmd.Main.Run(gctx.GetInitCtx())
}
```

添加导入后，可在项目根目录下执行 `go mod tidy` 拉取驱动依赖。数据库驱动在整个项目中只需引入一次，后续无需重复调整。更多支持的数据库驱动及说明请参考章节：[数据库ORM](https://goframe.org/docs/core/gdb)。

如果在未引入数据库驱动的情况下执行数据库操作，`ORM` 组件会返回如下错误提示：

```text
cannot find database driver for specified database type "mysql", did you misspell type name "mysql" or forget importing the database driver? possible reference: https://github.com/gogf/gf/tree/master/contrib/drivers
```

:::tip 关于 `internal/packed` 资源打包目录
新版 `GoFrame` 项目脚手架默认不再生成 `internal/packed` 目录，也不会在 `main.go` 中默认导入 `_ "demo/internal/packed"`（如果直接复制旧文档中的该行导入，会导致编译报错找不到包）。

如果您后续需要使用 `GoFrame` 的资源管理特性——通过 `gf pack` 或 `gf build` 资源打包选项将静态文件、模板或配置文件编译打包到二进制文件（生成 `internal/packed/` 目录下的 `Go` 文件）——再在 `main.go` 中按需加入 `_ "demo/internal/packed"` 即可。详情可参考 [资源管理](https://goframe.org/docs/core/gres) 与 [资源打包-pack](https://goframe.org/docs/cli/pack)。
:::

## 添加数据库配置

在脚手架项目模板中主要有两个配置文件：

### 工具配置 `hack/config.yaml`

在前文已有介绍，该配置文件主要用于本地开发阶段，执行 `gf` CLI 工具命令（如 `gf gen dao`）时会自动读取其中的配置内容。

示例源码：[https://github.com/gogf/quick-demo/blob/main/hack/config.yaml](https://github.com/gogf/quick-demo/blob/main/hack/config.yaml)

### 业务配置 `manifest/config/config.yaml`

主要维护业务运行时的组件配置与业务模块配置，完全由开发者自行管理，在程序启动时自动加载。默认的脚手架项目模板提供的业务配置如下：

```yaml title="manifest/config/config.yaml"
# https://goframe.org/docs/web/server-config-file-template
server:
  address:     ":8000"
  openapiPath: "/api.json"
  swaggerPath: "/swagger"

# https://goframe.org/docs/core/glog-config
logger:
  level : "all"
  stdout: true

# https://goframe.org/docs/core/gdb-config-file
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
```

默认提供了 `3` 项核心组件配置：

- `server`：`Web Server` 配置，默认监听 `:8000` 端口并启用了 `OpenAPI` 与 `Swagger UI` 接口文档特性。
- `logger`：默认日志组件配置，当前级别为输出所有级别日志并打印到标准输出。
- `database`：数据库组件配置模板，需要根据实际情况修改为可用的数据库连接信息。

每项配置上方的注释均附带了官方文档链接。请将 `database.default.link` 修改为您本地真实的数据库连接地址，更多配置说明请参考章节：[ORM使用配置-配置文件](https://goframe.org/docs/core/gdb-config-file)（在大仓模式下，每个子应用同样独立维护各自的 `hack/config.yaml` 与 `manifest/config/config.yaml`，详见 [大仓模式脚手架](https://goframe.org/quick/scaffold-mono)）。

示例源码：[https://github.com/gogf/quick-demo/blob/main/manifest/config/config.yaml](https://github.com/gogf/quick-demo/blob/main/manifest/config/config.yaml)

## 添加路由注册

将我们新实现的 `user` 控制器注册到路由非常简单，在 `internal/cmd/cmd.go` 中引入 `demo/internal/controller/user` 包，并在分组路由的 `group.Bind` 方法中添加 `user.NewV1()` 即可：

```go title="internal/cmd/cmd.go"
package cmd

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"

	"demo/internal/controller/hello"
	"demo/internal/controller/user"
)

var (
	Main = gcmd.Command{
		Name:  "main",
		Usage: "main",
		Brief: "start http server",
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			s := g.Server()
			s.Group("/", func(group *ghttp.RouterGroup) {
				group.Middleware(ghttp.MiddlewareHandlerResponse)
				group.Bind(
					hello.NewV1(),
					user.NewV1(),
				)
			})
			s.Run()
			return nil
		},
	}
)
```

示例源码：[https://github.com/gogf/quick-demo/blob/main/internal/cmd/cmd.go](https://github.com/gogf/quick-demo/blob/main/internal/cmd/cmd.go)

到目前为止，我们的接口已经全部开发完成，下一步我们将启动服务并进行接口测试，查看实际运行效果。

## 学习小结

使用数据库功能时，需要引入对应的数据库驱动。`GoFrame` 官方仓库通过社区组件提供了主流数据库的驱动实现；程序运行时主要读取 `manifest/config/config.yaml` 业务配置，只需将其中的数据库连接地址调整为实际环境即可。

路由注册同样简洁，只需将控制器对象通过 `group.Bind` 注册到分组路由中。

至此，我们已经完成了整套 `CRUD` 接口的开发 👏👏，核心工作仅包括以下几步：

- 数据库表设计
- `api` 接口定义
- 控制器业务逻辑实现
- 驱动引入、业务配置与路由注册

下一步，让我们启动服务测试接口效果吧。
