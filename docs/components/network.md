---
title: "网络组件"
url: "https://goframe.org/docs/components/network"
markdown_url: "https://goframe.org/docs/components/network.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件"
published: "2024-10-31"
updated: "2026-12-18"
description: "全面汇总GoFrame框架net网络组件目录下的全部10个子包及其核心应用场景，涵盖传输层TCP与UDP通信组件（gtcp、gudp）、IPv4与IPv6地址工具（gipv4、gipv6）、企业级HTTP服务端与客户端（ghttp、gclient）、OpenAPIv3接口文档生成引擎（goai）、服务注册发现与负载均衡抽象（gsvc、gsel）以及基于OpenTelemetry的分布式链路跟踪（gtrace），帮助开发者快速定位并高效使用网络相关模块。"
keywords: ["GoFrame", "GoFrame框架", "网络组件", "net", "gtcp", "gudp", "gipv4", "gipv6", "ghttp", "gclient", "goai", "gsvc", "gsel", "gtrace", "TCP", "UDP", "HTTP服务", "HTTP客户端", "OpenAPIv3", "服务注册发现", "负载均衡", "链路跟踪"]
---

# 网络组件

## 基本介绍

`net`（`github.com/gogf/gf/v2/net`）目录汇总了 `GoFrame` 框架中全部 `10` 个网络相关子包，覆盖从底层传输协议（`TCP`/`UDP`）与 `IP` 地址处理，到企业级 `HTTP` 服务端/客户端与 `OpenAPIv3` 文档生成，再到微服务注册发现、客户端负载均衡及分布式链路跟踪的完整网络能力体系。

## 组件索引

