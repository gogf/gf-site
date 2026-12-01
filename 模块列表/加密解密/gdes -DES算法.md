---
title: "gdes (DES算法)"
url: "https://goframe.org/模块列表/加密解密/gdes -DES算法"
markdown_url: "https://goframe.org/模块列表/加密解密/gdes -DES算法.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "DES算法。"
---

# gdes (DES算法)

DES算法。

**使用方式**：

```go
import "github.com/gogf/gf/crypto/gdes"

```

**接口文档**：

[https://godoc.org/github.com/gogf/gf/crypto/gdes](https://godoc.org/github.com/gogf/gf/crypto/gdes)

**关于 `gdes` 包中的补位说明：**

**`gdes` 包中补位方式支持： `PKCS5PADDING`、 `NOPADDING` 两种方式，当使用 `NOPADDING` 方式时需要自定义补位方法。**

**关于gdes包中的密钥的说明：**

**当使用三倍长的DES算法时，密钥为16字节时，key3等于key1。**
