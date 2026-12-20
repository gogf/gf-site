---
title: "编码解码"
url: "https://goframe.org/docs/components/encoding"
markdown_url: "https://goframe.org/docs/components/encoding.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2024-11-04"
updated: "2026-12-18"
description: "全面概览 GoFrame 框架 encoding 编码解码模块下的全部 13 个子包，涵盖 JSON、XML、YAML、TOML、INI、Properties 等结构化数据格式解析与互转，以及 Binary 二进制字节序、BASE64、URL、HTML 转义、经典 Hash 算法、多字符集转换与 Zlib/GZip/Zip 压缩解压组件，助力开发者按场景快速选型。"
keywords: ["GoFrame", "GoFrame框架", "编码解码", "encoding", "gjson", "gbinary", "gbase64", "ghash", "ghtml", "gurl", "gxml", "gini", "gyaml", "gtoml", "gproperties", "gcharset", "gcompress", "数据格式转换"]
---

# 编码解码

## 概览

`GoFrame` 的 `encoding` 模块提供了 **13 个**独立且可组合的编码解码子包，完整覆盖结构化配置/数据格式编解码（`JSON`、`XML`、`YAML`、`TOML`、`INI`、`Properties`）、传输与文本安全编码（`Binary`、`BASE64`、`URL`、`HTML`）、非加密哈希摘要（`Hash`）、多语言字符集转换（`Charset`）以及数据与归档压缩解压（`Zlib`/`GZip`/`Zip`）。

## 13 个子包全景一览

