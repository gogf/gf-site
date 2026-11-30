---
title: "SameSite"
url: "https://goframe.org/en/docs/web/senior-same-site"
markdown_url: "https://goframe.org/en/docs/web/senior-same-site.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2024-11-24"
description: "Set the SameSite attribute in servers built with the GoFrame framework. Through detailed code examples, you can learn how to configure SameSite to ensure cookie security, especially when dealing with cross-site requests of different protocols in Chrome 89 and later versions."
keywords: ["SameSite Settings", "GoFrame", "cookie", "chrome89", "protocol", "cross-site request", "http", "secure", "GoFrame framework", "server configuration"]
---

# SameSite

## Introduction to SameSite

### Reference Documents

[https://web.dev/samesite-cookies-explained/](https://web.dev/samesite-cookies-explained/)

[https://web.dev/samesite-cookie-recipes/](https://web.dev/samesite-cookie-recipes/)

[https://web.dev/schemeful-samesite/](https://web.dev/schemeful-samesite/)

### Beginning with Chrome89, different protocols are also considered cross-site requests

[https://www.chromestatus.com/feature/5096179480133632](https://www.chromestatus.com/feature/5096179480133632)

## How to Set?

```go
func main() {
    s := g.Server()
    s.BindHandler("/", func(r *ghttp.Request) {
        r.Cookie.SetHttpCookie(&http.Cookie{
            Name:     "test",
            Value:    "1234",
            Secure:   true,
            SameSite: http.SameSiteNoneMode,// Custom SameSite, used together with secure
        })
    })
    s.SetAddr("127.0.0.1:8080")
    s.Run()
}
```
