---
title: "HTTPClient - Service Discovery & Load Balancing"
url: "https://goframe.org/en/docs/web/http-client-discovery"
markdown_url: "https://goframe.org/en/docs/web/http-client-discovery.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2026-12-18"
updated: "2026-12-18"
description: "A detailed guide to configuring service discovery and client-side load balancing for HTTPClient (gclient) in GoFrame. Highlights the breaking default change since v2.9.0 where gclient no longer enables service discovery implicitly even after gsvc.SetRegistry is called, requiring explicit SetDiscovery or chainable Discovery configuration. Also covers disabling discovery per request via Discovery(nil) and customizing load balancing strategies with SetBuilder and gsel."
keywords: ["GoFrame", "GoFrame Framework", "HTTPClient", "gclient", "Service Discovery", "Load Balancing", "SetDiscovery", "Discovery", "SetBuilder", "gsvc", "gsel", "Microservice Call", "RoundRobin", "Random", "Weight", "LeastConnection", "v2.9 Change"]
---

# HTTPClient - Service Discovery & Load Balancing

## Introduction

`GoFrame`'s `HTTPClient` (`net/gclient`) includes a built-in service discovery and load balancing middleware (`internalMiddlewareDiscovery`). Together with `gsvc` (service registry & discovery) and `gsel` (client-side load balancer), you can call services directly by service name (such as `http://user.svc/v1/info` or `http://order.svc/v1/create`), and the framework automatically handles the full lookup pipeline:

1. Treats `r.URL.Host` (e.g., `user.svc`) as the service name and resolves & watches live endpoints via `gsvc.GetAndWatchWithDiscovery`;
2. Automatically refreshes the local `gsel.Selector` whenever watched service endpoints change;
3. Picks a target node using the configured load balancing strategy (default: `RoundRobin`) and rewrites `r.Host` and `r.URL.Host` to the selected instance address (e.g., `10.0.0.12:8000`);
4. Falls back cleanly to a normal direct HTTP request if the service is not found in the registry (`gcode.CodeNotFound`).

For registry adapters (`etcd`, `consul`, `nacos`, `polaris`, `zookeeper`, `file`, etc.) and server-side registration, see [Service Registry & Discovery](https://goframe.org/en/docs/micro-service/registry-discovery) and [Service Load Balancing](https://goframe.org/en/docs/micro-service/load-balance).

## Important Behavior Change (Since `v2.9.0`)

:::warning
**Starting in `GoFrame v2.9.0` (`#4174`), `gclient` initializes `discovery` to `nil` by default and no longer automatically inherits the global `gsvc.GetRegistry()`!**

Even if your application has called `gsvc.SetRegistry(...)` globally, clients created via `g.Client()`, `gclient.New()`, `gclient.NewWithTimeout(...)`, or `gclient.NewWithHttpClient(...)` will **not** perform service discovery unless explicitly enabled. Requesting `http://user.svc/...` without calling `SetDiscovery` or `Discovery` will treat `user.svc` as a regular hostname and fail DNS lookup.
:::

**Why this changed**: Previously, setting a global registry caused every `g.Client()` instance—including those calling regular external URLs like `https://api.example.com`—to issue unnecessary registry lookups on every request. Making discovery opt-in eliminates that overhead and prevents unexpected interference with external HTTP traffic.

## Core Configuration APIs

```go
// Enable (or disable) service discovery on the current client instance in place
func (c *Client) SetDiscovery(discovery gsvc.Discovery)

// Chainable method: clones the client and sets discovery for the chained request; pass nil to disable discovery
func (c *Client) Discovery(discovery gsvc.Discovery) *Client

// Set a custom load balancing strategy builder on the current client instance
func (c *Client) SetBuilder(builder gsel.Builder)
```

## Enabling Service Discovery

### 1. Client-Level Configuration (`SetDiscovery`)

Ideal for client instances dedicated to calling internal microservices—configure `SetDiscovery` once at client creation:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	// 1. Initialize global registry (supports etcd, consul, nacos, polaris, zookeeper, file, etc.)
	gsvc.SetRegistry(etcd.New("127.0.0.1:2379"))

	// 2. Create HTTP client and explicitly enable service discovery
	client := g.Client()
	client.SetDiscovery(gsvc.GetRegistry())

	// 3. Call the target service by service name
	ctx := gctx.New()
	res := client.GetContent(ctx, "http://user.svc/v1/profile")
	fmt.Println(res)
}
```

You can also pass a specific `gsvc.Discovery` instance directly instead of relying on the global registry, which is useful when one process communicates with multiple registries:

```go
discoveryA := etcd.New("10.0.0.1:2379")
clientA := g.Client()
clientA.SetDiscovery(discoveryA)
```

### 2. Per-Request Chaining (`Discovery`)

To enable discovery for a single request chain without mutating the original client, use the chainable `Discovery(...)` method (which calls `Clone()` internally):

```go
client := g.Client()
content := client.Discovery(gsvc.GetRegistry()).GetContent(ctx, "http://order.svc/v1/list")
```

## Disabling Service Discovery Per Request: `Discovery(nil)`

If a shared client already has `SetDiscovery(...)` enabled, you can temporarily bypass service discovery for a specific external HTTP request using `Discovery(nil)`:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	gsvc.SetRegistry(etcd.New("127.0.0.1:2379"))

	client := g.Client()
	client.SetDiscovery(gsvc.GetRegistry())

	ctx := gctx.New()
	// Call internal microservice via service discovery
	internalRes := client.GetContent(ctx, "http://user.svc/health")
	fmt.Println("internal:", internalRes)

	// Temporarily disable service discovery for this external request only
	externalRes := client.Discovery(nil).GetContent(ctx, "https://httpbin.org/get")
	fmt.Println("external:", externalRes)
}
```

