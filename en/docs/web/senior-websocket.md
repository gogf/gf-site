---
title: "WebSocket"
url: "https://goframe.org/en/docs/web/senior-websocket"
markdown_url: "https://goframe.org/en/docs/web/senior-websocket.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to developing WebSocket services with GoFrame HTTP Server and github.com/gorilla/websocket, including deprecation notices for r.WebSocket and gclient.NewWebSocket, an HTML5 client, HTTP and HTTPS (WSS) server upgrade examples, CheckOrigin and authentication security best practices, and a Go WebSocket client."
keywords: ["WebSocket", "GoFrame", "GoFrame Framework", "WebSocket Service", "ghttp", "gorilla/websocket", "Upgrader", "Upgrade", "CheckOrigin", "WSS", "HTTPS", "WebSocket Client", "Real-Time Communication", "WebSocket Security", "Protocol Upgrade", "Full-Duplex"]
---

# WebSocket

Integrating `WebSocket` into `GoFrame`'s `HTTP Server` is straightforward. Below, we build a simple `Echo` server using `github.com/gorilla/websocket` to demonstrate both server-side and client-side `WebSocket` communication (with an `HTML5` browser client).

Complete Example: [Websocket Example](https://goframe.org/en/examples/httpserver/websocket)

:::warning
**Deprecation Notice**: The legacy `r.WebSocket()`, `ghttp.WebSocket` (including `ghttp.WsMsg*` constants), and `gclient.NewWebSocket()` / `gclient.WebSocketClient` APIs are all marked **`Deprecated`** in `GoFrame` and will be removed in a future release. Please use a mature third-party `WebSocket` library directly (such as `github.com/gorilla/websocket`) for full control over `CheckOrigin`, buffer sizes, subprotocols, heartbeats, and error handling.
:::

## HTML5 Client

First, prepare the `HTML5` client page (saved as `static/index.html` under the server's static root):

```html
<!DOCTYPE html>
<html lang="en">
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
            // WebSocket connection succeeded
            ws.onopen = function () {
                showInfo("WebSocket Server [" + url + "] Connection Succeeded!");
            };
            // WebSocket connection closed
            ws.onclose = function () {
                if (ws) {
                    ws.close();
                    ws = null;
                }
                showError("WebSocket Server [" + url + "] Connection Closed!");
            };
            // WebSocket connection error
            ws.onerror = function () {
                if (ws) {
                    ws.close();
                    ws = null;
                }
                showError("WebSocket Server [" + url + "] Connection Error!");
            };
            // Received message from WebSocket server
            ws.onmessage = function (result) {
                showWarning(" > " + result.data);
            };
        } catch (e) {
            alert(e.message);
        }

        // Click button to send message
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

        // Press Enter to send message
        $("#txtContent").on("keydown", function (event) {
            if (event.keyCode === 13) {
                $("#btnSend").trigger("click");
            }
        });
    });
</script>
```

Note that the server connection URL here is `ws://127.0.0.1:8000/ws`.

The client implements three simple behaviors:

- Tracking the `WebSocket` connection lifecycle and displaying status updates;
- Sending user input to the `WebSocket` server;
- Displaying echoed responses returned by the `WebSocket` server.

## WebSocket Server

On the server side, use `gorilla/websocket`'s `websocket.Upgrader` to upgrade a `ghttp.Request` into a `WebSocket` connection:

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
			// CheckOrigin allows any origin during local development.
			// In production, implement strict allowlist-based origin checking.
			CheckOrigin: func(r *http.Request) bool {
				return true
			},
			// Custom error handler for upgrade failures
			Error: func(w http.ResponseWriter, r *http.Request, status int, reason error) {
				// Implement custom upgrade failure response logic here
			},
		}
	)

	// Bind WebSocket handler to /ws endpoint
	s.BindHandler("/ws", func(r *ghttp.Request) {
		// Upgrade HTTP connection to WebSocket
		ws, err := wsUpGrader.Upgrade(r.Response.Writer, r.Request, nil)
		if err != nil {
			r.Response.Write(err.Error())
			return
		}
		defer ws.Close()

		var ctx = r.Context()

		// Message handling loop
		for {
			msgType, msg, err := ws.ReadMessage()
			if err != nil {
				break // Connection closed or read error occurred
			}
			logger.Infof(ctx, "received message: %s", msg)
			if err = ws.WriteMessage(msgType, msg); err != nil {
				break // Error writing message
			}
		}
		logger.Info(ctx, "websocket connection closed")
	})

	// Configure static file serving (for static/index.html)
	s.SetServerRoot("static")
	// Set server port
	s.SetPort(8000)
	// Start the server
	s.Run()
}
```

Key highlights:

1. **Upgrading Connections with `websocket.Upgrader.Upgrade`**

   Registering a `WebSocket` endpoint uses the exact same routing API as regular `HTTP` handlers. Inside the handler, call `wsUpGrader.Upgrade(r.Response.Writer, r.Request, nil)` to upgrade the HTTP connection into a `*websocket.Conn`, and always close it with `defer ws.Close()`. If the incoming request is not a valid `WebSocket` handshake, `Upgrade` returns an error—always check `err`.

   :::note
   The legacy `r.WebSocket()` helper internally called a package-level `gorilla/websocket` upgrader with `CheckOrigin` hardcoded to return `true`, and is now deprecated. Constructing your own `websocket.Upgrader` gives you full control over origin checks, buffer sizes, and upgrade error callbacks.
   :::

2. **`ReadMessage` and `WriteMessage`**

   `ws.ReadMessage()` and `ws.WriteMessage(msgType, msg)` read and write `WebSocket` message frames. The `msgType` parameter specifies the frame type, commonly `websocket.TextMessage` (UTF-8 text) or `websocket.BinaryMessage` (binary payload). In this echo example, the server simply echoes the incoming message back using the same `msgType`.

## HTTPS WebSocket (`WSS`)

To serve encrypted `WebSocket` connections (`wss://`), simply enable `HTTPS` on `ghttp.Server` (see [HTTPS & TLS](https://goframe.org/en/docs/web/senior-https)) and update the client URL to `wss://127.0.0.1:8000/ws`.