| 子包 | 文档入口 | 核心能力 | 典型适用场景 |
| --- | --- | --- | --- |
| `gjson` | [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson) | 统一封装 `JSON`/`XML`/`YAML`/`TOML`/`INI`/`Properties` 解析、层级路径检索、动态修改与多格式互转 | 复杂嵌套数据访问、动态配置操作、跨格式数据转换 |
| `gbinary` | [二进制编解码-gbinary](https://goframe.org/docs/components/encoding-gbinary) | 基础类型与 `[]byte` 双向转换，支持默认小端序（`Le*`）、大端序（`Be*`）、字节补齐及按位（`Bit`）编解码 | TCP/UDP 网络协议帧编解码、二进制文件格式解析 |
| `gbase64` | [BASE64编解码-gbase64](https://goframe.org/docs/components/encoding-gbase64) | 标准 `BASE64` 字节、字符串与文件内容编解码，提供常规与 `Must*` 快捷接口 | 二进制数据文本化传输、图片/证书编码、HTTP Basic 认证 |
| `ghash` | [经典哈希函数-ghash](https://goframe.org/docs/components/encoding-ghash) | 提供多种经典 32 位与 64 位非加密哈希算法（如 `BKDR`、`DJB`、`FNV`、`AP`、`RS`、`SDBM`、`PJW` 等） | 哈希分片、布隆过滤器、内存索引与轻量级数据指纹 |
| `ghtml` | [HTML编解码-ghtml](https://goframe.org/docs/components/encoding-ghtml) | `HTML` 标签剥离、实体与特殊字符转义/还原，以及 `Map`/`Struct` 字符串字段批量就地转义 | Web 输出 XSS 防护、富文本纯文本提取、表单字段安全清洗 |
| `gurl` | [URL编解码-gurl](https://goframe.org/docs/components/encoding-gurl) | `URL` 编码/解码（`Encode`/`Decode`/`RawEncode`/`RawDecode`）、查询参数拼接与 `URL` 组件解析 | HTTP 查询串构建、回调地址编解码、URI 拆分解析 |
| `gxml` | [XML编解码-gxml](https://goframe.org/docs/components/encoding-gxml) | `XML` 与 `map[string]any` 双向编解码，以及 `XML` 转 `JSON` | 第三方 XML 接口（如支付回调、SOAP）解析与报文生成 |
| `gini` | [INI编解码-gini](https://goframe.org/docs/components/encoding-gini) | `INI` 格式数据解码、编码以及向 `JSON` 转换 | 传统 `.ini` 配置文件读写与迁移 |
| `gyaml` | [YAML编解码-gyaml](https://goframe.org/docs/components/encoding-gyaml) | 基于 `go.yaml.in/yaml/v3`（`YAML 1.2`）提供编码、缩进编码、`Map`/结构体解码与转 `JSON` | 应用配置文件、Kubernetes/CI 清单解析与生成 |
| `gtoml` | [TOML编解码-gtoml](https://goframe.org/docs/components/encoding-gtoml) | `TOML` 格式数据解码、编码以及向 `JSON` 转换 | `.toml` 配置文件读写与结构化解析 |
| `gproperties` | [Properties编解码-gproperties](https://goframe.org/docs/components/encoding-gproperties) | `Java` 风格 `.properties` 文件的 `UTF-8` 解析、点分键名与嵌套 `map` 互转及转 `JSON` | 跨语言配置中心、Java 生态 `.properties` 配置兼容 |
| `gcharset` | [字符集转换-gcharset](https://goframe.org/docs/components/encoding-gcharset) | 常见中文、日文、韩文、Unicode 及 ISO/Windows 字符集之间的双向转码 | 历史系统 GBK/GB18030/Big5 文件或接口转 `UTF-8` |
| `gcompress` | [压缩/解压-gcompress](https://goframe.org/docs/components/encoding-gcompress) | `Zlib` 内存压缩、`GZip` 内存/流/文件压缩解压、`Zip` 多路径文件目录归档与安全解压（防 `Zip Slip`） | 传输报文压缩、日志归档、文件批量打包下载与安全解压 |

## 选型建议

- **多格式统一处理与按路径动态读写**：优先使用 [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson)，其内部已集成 `gxml`、`gyaml`、`gtoml`、`gini` 与 `gproperties`，支持自动识别格式并以统一的层级路径 API 读取或互转。
- **单一格式轻量编解码或结构体标签映射**：若只需针对某一特定格式进行序列化/反序列化（例如使用结构体 `yaml` 标签），可直接引入对应的专项包（`gyaml`、`gxml`、`gtoml`、`gini`、`gproperties`）。
- **传输协议、安全转义与压缩**：按场景分别选用 `gbinary`（字节序/位操作）、`gbase64`、`gurl`、`ghtml`（XSS 转义）、`gcharset`（字符集转码）、`gcompress`（`Zlib`/`GZip`/`Zip`）或 `ghash`（非加密哈希；如需密码学哈希或加解密请参见 [加密解密](https://goframe.org/docs/components/crypto)）。

## 组件列表

## 目录导航

- **[通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson.md)** (8 篇)：GoFrame框架中的gjson模块，它提供了强大的数据编码和解析功能，支持多种数据格式的相互转换，包括JSON、XML、INI、YAML、TOML等。gjson模块特别适合需要进行数据层级检索和动态创建或修改数据对象的场景，同时它还支持…
- [二进制编解码-gbinary](https://goframe.org/docs/components/encoding-gbinary.md)：详细介绍 GoFrame 框架 encoding/gbinary 包的二进制数据编解码功能，支持各种基础数据类型与字节切片之间的双向转换及按位操作，广泛应用于网络协议通信与二进制文件处理。涵盖默认小端序方法族（Encode、EncodeB…
- [BASE64编解码-gbase64](https://goframe.org/docs/components/encoding-gbase64.md)：详细介绍 GoFrame 框架 encoding/gbase64 组件的 BASE64 编解码能力，封装 Go 标准库 base64.StdEncoding，提供面向字节切片、字符串与本地文件的全部 13 个公开编解码接口及其 Must*…
- [经典哈希函数-ghash](https://goframe.org/docs/components/encoding-ghash.md)：经典哈希函数在Go语言中的实现，并提供了用于uint32及uint64类型的哈希函数的使用方式。通过GoFrame框架，用户可以更高效地实现哈希功能，文档中包括了详细的接口文档和基准测试结果，帮助用户优化和理解编码性能。同时，通过简单的重…
- [HTML编解码-ghtml](https://goframe.org/docs/components/encoding-ghtml.md)：详细介绍 GoFrame 框架 encoding/ghtml 组件的 HTML 内容处理与转义功能，涵盖 StripTags 标签剥离、Entities 与 EntitiesDecode 实体编解码、SpecialChars 与…
- [URL编解码-gurl](https://goframe.org/docs/components/encoding-gurl.md)：GoFrame 框架中 encoding/gurl 组件的完整使用文档，提供 URL 编解码、RFC 3986 原始编解码、查询参数构建与 URL 组件解析能力。涵盖 Encode、Decode、RawEncode、RawDecode、B…
- [XML编解码-gxml](https://goframe.org/docs/components/encoding-gxml.md)：GoFrame 框架中 encoding/gxml 组件的完整使用文档，基于 github.com/clbanning/mxj/v2 提供 XML 数据的解析、编码、缩进格式化、特殊字符转义及 JSON 转换能力。涵盖 Decode、De…
- [INI编解码-gini](https://goframe.org/docs/components/encoding-gini.md)：GoFrame 框架中 encoding/gini 组件的完整使用文档，提供 INI 格式数据的解析、编码与 JSON 转换能力。详细介绍 Decode（要求包含 [section] 节头、支持 ; 与 # 注释、键值含等号及末行无换行符…
- [YAML编解码-gyaml](https://goframe.org/docs/components/encoding-gyaml.md)：GoFrame 框架 encoding/gyaml 组件的完整使用文档，提供 YAML 格式数据的编码、缩进编码、Map 解码、结构体反序列化与 JSON 转换能力。详细介绍 Encode、EncodeIndent、Decode、Deco…
- [TOML编解码-gtoml](https://goframe.org/docs/components/encoding-gtoml.md)：GoFrame 框架中 encoding/gtoml 组件的完整使用文档，基于 github.com/BurntSushi/toml 提供 TOML 格式数据的编码、解码、结构体反序列化及 JSON 转换能力。详细介绍 Encode、De…
- [字符集转换-gcharset](https://goframe.org/docs/components/encoding-gcharset.md)：GoFrame 框架中 encoding/gcharset 字符集转换组件的完整使用文档，基于 golang.org/x/text/encoding/ianaindex 支持中文（GBK/GB18030/GB2312/Big5）、日文、韩…
- [压缩/解压-gcompress](https://goframe.org/docs/components/encoding-gcompress.md)：详细介绍 GoFrame 框架 encoding/gcompress 模块的数据压缩与解压缩能力，全面支持 Zlib 内存编解码、GZip 内存/流/文件压缩解压以及 Zip 单路径/多路径文件与目录归档压缩及按前缀解压。涵盖全部 12…
- [Properties编解码-gproperties](https://goframe.org/docs/components/encoding-gproperties.md)：GoFrame 框架中 encoding/gproperties 组件的完整使用文档，提供 .properties 格式数据的解码、编码与 JSON 转换能力。涵盖 Decode（基于 magiconair/properties 按…
