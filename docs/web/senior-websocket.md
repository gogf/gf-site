---
title: "WebSocket服务"
url: "https://goframe.org/docs/web/senior-websocket"
markdown_url: "https://goframe.org/docs/web/senior-websocket.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中配合github.com/gorilla/websocket开发WebSocket服务的完整实践指南，涵盖已废弃内置接口（r.WebSocket与gclient.NewWebSocket）的迁移提示、前端HTML5客户端页面实现、HTTP与HTTPS（WSS）服务端协议升级及消息收发示例、生产环境CheckOrigin来源白名单校验与握手前身份鉴权方案，以及Go客户端双向通信与发送关闭帧优雅断开连接的完整示例。"
keywords: ["WebSocket", "GoFrame", "GoFrame框架", "WebSocket服务", "ghttp", "gorilla/websocket", "Upgrader", "Upgrade", "CheckOrigin", "WSS", "HTTPS", "WebSocket客户端", "实时通信", "WebSocket安全", "协议升级", "全双工通信"]
---

# WebSocket服务

在 `GoFrame` 的 `HTTP Server` 中集成 `WebSocket` 开发非常简便。下面通过实现一个简单的 `Echo` 服务器，演示如何配合 `github.com/gorilla/websocket` 构建完整的 `WebSocket` 服务端与客户端（前端使用 `HTML5` 实现）。

完整示例代码：[Websocket Example](https://goframe.org/examples/httpserver/websocket)

:::warning
**API 废弃说明**：`GoFrame` 早期内置的 `r.WebSocket()`、`ghttp.WebSocket`（含 `ghttp.WsMsg*` 常量）以及 `gclient.NewWebSocket()` / `gclient.WebSocketClient` 在源码中均已标记为 **`Deprecated`**（将在未来版本移除）。官方推荐在业务代码中直接使用成熟的第三方 `WebSocket` 库（如 `github.com/gorilla/websocket`），以获得更完整的 `CheckOrigin`、缓冲区、子协议、心跳和错误处理控制能力。
:::

## HTML5 客户端

先准备前端 `HTML5` 客户端页面（放置于服务端静态目录 `static/index.html` 中）：

```html
<!DOCTYPE html>
<html lang="zh">
    <head>
        <title>goframe websocket echo server</title>
        <meta http-equiv="Content-Type" content="text/html;charset=utf-8"/>
        <link rel="stylesheet" href="//cdn.bootcss.com/bootstrap/3.3.5/css/bootstrap.min.css">
        <script src="//cdn.bootcss.com/jquery/1.11.3/jquery.min.js"></script>
    </head>
    <body>
        <div class="container">
            <div class="list-group" id="divShow"></div>
            <div>
                <div><input class="form-control" id="txtContent" autofocus placeholder="Content to send.."></div>
                <div><button class="btn btn-primary" id="btnSend" style="margin-top:15px">Send</button></div>
            </div>
        </div>
    </body>
</html>

<script type="application/javascript">
    function showInfo(content) {
        $("<div class=\"list-group-item list-group-item-info\">" + content + "</div>").appendTo("#divShow")
    }
    function showWarning(content) {
        $("<div class=\"list-group-item list-group-item-warning\">" + content + "</div>").appendTo("#divShow")
    }
    function showSuccess(content) {
        $("<div class=\"list-group-item list-group-item-success\">" + content + "</div>").appendTo("#divShow")
    }
    function showError(content) {
        $("<div class=\"list-group-item list-group-item-danger\">" + content + "</div>").appendTo("#divShow")
    }

    $(function () {
        const url = "ws://127.0.0.1:8000/ws";
        let ws  = new WebSocket(url);
        try {
            // WebSocket 连接成功
            ws.onopen = function () {
                showInfo("WebSocket Server [" + url + "] Connection Succeeded!");
            };
            // WebSocket 连接关闭
            ws.onclose = function () {
                if (ws) {
                    ws.close();
                    ws = null;
                }
                showError("WebSocket Server [" + url + "] Connection Closed!");
            };
            // WebSocket 连接出错
            ws.onerror = function () {
                if (ws) {
                    ws.close();
                    ws = null;
                }
                showError("WebSocket Server [" + url + "] Connection Error!");
            };
            // 接收到 WebSocket 服务端返回的消息
            ws.onmessage = function (result) {
                showWarning(" > " + result.data);
            };
        } catch (e) {
            alert(e.message);
        }

        // 点击按钮发送消息
        $("#btnSend").on("click", function () {
            if (ws == null) {
                showError("WebSocket Server [" + url + "] Connection Failed, Please Refresh Page!");
                return;
            }
            const content = $.trim($("#txtContent").val()).replace(/[\n]/g, "");
            if (content.length <= 0) {
                alert("Please input any content to send!");
                return;
            }
            $("#txtContent").val("");
            showSuccess(content);
            ws.send(content);
        });

        // 回车键触发发送
        $("#txtContent").on("keydown", function (event) {
            if (event.keyCode === 13) {
                $("#btnSend").trigger("click");
            }
        });
    });
</script>
```

注意这里的服务端连接地址为：`ws://127.0.0.1:8000/ws`。

该客户端实现了以下功能：

- 维护与 `WebSocket` 服务端的连接状态并在页面中实时展示；
- 读取输入框内容并发送到 `WebSocket` 服务端；
- 接收 `WebSocket` 服务端回传的消息并回显在页面上。

## WebSocket 服务端

服务端通过 `gorilla/websocket` 的 `websocket.Upgrader` 将 `ghttp.Request` 升级为 `WebSocket` 连接：

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gorilla/websocket"
)

