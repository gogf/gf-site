---
title: "HTTPClient - Timeout & Retry"
url: "https://goframe.org/en/docs/web/http-client-timeout-retry"
markdown_url: "https://goframe.org/en/docs/web/http-client-timeout-retry.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2026-12-18"
updated: "2026-12-18"
description: "A comprehensive guide to timeout controls and failure retries in GoFrame's HTTPClient (gclient). Covers overall client timeout defaults (30s), NewWithTimeout, SetTimeout, chainable Timeout, context.WithTimeout interaction, and SOCKS5 proxy ordering requirements; details the fine-grained transport-phase timeout methods added in v2.10.3 (SetTransportTimeout, SetResponseHeaderTimeout, SetTLSHandshakeTimeout, SetExpectContinueTimeout) including no-op behavior on custom RoundTrippers; and explains SetRetry and chainable Retry usage and production caveats."
keywords: ["GoFrame", "GoFrame Framework", "HTTPClient", "gclient", "Timeout", "Retry", "NewWithTimeout", "SetTimeout", "SetTransportTimeout", "SetResponseHeaderTimeout", "SetTLSHandshakeTimeout", "SetExpectContinueTimeout", "SetRetry", "SOCKS5 Proxy", "v2.10.3"]
---

# HTTPClient - Timeout & Retry

## Introduction

Proper timeout configuration and retry policies are essential for preventing connection exhaustion, avoiding cascading failures, and improving service resilience. `GoFrame`'s `HTTPClient` (`net/gclient`) provides multi-layered timeout controls alongside built-in retry support:

1. **Overall client request timeout**: Bounds the entire lifecycle of an HTTP request (dialing, TLS handshake, sending the request, following redirects, and reading the response body);
2. **Per-request `Context` deadline**: Controls the deadline of a specific call via `context.WithTimeout`;
3. **Fine-grained `Transport`-phase timeouts (added in `v2.10.3`)**: Independently bounds response header wait time, TLS handshake duration, and `Expect: 100-continue` wait time;
4. **Failure retries**: Automatically retries failed transport-level requests with configurable retry count and interval.

## Overall Request Timeout

### Constructors & Defaults

```go
// Create an HTTP client with a default timeout of 30 seconds
func New() *Client

// Create an HTTP client with the specified overall timeout (added in v2.10.3)
func NewWithTimeout(timeout time.Duration) *Client

// Create a client wrapping a custom *http.Client (panics if client is nil)
func NewWithHttpClient(client *http.Client) *Client
```

- Both `g.Client()` and `gclient.New()` delegate to `gclient.NewWithTimeout(30 * time.Second)`, giving every new client a **30-second** default overall timeout.
- `NewWithTimeout` clones `http.DefaultTransport` to inherit Go standard library defaults (such as `Proxy`, `IdleConnTimeout`, `TLSHandshakeTimeout`, `ExpectContinueTimeout`, and `ForceAttemptHTTP2`), then applies `GoFrame`'s default TLS and pool settings (`InsecureSkipVerify: true`, `DisableKeepAlives: true`, `MaxIdleConnsPerHost: 50`, `MaxConnsPerHost: 100`).

### `SetTimeout` and Chainable `Timeout`

```go
// Set the overall request timeout on this client (only updates Client.Timeout, not transport timeouts)
func (c *Client) SetTimeout(t time.Duration) *Client

// Chainable method: clones the client and sets the overall timeout for the chained request
func (c *Client) Timeout(t time.Duration) *Client
```

Example:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gclient"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// 1. Specify overall timeout at construction time (v2.10.3+)
	c1 := gclient.NewWithTimeout(10 * time.Second)
	resp1, err := c1.Get(ctx, "https://httpbin.org/delay/1")
	if err != nil {
		fmt.Println("c1 error:", err)
	} else {
		defer resp1.Close()
		fmt.Println("c1 status:", resp1.StatusCode)
	}

	// 2. Update client-level timeout with SetTimeout
	c2 := g.Client().SetTimeout(5 * time.Second)
	fmt.Println("c2 timeout:", c2.Client.Timeout)

	// 3. Override timeout for a single request via chainable Timeout (leaves c2 unchanged)
	resp3, err := c2.Timeout(2 * time.Second).Get(ctx, "https://httpbin.org/delay/1")
	if err != nil {
		fmt.Println("c2 chained error:", err)
	} else {
		defer resp3.Close()
		fmt.Println("c2 chained status:", resp3.StatusCode)
	}

	// 4. Control a single request deadline with context.WithTimeout
	reqCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()
	resp4, err := c2.Get(reqCtx, "https://httpbin.org/delay/1")
	if err != nil {
		fmt.Println("ctx timeout error:", err)
	} else {
		defer resp4.Close()
		fmt.Println("ctx status:", resp4.StatusCode)
	}
}
```

:::tip
When both `Client.Timeout` and `context.WithTimeout` are set, **whichever deadline expires first wins**. In microservice call chains, set a sensible fallback `Client.Timeout` on the client while propagating the caller's deadline-bearing `ctx` into every request.
:::

### Call Ordering Requirement with SOCKS5 Proxies

:::warning
When configuring a `SOCKS5` proxy via `SetProxy`, the underlying `proxy.SOCKS5` dialer **snapshots `c.Client.Timeout` at setup time** (for both `Dialer.Timeout` and `Dialer.KeepAlive`).

Therefore, **you MUST call `SetTimeout` BEFORE `SetProxy`**, otherwise the SOCKS5 dialer will continue using the previous timeout (30 seconds by default):

```go
client := g.Client()
client.SetTimeout(5 * time.Second)             // Set timeout FIRST
client.SetProxy("socks5://127.0.0.1:1080")     // Then configure SOCKS5 proxy
```
:::

## Fine-Grained `Transport`-Phase Timeouts (Added in `v2.10.3`)

In `GoFrame v2.10.3` (`#4779`), `gclient.Client` added dedicated methods for configuring per-phase timeouts on the underlying `*http.Transport`. Calling these methods **does not alter `Client.Timeout`**:

