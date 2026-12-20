---
title: "接口规范-gen ctrl"
url: "https://goframe.org/docs/cli/gen-ctrl"
markdown_url: "https://goframe.org/docs/cli/gen-ctrl.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具 / 代码生成-gen"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架提供的gf gen ctrl命令用于根据API接口定义自动生成接口契约、控制器代码与HTTP SDK。支持标准三级目录及多级子模块递归解析，要求*Req结构体嵌套g.Meta，支持通过hack/config.yaml的gfcli.gen.ctrl节点统一配置，并具备*Req注释自动同步、人工维护接口文件自动改生.if.go防覆盖、clear仅清理未实现桩文件以及识别带参自定义NewV1构造函数等工程化安全特性。"
keywords: ["GoFrame", "GoFrame框架", "gf gen ctrl", "API接口", "HTTP开发", "控制器生成", "HTTP SDK", "g.Meta", "多级模块", "File Watch", "hack/config.yaml", "代码规范", "代码生成", "多人协作", "clear安全清理", "NewV1构造函数"]
---

# 接口规范-gen ctrl

:::tip
该功能特性从 `v2.5` 版本开始提供。该命令目前仅支持 `HTTP` 接口开发，`gRPC` 部分请参考 [协议编译-gen pb](https://goframe.org/docs/cli/gen-pb) 命令。未来会考虑 `HTTP` 及 `gRPC` 统一使用该命令生成控制器及 `SDK` 源代码。
:::
## 基本介绍

### 解决痛点

在开发项目时，通常需要先根据业务需求设计 `API` 接口，使用 `proto` 或 `golang struct` 定义 `API` 的输入输出，然后创建对应的控制器实现，最后可能还需要提供 `SDK`（同为 `Golang` 语言条件下）供内外部服务调用。开发过程中会遇到以下痛点：

- **重复性的代码工作繁琐**。在 `api` 中创建输入输出定义文件后，还需要在控制器目录下创建对应的文件、编写控制器初始化代码、从 `api` 代码中反复拷贝输入输出结构名称，过程繁琐。
- **`API` 与控制器之间的关联缺乏可靠规范约束**。除了 `API` 有一定的命名约束外，控制器的创建和方法命名灵活度较高，`API` 的结构名称与控制器方法名称难以约束对应，当接口越来越多时维护成本增加。
- **团队开发多人协作时代码文件冲突概率大**。多人同时修改同一个文件时，文件冲突概率增大，处理这种冲突的精力开销毫无意义。
- **缺少 `API` 的 `HTTP SDK` 自动生成工具**。开发完 `API` 后，往往需要立即给内部或外部调用，缺少便捷的 `SDK` 生成工具，手动维护 `SDK` 代码的成本很高。

### 命令特性

- 规范了 `API` 定义与控制器文件命名、控制器方法命名。
- 规范了 `API` 定义与控制器代码之间的关联关系，便于快速定位 `API` 实现。
- 根据 `API` 定义自动生成控制器接口、初始化文件及代码、接口实现桩代码，并自动同步 `*Req` 结构体注释到控制器与 `HTTP SDK` 方法（`v2.9+`）。
- 支持多级子模块目录递归解析（例如 `api/<父模块>/<子模块>/v1/*.go`）。
- 根据 `API` 定义自动生成易用的 `HTTP SDK` 代码，该功能可配置，默认关闭。
- 支持 `File Watch` 自动化生成模式：当 `API` 结构定义文件发生变化时，自动增量更新对应的控制器、`SDK` 代码。

## 前置约定

### 重要规范🔥

该命令的目的之一是规范化 `api` 代码编写，以下是必须遵守的重要规范（否则无法生成代码）：

- `api` 层的接口定义文件路径通常遵循 `api/<模块>/<版本>/<定义文件>.go`，例如：`api/user/v1/user.go`、`api/user/v1/user_delete.go` 等。同时，直接执行 `gf gen ctrl`（全量模块扫描模式）也支持**多级子模块目录**递归解析，例如 `api/<父模块>/<子模块>/v1/user.go` 会对应生成到 `internal/controller/<父模块>/<子模块>/`。
  - **模块**：指 `API` 的模块划分，可以按照不同的**业务属性**拆分，方便聚合维护，也可以将模块理解为具体的业务资源。
  - **版本**：通常使用 `v1`/`v2` 等形式定义，用于 `API` 兼容性的版本控制。当相同的 `API` 出现兼容性更新时，需要通过不同版本号区分。默认使用 `v1` 管理第一个版本。
  - **定义文件**：指 `API` 的输入输出定义文件，通常每个 `API` 需要单独定义一个 `.go` 文件来独立维护，也支持将多个 `API` 放到一个 `.go` 文件中统一维护。
- `api` 定义的结构体名称需要满足 `<操作>Req` 及 `<操作>Res` 的命名方式，例如：`GetOneReq/GetOneRes`、`GetListReq/GetListRes`、`DeleteReq/DeleteRes` 等。
  - **操作**：当前 `API` 模块的操作名称，通常对应 `CRUD` 是：`Create`、`Read`、`Update`、`Delete`。
- **`*Req` 结构体内部必须嵌套 `g.Meta`**（硬性判定条件）。工具在 `AST` 解析时会检查 `*Req` 结构体定义中是否包含 `g.Meta`，若未嵌套 `g.Meta`，该结构体会被直接忽略而不会生成对应的接口与控制器代码。

:::warning
如果使用 `-w`/`--watchFile` 单文件监听模式，被监听文件仍需满足标准三级目录结构 `api/<模块>/<版本>/*.go`；如果项目采用多级子模块目录结构（如 `api/admin/user/v1/*.go`），请直接执行 `gf gen ctrl`（或 `make ctrl`）进行生成。
:::

例如，一个符合规范的 `API` 定义示例：

```go title="api/user/v1/user.go"
package v1

import "github.com/gogf/gf/v2/frame/g"

// GetOneReq 查询单个用户详情
type GetOneReq struct {
	g.Meta `path:"/user/{id}" tags:"User" method:"get" summary:"查询单个用户详情"`
	Id     uint64 `in:"path" v:"required#用户ID不能为空"`
}

type GetOneRes struct {
	Id       uint64 `json:"id"`
	Nickname string `json:"nickname"`
}
```

以下是项目工程模板中的 `Hello` 接口示例：

![](https://goframe.org/markdown/71be1e0ac8d8eaa7794a476086c110c2.png)

### 建议性的命名

我们对一些常用的接口定义做了一些建议性的命名，供大家参考：

| 操作名称 | 建议命名 | 备注 |
| --- | --- | --- |
| **查询列表** | `GetListReq/Res` | 通常是从数据库中分页查询数据记录 |
| **查询详情** | `GetOneReq/Res` | 通常接口需要传递主键条件，从数据库中查询记录详情 |
| **创建资源** | `CreateReq/Res` | 通常是往数据表中插入一条或多条数据记录 |
| **修改资源** | `UpdateReq/Res` | 通常是按照一定条件修改数据表中的一条或多条数据记录 |
| **删除资源** | `DeleteReq/Res` | 通常是按照一定条件删除数据表中的一条或多条数据记录 |

## 命令使用

该命令通过分析给定的 `api` 接口定义目录下的代码，自动生成对应的控制器/`SDK Go` 代码文件。

### 手动模式

如果是手动执行命令行，直接在项目根目录下执行 `gf gen ctrl` 即可，它将完整扫描 `api` 接口定义目录并生成对应代码。

```text
$ gf gen ctrl -h
USAGE
    gf gen ctrl [OPTION]

OPTION
    -s, --srcFolder       source folder path to be parsed. default: api (default: "api")
    -d, --dstFolder       destination folder path storing automatically generated go files. default: internal/controller (default: "internal/controller")
    -w, --watchFile       used in file watcher, it re-generates go files only if given file is under srcFolder
    -k, --sdkPath         also generate SDK go files for api definitions to specified directory
    -v, --sdkStdVersion   use standard version prefix for generated sdk request path
    -n, --sdkNoV1         do not add version suffix for interface module name if version is v1
    -c, --clear           auto delete generated and unimplemented controller go files if api definitions are missing
    -m, --merge           generate all controller files into one go file by name of api definition source go file
    -h, --help            more information about this command

EXAMPLE
    gf gen ctrl
```
:::tip
如果使用框架推荐的项目工程脚手架，并且系统安装了 `make` 工具，也可以使用 `make ctrl` 快捷指令。
:::

参数说明：

| 名称 | 必须 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `srcFolder` | 否 | `api` | 指向 `api` 接口定义文件目录地址 |
| `dstFolder` | 否 | `internal/controller` | 指向生成的控制器文件存放目录 |
| `watchFile` | 否 | - | 用在 IDE 的文件监控中，用于当单个 `api` 文件发生变化时自动触发增量生成（要求标准三级路径 `api/<模块>/<版本>/*.go`） |
| `sdkPath` | 否 | - | 如果需要生成 `HTTP SDK`，该参数用于指定生成的 `SDK` 代码目录存放路径 |
| `sdkStdVersion` | 否 | `false` | 生成的 `HTTP SDK` 是否使用标准的版本管理。标准的版本管理将自动根据 `API` 版本增加请求的路由前缀，例如 `v1` 版本的 `API` 将会自动增加 `/api/v1` 的请求路由前缀 |
| `sdkNoV1` | 否 | `false` | 生成的 `HTTP SDK` 中，当接口为 `v1` 版本时，接口模块名称是否不带 `V1` 后缀 |
| `clear` | 否 | `false` | 当 `api` 层接口定义已移除时，自动删除 `controller` 中**尚未实现**的对应控制器文件（安全保护：仅删除函数体为单行且仍包含 `CodeNotImplemented` 的文件，不会误删已实现业务代码） |
| `merge` | 否 | `false` | **用以控制生成的 `ctrl` 控制器代码文件按照 `api` 层的源文件名合并生成，而不是默认按照单个 `api` 接口拆分为不同的接口实现文件** |

### 配置文件支持

支持在 `hack/config.yaml` 中通过 `gfcli.gen.ctrl` 节点统一管理参数配置：

```yaml title="hack/config.yaml"
gfcli:
  gen:
    ctrl:
      srcFolder:     "api"
      dstFolder:     "internal/controller"
      sdkPath:       "api/sdk"
      sdkStdVersion: false
      sdkNoV1:       false
      clear:         false
      merge:         false
```

### 自动模式（推荐）

如果您使用的是 `GoLand IDE`，可以使用我们提供的配置文件：[watchers.xml](gen-ctrl-watchers.xml)，监听代码文件修改并自动生成接口与控制器文件。使用方式如下图：

![](https://goframe.org/markdown/7d15b228b1ee57f8f34254a0413f4fc0.png)

## 进阶特性与安全机制

- **自动同步 `*Req` 注释（`v2.9+`）**：在 `*Req` 结构体上方编写的 `Go` 文档注释（工具会自动去除开头重复的 `*Req` 结构体名称前缀），会自动同步到生成的控制器方法与 `HTTP SDK` 方法的注释中，保持接口文档与实现注释一致。
- **人工维护接口文件防覆盖保护**：工具默认在 `api/<module>/` 下生成名为 `<module>.go` 的接口定义文件。如果该路径下已存在开发者**人工维护**（文件头部不含工具 `DO NOT EDIT` 注释）的同名 `<module>.go` 文件，工具会自动改名为 `<module>.if.go` 生成接口文件，避免覆盖人工代码。
- **`clear`（`-c`）参数安全清理机制**：开启 `-c`/`--clear` 时，工具仅会清理 `api` 中已删除、且控制器方法体仍为单行并包含 `CodeNotImplemented` 的未实现桩文件；只要开发者已经编写了业务实现代码，对应控制器文件不会被删除。
- **识别带自定义参数的构造函数（`v2.10.6+`）**：在生成 `<module>_new.go` 时，工具通过 `AST` 分别检测控制器结构体（如 `ControllerV1`）与构造函数（如 `NewV1`）是否已存在。即使开发者已将构造函数修改为带依赖注入参数的自定义形式（例如 `func NewV1(svc service.IUser) user.IUserV1`），再次执行 `gf gen ctrl` 也不会重复追加无参的 `NewV1()`。

## 使用示例

### 自动生成的接口定义文件

![](https://goframe.org/markdown/636aedc34da9bad1f84545dcfbeb38e6.png)

### 自动生成的控制器代码文件

![](https://goframe.org/markdown/cff8e2509fc89f6f4c4c0c82bb753334.png)

![](https://goframe.org/markdown/e2219959e53c38a80d37254cd3e9e9de.png)

### 自动生成的 `HTTP SDK` 代码文件

![](https://goframe.org/markdown/f2f5c6793e4aef5ea3c2004ce67edf7b.png)

![](https://goframe.org/markdown/dd2dac2338ebf838ba317f64b32f5a5f.png)

## 常见问题

### 为什么每一个 `api` 接口生成一个 `controller` 文件而不是合并到一个 `controller` 文件中

![](https://goframe.org/assets/images/image2023-6-15_16-29-12-7c6b22a6514d8d9e6f12a8fd8581f868.png)

当然，针对小型项目或者个人简单项目、一个 `api` 模块只有几个接口的项目而言，管理的方式并不会成为什么问题，可以根据个人喜好维护代码文件即可。我们这里以较复杂的业务项目，或者企业级项目，在一个 `api` 模块的接口比较多的场景来展开描述一下。

- 首先，开发 `api` 接口时，查找 `api` 接口实现更加清晰，而不是在一个动辄上千行的代码文件中查找。
- 其次，在多人协作的项目中，如果多人同时修改同一个 `controller` 文件在版本管理中容易出现文件冲突。一个 `api` 接口对应一个 `controller` 实现文件的维护方式能最大减少代码协作时的文件冲突概率，大部分开发者也不希望花费自己宝贵的时间一次又一次地解决文件冲突。
- 最后，`controller` 层的代码有它自身的职责：
  - 校验输入参数：客户端提交的参数都是不可信任的，大部分场景下都需要做数据校验。
  - 实现接口逻辑：直接在 `controller` 中实现接口逻辑，或者调用一个或多个 `service` 接口、第三方服务接口来实现接口逻辑。注意事项，不能在 `service` 层的接口中去实现 `api` 接口逻辑，因为 `api` 接口是与具体的业务场景绑定的，无法复用。💀 **大部分常见的错误是 `controller` 直接把请求透传给 `service` 接口来实现 `api` 接口逻辑，造成了 `controller` 看起来可有可无、`service` 层的实现越来越重且无法复用。** 💀
  - 生成返回数据：组织内部产生的结果数据，生成接口定义的返回数据接口。
- 这些职责也就意味着 `controller` 的代码也是比较复杂的，分开维护能减少开发者心智负担、易于清晰维护 `api` 接口实现逻辑。

**一些建议**：

如果一个 `api` 模块下的接口文件太多，建议将复杂的 `api` 模块进一步划分为子模块。这样可以对复杂的 `api` 模块进行解耦，也能通过多目录的方式来维护 `api` 接口定义和 `controller` 接口实现文件。目录结构会更清晰，更利于多人协作和版本管理。

_看完以上关于对此的设计后，如果您仍然想使用单源码文件来管理所有接口，可以参考 `merge` 参数。_

### 根据 `api` 模块生成对应的 `controller` 模块中为何存在一个空的 `go` 文件

**例如**：

![](https://goframe.org/markdown/a5b84cce8be1a8b3d563102e7a4c81dd.png)

**说明**：

每个 `api` 模块会生成一个空的该模块 `controller` 下的 `.go` 文件，该文件只会生成一次，用户可以在里面填充必要的预定义代码内容，例如：该模块 `controller` 内部使用的变量、常量、数据结构定义，或者包初始化 `init` 方法定义等等。_我们提倡好的代码管理习惯，模块下的 **预定义内容** 尽量统一维护到该模块下以模块名称命名的 `.go` 文件中（`模块.go`），而不是分散到各个 `.go` 文件中，以便于更好地维护代码。_

如果该 `controller` 目前没有需要自定义填充的代码内容，那么保留该文件为空即可，为未来预留扩展能力。