func main() {
	var (
		s          = g.Server()
		logger     = g.Log()
		wsUpGrader = websocket.Upgrader{
			// CheckOrigin 在本地开发时允许任意来源连接；
			// 生产环境请务必按业务白名单实现严格的来源校验。
			CheckOrigin: func(r *http.Request) bool {
				return true
			},
			// 协议升级失败时的自定义错误处理回调
			Error: func(w http.ResponseWriter, r *http.Request, status int, reason error) {
				// 按需实现升级失败响应逻辑
			},
		}
	)

	// 注册 WebSocket 路由处理器
	s.BindHandler("/ws", func(r *ghttp.Request) {
		// 将当前 HTTP 连接升级为 WebSocket 连接
		ws, err := wsUpGrader.Upgrade(r.Response.Writer, r.Request, nil)
		if err != nil {
			r.Response.Write(err.Error())
			return
		}
		defer ws.Close()

		var ctx = r.Context()

		// 循环读取并回显客户端消息
		for {
			msgType, msg, err := ws.ReadMessage()
			if err != nil {
				break // 连接已关闭或读取发生错误
			}
			logger.Infof(ctx, "received message: %s", msg)
			if err = ws.WriteMessage(msgType, msg); err != nil {
				break // 写入消息失败
			}
		}
		logger.Info(ctx, "websocket connection closed")
	})

	// 配置静态文件根目录（存放前端 index.html）
	s.SetServerRoot("static")
	// 设置监听端口
	s.SetPort(8000)
	// 启动服务
	s.Run()
}
```

重点说明：

1. **使用 `websocket.Upgrader.Upgrade` 进行协议升级**

   `WebSocket` 路由的注册方式与普通 `HTTP` 处理器完全一致。在回调函数内部，直接调用 `wsUpGrader.Upgrade(r.Response.Writer, r.Request, nil)` 即可将当前请求升级为 `*websocket.Conn` 连接对象，并在函数结束时通过 `defer ws.Close()` 释放连接资源。如果客户端发起的并非合法的 `WebSocket` 握手请求，`Upgrade` 会返回错误，请务必检查 `err`。

   :::note
   早期 `r.WebSocket()` 内部同样是调用 `gorilla/websocket` 的包级默认 `Upgrader`（且硬编码 `CheckOrigin` 返回 `true`），现已标记为废弃。推荐直接使用 `websocket.Upgrader` 实例，便于自主控制跨域策略、读写缓冲区大小与错误回调。
   :::

2. **`ReadMessage` 与 `WriteMessage`**

   `ws.ReadMessage()` 与 `ws.WriteMessage(msgType, msg)` 用于读取和写入 `WebSocket` 帧数据。其中 `msgType` 表示消息类型，常见类型包括 `websocket.TextMessage`（UTF-8 文本消息）和 `websocket.BinaryMessage`（二进制消息）。在本示例中，服务端原样回显客户端发送的数据，因此写入时直接复用读取到的 `msgType`。

## HTTPS 的 WebSocket（`WSS`）

如需启用加密的 `WebSocket` 服务（`wss://`），只需为 `ghttp.Server` 启用 `HTTPS`（详见 [HTTPS & TLS](https://goframe.org/docs/web/senior-https)），并将前端页面中的连接地址修改为：`wss://127.0.0.1:8000/ws`。

服务端示例代码：

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gorilla/websocket"
)

