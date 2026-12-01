---
title: "缓存管理-Redis缓存"
url: "https://goframe.org/核心组件-重点/缓存管理/缓存管理-Redis缓存"
markdown_url: "https://goframe.org/核心组件-重点/缓存管理/缓存管理-Redis缓存.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "GF 框架通过社区模块提供了 gcache 的 Redis 缓存适配实现，仓库地址： https://github.com/gogf/gcache-adapter 使用方式请参考仓库 README 介绍。"
---

# 缓存管理-Redis缓存

`GF` 框架通过社区模块提供了 `gcache` 的 `Redis` 缓存适配实现，仓库地址： [https://github.com/gogf/gcache-adapter](https://github.com/gogf/gcache-adapter) 使用方式请参考仓库 `README` 介绍。

`Redis` 缓存在多节点保证缓存的数据一致性时非常有用，特别是 `Session` 共享, 数据库查询缓存等场景中。其中，数据库ORM也内置支持了缓存适配功能，具体示例请参考： [ORM链式操作-查询缓存](https://goframe.org/核心组件-重点/数据库ORM/ORM链式操作-重点/ORM链式操作-查询缓存) 章节。
