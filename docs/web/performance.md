---
title: "性能测试"
url: "https://goframe.org/docs/web/performance"
markdown_url: "https://goframe.org/docs/web/performance.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍GoFrame框架HTTP Server（ghttp）组件的第三方性能基准测试参考与本地微基准测试方法。提供TechEmpower Framework Benchmarks官方最新测试门户及Round 23综合报告入口，标注历史Round 21测试截图的对应轮次与时间，并说明如何在本地运行net/ghttp内置基准测试。"
keywords: ["GoFrame", "GoFrame框架", "性能测试", "基准测试", "TechEmpower", "Round 23", "HTTP Server", "ghttp", "模块化框架", "低耦合", "基础开发框架", "性能报告", "第三方测试", "Go框架", "微基准测试"]
---

# 性能测试

## 关于性能测试

需要注意，`GoFrame` 框架是一个模块化、低耦合的基础开发框架，`HTTP Server`（`net/ghttp`）只是其中一个核心组件。

这里仅展示 `HTTP Server` 的性能测试参考，具体排名与指标以中立的第三方权威基准测试平台（`TechEmpower Framework Benchmarks`）最新轮次报告为准。

## 最新第三方基准测试报告

- **TechEmpower 官方基准测试门户（始终展示最新正式轮次与持续构建结果）**：[https://www.techempower.com/benchmarks/](https://www.techempower.com/benchmarks/)
- **TechEmpower Round 23（2025 年发布）综合评分报告**：[https://www.techempower.com/benchmarks/#section=data-r23&test=composite](https://www.techempower.com/benchmarks/#section=data-r23&test=composite)

在 `TechEmpower` 网站上可以按语言（如筛选 `Go`）、分类（`Full-stack` / `Micro` / `Platform`）以及测试场景（`JSON`、`Plaintext`、`Fortunes`、`Single/Multiple Queries` 等）实时查看并对比不同框架的表现。

## 历史测试截图参考（Round 21，2022 年）

:::note
以下两张历史截图采集自 `TechEmpower Framework Benchmarks Round 21`（`2022` 年，`GoFrame v2` 早期版本），仅作历史趋势参考。随着 `Go` 运行时及 `GoFrame` 版本持续演进，最新性能数据请直接查阅上方 `TechEmpower` 官方最新轮次报告。
:::

### 全框架/组件综合性能参考（Round 21）

![](https://goframe.org/markdown/fbf3b624474544cc94df0add4320026e.png)

### Go 框架/组件性能参考（Round 21）

![](https://goframe.org/markdown/e8d28499739545684c4637aedcebcae0.png)

## 本地运行 `net/ghttp` 微基准测试

如果希望在自己的目标硬件与 `Go` 版本环境下评估 `ghttp` 的路由匹配、参数解析与请求处理性能，可以直接在 `GoFrame` 源码仓库中运行内置的基准测试：

```bash
go test -bench=. -benchmem ./net/ghttp/...
```