| 组件文档 | 源码包路径 | 功能简介 | 专题文档 |
| --- | --- | --- | --- |
| [TCP组件](https://goframe.org/docs/components/network-gtcp) | `net/gtcp` | 轻量级高并发 `TCP` 服务端、连接对象、`TLS` 加密通信、连接池与消息包协议处理 | — |
| [UDP组件](https://goframe.org/docs/components/network-gudp) | `net/gudp` | 轻量级 `UDP` 服务端（`Server`/`ServerConn`）、可复用客户端连接（`ClientConn`）与短连接工具方法 | — |
| [IPv4工具-gipv4](https://goframe.org/docs/components/network-gipv4) | `net/gipv4` | `IPv4` 合法性校验与地址解析、大小端整型转换、内网 `IP` 检测、`DNS` 正反向查询与网卡 `MAC` 获取 | — |
| [IPv6工具-gipv6](https://goframe.org/docs/components/network-gipv6) | `net/gipv6` | `IPv6` 地址格式校验，支持完整 `8` 组十六进制格式及各类双冒号（`::`）零压缩格式 | — |
| [HTTP服务-ghttp](https://goframe.org/docs/components/net-ghttp) | `net/ghttp` | 企业级 `HTTP`/`HTTPS` 服务端，内置规范路由、中间件、参数校验、`Session`、静态服务与平滑重启 | [WEB服务开发](https://goframe.org/docs/web) |
| [HTTP客户端-gclient](https://goframe.org/docs/components/net-gclient) | `net/gclient` | 链式 `HTTP` 客户端封装，支持超时与重试、中间件拦截器、服务发现负载均衡与内置可观测性 | [HTTPClient](https://goframe.org/docs/web/http-client) |
| [接口文档-goai](https://goframe.org/docs/components/net-goai) | `net/goai` | 基于结构体反射与标签自动或脱离 `ghttp.Server` 独立编程式生成 `OpenAPI 3.0`（`OpenAPIv3`）接口文档 | [接口文档-OpenAPIv3](https://goframe.org/docs/web/api-document-openapiv3) |
| [服务注册发现-gsvc](https://goframe.org/docs/components/net-gsvc) | `net/gsvc` | 统一的服务注册与发现抽象接口及元数据模型，可适配 `Etcd`、`Consul`、`Nacos` 等多种注册中心 | [服务注册发现](https://goframe.org/docs/micro-service/registry-discovery) |
| [负载均衡-gsel](https://goframe.org/docs/components/net-gsel) | `net/gsel` | 客户端负载均衡选择器抽象，内置轮询、随机、加权随机与最小连接数四种调度算法 | [服务负载均衡](https://goframe.org/docs/micro-service/load-balance) |
| [链路跟踪-gtrace](https://goframe.org/docs/components/net-gtrace) | `net/gtrace` | 基于 `OpenTelemetry` 的分布式链路跟踪封装，提供 `Span`/`TraceID`/`Baggage` 透传与报文安全截断 | [服务链路跟踪](https://goframe.org/docs/obs/tracing) |

## 相关文档

## 目录导航

- **[TCP组件](https://goframe.org/docs/components/network-gtcp.md)** (7 篇)：详细介绍 GoFrame 框架中的 gtcp 网络通信组件，该组件实现了简便易用、轻量级且支持高并发连接的 TCPServer 服务端。本文系统梳理了服务端创建、单例获取、加密通信监听、动态随机空闲端口配置以及实际监听地址与端口查询等核心…
- **[UDP组件](https://goframe.org/docs/components/network-gudp.md)** (3 篇)：全面介绍GoFrame框架中的net/gudp无连接UDP网络通信组件，详细说明服务端基于gudp.Server与gudp.ServerConn监听和响应数据报、客户端基于可复用的gudp.ClientConn连接对象与包级短连接工具方法…
- [HTTP客户端-gclient](https://goframe.org/docs/components/net-gclient.md)：GoFrame框架中net/gclient HTTP客户端组件的导航入口与核心特性概览，介绍Client对象的创建方式（New、NewWithTimeout、NewWithHttpClient及Clone）、链式请求、超时与重试、拦截器中…
- [IPv4工具-gipv4](https://goframe.org/docs/components/network-gipv4.md)：GoFrame 框架中 net/gipv4 网络地址工具组件的完整使用参考文档，全面介绍 IPv4 地址合法性校验与主机端口解析及网段提取（Validate、ParseAddress、GetSegment）、大端序与小端序无符号整型双向转…
- [HTTP服务-ghttp](https://goframe.org/docs/components/net-ghttp.md)：GoFrame框架中net/ghttp HTTP服务端组件的导航桥接与核心能力概览，涵盖多实例管理、规范路由与分组/域名路由、中间件与Hook机制、请求参数绑定与校验、自动化OpenAPIv3接口文档、Session会话、静态文件服务、平…
- [IPv6工具-gipv6](https://goframe.org/docs/components/network-gipv6.md)：GoFrame 框架中 net/gipv6 轻量级网络地址工具组件的完整使用说明，详细介绍 Validate(ip string) bool 方法基于正则表达式对标准完整八组十六进制格式以及前缀、中间、后缀等各类双冒号零压缩格式 IPv6…
- [接口文档-goai](https://goframe.org/docs/components/net-goai.md)：GoFrame框架中net/goai OpenAPIv3接口文档生成组件的完整介绍与独立使用指南，详解goai.New()、goai.Config全部配置字段（含CommonRequest、CommonResponse、IgnorePkg…
- [服务注册发现-gsvc](https://goframe.org/docs/components/net-gsvc.md)：GoFrame框架中net/gsvc服务注册与发现抽象组件的详细介绍与导航桥接页，梳理Registry、Registrar、Discovery、Watcher接口定义以及LocalService、Endpoint、Endpoints与Me…
- [负载均衡-gsel](https://goframe.org/docs/components/net-gsel.md)：GoFrame框架中net/gsel负载均衡选择器抽象组件的详细介绍与导航桥接页，涵盖Builder、Selector、Node、DoneFunc核心接口与全局配置，以及内置轮询（RoundRobin）、随机（Random）、加权（Wei…
- [链路跟踪-gtrace](https://goframe.org/docs/components/net-gtrace.md)：GoFrame框架中net/gtrace分布式链路跟踪组件的详细介绍与导航桥接页，概述基于OpenTelemetry封装的Tracer与Span管理、TraceID/SpanID提取与自定义注入、Baggage跨链路透传、Carrier传…