func main() {
	var (
		s          = g.Server()
		logger     = g.Log()
		wsUpGrader = websocket.Upgrader{
			CheckOrigin: func(r *http.Request) bool {
				// 生产环境请替换为严格的来源白名单校验
				return true
			},
			Error: func(w http.ResponseWriter, r *http.Request, status int, reason error) {
				// 升级失败错误回调
			},
		}
	)

	s.BindHandler("/ws", func(r *ghttp.Request) {
		ws, err := wsUpGrader.Upgrade(r.Response.Writer, r.Request, nil)
		if err != nil {
			r.Response.Write(err.Error())
			return
		}
		defer ws.Close()

		var ctx = r.Context()
		for {
			msgType, msg, err := ws.ReadMessage()
			if err != nil {
				break
			}
			logger.Infof(ctx, "received message: %s", msg)
			if err = ws.WriteMessage(msgType, msg); err != nil {
				break
			}
		}
		logger.Info(ctx, "websocket connection closed")
	})

	s.EnableHTTPS("certs/server.crt", "certs/server.key")
	s.SetServerRoot("static")
	s.SetPort(8000)
	s.Run()
}
```

:::tip
当调用 `s.EnableHTTPS(...)` 且未单独调用 `s.SetHTTPSPort` / `s.SetHTTPSAddr` 时，`Server` 会自动将 `s.SetPort(8000)` 设置的地址作为 `HTTPS` 监听地址；如果需要同时提供 `HTTP` 与 `HTTPS` 端口，请使用 `s.SetHTTPSPort(...)` 单独指定 `HTTPS` 端口。
:::

## 示例结果展示

首先启动服务端程序 `main.go`，随后在浏览器中访问 [http://127.0.0.1:8000/](http://127.0.0.1:8000/)，输入任意文本并提交，最后关闭服务端程序。可以看到页面会实时回显发送的消息并展示 `WebSocket` 连接状态变化，当服务端关闭时，客户端也会即时显示断开提示。

![](https://goframe.org/markdown/670be5bdaae78e5cd183fade39dc20e7.png)

## WebSocket 安全校验

在上述演示代码中，为了便于本地调试，`wsUpGrader.CheckOrigin` 直接返回了 `true`（允许任意跨站来源建立连接）。在生产环境中，务必在服务端落实以下安全校验措施：

1. **来源校验（`CheckOrigin`）**

   在 `websocket.Upgrader` 中配置严格的 `CheckOrigin` 回调函数，校验 `r.Header.Get("Origin")` 是否在受信白名单域名内（或将 `CheckOrigin` 留空，使用 `gorilla/websocket` 默认的同源检查逻辑），防止跨站 `WebSocket` 劫持（CSWSH）。

2. **握手前请求鉴权**

   在调用 `wsUpGrader.Upgrade(r.Response.Writer, r.Request, nil)` **之前**（或在路由前置中间件中），校验请求携带的 `Token`、`Cookie`、`Session` 或 [BasicAuth基础认证](https://goframe.org/docs/web/senior-basic-auth) 凭证；若未通过鉴权，直接返回 `401` / `403` 状态码并结束处理（如 `r.Exit()`），不要执行协议升级。

3. **通信消息校验与资源限制**

   对业务自定义消息结构执行参数合法性校验与操作权限控制；同时建议通过 `ws.SetReadLimit(...)` 限制单条消息最大字节数，并配合心跳（`Ping` / `Pong`）与读写超时（`SetReadDeadline` / `SetWriteDeadline`）防范异常连接耗尽资源。

## WebSocket Client 客户端

在 Go 客户端中，同样建议直接使用 `gorilla/websocket` 的 `websocket.DefaultDialer`（或自定义 `*websocket.Dialer` 配置代理、握手超时及 `TLSClientConfig`），不要再使用已废弃的 `gclient.NewWebSocket()`：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gorilla/websocket"
)

func main() {
	var (
		ctx    = context.Background()
		logger = g.Log()
	)

	// 使用默认 Dialer 连接 WebSocket 服务端
	ws, _, err := websocket.DefaultDialer.Dial("ws://127.0.0.1:8000/ws", nil)
	if err != nil {
		logger.Fatalf(ctx, "dial failed: %+v", err)
	}
	defer ws.Close()

	// 发送一条文本消息到服务端
	err = ws.WriteMessage(websocket.TextMessage, []byte("hello"))
	if err != nil {
		logger.Fatalf(ctx, "ws.WriteMessage failed: %+v", err)
	}

	// 读取服务端返回的回显消息
	_, msg, err := ws.ReadMessage()
	if err != nil {
		logger.Fatalf(ctx, "ws.ReadMessage failed: %+v", err)
		return
	}

	logger.Infof(ctx, `received message: %s`, msg)

	// 发送关闭控制帧以优雅关闭连接
	err = ws.WriteMessage(websocket.CloseMessage, websocket.FormatCloseMessage(websocket.CloseNormalClosure, "going to close"))
	if err != nil {
		logger.Fatalf(ctx, "ws.WriteMessage failed: %+v", err)
	}
}
```
