---
slug: '/docs/web/session'
title: 'Session'
sidebar_position: 7
hide_title: true
keywords: [GoFrame, GoFrame框架, Session管理, gsession, HTTP服务, SessionId, gfsessionid, 并发安全, ghttp.Request, Session存储, StorageFile, StorageMemory, StorageRedis, StorageRedisHashTable, RegenerateId, SessionMaxAge, SessionCookieOutput, ServerConfig]
description: '全面介绍GoFrame框架中基于gsession组件的Session管理功能，涵盖核心对象（Manager、Session、Storage）、四种内置存储实现对比、ghttp.Server常用Session配置项汇总、懒初始化与注销销毁机制、登录后通过RegenerateId防范会话固定攻击及Redis驱动导入提示。'
---

`GoFrame` 框架提供了完善的 `Session` 管理能力，由 `gsession` 组件实现。由于 `Session` 机制在 `HTTP` 服务中最常用，因此后续章节将着重以 `HTTP` 服务为示例介绍 `Session` 的使用。

## 基本介绍

接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gsession](https://pkg.go.dev/github.com/gogf/gf/v2/os/gsession)

任何时候都可以通过 `ghttp.Request` 获取 `Session` 对象（在规范路由控制器中可通过 `g.RequestFromCtx(ctx).Session` 获取），因为 `Cookie` 和 `Session` 都与当前请求会话相关，因此都属于 `Request` 的公开成员对象。`GoFrame` 框架的 `Session` 默认过期时间是 `24小时`。

`SessionId` 默认通过 `Cookie` 来传递，当 `Cookie` 中未携带时也自动支持从客户端请求 `Header` 中读取（键名默认为 `gfsessionid`，可通过 `ghttp.Server` 的 `SetSessionIdName` 或配置项 `sessionIdName` 修改）。`Session` 的数据操作是**并发安全**的，这也是框架在设计上不直接暴露原始 `map` 的原因。

此外，`ghttp.Server` 中的 `SessionId` 默认基于客户端的 `RemoteAddr + Header` 请求信息通过 `guid` 模块生成，保证随机性与唯一性：[https://github.com/gogf/gf/blob/master/net/ghttp/ghttp_request.go](https://github.com/gogf/gf/blob/master/net/ghttp/ghttp_request.go)。

## `gsession` 模块

`Session` 的管理功能由独立的 `gsession` 模块实现，并已整合到 `ghttp.Server` 中。由于该模块是解耦独立的，因此也可以应用到更多场景中（例如 `TCP` 通信、`gRPC` 服务等）。`gsession` 模块包含三个核心对象/接口：

1. `gsession.Manager`：管理 `Session` 对象、`Storage` 持久化存储实现以及会话 `TTL` 过期时间控制。
2. `gsession.Session`：单个请求对应的 `Session` 会话管理对象，提供会话参数的并发安全增删查改、`RegenerateId` 轮换等操作。
3. `gsession.Storage`：存储层接口定义，负责 `Session` 对象的持久化存储、数据读写与存活续期等操作，开发者可基于该接口（匿名嵌入 `gsession.StorageBase`）实现自定义存储。详见 [Session-Storage接口开发](Session-Storage接口开发.md)。

## 存储实现方式

`gsession` 内置提供了四种常见的 `Session` 存储实现：

| Storage | 支持分布式 | 支持持久化 | 内存占用 | 执行效率 | 简要介绍 |
| --- | --- | --- | --- | --- | --- |
| `StorageFile` | 否 | 是 | 低 | 中 | 基于本地文件存储（默认）。单节点部署下兼顾持久化与原子写入的存储方式：[Session-File](Session-File.md) |
| `StorageMemory` | 否 | 否 | 高 | 高 | 基于 `gcache` 纯内存存储。单节点部署性能最高，但无法持久化保存，重启即丢失：[Session-Memory](Session-Memory.md) |
| `StorageRedis` | 是 | 是 | 低 | 中 | 基于 `Redis` 存储（`Key-Value`）。远程 `Redis` 节点存储全量 `JSON`，支持多节点共享与异步续期：[Session-Redis-KeyValue](Session-Redis-KeyValue.md) |
| `StorageRedisHashTable` | 是 | 是 | 低 | 低 | 基于 `Redis` 存储（`HashTable`）。单字段直连 `Redis Hash` 操作，适合单用户大 `Session` 场景：[Session-Redis-HashTable](Session-Redis-HashTable.md) |

:::tip
当使用 `StorageRedis` 或 `StorageRedisHashTable` 配合 `g.Redis()` 时，**必须**在项目中匿名引入社区 `Redis` 驱动 `_ "github.com/gogf/gf/contrib/nosql/redis/v2"` 并配置 `redis` 连接信息，否则运行时会报错找不到 `Redis` 适配器。
:::

## `ghttp.Server` 常用 `Session` 配置项

可以通过 `config.yaml`、`s.SetConfigWithMap(...)` 或 `Server` 提供的配置方法自定义 `Session` 行为：

| 配置项（`YAML`） | `ServerConfig` 字段 | 类型 | 默认值 | `Server` 设置方法 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `sessionMaxAge` | `SessionMaxAge` | `time.Duration` | `24h` | `SetSessionMaxAge` | 服务端 `Session` 数据的最大存活时间（`TTL`） |
| `sessionIdName` | `SessionIdName` | `string` | `"gfsessionid"` | `SetSessionIdName` | `SessionId` 在 `Cookie` 和请求 `Header` 中的识别键名 |
| `sessionCookieOutput` | `SessionCookieOutput` | `bool` | `true` | `SetSessionCookieOutput` | 会话新建或修改时，是否自动通过 `Set-Cookie` 响应头输出 `SessionId` |
| `sessionCookieMaxAge` | `SessionCookieMaxAge` | `time.Duration` | `24h` | `SetSessionCookieMaxAge` | `SessionId` 对应 `Cookie` 的有效期；设为 `0` 表示随浏览器会话关闭而过期 |
| `sessionPath` | `SessionPath` | `string` | `gsession.DefaultStorageFilePath` | 通过配置文件或 `SetConfig` 设置 | 默认文件存储（`StorageFile`）的根目录，实际保存在 `<SessionPath>/<ServerName>` 下 |
| `sessionStorage` | `SessionStorage` | `gsession.Storage` | `StorageFile` | `SetSessionStorage` | 自定义或内置的 `gsession.Storage` 存储对象 |

YAML 配置示例：

```yaml
server:
  address:             ":8199"
  sessionMaxAge:       "24h"
  sessionIdName:       "gfsessionid"
  sessionCookieOutput: true
  sessionCookieMaxAge: "24h"
  sessionPath:         "/tmp/gsessions"
```

:::note
`SessionId` 对应的 `Cookie` 还会自动继承 `ServerConfig` 中的全局 `Cookie` 属性（`cookiePath`、`cookieDomain`、`cookieSameSite`、`cookieSecure`、`cookieHttpOnly`），安全加固配置可参考 [Cookie](../Cookie.md)。
:::

## `Session` 的初始化

以常见的 `HTTP` 请求为例，`ghttp.Request` 中的 `Session` 对象采用了**懒初始化（`Lazy Initialization`）**设计：每个 `Request` 默认持有一个未启动的 `Session` 属性对象，只有当业务逻辑实际调用了 `Session` 的读写方法时，才会触发底层 `Storage.GetSession` 加载或生成新的 `SessionId`。这样的设计既保障了未使用 `Session` 的接口性能，又保证了使用上的简洁便利。

## `Session ID` 重新生成（防范会话固定攻击）

在用户登录认证成功或发生权限变更等安全敏感场景下，强烈建议立即调用 `r.Session.RegenerateId(true)` 或 `r.Session.MustRegenerateId(true)` 重新生成新的 `SessionId` 并销毁旧会话数据，从而有效防范**会话固定攻击（`Session Fixation Attacks`）**。

详细原理、Cookie 模式与纯 Header 模式差异以及完整登录示例请参考：[Session-RegenerateId](Session-RegenerateId.md)。

## `Session` 的销毁/注销

当用户的 `Session` 不再需要时（例如用户退出登录），可以调用 `r.Session.RemoveAll()` 将该 `Session` 从底层存储和当前请求内存中彻底硬删除。

## 相关文档

import DocCardList from '@theme/DocCardList';

<DocCardList />
