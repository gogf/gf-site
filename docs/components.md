---
title: "组件列表"
url: "https://goframe.org/docs/components"
markdown_url: "https://goframe.org/docs/components.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 GoFrame v2 框架的组件体系与全景索引，涵盖主仓库 github.com/gogf/gf/v2 下的 84 个核心模块（按应用框架、服务治理、工具库分类）以及主仓库 contrib/ 目录下独立版本管理的 29 个官方生态模块（数据库驱动、配置中心、注册中心、gRPC、链路追踪、指标上报、Redis 适配与 SDK 客户端）。"
keywords: ["GoFrame", "GoFrame框架", "组件列表", "核心模块", "生态模块", "contrib", "应用框架", "服务治理", "工具库", "模块索引", "数据库驱动", "配置中心", "服务注册发现", "OpenTelemetry", "ghttp", "gdb", "gredis", "gcache", "glog"]
---

# 组件列表

`GoFrame` 由一组高内聚、低耦合的模块组成，既可以作为完整的应用开发框架使用，也可以按需引入任意单个组件。本页汇总了 `GoFrame v2` 全部核心模块与官方生态（`contrib/`）模块的全景索引及文档入口。

## 模块分层架构

### 核心模块（`github.com/gogf/gf/v2`）

`GoFrame` 主模块提供了 84 个基础、常用且轻量级的核心公开包，保持极少的外部依赖，由 `gf` 主仓库统一维护，覆盖应用运行时框架、微服务治理抽象层以及丰富的通用工具库。

### 生态模块（`contrib/`）

