---
title: "gcharset (字符集转换)"
url: "https://goframe.org/模块列表/编码解码/gcharset -字符集转换"
markdown_url: "https://goframe.org/模块列表/编码解码/gcharset -字符集转换.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "强大的字符编码转换模块。"
---

# gcharset (字符集转换)

强大的字符编码转换模块。

支持的字符集:

1. 中文 : `GBK/GB18030/GB2312/Big5`
2. 日文 : `EUCJP/ISO2022JP/ShiftJIS`
3. 韩文 : `EUCKR`
4. Unicode : `UTF-8/UTF-16/UTF-16BE/UTF-16LE`
5. 其他编码 : `macintosh/IBM*/Windows*/ISO-*`

**使用方式**：

```go
import "github.com/gogf/gf/encoding/gcharset"

```

**接口文档**：

[https://godoc.org/github.com/gogf/gf/encoding/gcharset](https://godoc.org/github.com/gogf/gf/encoding/gcharset)

**使用示例**：

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/encoding/gcharset"
)

func main() {
    src        := "~{;(<dR;:x>F#,6@WCN^O`GW!#"
    srcCharset := "GB2312"
    dstCharset := "UTF-8"
    str, err := gcharset.Convert(dstCharset, srcCharset, src)
    if err != nil {
        panic(err)
    }
    fmt.Println(str)
}

```

执行后，终端输出结果为：

```html
花间一壶酒，独酌无相亲。

```
