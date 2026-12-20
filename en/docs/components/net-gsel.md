---
title: "Load Balancing"
url: "https://goframe.org/en/docs/components/net-gsel"
markdown_url: "https://goframe.org/en/docs/components/net-gsel.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking"
published: "2026-12-18"
updated: "2026-12-18"
description: "Overview and navigation bridge for GoFrame net/gsel load-balancing selector abstraction, detailing Builder, Selector, Node, and DoneFunc interfaces, global builder configuration, and the four built-in algorithms (RoundRobin, Random, Weight, and LeastConnection)."
keywords: ["GoFrame", "GoFrame Framework", "gsel", "Load Balancing", "Selector", "Builder", "Node", "DoneFunc", "RoundRobin", "Random", "Weight", "LeastConnection", "Weighted", "Microservices", "Service Balancer", "Network Component"]
---

# Load Balancing

## Introduction

The `gsel` component (`github.com/gogf/gf/v2/net/gsel`) provides GoFrame's unified client-side load-balancing selector abstraction and built-in balancing strategies. Working alongside `gsvc` service discovery, `gsel` powers load balancing for both `gclient` (HTTP client) and `grpcx` (gRPC client), while also allowing custom `Builder` and `Selector` implementations.

**API Reference**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gsel](https://pkg.go.dev/github.com/gogf/gf/v2/net/gsel)

For full usage guides, custom balancer implementations, and microservice examples, please refer to the [Service Load Balancing](https://goframe.org/en/docs/micro-service/load-balance) section.

## Core Interfaces and Global Configuration

| Name | Kind | Description |
| --- | --- | --- |
| `Builder` | Interface | Factory interface defining `Name() string` and `Build() Selector` to construct `Selector` instances at runtime. |
| `Selector` | Interface | Node selection interface defining `Pick(ctx) (node Node, done DoneFunc, err error)` (selects a target node and returns an optional completion callback) and `Update(ctx, nodes Nodes) error` (refreshes available nodes). |
| `Node` / `Nodes` | Interface / Slice | Represents candidate endpoints with `Service() gsvc.Service` and `Address() string`; `Nodes` provides `String()` formatting. |
| `DoneFunc` / `DoneInfo` / `DoneInfoMD` | Callback / Struct / Interface | Post-invocation callback reporting request error, I/O flags, trailing metadata, and server load (used, for example, by `LeastConnection` to decrement in-flight counts). |
| `SetBuilder` / `GetBuilder` | Package Functions | Sets or retrieves the process-wide default `Builder`; defaults to `NewBuilderRoundRobin()`. |

## Built-in Load Balancing Algorithms

`gsel` ships with four built-in load-balancing algorithms:

| Algorithm | Builder Constructor | Selector Constructor | Strategy Name (`Name()`) | Characteristics |
| --- | --- | --- | --- | --- |
| Round Robin (Default) | `gsel.NewBuilderRoundRobin()` | `gsel.NewSelectorRoundRobin()` | `BalancerRoundRobin` | Distributes requests sequentially across all available nodes. |
| Random | `gsel.NewBuilderRandom()` | `gsel.NewSelectorRandom()` | `BalancerRandom` | Selects a target node uniformly at random from the active node list. |
| Weighted | `gsel.NewBuilderWeight()` | `gsel.NewSelectorWeight()` | `BalancerWeight` | Reads the integer weight from service metadata key `gsvc.MDWeight` (`weight`) and picks nodes proportionally by weight. |
| Least Connection | `gsel.NewBuilderLeastConnection()` | `gsel.NewSelectorLeastConnection()` | `BalancerLeastConnection` | Tracks in-flight request counts per node, selects the node with the fewest active requests, and decrements the counter when `done` is invoked. |

## Related Documentation

- [Service Load Balancing](https://goframe.org/en/docs/micro-service/load-balance)
- [Service Registry and Discovery](https://goframe.org/en/docs/components/net-gsvc)
- [HTTPClient - Service Discovery & Load Balancing](https://goframe.org/en/docs/web/http-client-discovery)
