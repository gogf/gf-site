---
title: "工程目录设计🔥"
url: "https://goframe.org/docs/design/project-structure"
markdown_url: "https://goframe.org/docs/design/project-structure.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "框架设计"
category: "框架设计 / 工程开发设计"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架的工程目录设计，基于三层架构模型并结合现代工程实践进行改进，为不同复杂度的业务项目提供通用且灵活的目录结构规范。涵盖api、controller、logic与service接口解耦分层、dao、model、packed、manifest、utility及Makefile等目录与文件的完整职责说明。"
keywords: ["GoFrame", "GoFrame框架", "工程目录设计", "代码分层", "框架设计", "业务逻辑", "目录结构", "项目开发", "三层架构", "数据访问", "模块化", "logic", "service", "packed", "Makefile"]
---

# 工程目录设计🔥

工程目录设计是代码分层设计的进一步落地，建议您先仔细阅读： [代码分层设计](https://goframe.org/docs/design/project-layer)
:::tip
这是 `GoFrame` 框架针对 **业务项目** 的目录设计，主体的思想来源于三层架构，但在具体实现中，对其进行了一定的改进和细化使其更符合工程实践和时代进步。
:::
## 一、工程目录结构

`GoFrame` 业务项目基本目录结构如下（以 `Single Repo` 为例）：

```text
/
├── api
├── hack
├── internal
│   ├── cmd
│   ├── consts
│   ├── controller
│   ├── dao
│   ├── logic
│   ├── model
│   │   ├── do
│   │   └── entity
│   ├── packed
│   └── service
├── manifest
│   ├── config
│   ├── deploy
│   ├── docker
│   ├── i18n
│   └── protobuf
├── resource
├── utility
├── go.mod
├── main.go
└── Makefile
```
:::info 提示
框架的工程目录采用了 **通用化的设计**，以满足不同复杂程度业务项目的需求，实际项目中可以根据需要 **适当增减默认的目录**。例如：不需要国际化或 `gRPC` 时可以直接删除 `manifest/i18n`、`manifest/protobuf`；较简单的项目也不必强行拆分 `dao/logic/service/model`，而 `internal/logic`、`internal/packed` 目录可在使用 `gf gen service`、`gf pack`、`gf gen enums` 时按需创建。
:::
| 目录/文件名称    | 说明     | 描述                                                                                                                                      |
| ---------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `api`            | 对外接口 | 对外提供服务的输入/输出数据结构定义。考虑到版本管理需要，往往以 `api/xxx/v1...` 存在。                                                    |
| `hack`           | 工具脚本 | 存放项目开发工具、脚本等内容。例如，`CLI` 工具的配置文件 `hack/config.yaml`，以及 `hack.mk`、`hack-cli.mk` 等脚本文件。                    |
| `internal`       | 内部逻辑 | 业务逻辑存放目录。通过 `Golang internal` 特性对外部隐藏可见性。                                                                           |
| `  - cmd`        | 入口指令 | 命令行管理目录。可以管理维护多个命令行。                                                                                                  |
| `  - consts`     | 常量定义 | 项目所有常量定义。                                                                                                                        |
| `  - controller` | 接口处理 | 接收/解析用户输入参数的入口/接口层。                                                                                                      |
| `  - dao`        | 数据访问 | 数据访问对象，这是一层抽象对象，用于和底层数据库交互，仅包含最基础的 `CRUD` 方法。                                                        |
| `  - logic`      | 业务封装 | 业务逻辑的具体实现与封装目录，按业务模块划分子包（如 `logic/user`、`logic/order`），供 `gf gen service` 解析并在 `service` 层生成接口。   |
| `  - model`      | 结构模型 | 数据结构管理模块，管理数据实体对象，以及输入与输出数据结构定义。                                                                          |
| `    - do`       | 领域对象 | 用于 `dao` 数据操作中业务模型与实例模型转换，由工具维护，用户不能修改。                                                                   |
| `    - entity`   | 数据模型 | 数据模型是模型与数据集合的一对一关系，由工具维护，用户不能修改。                                                                          |
| `  - packed`     | 资源打包 | 存放由 `gf pack` 打包生成的静态资源 `Go` 文件，以及 `gf gen enums` 默认生成的枚举加载文件（`internal/packed/packed_enums.go`）。          |
| `  - service`    | 业务接口 | 业务模块解耦的接口定义层，由 `gf gen service` 根据 `internal/logic` 自动生成，具体实现由 `logic` 注入；简单项目也可直接在此封装业务。    |
| `manifest`       | 交付清单 | 包含程序编译、部署、运行、配置、国际化及协议定义的文件。常见内容如下：                                                                    |
| `  - config`     | 配置管理 | 配置文件存放目录。                                                                                                                        |
| `  - deploy`     | 部署文件 | 部署相关的文件。默认提供了 `Kubernetes` 集群化部署的 `Yaml` 模板，通过 `kustomize` 管理。                                                 |
| `  - docker`     | 镜像文件 | `Docker` 镜像相关依赖文件（如 `Dockerfile`）、脚本文件等等。                                                                              |
| `  - i18n`       | 国际化   | 多语言国际化资源文件存放目录，供框架 `gi18n` 组件自动加载使用。                                                                           |
| `  - protobuf`   | 协议文件 | `GRPC` 协议时使用的 `protobuf` 协议定义文件，协议文件编译后生成 `go` 文件到 `api` 目录。                                                  |
| `resource`       | 静态资源 | 静态资源文件（如前端静态文件、模板文件）。这些文件可以通过资源打包或镜像编译的形式注入到发布文件中。                                      |
| `utility`        | 工具包   | 存放项目内部通用工具函数与辅助封装代码，不包含具体业务逻辑，可供项目各层模块复用。                                                        |
| `go.mod`         | 依赖管理 | 使用 `Go Module` 包管理的依赖描述文件。                                                                                                   |
| `main.go`        | 入口文件 | 程序入口文件。                                                                                                                            |
| `Makefile`       | 构建脚本 | 封装项目常用的 `make` 工程指令，引入 `hack/hack-cli.mk` 与 `hack/hack.mk`，支持 `build`、`dao`、`ctrl`、`service`、`enums`、`deploy` 等。 |

### 对外接口 - `api` + `controller`

对外接口包含两部分：接口定义（ `api`）+接口实现（ `controller`）。

服务接口的职责类似于三层架构设计中的 `UI` 表示层，负责接收并响应客户端的输入与输出，包括对输入参数的过滤、转换、校验，对输出数据结构的维护，并调用 `service` 实现业务逻辑处理。

#### 接口定义 - `api`

`api` 包用于与客户端约定的数据结构输入输出定义，往往与具体的业务场景强绑定。

#### 接口实现 - `controller`

`controller` 用于接收 `api` 的输入，可以直接在 `controller` 中实现业务逻辑，或者调用一个或多个 `service` 包实现业务逻辑，将执行结果封装为约定的 `api` 输出数据结构。

### 业务实现 - `logic` + `service`

业务实现的职责类似于三层架构设计中的 `BLL` 业务逻辑层，负责具体业务逻辑的实现以及封装。为了避免中大型项目中业务模块间相互依赖甚至循环引用的问题，`GoFrame` 推荐采用 **接口解耦分层模式**，将业务实现拆分为 **业务接口（`service`）** 与 **业务封装（`logic`）** 两部分：

```text
internal
├── logic           # 业务封装（具体实现）
│   ├── logic.go    # 由 gf gen service 自动生成，汇总注册各业务子包
│   ├── user        # 用户模块实现
│   └── order       # 订单模块实现
└── service         # 业务接口（接口定义与调用入口）
    ├── user.go     # 由 gf gen service 自动生成
    └── order.go    # 由 gf gen service 自动生成
```

:::info
下文讨论分层流转时，通常将 `service` 与 `logic` 统称为业务实现层；对于规模较小、模块间无循环依赖风险的项目，也可以不引入 `logic` 目录，直接按子包（如 `service/user`、`service/order`）在 `service` 下组织业务逻辑。
:::

#### 业务接口 - `service`

`service` 包用于解耦业务模块之间的调用关系，其中仅包含各业务模块的接口定义与获取/注册函数（例如 `service.User()`、`service.RegisterUser(...)`）。开发者无需手工维护这些接口文件，可通过 `gf gen service` 命令自动解析 `internal/logic` 目录并在 `internal/service` 中生成。更多说明请参考：[模块规范-gen service](https://goframe.org/docs/cli/gen-service)。

#### 业务封装 - `logic`

`logic` 包负责具体业务逻辑的实现与封装，按业务领域划分子目录（如 `logic/user`、`logic/order`），并在各子包的 `init()` 中向 `service` 注册自身实现，同时在 `main.go` 中通过匿名导入 `_ "your-project/internal/logic"` 完成注册。项目各层代码不直接依赖 `logic` 下的具体子包，而是统一通过 `service` 接口层进行调用。

### 资源打包 - `packed`

`internal/packed` 目录用于存放由框架开发工具自动打包或生成的嵌入式代码文件，主要包含两类常见用途：

- 通过 `gf pack` 将 `resource`、`manifest/config` 等静态资源目录打包编译为 `Go` 代码文件，随二进制文件一起发布，由 `gres` 资源管理器在运行时读取，详情请参考：[资源打包-pack](https://goframe.org/docs/cli/pack)。
- 通过 `gf gen enums` 自动解析项目枚举定义并默认输出到 `internal/packed/packed_enums.go`，供 `OpenAPIv3` 文档与运行时枚举信息自动注册使用，详情请参考：[枚举维护-gen enums](https://goframe.org/docs/cli/gen-enums)。

### 结构模型 - `model`

`model` 包的职责类似于三层架构中的 `Model` 模型定义层。模型定义代码层中仅包含全局的、公共的数据结构定义，供项目中所有的业务模块共同引用。

#### 数据模型 - `entity`

与数据集合绑定的程序数据结构定义，通常和数据表一一对应，字段类型与数据表字段类型一致。

#### 领域模型 - `do`

字段与数据表字段一一对应的程序数据结构定义，主要用于 `dao` 数据访问层中数据的输入输出定义，供 `service` 层调用使用。

#### 业务模型 - `model`

与业务相关的通用数据结构定义，供项目中所有的业务模块共同引用。

### 数据访问 - `dao`

`dao` 包的职责类似于三层架构中的 `DAL` 数据访问层，数据访问层负责所有的数据访问收口。

![](https://goframe.org/markdown/1e1bb98778823124dc5bf35c57e8f4cb.png)

三层架构设计与框架代码分层映射关系

## 二、请求分层流转

![GoFrame请求分层流转](https://goframe.org/assets/images/image-d7b8c9541e9ec84f2d19aafa5f5e9fe1.png)

### cmd

`cmd` 层负责引导程序启动，显著的工作是初始化逻辑、注册路由对象、启动 `server` 监听、阻塞运行程序直至 `server` 退出。

### api

上层 `server` 服务接收客户端请求，转换为 `api` 中定义的 `Req` 接收对象、执行请求参数到 `Req` 对象属性的类型转换、执行 `Req` 对象中绑定的基础校验并转交 `Req` 请求对象给 `controller` 层。

### controller

`controller` 层负责接收 `Req` 请求对象后做一些业务逻辑校验，可以直接在 `controller` 中实现业务逻辑，或者调用一个或多个 `service` 实现业务逻辑，将执行结果封装为约定的 `Res` 数据结构对象返回。

### model

`model` 层中维护了所有公共的业务模型数据结构。

### service

`service` 是用于业务模块解耦的接口层，由 `gf gen service` 根据 `internal/logic` 自动生成；`service` 本身不包含具体业务逻辑实现，而是依赖 `logic` 层完成实现注入。

### logic

`logic` 层的具体业务逻辑需要通过调用 `dao` 来实现数据操作，调用 `dao` 时需要传递 `do` 数据结构对象用于传递查询条件和输入数据，执行完成后可将结果映射为 `entity` 数据模型或 `model` 业务模型返回给上层调用方。

### dao

`dao` 层通过框架的 `ORM` 抽象层组件与底层真实的数据库交互。

## 三、常见问题解答

### 框架是否支持常见的 `MVC` 开发模式

**当然！**

作为一款模块化设计的基础开发框架，`GoFrame` 不会局限代码设计模式，并且框架提供了非常强大的模板引擎核心组件，可快速用于 `MVC` 模式中常见的模板渲染开发。相比较 `MVC` 开发模式，在复杂业务场景中，我们更推荐大家使用三层架构设计模式。

### 当 `api` 与 `model` 层存在重复数据结构时如何维护

在 `api` 中定义的数据结构是 **对外使用的**，与具体的业务场景绑定（如具体的页面交互逻辑、单一的接口功能），数据结构是由上层展示层前置决定的； `model` 中定义的数据结构是 **服务内部公共使用的**，并且 `model` 中的数据结构可以随意在内部修改而并不会影响对外 `api` 接口的兼容性。

**注意 `model` 中的数据结构不应该直接暴露给外部使用**，并且在框架的工程设计中刻意将 `model` 目录放到了 `internal` 目录下。也不应该在 `api` 层中对 `model` 中的数据结构进行 **别名类型定义** 供外部访问。一旦将 `model` 中的数据结构应用到了 `api` 层中，内部 `model` 数据结构的修改会直接影响到 `api` 接口的兼容性。

**如果两者出现重复的数据结构、常量、枚举类型等，建议将数据结构定义到 `api` 层中**。服务内部逻辑可以直接访问 `api` 层的数据结构。 `model` 层的数据结构也可以直接引用 `api` 层的数据结构，但是反之则不行。

我们来看一个示例，便于更好地理解：

![](https://goframe.org/markdown/4d95fb64e06bb72a5456fb684704b891.png)![](https://goframe.org/markdown/36794a54e02c2be6c0edbcf07bb8821a.png)

### 如何清晰界定和管理 `service` 和 `controller` 的分层职责

`controller` 层处理 `Req/Res` 外部接口请求。负责接收、校验请求参数，可以直接在 `controller` 中实现业务处理逻辑，或者调用 **一个或多个** `service` 来实现业务逻辑处理，将执行结果封装为约定的 `api` 输出数据结构返回。 `service` 层处理 `Input/Output` 内部方法调用。负责内部 **可复用** 的业务逻辑封装，封装的方法粒度往往比较细。

**通常来讲，开发接口时只需要编写 `controller` 层中的接口实现业务逻辑即可，当存在重复代码逻辑时，再从各个 `controller` 接口实现逻辑中抽象沉淀到 `service` 层**。如果从 `controller` 层直接透传 `Req` 对象给 `service`，同时 `service` 直接返回 `Res` 数据结构对象，该方法也就与外部接口耦合，仅面向外部接口服务，难以复用，这样会增加技术债务成本。

### 如何清晰界定和管理 `service` 和 `dao` 的分层职责

这是一个很经典的问题。

**痛点：**

常见的，开发者易把 **数据相关的业务逻辑实现** 封装到 `dao` 代码层中，而 `service` 代码层只是简单的 `dao` 调用，这么做的话会使得原本负责维护数据的 `dao` 层代码越来越繁重，反而业务逻辑 `service` 层代码显得比较轻。开发者存在困惑，我写的业务逻辑代码到底应该放到 `dao` 还是 `service` 中？

业务逻辑其实绝大部分时候都是对数据的 `CRUD` 处理，这样做会使得几乎所有的业务逻辑会逐步沉淀在 `dao` 层中，业务逻辑的改变其实会频繁对 `dao` 层的代码产生修改。例如：数据查询需求，在初期的时候可能只是简单的逻辑，目前代码放到 `dao` 好像也没问题，但是查询需求增加或变化变得复杂之后，那么必定会继续维护修改原有的 `dao` 代码，同时 `service` 代码也可能同时做更新。原本仅限于 `service` 层的业务逻辑代码职责与 `dao` 层代码职责模糊不清、耦合较重，原本只需要修改 `service` 代码的需求变成了同时修改 `service` + `dao`，使得项目中后期的开发维护成本大大增加。

**建议：**

我们的建议。 `dao` 层的代码应该尽量保证通用性，并且大部分场景下不需要增加额外方法，只需要使用一些通用的链式操作方法拼凑即可满足。业务逻辑、包括看似只是简单的数据操作的逻辑都应当封装到 `service` 中。 `service` 中包含多个业务模块，每个模块独自管理自己的 `dao` 对象。理想情况下， `service` 与 `service` 之间通过相互调用方法来实现数据通信，而不是随意去调用其他 `service` 模块的 `dao` 对象。

### 为什么要使用 `internal` 目录包含业务代码

`internal` 目录是 `Golang` 语言专有的特性，防止同级目录外的其他目录引用其下面的内容。业务项目中存在该目录的目的，是避免若项目中存在多个子项目（特别是大仓管理模式时），多个项目之间无限制随意访问，造成难以避免的多项目不同包之间耦合。