在 `GoFrame v2` 中，官方扩展与适配模块统一收拢在主仓库的 [`contrib/`](https://github.com/gogf/gf/tree/master/contrib) 目录下，每个生态模块均拥有独立的 `go.mod`（模块路径为 `github.com/gogf/gf/contrib/.../v2`），可按需单独执行 `go get` 引入，避免给主模块带来不必要的第三方重依赖。由于这些生态模块大多是核心模块抽象接口的具体接口实现，使用方法可同时查阅模块源码中的 `README.MD` 及下方对应的核心模块文档。

## 组件全景索引

### 应用框架

构建完整应用所需的运行时组件，涵盖入口门面、网络通信、数据访问与常用应用服务。

| 顶层包 | 子包（点击查看文档） | 说明 |
| --- | --- | --- |
| `frame/` | [`g`](https://goframe.org/docs/components/frame-g)、[`gins`](https://goframe.org/docs/components/frame-gins) | 应用门面与单例容器。`g` 提供 `g.Server()`、`g.DB()`、`g.Cfg()` 等全局入口与常用类型别名；`gins` 负责单例注册与核心组件自动配置装配 |
| `net/` | [`ghttp`](https://goframe.org/docs/components/net-ghttp)、[`gclient`](https://goframe.org/docs/components/net-gclient)、[`gtcp`](https://goframe.org/docs/components/network-gtcp)、[`gudp`](https://goframe.org/docs/components/network-gudp)、[`gipv4`](https://goframe.org/docs/components/network-gipv4)、[`gipv6`](https://goframe.org/docs/components/network-gipv6) | 网络通信。`ghttp` 提供路由、中间件、静态文件、WebSocket 与平滑重启；`gclient` 提供链式 HTTP 客户端；`gtcp`/`gudp` 提供 TCP/UDP 服务端与客户端；`gipv4`/`gipv6` 提供 IP 地址解析与校验 |
| `database/` | [`gdb`](https://goframe.org/docs/components/database-gdb)、[`gredis`](https://goframe.org/docs/components/database-gredis) | 数据访问。`gdb` 是驱动无关的 ORM，支持模型、事务、软删除、分表分库与钩子；`gredis` 定义 Redis 客户端抽象，支持单机、集群与哨兵模式 |
| `os/` | [`gcfg`](https://goframe.org/docs/components/os-gcfg)、[`glog`](https://goframe.org/docs/components/os-glog)、[`gcache`](https://goframe.org/docs/components/os-gcache)、[`gsession`](https://goframe.org/docs/components/os-gsession)、[`gview`](https://goframe.org/docs/components/os-gview)、[`gcron`](https://goframe.org/docs/components/os-gcron)、[`gtimer`](https://goframe.org/docs/components/os-gtimer) | 应用服务。配置支持多格式与热更新；日志支持分级输出、文件切割与链路上下文；缓存提供带过期时间的内存 LRU 与可插拔适配；会话支持文件、内存与 Redis 存储；模板支持内置函数与 i18n；定时任务支持秒级 cron、间隔与一次性定时器 |

### 服务治理

面向微服务与云原生场景的抽象层，核心包只定义接口与通用能力，具体实现由 `contrib/` 生态模块提供。

| 顶层包 | 子包（点击查看文档） | 说明 |
| --- | --- | --- |
| `net/` | [`gsvc`](https://goframe.org/docs/components/net-gsvc)、[`gsel`](https://goframe.org/docs/components/net-gsel)、[`gtrace`](https://goframe.org/docs/components/net-gtrace)、[`goai`](https://goframe.org/docs/components/net-goai) | `gsvc` 定义服务注册与发现接口；`gsel` 定义负载均衡选择器；`gtrace` 封装 OpenTelemetry 链路追踪；`goai` 自动生成 OpenAPIv3 接口文档 |
| `os/` | [`gmetric`](https://goframe.org/docs/components/os-gmetric) | 指标抽象层，定义 `Counter`、`UpDownCounter`、`Histogram` 以及 `ObservableCounter`、`ObservableUpDownCounter`、`ObservableGauge` 等指标接口，上报实现见 `contrib/metric/otelmetric` |

### 工具库

可独立引入的通用能力包，不依赖框架运行时，单独使用也完全成立。

| 顶层包 | 子包（点击查看文档） | 说明 |
| --- | --- | --- |
| `os/` | [`gfile`](https://goframe.org/docs/components/os-gfile)、[`gfsnotify`](https://goframe.org/docs/components/os-gfsnotify)、[`gproc`](https://goframe.org/docs/components/os-gproc)、[`grpool`](https://goframe.org/docs/components/os-grpool)、[`gfpool`](https://goframe.org/docs/components/os-gfpool)、[`gctx`](https://goframe.org/docs/components/os-gctx)、[`genv`](https://goframe.org/docs/components/os-genv)、[`gtime`](https://goframe.org/docs/components/os-gtime)、[`gres`](https://goframe.org/docs/components/os-gres)、[`gspath`](https://goframe.org/docs/components/os-gspath)、[`gstructs`](https://goframe.org/docs/components/os-gstructs)、[`gbuild`](https://goframe.org/docs/components/os-gbuild)、[`gcmd`](https://goframe.org/docs/components/os-gcmd)、[`gmlock`](https://goframe.org/docs/components/os-gmlock)、[`gmutex`](https://goframe.org/docs/components/os-gmutex) | 系统与运行时工具。文件读写、文件监听、进程管理、协程池、文件指针池、上下文、环境变量、时间处理、资源打包管理、搜索路径、结构体反射、构建信息、命令行解析、内存锁与互斥锁 |
| `container/` | [`garray`](https://goframe.org/docs/components/container-garray)、[`gmap`](https://goframe.org/docs/components/container-gmap)、[`gset`](https://goframe.org/docs/components/container-gset)、[`glist`](https://goframe.org/docs/components/container-glist)、[`gqueue`](https://goframe.org/docs/components/container-gqueue)、[`gring`](https://goframe.org/docs/components/container-gring)、[`gtree`](https://goframe.org/docs/components/container-gtree)、[`gpool`](https://goframe.org/docs/components/container-gpool)、[`gtype`](https://goframe.org/docs/components/container-gtype)、[`gvar`](https://goframe.org/docs/components/container-gvar) | 并发安全容器与通用变量。数组、字典、集合、链表、队列、环、树、对象复用池、并发安全基本类型与泛型变量 |
| `encoding/` | [`gjson`](https://goframe.org/docs/components/encoding-gjson)、[`gyaml`](https://goframe.org/docs/components/encoding-gyaml)、[`gtoml`](https://goframe.org/docs/components/encoding-gtoml)、[`gini`](https://goframe.org/docs/components/encoding-gini)、[`gxml`](https://goframe.org/docs/components/encoding-gxml)、[`gproperties`](https://goframe.org/docs/components/encoding-gproperties)、[`gbase64`](https://goframe.org/docs/components/encoding-gbase64)、[`gbinary`](https://goframe.org/docs/components/encoding-gbinary)、[`gcharset`](https://goframe.org/docs/components/encoding-gcharset)、[`gcompress`](https://goframe.org/docs/components/encoding-gcompress)、[`ghash`](https://goframe.org/docs/components/encoding-ghash)、[`ghtml`](https://goframe.org/docs/components/encoding-ghtml)、[`gurl`](https://goframe.org/docs/components/encoding-gurl) | 编解码与格式转换。JSON、YAML、TOML、INI、XML、Properties 解析，Base64、二进制、字符集转换、压缩解压、经典哈希、HTML 转义与 URL 编解码 |
| `crypto/` | [`gaes`](https://goframe.org/docs/components/crypto-gaes)、[`gdes`](https://goframe.org/docs/components/crypto-gdes)、[`grsa`](https://goframe.org/docs/components/crypto-grsa)、[`gmd5`](https://goframe.org/docs/components/crypto-gmd5)、[`gsha1`](https://goframe.org/docs/components/crypto-gsha1)、[`gsha256`](https://goframe.org/docs/components/crypto-gsha256)、[`gsha512`](https://goframe.org/docs/components/crypto-gsha512)、[`gcrc32`](https://goframe.org/docs/components/crypto-gcrc32) | 加密与摘要。AES、DES 对称加密，RSA 非对称加密，MD5、SHA1、SHA256、SHA512 摘要与 CRC32 校验 |
| `util/` | [`gconv`](https://goframe.org/docs/components/util-gconv)、[`gvalid`](https://goframe.org/docs/components/util-gvalid)、[`gmeta`](https://goframe.org/docs/components/util-gmeta)、[`gtag`](https://goframe.org/docs/components/util-gtag)、[`gmode`](https://goframe.org/docs/components/util-gmode)、[`gpage`](https://goframe.org/docs/components/util-gpage)、[`grand`](https://goframe.org/docs/components/util-grand)、[`guid`](https://goframe.org/docs/components/util-guid)、[`gutil`](https://goframe.org/docs/components/util-gutil) | 通用工具。类型转换、数据校验、元数据、结构体标签、运行模式（`develop`/`testing`/`staging`/`product`）、分页管理、随机数、唯一 ID 与实用工具函数 |
| `text/` | [`gstr`](https://goframe.org/docs/components/text-gstr)、[`gregex`](https://goframe.org/docs/components/text-gregex) | 文本处理。字符串查找、替换、分割、命名转换与格式化，正则表达式缓存封装 |
| `errors/` | [`gerror`](https://goframe.org/docs/components/error-gerror)、[`gcode`](https://goframe.org/docs/components/error-gcode) | 错误处理。`gerror` 提供带堆栈的错误包装与错误码绑定，`gcode` 定义标准错误码接口 |
| `i18n/` | [`gi18n`](https://goframe.org/docs/components/i18n-gi18n) | 国际化组件，支持多语言资源加载、热更新与占位符翻译 |
| `debug/` | [`gdebug`](https://goframe.org/docs/components/debug-gdebug) | 调试辅助，提供调用方信息、过滤堆栈采集、协程 ID 与二进制指纹计算 |
| `test/` | [`gtest`](https://goframe.org/docs/components/test-gtest) | 单元测试辅助，提供 `gtest.C` 用例隔离块与丰富的测试断言方法 |

### 生态模块（`contrib/`）

以下 29 个官方生态模块均位于主仓库 `contrib/` 目录，按独立 Go 模块发布，使用时通过 `go get github.com/gogf/gf/contrib/<path>/v2` 按需引入。

| 领域 | 模块（源码路径） | 说明与相关文档 |
| --- | --- | --- |
| 数据库驱动（12 个） | [`mysql`](https://github.com/gogf/gf/tree/master/contrib/drivers/mysql)、[`pgsql`](https://github.com/gogf/gf/tree/master/contrib/drivers/pgsql)、[`mssql`](https://github.com/gogf/gf/tree/master/contrib/drivers/mssql)、[`oracle`](https://github.com/gogf/gf/tree/master/contrib/drivers/oracle)、[`sqlite`](https://github.com/gogf/gf/tree/master/contrib/drivers/sqlite)、[`sqlitecgo`](https://github.com/gogf/gf/tree/master/contrib/drivers/sqlitecgo)、[`clickhouse`](https://github.com/gogf/gf/tree/master/contrib/drivers/clickhouse)、[`dm`](https://github.com/gogf/gf/tree/master/contrib/drivers/dm)、[`gaussdb`](https://github.com/gogf/gf/tree/master/contrib/drivers/gaussdb)、[`mariadb`](https://github.com/gogf/gf/tree/master/contrib/drivers/mariadb)、[`oceanbase`](https://github.com/gogf/gf/tree/master/contrib/drivers/oceanbase)、[`tidb`](https://github.com/gogf/gf/tree/master/contrib/drivers/tidb) | `gdb` 的官方数据库驱动实现，通过匿名导入注册到框架，详见 [ORM驱动支持与特性](https://goframe.org/docs/core/gdb-drivers) |
| 配置中心适配（5 个） | [`apollo`](https://github.com/gogf/gf/tree/master/contrib/config/apollo)、[`consul`](https://github.com/gogf/gf/tree/master/contrib/config/consul)、[`kubecm`](https://github.com/gogf/gf/tree/master/contrib/config/kubecm)、[`nacos`](https://github.com/gogf/gf/tree/master/contrib/config/nacos)、[`polaris`](https://github.com/gogf/gf/tree/master/contrib/config/polaris) | `gcfg` 的远程配置源适配器，支持配置拉取、监听与热更新，详见 [配置管理-配置中心适配器](https://goframe.org/docs/core/gcfg-interface-adapter-contrib) |
| 服务注册发现（6 个） | [`consul`](https://github.com/gogf/gf/tree/master/contrib/registry/consul)、[`etcd`](https://github.com/gogf/gf/tree/master/contrib/registry/etcd)、[`file`](https://github.com/gogf/gf/tree/master/contrib/registry/file)、[`nacos`](https://github.com/gogf/gf/tree/master/contrib/registry/nacos)、[`polaris`](https://github.com/gogf/gf/tree/master/contrib/registry/polaris)、[`zookeeper`](https://github.com/gogf/gf/tree/master/contrib/registry/zookeeper) | `gsvc` 的服务注册与发现实现，`file` 为本地文件实现，适合开发调试，详见 [服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components) |
| RPC 组件（1 个） | [`grpcx`](https://github.com/gogf/gf/tree/master/contrib/rpc/grpcx) | 基于 `gRPC` 的微服务 RPC 组件，集成服务注册、负载均衡、拦截器与链路追踪，详见 [微服务开发](https://goframe.org/docs/micro-service) |
| 链路追踪与指标（3 个） | [`otlpgrpc`](https://github.com/gogf/gf/tree/master/contrib/trace/otlpgrpc)、[`otlphttp`](https://github.com/gogf/gf/tree/master/contrib/trace/otlphttp)、[`otelmetric`](https://github.com/gogf/gf/tree/master/contrib/metric/otelmetric) | `gtrace` 与 `gmetric` 的 OpenTelemetry 上报实现，支持 gRPC 与 HTTP 协议，详见 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)、[监控告警-指标暴露与上报](https://goframe.org/docs/obs/metrics-export) |
| Redis 适配（1 个） | [`redis`](https://github.com/gogf/gf/tree/master/contrib/nosql/redis) | `gredis` 的官方适配实现（基于 `go-redis`），同时可作为 `gcache` 与 `gsession` 的存储后端，详见 [NoSQL Redis](https://goframe.org/docs/components/contrib-nosql-redis) |
| SDK 工具（1 个） | [`httpclient`](https://github.com/gogf/gf/tree/master/contrib/sdk/httpclient) | 面向 SDK 场景的 HTTP 客户端封装，配合 `gf gen ctrl` 自动生成客户端 SDK 使用，详见 [接口规范-gen ctrl](https://goframe.org/docs/cli/gen-ctrl) |

## 相关文档

## 目录导航

- **[数据结构](https://goframe.org/docs/components/container.md)** (37 篇)：全面概览GoFrame框架container数据结构模块下的全部10个子包（garray、glist、gmap、gpool、gqueue、gring、gset、gtree、gtype、gvar），提供适用场景、并发安全safe开关约定、v…
- **[系统相关](https://goframe.org/docs/components/os.md)** (42 篇)：全面概览GoFrame框架os系统相关目录下的全部23个子包组件及其文档导航，涵盖文件与路径管理（gfile、gspath、gfpool、gfsnotify）、进程与并发控制（gproc、grpool、gctx、gmlock、gmutex…
- **[文本处理](https://goframe.org/docs/components/text.md)** (4 篇)：使用GoFrame框架进行文本处理，帮助开发者高效地在GoFrame环境中构建和管理文本内容。利用GoFrame的强大功能，简化编程过程，提高开发效率，让开发者专注于核心业务逻辑实现。
- **[编码解码](https://goframe.org/docs/components/encoding.md)** (21 篇)：全面概览 GoFrame 框架 encoding 编码解码模块下的全部 13 个子包，涵盖 JSON、XML、YAML、TOML、INI、Properties 等结构化数据格式解析与互转，以及 Binary 二进制字节序、BASE64、U…
- **[数据管理](https://goframe.org/docs/components/database.md)** (2 篇)：在GoFrame框架中进行数据管理，通过数据库组件实现数据的存储、查询和分析，并确保数据的安全性和可靠性。
- **[网络组件](https://goframe.org/docs/components/network.md)** (19 篇)：全面汇总GoFrame框架net网络组件目录下的全部10个子包及其核心应用场景，涵盖传输层TCP与UDP通信组件（gtcp、gudp）、IPv4与IPv6地址工具（gipv4、gipv6）、企业级HTTP服务端与客户端（ghttp、gcl…
- **[加密解密](https://goframe.org/docs/components/crypto.md)** (9 篇)：介绍GoFrame框架内置的crypto加密解密组件集合，涵盖AES与DES/3DES对称加密（gaes、gdes）、RSA非对称加密（grsa）、SHA-256与SHA-512安全哈希摘要（gsha256、gsha512）、SHA-1与…
- **[实用工具](https://goframe.org/docs/components/util.md)** (10 篇)：全面介绍GoFrame框架util实用工具目录下的全部9个子包组件及其核心应用场景，涵盖高性能随机数模块grand、全局唯一数生成模块guid、结构体元数据模块gmeta、通用类型转换模块gconv、声明式数据校验模块gvalid、已废弃…
- **[单元测试](https://goframe.org/docs/components/test.md)** (1 篇)：使用GoFrame框架进行单元测试，涵盖测试框架的基本概念和实践方法。通过使用自动化测试工具和技术，开发者可以有效地提高代码质量和软件性能，并在软件开发过程中及时检测和纠正错误。本文档旨在帮助开发者充分利用GoFrame框架进行高效的单元…
- **[错误管理](https://goframe.org/docs/components/error.md)** (2 篇)：在GoFrame框架中进行错误管理和处理。通过适当的方法捕获和处理错误，可以提高Web应用的稳定性和用户体验。详细讲解了错误日志记录和异常捕获的方法，帮助开发者更好地应对运行时错误。
- **[功能调试](https://goframe.org/docs/components/debug.md)** (1 篇)：使用GoFrame框架进行功能调试。通过提供有效的调试工具和方法，帮助开发者快速识别和解决代码中的错误问题，提升开发效率和性能。
- **[I18N组件](https://goframe.org/docs/components/i18n.md)** (1 篇)：I18N组件是GoFrame框架中的重要模块，提供国际化和本地化支持，帮助开发者实现多语言网站或应用程序。通过I18N组件，用户可以在不同语言环境中更流畅地体验软件功能，提升全球用户的使用体验。
- **[NoSQL Redis](https://goframe.org/docs/components/contrib-nosql-redis.md)** (7 篇)：详细介绍GoFrame框架中NoSQL Redis客户端组件gredis的架构设计与核心特性。涵盖社区驱动安装与匿名导入、通过gredis.Config统一管理连接池与单实例/主从哨兵/集群三种拓扑模式、8大操作分组111个类型安全方法、…
- **[框架管理](https://goframe.org/docs/components/frame.md)** (2 篇)：该页面介绍了GoFrame框架中的框架管理组件（frame），包含高频门面包g（对象管理）与核心组件单例容器gins（单例管理）。通过框架管理模块，开发者可以以极简方式获取内置单例对象、复用常用类型别名与快捷函数，并享受基于配置中心的组件…
