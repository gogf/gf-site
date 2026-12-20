---
title: "负载均衡-gsel"
url: "https://goframe.org/docs/components/net-gsel"
markdown_url: "https://goframe.org/docs/components/net-gsel.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件"
published: "2026-12-18"
updated: "2026-12-18"
description: "GoFrame框架中net/gsel负载均衡选择器抽象组件的详细介绍与导航桥接页，涵盖Builder、Selector、Node、DoneFunc核心接口与全局配置，以及内置轮询（RoundRobin）、随机（Random）、加权（Weight）和最小连接数（LeastConnection）四种负载均衡算法说明。"
keywords: ["GoFrame", "GoFrame框架", "gsel", "负载均衡", "Load Balancing", "Selector", "Builder", "Node", "DoneFunc", "RoundRobin", "Random", "Weight", "LeastConnection", "轮询", "随机", "加权", "最小连接数", "微服务", "网络组件"]
---

# 负载均衡-gsel

## 基本介绍

`gsel` 组件位于 `github.com/gogf/gf/v2/net/gsel`，提供 `GoFrame` 统一的客户端负载均衡选择器（`Selector`）抽象及多种内置调度算法。`gsel` 与 `gsvc` 服务发现协同工作，被直接集成在 `gclient`（`HTTP` 客户端）与 `grpcx`（`gRPC` 客户端）中，同时也支持开发者实现自定义的 `Builder` 与 `Selector` 策略。

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gsel](https://pkg.go.dev/github.com/gogf/gf/v2/net/gsel)

关于微服务与 `HTTP` 场景下负载均衡的完整配置与自定义算法示例，请参考 [服务负载均衡](https://goframe.org/docs/micro-service/load-balance) 章节。

## 核心接口与全局管理

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| `Builder` | 接口 | 负载均衡器构造接口，定义 `Name() string` 与 `Build() Selector`，用于在运行时按需构建 `Selector` 实例。 |
| `Selector` | 接口 | 节点选择器接口，定义 `Pick(ctx) (node Node, done DoneFunc, err error)`（选取目标节点并返回请求完成回调）与 `Update(ctx, nodes Nodes) error`（刷新可用节点列表）。 |
| `Node` / `Nodes` | 接口 / 切片 | 封装候选服务节点信息，提供 `Service() gsvc.Service` 与 `Address() string`；`Nodes` 提供 `String()` 格式化方法。 |
| `DoneFunc` / `DoneInfo` / `DoneInfoMD` | 回调 / 结构体 / 接口 | 单次请求结束后的回调机制，用于通知选择器本次调用的错误、收发状态、尾部元数据与服务端负载信息（例如最小连接数算法在回调中释放并发计数）。 |
| `SetBuilder` / `GetBuilder` | 全局函数 | 设置或获取进程全局默认负载均衡构造器；默认采用轮询算法 `NewBuilderRoundRobin()`。 |

## 内置 4 种负载均衡算法

`gsel` 内置以下 `4` 种开箱即用的负载均衡算法：

| 算法类型 | Builder 构造方法 | Selector 构造方法 | 策略名称（`Name()`） | 调度特点 |
| --- | --- | --- | --- | --- |
| 轮询（默认） | `gsel.NewBuilderRoundRobin()` | `gsel.NewSelectorRoundRobin()` | `BalancerRoundRobin` | 按顺序依次轮流分配请求到每个候选节点，分发均匀。 |
| 随机 | `gsel.NewBuilderRandom()` | `gsel.NewSelectorRandom()` | `BalancerRandom` | 在当前可用节点列表中均匀随机选取一个目标节点。 |
| 加权随机 | `gsel.NewBuilderWeight()` | `gsel.NewSelectorWeight()` | `BalancerWeight` | 从节点关联服务的元数据读取 `gsvc.MDWeight`（键名 `weight`）整型权重值，按权重比例随机分配流量。 |
| 最小连接数 | `gsel.NewBuilderLeastConnection()` | `gsel.NewSelectorLeastConnection()` | `BalancerLeastConnection` | 维护每个节点当前进行中的并发请求计数（`inflight`），优先选择连接数最少的节点，并在调用 `done` 回调时自动递减计数。 |

## 相关文档

- [服务负载均衡](https://goframe.org/docs/micro-service/load-balance)
- [服务注册发现-gsvc](https://goframe.org/docs/components/net-gsvc)
- [HTTPClient-服务发现与负载均衡](https://goframe.org/docs/web/http-client-discovery)
