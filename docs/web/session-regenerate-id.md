---
title: "Session-RegenerateId"
url: "https://goframe.org/docs/web/session-regenerate-id"
markdown_url: "https://goframe.org/docs/web/session-regenerate-id.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / Session"
published: "2025-03-17"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中通过RegenerateId和MustRegenerateId重新生成Session ID防止会话固定攻击的原理与用法。清晰区分默认Cookie模式（通过Set-Cookie响应头自动下发）与纯Header无Cookie模式（需手动下发newId），并提供完整的登录、鉴权、注销示例代码与安全建议。"
keywords: ["GoFrame", "GoFrame框架", "Session管理", "gsession", "RegenerateId", "MustRegenerateId", "会话固定攻击", "会话安全", "Session Fixation", "Set-Cookie", "SessionCookieOutput", "gfsessionid", "用户认证", "Cookie", "安全最佳实践"]
---

# Session-RegenerateId

## 会话固定攻击简介

会话固定攻击（`Session Fixation Attacks`）是一种常见的 `Web` 应用安全漏洞，攻击者通过预先指定用户的会话标识符（`Session ID`）来劫持用户会话。这种攻击的基本流程如下：

1. 攻击者获取一个有效的 `Session ID`（通过访问目标网站或其他方式）；
2. 攻击者诱使受害者携带这个 `Session ID` 访问目标网站（例如通过特制的 `URL`、`XSS` 攻击等）；
3. 受害者使用这个预设的 `Session ID` 登录网站；
4. 登录成功后，该 `Session ID` 与受害者的账户身份关联；
5. 攻击者使用同一个 `Session ID` 访问网站，从而冒充受害者获得其身份与权限。

这种攻击的危害在于，攻击者无需破解用户密码即可窃取登录态，进而访问敏感数据或执行未授权操作。

## 防范会话固定攻击

防范会话固定攻击的最佳实践是在用户成功认证（登录）或发生权限变更后立即重新生成 `Session ID`。这样即使攻击者此前诱使受害者使用了特定 `Session ID`，登录成功后该 `ID` 也会被替换为全新的随机标识，从而使攻击失效。

## `RegenerateId` 与 `MustRegenerateId`

`GoFrame` 框架在 `gsession.Session` 中提供了 `RegenerateId` 和 `MustRegenerateId` 方法来实现 `Session ID` 的安全轮换。

### 实现原理

`RegenerateId` 方法的执行流程如下：

1. 调用当前会话的 `IdFunc` 或存储层的 `New`（回退至 `gsession.NewSessionId()`）生成新的 `Session ID`；
2. 将当前内存中的会话数据通过存储层 `SetSession` 复制到新的 `Session ID` 下；
3. 根据 `deleteOld` 参数决定是否立即调用 `RemoveAll` 删除旧 `Session ID` 对应的存储数据；
4. 将当前会话对象的 `id` 更新为新 `Session ID`，并标记会话为 `dirty`。

这样就实现了会话数据的无缝迁移，同时阻断旧 `Session ID` 被继续利用。

### `RegenerateId` 方法

- 说明：`RegenerateId` 用于为当前会话重新生成一个新的 `Session ID`，同时保留会话中的所有数据，非常适合在用户登录成功后调用。
- 方法签名：

```go
RegenerateId(deleteOld bool) (newId string, err error)
```

- 参数说明：
  - `deleteOld`：指定是否立即删除旧的会话数据：
    - `true`：立即删除旧 `Session ID` 对应的存储数据（推荐）；
    - `false`：保留旧的会话数据，等待其按 `TTL` 自动过期。
- 返回值：
  - `newId`：新生成的 `Session ID`；
  - `err`：操作过程中可能出现的错误。

### `MustRegenerateId` 方法

- 说明：`MustRegenerateId` 与 `RegenerateId` 功能完全相同，但如果操作过程中发生错误会直接 `panic`，适用于 `Session ID` 必须轮换成功的场景。
- 方法签名：

```go
MustRegenerateId(deleteOld bool) string
```

- 参数说明：
  - `deleteOld`：与 `RegenerateId` 含义相同。
- 返回值：
  - 新生成的 `Session ID`。

### `Cookie` 模式与纯 `Header` 模式传递机制说明

:::warning
请特别区分 `Cookie` 模式与纯 `Header` 模式下新 `Session ID` 的下发机制：

