---
title: "字符集转换-gcharset"
url: "https://goframe.org/docs/components/encoding-gcharset"
markdown_url: "https://goframe.org/docs/components/encoding-gcharset.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架中 encoding/gcharset 字符集转换组件的完整使用文档，基于 golang.org/x/text/encoding/ianaindex 支持中文（GBK/GB18030/GB2312/Big5）、日文、韩文、Unicode 及多种国际字符集的相互转换。详细介绍 Supported、Convert、ToUTF8 与 UTF8To 四个公开接口、参数顺序、GB2312 别名规则及完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "gcharset", "字符集转换", "字符编码转换", "Convert", "ToUTF8", "UTF8To", "Supported", "UTF-8", "GBK", "GB2312", "GB18030", "Big5", "ianaindex", "编码解码", "国际化"]
---

# 字符集转换-gcharset

## 基本介绍

`GoFrame` 框架提供了字符编码转换组件 `gcharset`，底层基于 `golang.org/x/text/encoding` 与 `ianaindex.MIB` 实现，支持常见国际字符集之间的相互转换。

**支持的常见字符集**：

| 编码 | 字符集 |
| --- | --- |
| **中文** | `GBK/GB18030/GB2312/Big5` |
| **日文** | `EUCJP/ISO2022JP/ShiftJIS` |
| **韩文** | `EUCKR` |
| **Unicode** | `UTF-8/UTF-16/UTF-16BE/UTF-16LE` |
| **其他编码** | `macintosh/IBM*/Windows*/ISO-*` |

**使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gcharset"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gcharset](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gcharset)

## 接口列表

| 方法签名 | 说明 |
| --- | --- |
| `Supported(charset string) bool` | 判断指定的字符集名称 `charset` 是否受支持（会先处理内置别名，再通过 `ianaindex.MIB.Encoding` 查找）。 |
| `Convert(dstCharset string, srcCharset string, src string) (dst string, err error)` | 将字符串 `src` 从源字符集 `srcCharset` 转换为目标字符集 `dstCharset`；若 `dstCharset == srcCharset` 则直接返回原字符串。 |
| `ToUTF8(srcCharset string, src string) (dst string, err error)` | 便捷方法，等价于 `Convert("UTF-8", srcCharset, src)`，将 `src` 从 `srcCharset` 转换为 `UTF-8`。 |
| `UTF8To(dstCharset string, src string) (dst string, err error)` | 便捷方法，等价于 `Convert(dstCharset, "UTF-8", src)`，将 `UTF-8` 编码的 `src` 转换为 `dstCharset`。 |

## 使用说明与注意事项

1. **`Convert` 参数顺序**：`Convert(dstCharset, srcCharset, src)` 的**第一个参数是目标字符集**，第二个参数是源字符集。若源与目标均非 `UTF-8`，内部会自动以 `UTF-8` 作为中转编码完成两段转换。
2. **失败时的返回值行为**：
   - 当 `srcCharset` 或 `dstCharset` 不被支持时，`Convert` 会返回原字符串 `src` 以及错误码为 `gcode.CodeInvalidParameter` 的错误。
   - 当编码或解码转换流发生错误时，返回空字符串 `""` 与包装后的错误。
3. **`GB2312` 别名注意事项**：
   - `gcharset` 内置别名表将 `GB2312`、`gb2312`、`HZGB2312`、`hzgb2312` 统一映射为 `HZ-GB-2312`（即以 `~{...~}` 转义表示汉字的 7-bit 编码）。
   - 如果需要转换传统中文 `Windows` 或网页中常见的双字节二进制 `GB2312` / `EUC-CN` 内容，建议将字符集名称指定为 `GBK` 或 `GB18030`（二者均向后兼容二进制 `GB2312`）。

## 使用示例

### 1. 检测字符集是否支持（`Supported`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gcharset"
)

func main() {
	fmt.Println("UTF-8:", gcharset.Supported("UTF-8"))
	fmt.Println("GBK:", gcharset.Supported("GBK"))
	fmt.Println("GB2312:", gcharset.Supported("GB2312"))
	fmt.Println("Big5:", gcharset.Supported("Big5"))
	fmt.Println("UTF-80:", gcharset.Supported("UTF-80"))
}
```

执行后，输出结果为：

```text
UTF-8: true
GBK: true
GB2312: true
Big5: true
UTF-80: false
```

### 2. 任意字符集互转（`Convert`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gcharset"
)

func main() {
	var (
		src        = "~{;(<dR;:x>F#,6@WCN^O`GW!#"
		srcCharset = "GB2312"
		dstCharset = "UTF-8"
	)
	str, err := gcharset.Convert(dstCharset, srcCharset, src)
	if err != nil {
		panic(err)
	}
	fmt.Println("GB2312 -> UTF-8:", str)

	// 支持任意两种非 UTF-8 字符集之间互转（内部通过 UTF-8 中转）
	big5Str := "Hello \xb1`\xa5\u03b0\xea\xa6r\xbc\u0437\u01e6r\xc5\xe9\xaa\xed"
	gbkStr, err := gcharset.Convert("GBK", "Big5", big5Str)
	if err != nil {
		panic(err)
	}
	utf8Str, err := gcharset.ToUTF8("GBK", gbkStr)
	if err != nil {
		panic(err)
	}
	fmt.Println("Big5 -> GBK -> UTF-8:", utf8Str)
}
```

执行后，输出结果为：

```text
GB2312 -> UTF-8: 花间一壶酒，独酌无相亲。
Big5 -> GBK -> UTF-8: Hello 常用國字標準字體表
```

### 3. `UTF-8` 便捷互转（`UTF8To` 与 `ToUTF8`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gcharset"
)

func main() {
	origin := "花间一壶酒，独酌无相亲。"

	// UTF-8 转为 GBK
	gbkStr, err := gcharset.UTF8To("GBK", origin)
	if err != nil {
		panic(err)
	}
	fmt.Printf("GBK bytes length: %d\n", len(gbkStr))

	// GBK 转回 UTF-8
	utf8Str, err := gcharset.ToUTF8("GBK", gbkStr)
	if err != nil {
		panic(err)
	}
	fmt.Println("ToUTF8:", utf8Str)
}
```

执行后，输出结果为：

```text
GBK bytes length: 24
ToUTF8: 花间一壶酒，独酌无相亲。
```

## 相关组件

- [XML编解码-gxml](https://goframe.org/docs/components/encoding-gxml)
- [URL编解码-gurl](https://goframe.org/docs/components/encoding-gurl)
- [HTML编解码-ghtml](https://goframe.org/docs/components/encoding-ghtml)
- [BASE64编解码-gbase64](https://goframe.org/docs/components/encoding-gbase64)
