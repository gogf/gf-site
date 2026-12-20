---
title: "会话管理-gsession"
url: "https://goframe.org/docs/components/os-gsession"
markdown_url: "https://goframe.org/docs/components/os-gsession.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关"
published: "2026-12-18"
updated: "2026-12-18"
description: "GoFrame框架中os/gsession独立会话管理组件的完整介绍与使用指南，涵盖Manager、Session、Storage核心对象与接口、内置四种持久化存储适配器，并提供脱离ghttp.Request直接在TCP、gRPC等非HTTP场景下管理会话及手动调用Close刷盘的完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "gsession", "会话管理", "Session", "SessionManager", "Storage", "StorageFile", "StorageMemory", "StorageRedis", "StorageRedisHashTable", "NewSessionId", "ErrorDisabled", "并发安全", "非HTTP场景", "TCP会话", "gRPC会话"]
---

# 会话管理-gsession

## 基本介绍

`gsession` 组件位于 `github.com/gogf/gf/v2/os/gsession`，负责提供高并发、并发安全、可扩展的会话（`Session`）管理能力。`gsession` 已被无缝集成到 `ghttp.Server` 中用于 `HTTP` 会话管理；同时其设计完全解耦独立，不依赖 `net/http` 或 `ghttp.Request`，可以直接用于 `TCP`、`gRPC`、`WebSocket`、消息队列消费或自定义协议服务等非 `HTTP` 场景。

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gsession](https://pkg.go.dev/github.com/gogf/gf/v2/os/gsession)

:::tip
如果是在 `HTTP` 服务中通过 `r.Session` 使用会话，请直接参考更详细的 [Session](https://goframe.org/docs/web/session) 章节。
:::

## 核心对象与接口

`gsession` 组件由以下核心对象、接口与辅助能力构成：

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| `gsession.Manager` | 结构体 | 会话管理器，统一维护过期时间（`TTL`）与底层存储适配器（`Storage`）。通过 `gsession.New(ttl, storage...)` 创建，默认使用 `StorageFile` 文件存储。 |
| `gsession.Session` | 结构体 | 单次请求/会话上下文对应的并发安全数据操作对象，采用懒初始化（`Lazy Initialization`）机制，通过 `manager.New(ctx, sessionId...)` 获取。 |
| `gsession.Storage` | 接口 | 会话持久化存储抽象接口，定义会话创建、键值读写、批量读写、整会话加载/刷盘及 `TTL` 续期等方法。 |
| `gsession.StorageBase` | 结构体 | `Storage` 接口的默认基类实现，所有方法默认返回 `gsession.ErrorDisabled`，便于自定义存储适配器按需覆盖部分方法。 |
| `gsession.NewSessionId()` | 函数 | 生成 `32` 字节全局唯一随机 `SessionId` 字符串（底层基于 `guid.S()`）。 |
| `gsession.ErrorDisabled` | 错误变量 | 标记当前 `Storage` 实现未启用该细粒度接口方法（错误码 `gcode.CodeNotSupported`），`Session` 捕获后会自动回退到内存 `Map` 并在 `Close()` 时统一同步至存储。 |

### `Manager` 常用方法

- `gsession.New(ttl time.Duration, storage ...Storage) *Manager`：创建会话管理器；未传入 `storage` 时默认使用 `NewStorageFile(DefaultStorageFilePath, ttl)`。
- `manager.New(ctx context.Context, sessionId ...string) *Session`：创建或按已有 `sessionId` 恢复一个 `Session` 实例。
- `manager.SetStorage(storage Storage)` / `manager.GetStorage() Storage`：设置或获取底层存储适配器。
- `manager.SetTTL(ttl time.Duration)` / `manager.GetTTL() time.Duration`：设置或获取会话默认过期时间。

### 内置 `Storage` 实现

| 存储实现 | 构造方法 | 简要说明 |
| --- | --- | --- |
| `StorageFile` | `gsession.NewStorageFile(path, ttl)` | 默认实现，基于本地文件存储，支持可选 `AES` 加密与定时批量续期/清理。 |
| `StorageMemory` | `gsession.NewStorageMemory()` | 纯内存存储（基于 `gcache`），性能最高，适合单节点无持久化要求的场景。 |
| `StorageRedis` | `gsession.NewStorageRedis(redis, prefix...)` | 基于 `Redis` 的 `Key-Value` 存储，支持多节点分布式部署与定时批量续期。 |
| `StorageRedisHashTable` | `gsession.NewStorageRedisHashTable(redis, prefix...)` | 基于 `Redis` 的 `HashTable` 存储，按键直接读写，适合大 `Session` 分布式场景。 |

### `Session` 常用方法

- **生命周期与标识**：`Id()`、`SetId(id)`、`SetIdFunc(f)`、`RegenerateId(deleteOld)`、`IsDirty()`、`Close()`。
- **数据读写**：`Set(key, value)`、`SetMap(data)`、`Get(key, def...)`、`Data()`、`Size()`、`Contains(key)`、`Remove(keys...)`、`RemoveAll()`。
- **便捷 `Must*` 方法**：`MustId()`、`MustGet(...)`、`MustSet(...)`、`MustSetMap(...)`、`MustContains(...)`、`MustData()`、`MustSize()`、`MustRemove(...)`、`MustRegenerateId(...)`（出错时触发 `panic`）。

## 独立使用示例（非 HTTP 场景）

在 `ghttp.Server` 中，框架会自动在每次 `HTTP` 请求结束时调用 `session.Close()`。当脱离 `ghttp.Request` 独立使用 `gsession`（例如在 `TCP` 长连接、`gRPC` 拦截器或自定义 `RPC` 协议处理函数中）时，每次处理流程都需要通过 `manager.New(ctx, sessionId)` 创建会话对象，并**务必使用 `defer session.Close()`**，以确保修改过的会话数据被写入 `Storage`（`SetSession`）或刷新未修改会话的过期时间（`UpdateTTL`）。

以下完整示例演示了脱离 `HTTP` 服务直接使用 `gsession` 创建会话、恢复会话、重置 `SessionId` 及销毁会话的标准流程：

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gsession"
)

func main() {
	ctx := gctx.New()

	// 1. 创建全局复用的 Session Manager（可替换为 NewStorageFile / NewStorageRedis / NewStorageRedisHashTable）
	manager := gsession.New(30*time.Minute, gsession.NewStorageMemory())

	// 2. 模拟第一次请求（如 TCP/gRPC 登录认证）：创建新会话并写入数据
	sessionId, err := handleLogin(ctx, manager, 10001, "alice")
	if err != nil {
		panic(err)
	}
	fmt.Println("Created SessionId:", sessionId)

	// 3. 模拟后续请求：携带客户端传入的 sessionId 恢复会话并读取数据
	if err = handleBizRequest(ctx, manager, sessionId); err != nil {
		panic(err)
	}

	// 4. 模拟权限变更或防会话固定攻击：重新生成 SessionId 并删除旧会话数据
	newSessionId, err := handleRegenerate(ctx, manager, sessionId)
	if err != nil {
		panic(err)
	}
	fmt.Println("Regenerated SessionId:", newSessionId)

	// 5. 模拟注销登录：彻底清空并销毁会话
	if err = handleLogout(ctx, manager, newSessionId); err != nil {
		panic(err)
	}
}

func handleLogin(ctx context.Context, manager *gsession.Manager, userId int, username string) (string, error) {
	session := manager.New(ctx)
	// 脱离 ghttp.Server 使用时，必须手动调用 Close() 将脏数据同步至 Storage 并更新 TTL
	defer func() {
		if err := session.Close(); err != nil {
			fmt.Println("session close error:", err)
		}
	}()

	// 如需自定义 SessionId 生成逻辑，必须在会话首次读写（懒初始化）之前调用 SetId 或 SetIdFunc
	if err := session.SetIdFunc(func(ttl time.Duration) string {
		return "custom_" + gsession.NewSessionId()
	}); err != nil {
		return "", err
	}

	if err := session.SetMap(map[string]any{
		"user_id":  userId,
		"username": username,
		"login_at": time.Now().Unix(),
	}); err != nil {
		return "", err
	}
	return session.Id()
}

func handleBizRequest(ctx context.Context, manager *gsession.Manager, sessionId string) error {
	session := manager.New(ctx, sessionId)
	defer func() {
		if err := session.Close(); err != nil {
			fmt.Println("session close error:", err)
		}
	}()

	userId, err := session.Get("user_id")
	if err != nil {
		return err
	}
	username, err := session.Get("username")
	if err != nil {
		return err
	}
	fmt.Printf("Restored Session -> user_id=%d, username=%s\n", userId.Int(), username.String())
	return nil
}

func handleRegenerate(ctx context.Context, manager *gsession.Manager, sessionId string) (string, error) {
	session := manager.New(ctx, sessionId)
	defer func() {
		if err := session.Close(); err != nil {
			fmt.Println("session close error:", err)
		}
	}()

	// 参数 true 表示立即删除旧 SessionId 对应的存储数据
	return session.RegenerateId(true)
}

func handleLogout(ctx context.Context, manager *gsession.Manager, sessionId string) error {
	session := manager.New(ctx, sessionId)
	defer func() {
		if err := session.Close(); err != nil {
			fmt.Println("session close error:", err)
		}
	}()

	return session.RemoveAll()
}
```

## 注意事项

- **每次请求独立创建 `Session` 并调用 `Close()`**：`gsession.Manager` 应在服务生命周期内复用，而 `*gsession.Session` 绑定于单次请求上下文（`ctx`）。每次请求处理结束前都应调用 `defer session.Close()`，否则对于依赖整会话刷盘的存储（如 `StorageMemory`、`StorageFile`、`StorageRedis`），修改后的数据不会持久化且过期时间不会续期。
- **`SetId` / `SetIdFunc` 调用时机**：`Session` 在首次调用 `Id()`、`Get()`、`Set()` 等方法时触发懒初始化，初始化完成后再调用 `SetId` 或 `SetIdFunc` 会返回 `gcode.CodeInvalidOperation` 错误。
- **自定义存储与 `ErrorDisabled`**：开发自定义 `Storage` 时推荐匿名嵌入 `gsession.StorageBase`，只需实现 `GetSession`、`SetSession`、`UpdateTTL`、`RemoveAll`（或按需实现细粒度键值方法），未实现的方法会返回 `gsession.ErrorDisabled`，`Session` 会自动完成内存读写与 `Close()` 同步。

## 相关文档

- [Session](https://goframe.org/docs/web/session)
- [Session-File](https://goframe.org/docs/web/session-file)
- [Session-Memory](https://goframe.org/docs/web/session-memory)
- [Session-Redis-KeyValue](https://goframe.org/docs/web/session-redis-key-value)
- [Session-Redis-HashTable](https://goframe.org/docs/web/session-redis-hash-table)
- [Session-RegenerateId](https://goframe.org/docs/web/session-regenerate-id)
- [Session-Storage接口开发](https://goframe.org/docs/web/session-storage)