```go
// Configure all three transport-level phase timeouts at once
func (c *Client) SetTransportTimeout(
	responseHeaderTimeout, tlsHandshakeTimeout, expectContinueTimeout time.Duration,
) *Client

// Set maximum wait time for server response headers
func (c *Client) SetResponseHeaderTimeout(t time.Duration) *Client

// Set maximum wait time for TLS handshake completion
func (c *Client) SetTLSHandshakeTimeout(t time.Duration) *Client

// Set maximum wait time for server response to Expect: 100-continue
func (c *Client) SetExpectContinueTimeout(t time.Duration) *Client
```

Phase timeout reference:

| Method | `http.Transport` Field | Phase Covered | Default (from `http.DefaultTransport`) |
| --- | --- | --- | --- |
| `SetResponseHeaderTimeout` | `ResponseHeaderTimeout` | Time to wait for response headers after fully writing the request (excludes reading the response body) | `0` (no limit) |
| `SetTLSHandshakeTimeout` | `TLSHandshakeTimeout` | Maximum time allowed to complete the TLS handshake on HTTPS requests | `10s` |
| `SetExpectContinueTimeout` | `ExpectContinueTimeout` | Time to wait for a server's first response headers after writing request headers with `Expect: 100-continue` | `1s` |

Passing `0` disables that specific phase timeout (falling back to overall `Client.Timeout` and `ctx`).

### Example

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/net/gclient"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	// Allow 30s overall (e.g., for large downloads), while requiring headers within 5s and TLS within 3s
	client := gclient.NewWithTimeout(30 * time.Second).
		SetTransportTimeout(
			5*time.Second, // ResponseHeaderTimeout
			3*time.Second, // TLSHandshakeTimeout
			1*time.Second, // ExpectContinueTimeout
		)

	// You can also tune an individual phase timeout independently
	client.SetResponseHeaderTimeout(8 * time.Second)

	resp, err := client.Get(gctx.New(), "https://httpbin.org/get")
	if err != nil {
		panic(err)
	}
	defer resp.Close()
	fmt.Println("status:", resp.StatusCode)
}
```

### No-Op Behavior with Custom `RoundTripper`

:::note
`SetTransportTimeout`, `SetResponseHeaderTimeout`, `SetTLSHandshakeTimeout`, and `SetExpectContinueTimeout` all type-assert `c.Transport.(*http.Transport)`.

If you have replaced `c.Transport` with a custom `http.RoundTripper` via `SetTransport(...)`, these four methods are a **silent no-op** (they neither return an error nor take effect). Manage timeouts directly inside your custom `RoundTripper` implementation instead.
:::

## Failure Retries

`HTTPClient` provides built-in failure retry configuration at both the client level and per-request chain level:

```go
// Set retry count and interval on the client instance
func (c *Client) SetRetry(retryCount int, retryInterval time.Duration) *Client

// Chainable method: clones the client and sets retry count and interval for the chained request
func (c *Client) Retry(retryCount int, retryInterval time.Duration) *Client
```

### Example

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// Recommended when reusing a client instance: use chainable Retry
	// Retries up to 3 times on failure with a 500ms interval between attempts
	client := g.Client().SetTimeout(3 * time.Second)
	resp, err := client.Retry(3, 500*time.Millisecond).Get(ctx, "http://127.0.0.1:8199/health")
	if err != nil {
		fmt.Println("request failed after retries:", err)
		return
	}
	defer resp.Close()
	fmt.Println("status:", resp.StatusCode, "body:", resp.ReadAllString())
}
```

For a one-off client created per call, `SetRetry` can also be used directly:

```go
resp, err := g.Client().
	SetTimeout(3*time.Second).
	SetRetry(2, time.Second).
	Get(gctx.New(), "http://127.0.0.1:8199/health")
```

### Important Caveats

Keep the following implementation details in mind before enabling retries in production:

1. **When retries trigger**: Retries only run when the underlying `http.Client.Do(req)` returns a non-`nil` `error` (such as connection refused, network reset, DNS failure, or timeout). **HTTP `500`/`502`/`503` responses return `err == nil` and are NOT automatically retried.** To retry on specific HTTP status codes, implement custom retry logic via [HTTPClient - Middleware](https://goframe.org/en/docs/web/http-client-middleware).
2. **Prefer chainable `Retry(...)` on shared clients**: Internally, `gclient` decrements `c.retryCount` in place (`c.retryCount--`) during retries. If a shared `*gclient.Client` configured via `SetRetry` experiences failures, its remaining `retryCount` is consumed for subsequent requests. Chainable `client.Retry(count, interval)` clones the client on each call, avoiding state mutation across requests.
3. **Request body replay**: `gclient` buffers the request body before dispatching and resets `req.Body` on each retry attempt, so requests with bodies (`POST`/`PUT`) safely resend their payload.
4. **Idempotency**: Only enable retries on **idempotent** operations (`GET`, `HEAD`, `PUT`, or write endpoints guarded by idempotency keys) to avoid duplicate side effects if a timeout occurs after the server already processed the request.
5. **Total latency budget**: With `retryCount` retries, worst-case latency can reach roughly `(retryCount + 1) * Client.Timeout + retryCount * retryInterval`. Size timeouts and retries within your upstream latency budget.
