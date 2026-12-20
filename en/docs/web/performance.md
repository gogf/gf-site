---
title: "Performance"
url: "https://goframe.org/en/docs/web/performance"
markdown_url: "https://goframe.org/en/docs/web/performance.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server"
published: "2024-11-24"
updated: "2026-12-18"
description: "Performance benchmark reference for GoFrame's HTTP Server (ghttp) component and instructions for running local micro-benchmarks. Links to the official TechEmpower Framework Benchmarks portal and Round 23 composite results, clearly annotates historical Round 21 (2022) reference screenshots, and shows how to run built-in net/ghttp benchmarks."
keywords: ["GoFrame", "GoFrame Framework", "Performance Testing", "Benchmark", "TechEmpower", "Round 23", "HTTP Server", "ghttp", "Modular Framework", "Low Coupling", "Development Framework", "Performance Report", "Third-party Testing", "Go Framework", "Micro-benchmark"]
---

# Performance

## About Performance Testing

Note that `GoFrame` is a modular, loosely coupled enterprise development framework, and `HTTP Server` (`net/ghttp`) is only one of its core components.

This page presents performance testing references for `HTTP Server` based on neutral, third-party benchmark reports from `TechEmpower Framework Benchmarks`.

## Latest Third-Party Benchmark Reports

- **Official TechEmpower Benchmarks Portal (always links to the latest official round and continuous runs)**: [https://www.techempower.com/benchmarks/](https://www.techempower.com/benchmarks/)
- **TechEmpower Round 23 (released in 2025) Composite Results**: [https://www.techempower.com/benchmarks/#section=data-r23&test=composite](https://www.techempower.com/benchmarks/#section=data-r23&test=composite)

On the `TechEmpower` portal, you can filter by language (such as `Go`), classification (`Full-stack` / `Micro` / `Platform`), and individual workloads (`JSON`, `Plaintext`, `Fortunes`, `Single/Multiple Queries`, etc.) to view up-to-date comparisons across frameworks.

## Historical Reference Snapshots (Round 21, 2022)

:::note
The two screenshots below are historical snapshots from `TechEmpower Framework Benchmarks Round 21` (`2022`, early `GoFrame v2`) kept for historical reference. Because both the `Go` runtime and `GoFrame` continue to evolve, please check the official `TechEmpower` links above for the latest benchmark figures.
:::

### All Frameworks/Components Composite Reference (Round 21)

![](https://goframe.org/markdown/fbf3b624474544cc94df0add4320026e.png)

### Go Frameworks/Components Reference (Round 21)

![](https://goframe.org/markdown/e8d28499739545684c4637aedcebcae0.png)

## Running Local `net/ghttp` Micro-Benchmarks

To evaluate `ghttp` routing, parameter parsing, and request handling performance on your own hardware and `Go` version, run the built-in benchmarks directly in the `GoFrame` repository:

```bash
go test -bench=. -benchmem ./net/ghttp/...
```
