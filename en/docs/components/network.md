---
title: "Network"
url: "https://goframe.org/en/docs/components/network"
markdown_url: "https://goframe.org/en/docs/components/network.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete overview and index of all 10 sub-packages under GoFrame's net directory: transport-layer TCP and UDP packages (gtcp, gudp), IPv4 and IPv6 utilities (gipv4, gipv6), enterprise HTTP server and client (ghttp, gclient), OpenAPIv3 generator (goai), service registry and load balancing abstractions (gsvc, gsel), and OpenTelemetry-based distributed tracing (gtrace)."
keywords: ["GoFrame", "GoFrame Framework", "Network Components", "net", "gtcp", "gudp", "gipv4", "gipv6", "ghttp", "gclient", "goai", "gsvc", "gsel", "gtrace", "TCP", "UDP", "HTTP Server", "HTTP Client", "OpenAPIv3", "Service Registry and Discovery", "Load Balancing", "Distributed Tracing"]
---

# Network

## Basic Introduction

The `net` directory (`github.com/gogf/gf/v2/net`) brings together all `10` networking sub-packages in `GoFrame`, spanning transport-layer communication (`TCP`/`UDP`) and `IP` address utilities, enterprise `HTTP` server/client and `OpenAPIv3` specification generation, microservice registry/discovery and load balancing, and distributed tracing.

## Component Index

| Document | Package Path | Description | Detailed Guide |
| --- | --- | --- | --- |
| [TCP](https://goframe.org/en/docs/components/network-gtcp) | `net/gtcp` | Lightweight high-concurrency `TCP` server, connection objects, `TLS` encryption, connection pooling, and packet protocol handling | — |
| [UDP](https://goframe.org/en/docs/components/network-gudp) | `net/gudp` | Lightweight `UDP` server (`Server`/`ServerConn`), reusable client connections (`ClientConn`), and short-connection utility functions | — |
| [IPv4](https://goframe.org/en/docs/components/network-gipv4) | `net/gipv4` | `IPv4` validation and parsing, big/little-endian integer conversions, intranet `IP` detection, `DNS` lookups, and host `MAC` retrieval | — |
| [IPv6](https://goframe.org/en/docs/components/network-gipv6) | `net/gipv6` | `IPv6` address format validation supporting full 8-group hexadecimal notation and zero-compressed (`::`) formats | — |
| [HTTP Server](https://goframe.org/en/docs/components/net-ghttp) | `net/ghttp` | Enterprise `HTTP`/`HTTPS` server featuring strict routing, middleware, validation, sessions, static file serving, and graceful reload | [WEB Service Development](https://goframe.org/en/docs/web) |
| [HTTP Client](https://goframe.org/en/docs/components/net-gclient) | `net/gclient` | Chainable `HTTP` client wrapper with timeouts, retries, middleware interceptors, service discovery, load balancing, and built-in observability | [HTTPClient](https://goframe.org/en/docs/web/http-client) |
| [API Document](https://goframe.org/en/docs/components/net-goai) | `net/goai` | Reflection- and tag-driven `OpenAPI 3.0` (`OpenAPIv3`) generator usable both within `ghttp.Server` and standalone | [API Document - OpenAPIv3](https://goframe.org/en/docs/web/api-document-openapiv3) |
| [Service Registry and Discovery](https://goframe.org/en/docs/components/net-gsvc) | `net/gsvc` | Unified service registry/discovery interfaces and metadata model adaptable to `Etcd`, `Consul`, `Nacos`, and more | [Service Registry and Discovery](https://goframe.org/en/docs/micro-service/registry-discovery) |
| [Load Balancing](https://goframe.org/en/docs/components/net-gsel) | `net/gsel` | Client-side load-balancing selector abstraction with built-in RoundRobin, Random, Weight, and LeastConnection algorithms | [Service Load Balancing](https://goframe.org/en/docs/micro-service/load-balance) |
| [Distributed Tracing](https://goframe.org/en/docs/components/net-gtrace) | `net/gtrace` | `OpenTelemetry`-based distributed tracing wrapper offering `Span`/`TraceID`/`Baggage` propagation and safe payload truncation | [Service Tracing](https://goframe.org/en/docs/obs/tracing) |

## Related Documentation

## Directory Index

- **[TCP](https://goframe.org/en/docs/components/network-gtcp.md)** (7 docs): Detailed introduction to the gtcp network communication component in the GoFrame framework, which implements an easy-to…
- **[UDP](https://goframe.org/en/docs/components/network-gudp.md)** (3 docs): Guide to the net/gudp UDP networking component in GoFrame, covering UDP servers built with gudp.Server and…
- [HTTP Client](https://goframe.org/en/docs/components/net-gclient.md): Overview and navigation entry for GoFrame net/gclient HTTP client component, summarizing Client constructors (New,…
- [IPv4](https://goframe.org/en/docs/components/network-gipv4.md): Complete reference for the net/gipv4 package in GoFrame, covering IPv4 address validation and parsing (Validate,…
- [HTTP Server](https://goframe.org/en/docs/components/net-ghttp.md): Overview and navigation bridge for GoFrame net/ghttp HTTP server component, summarizing multi-instance management,…
- [IPv6](https://goframe.org/en/docs/components/network-gipv6.md): Guide to the lightweight net/gipv6 IPv6 address utility package in GoFrame, covering Validate(ip string) bool for…
- [API Document](https://goframe.org/en/docs/components/net-goai.md): Complete introduction and standalone usage guide for GoFrame net/goai OpenAPIv3 generator, detailing goai.New(), every…
- [Service Registry and Discovery](https://goframe.org/en/docs/components/net-gsvc.md): Overview and navigation bridge for GoFrame net/gsvc service registry and discovery abstraction, summarizing Registry,…
- [Load Balancing](https://goframe.org/en/docs/components/net-gsel.md): Overview and navigation bridge for GoFrame net/gsel load-balancing selector abstraction, detailing Builder, Selector,…
- [Distributed Tracing](https://goframe.org/en/docs/components/net-gtrace.md): Overview and navigation bridge for GoFrame net/gtrace distributed tracing component built on OpenTelemetry, summarizing…
