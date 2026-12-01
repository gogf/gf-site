---
title: "SameSite 设置"
url: "https://goframe.org/WEB服务开发/高级特性/SameSite 设置"
markdown_url: "https://goframe.org/WEB服务开发/高级特性/SameSite 设置.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "SameSite 介绍"
---

# SameSite 设置

## SameSite 介绍

### 参考文档

[https://web.dev/samesite-cookies-explained/](https://web.dev/samesite-cookies-explained/)

[https://web.dev/samesite-cookie-recipes/](https://web.dev/samesite-cookie-recipes/)

[https://web.dev/schemeful-samesite/](https://web.dev/schemeful-samesite/)

### chrome89开始协议不同也属于跨站请求

[https://www.chromestatus.com/feature/5096179480133632](https://www.chromestatus.com/feature/5096179480133632)

## 如何设置？

```go
func main() {
    s := g.Server()
    s.BindHandler("/", func(r *ghttp.Request) {
        r.Cookie.SetHttpCookie(&http.Cookie{
            Name:     "test",
            Value:    "1234",
            Secure:   true,
            SameSite: http.SameSiteNoneMode,// 自定义samesite，配合secure一起使用
        })
    })
    s.SetAddr("127.0.0.1:8080")
    s.Run()
}
```
