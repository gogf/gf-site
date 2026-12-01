---
title: "HTTPClient-常见问题"
url: "https://goframe.org/WEB服务开发/HTTPClient/HTTPClient-常见问题"
markdown_url: "https://goframe.org/WEB服务开发/HTTPClient/HTTPClient-常见问题.md"
locale: "zh-Hans"
version: "2.3.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "invalid semicolon separator in query"
---

# HTTPClient-常见问题

## `invalid semicolon separator in query`

**问题原因**：默认 **表单请求** 中带 `;` 字符是非法的（需要 `urlencode`）。

**错误示例**：

```bash
curl localhost:8000/Execute -d '{
    "Component": "mysql",
    "ResourceId": "cdb-gy6hm0ee",
    "Port": 6379,
    "SQL": "show databases;",
    "UserName": "root",
    "Password": ""
}'
```

**修复示例**：

提交请求的时候需要注明 `ContentType`，例如这里应当标明是 `JSON` 请求。

```bash
curl -X POST -H "Content-Type: application/json" localhost:8000/Execute -d '{
    "Component": "mysql",
    "ResourceId": "cdb-gy6hm0ee",
    "Port": 6379,
    "SQL": "show databases;",
    "UserName": "root",
    "Password": ""
}'
```