Server example:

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
				// Replace with strict origin allowlist checking in production
				return true
			},
			Error: func(w http.ResponseWriter, r *http.Request, status int, reason error) {
				// Upgrade failure callback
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
When `s.EnableHTTPS(...)` is called without an explicit `s.SetHTTPSPort` / `s.SetHTTPSAddr`, `Server` automatically uses the address configured by `s.SetPort(8000)` for `HTTPS`. If you want to serve `HTTP` and `HTTPS` simultaneously, call `s.SetHTTPSPort(...)` to specify a dedicated `HTTPS` port.
:::

## Example Result Display

Run `main.go`, then open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in a browser, submit a few messages, and stop the server. The page echoes each submitted message in real time and immediately displays the disconnect notice when the server shuts down.

![](https://goframe.org/markdown/670be5bdaae78e5cd183fade39dc20e7.png)

## WebSocket Security Validation

In the demo above, `wsUpGrader.CheckOrigin` returns `true` for local development convenience, allowing cross-origin connections from any domain. In production, enforce the following safeguards:

1. **Origin Validation (`CheckOrigin`)**

   Configure a strict `CheckOrigin` function on `websocket.Upgrader` to verify `r.Header.Get("Origin")` against an allowlist of trusted origins (or leave `CheckOrigin` unset to use `gorilla/websocket`'s default same-origin policy), preventing Cross-Site WebSocket Hijacking (CSWSH).

2. **Pre-Upgrade Request Authentication**

   Before calling `wsUpGrader.Upgrade(r.Response.Writer, r.Request, nil)` (or in route middleware), validate tokens, cookies, sessions, or [BasicAuth Authentication](https://goframe.org/en/docs/web/senior-basic-auth) credentials. If authentication fails, return `401` or `403` and exit (`r.Exit()`) without upgrading the connection.

3. **Message Validation and Resource Limits**

   Validate message payloads and enforce per-action authorization at the application layer. Use `ws.SetReadLimit(...)` to cap maximum message sizes and combine `Ping`/`Pong` heartbeats with `SetReadDeadline`/`SetWriteDeadline` to protect against stalled or abusive connections.

## WebSocket Client

In Go clients, use `gorilla/websocket`'s `websocket.DefaultDialer` (or a custom `*websocket.Dialer` for proxy, handshake timeout, and `TLSClientConfig`) directly rather than the deprecated `gclient.NewWebSocket()`:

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

	// Connect to WebSocket server using default dialer
	ws, _, err := websocket.DefaultDialer.Dial("ws://127.0.0.1:8000/ws", nil)
	if err != nil {
		logger.Fatalf(ctx, "dial failed: %+v", err)
	}
	defer ws.Close()

	// Send a text message to the server
	err = ws.WriteMessage(websocket.TextMessage, []byte("hello"))
	if err != nil {
		logger.Fatalf(ctx, "ws.WriteMessage failed: %+v", err)
	}

	// Read the server's echoed response
	_, msg, err := ws.ReadMessage()
	if err != nil {
		logger.Fatalf(ctx, "ws.ReadMessage failed: %+v", err)
		return
	}

	logger.Infof(ctx, `received message: %s`, msg)

	// Send a close control frame for graceful connection teardown
	err = ws.WriteMessage(websocket.CloseMessage, websocket.FormatCloseMessage(websocket.CloseNormalClosure, "going to close"))
	if err != nil {
		logger.Fatalf(ctx, "ws.WriteMessage failed: %+v", err)
	}
}
```