- **`Cookie` 模式（默认，`SessionCookieOutput = true`）**：当 `RegenerateId` 更新了当前请求的 `Session ID` 并标记 `dirty` 后，`ghttp.Server` 在输出响应时会自动通过 `HTTP` 响应头 **`Set-Cookie`**（即标准 `HTTP Cookie` 机制，键名默认为 `gfsessionid`）将最新的 `Session ID` 写入客户端 `Cookie`。浏览器或启用了 `Cookie` 的客户端会在后续请求中自动携带新的 `Cookie`。
- **纯 `Header` 无 `Cookie` 模式（或关闭了 `SessionCookieOutput`）**：`ghttp.Server` **不会**自动将新的 `Session ID` 写入自定义响应 `Header`（例如 `gfsessionid`）！如果前端/客户端不依赖 `Cookie`，而是通过自定义请求头提交 `Session ID`（`r.GetSessionId()` 在 `Cookie` 为空时会自动回退读取名为 `SessionIdName` 的请求头），服务端**必须接收并使用 `RegenerateId` 返回的 `newId`**，主动将其放入响应体（如 `JSON` 字段）或自定义响应头（如 `r.Response.Header().Set(r.Server.GetSessionIdName(), newId)`）中下发给客户端，客户端在后续请求中再通过该请求头提交新的 `Session ID`。
:::

### 使用示例

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	s := g.Server()

	// 模拟登录接口
	s.BindHandler("/login", func(r *ghttp.Request) {
		username := r.Get("username").String()
		// password := r.Get("password").String()

		// 假设这里进行了用户名密码验证
		// password ...

		// 验证通过后，存储用户信息到 Session
		r.Session.MustSet("user", g.Map{
			"username":   username,
			"login_time": gtime.Now(),
		})

		// 重要：登录成功后重新生成 Session ID，防止会话固定攻击
		// 参数为 true 表示立即删除旧的会话数据
		// 默认 Cookie 模式下（SessionCookieOutput=true），Server 会自动通过 Set-Cookie 响应头下发最新的 Session ID；
		// 若客户端采用纯 Header 无 Cookie 模式，则必须使用返回的 newId 在响应体或自定义响应头中主动下发给客户端
		newId, err := r.Session.RegenerateId(true)
		if err != nil {
			r.Response.WriteJson(g.Map{
				"code":    500,
				"message": "Session ID 重新生成失败",
			})
			return
		}

		// 若客户端采用纯 Header 模式，可将 newId 返回给前端保存并在后续请求中提交
		r.Response.WriteJson(g.Map{
			"code":       0,
			"message":    "登录成功",
			"session_id": newId,
		})
	})

	// 获取用户信息接口
	// 浏览器/Cookie 模式下会自动携带更新后的 Cookie；纯 Header 模式下需在请求头（默认 gfsessionid）中提交新的 session_id
	s.BindHandler("/user/info", func(r *ghttp.Request) {
		user := r.Session.MustGet("user")
		if user.IsNil() {
			r.Response.WriteJson(g.Map{
				"code":    403,
				"message": "未登录或会话已过期",
			})
			return
		}
		r.Response.WriteJson(g.Map{
			"code":    0,
			"message": "获取成功",
			"data":    user,
		})
	})

	// 注销登录接口
	s.BindHandler("/logout", func(r *ghttp.Request) {
		// 清除所有会话数据
		_ = r.Session.RemoveAll()
		r.Response.WriteJson(g.Map{
			"code":    0,
			"message": "注销成功",
		})
	})

	s.SetPort(8000)
	s.Run()
}
```

### 安全建议

1. **登录后重新生成 `Session ID`**：在用户成功登录后，始终调用 `RegenerateId` 方法重新生成 `Session ID`，这是防范会话固定攻击的基本要求。
2. **敏感操作后重新生成 `Session ID`**：在用户执行密码修改、角色或权限变更等敏感操作后，也建议重新生成 `Session ID`。
3. **立即删除旧会话数据**：调用 `RegenerateId` 时，通常建议将 `deleteOld` 参数设为 `true`，立即清理旧会话数据，防止旧 `Session ID` 继续有效。
4. **全程使用 `HTTPS`**：始终通过 `HTTPS` 协议传输 `Session ID`，防止会话凭据在网络链路中被窃听或劫持。
5. **配置安全的 `Cookie` 属性**：通过 `ServerConfig` 为 `Session ID` 对应的 `Cookie` 配置 `cookieHttpOnly: true`、`cookieSecure: true` 和 `cookieSameSite: "lax"`（或 `"strict"`），防范 `XSS` 与 `CSRF` 攻击，详见 [Cookie](https://goframe.org/docs/web/cookie)。
