---
title: "通用编解码-gjson"
url: "https://goframe.org/组件列表/编码解码/通用编解码-gjson"
markdown_url: "https://goframe.org/组件列表/编码解码/通用编解码-gjson.md"
locale: "zh-Hans"
version: "2.2.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "gjson 模块实现了强大的数据编码/解析功能，支持数据层级检索、动态创建修改 Json 对象，并支持常见数据格式的解析和转换等特点。"
---

# 通用编解码-gjson

`gjson` 模块实现了强大的数据编码/解析功能，支持数据层级检索、动态创建修改 `Json` 对象，并支持常见数据格式的解析和转换等特点。

特点：

1. 支持数据层级检索；
2. 支持运行时数据修改；
3. 支持动态创建层级数据结构，并转换为支持的数据格式；
4. 支持 `JSON`、 `XML`、 `INI`、 `YAML/YML`、 `TOML`、 `PROPERTIES`、 `Struct` 数据格式相互转换；

需要注意 `gjson` 包支持多种数据格式的读取、写入和转换，不仅仅针对 `json` 格式。

## **使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gjson"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)