:::tip
Because `Discovery(nil)` clones the client internally, it only affects the chained request and leaves the original `client`'s `discovery` setting intact, making it safe for concurrent reuse.
:::

## Client-Side Load Balancing

After resolving endpoints from the registry, `HTTPClient` uses a `gsel.Builder` to create a `gsel.Selector` that selects the target instance for each request.

### Built-in Load Balancing Strategies

`github.com/gogf/gf/v2/net/gsel` provides 4 built-in strategies:

| Builder Constructor | Strategy | Description |
| --- | --- | --- |
| `gsel.NewBuilderRoundRobin()` | Round Robin (**default**) | Distributes requests sequentially across all available instances |
| `gsel.NewBuilderRandom()` | Random | Selects a random instance from the available endpoints |
| `gsel.NewBuilderWeight()` | Weighted | Distributes requests proportionally based on each node's `gsvc.MDWeight` metadata value |
| `gsel.NewBuilderLeastConnection()` | Least Connection | Picks the instance with the fewest active in-flight requests (automatically decremented via the `done` callback on completion) |

### Option 1: Global Load Balancing Strategy

Call `gsel.SetBuilder(...)` to set the global default builder inherited by all subsequently created `gclient.Client` instances:

```go
gsel.SetBuilder(gsel.NewBuilderLeastConnection())
```

### Option 2: Per-Client Load Balancing Strategy (`SetBuilder`)

Use `client.SetBuilder(...)` to configure different strategies for different clients:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsel"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	gsvc.SetRegistry(etcd.New("127.0.0.1:2379"))

	// Client A uses LeastConnection
	clientA := g.Client()
	clientA.SetDiscovery(gsvc.GetRegistry())
	clientA.SetBuilder(gsel.NewBuilderLeastConnection())

	// Client B uses Random
	clientB := g.Client()
	clientB.SetDiscovery(gsvc.GetRegistry())
	clientB.SetBuilder(gsel.NewBuilderRandom())

	ctx := gctx.New()
	fmt.Println("user:", clientA.GetContent(ctx, "http://user.svc/v1/info"))
	fmt.Println("order:", clientB.GetContent(ctx, "http://order.svc/v1/info"))
}
```

### Note on Weighted Load Balancing (`Weight`)

When using `gsel.NewBuilderWeight()`, each service instance must register a positive integer weight in its metadata under key `gsvc.MDWeight` (nodes with missing or `0` weight will not be selected).

## End-to-End Local Example (File Registry)

Without running an external `etcd` cluster, you can test HTTP service discovery and round-robin load balancing locally using `contrib/registry/file/v2`:

**Server** (`server.go` — launch two instances in separate terminals so each binds a distinct port):

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/contrib/registry/file/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	gsvc.SetRegistry(file.New(gfile.Temp("gsvc")))

	s := g.Server("hello.svc")
	s.BindHandler("/ping", func(r *ghttp.Request) {
		r.Response.Write(fmt.Sprintf("pong from port %d", s.GetListenedPort()))
	})
	s.Run()
}
```

**Client** (`client.go`):

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/contrib/registry/file/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsel"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	gsvc.SetRegistry(file.New(gfile.Temp("gsvc")))

	client := g.Client()
	client.SetDiscovery(gsvc.GetRegistry())
	client.SetBuilder(gsel.NewBuilderRoundRobin())

	ctx := gctx.New()
	for i := 0; i < 6; i++ {
		fmt.Println(client.GetContent(ctx, "http://hello.svc/ping"))
	}
}
```

## Notes

1. **Selector caching**: Internally, `net/gclient` caches the `gsel.Selector` per service prefix (`service.GetPrefix()`) upon the first request. Make sure to configure `gsel.SetBuilder` or `client.SetBuilder` **before** sending the first request to that service.
2. **Custom `http.Client` compatibility**: Clients created via `gclient.NewWithHttpClient(httpClient)` also attach `internalMiddlewareDiscovery` with `discovery` initialized to `nil`; call `SetDiscovery` or `Discovery` explicitly to enable discovery.
3. **Using with Client SDK**: When using `contrib/sdk/httpclient/v2` to call microservices, pass a `*gclient.Client` configured with `SetDiscovery` and `SetBuilder` into `httpclient.Config.Client`. See [HTTPClient - Client SDK](https://goframe.org/en/docs/web/http-client-sdk).
