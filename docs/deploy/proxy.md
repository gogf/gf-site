---
title: "代理部署"
url: "https://goframe.org/docs/deploy/proxy"
markdown_url: "https://goframe.org/docs/deploy/proxy.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "项目部署"
category: "项目部署"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍使用 Nginx 作为反向代理前端接入层部署 GoFrame v2 应用的完整方案。配置对齐脚手架默认的 resource/public 静态资源目录，提供按后缀与按目录动静分离、WebSocket 协议升级透传、X-Forwarded-Proto 协议转发，以及结合 ghttp.Request.GetClientIp() 与 GetSchema() 的客户端真实 IP 安全透传最佳实践。"
keywords: ["代理部署", "GoFrame", "GoFrame框架", "反向代理", "Nginx", "静态文件", "resource/public", "WebServer", "动态请求", "负载均衡", "WebSocket", "X-Forwarded-For", "X-Forwarded-Proto", "GetClientIp", "GetSchema", "真实IP"]
---

# 代理部署

代理部署即在应用前方部署一层专业的第三方 `WebServer`（如 `Nginx`）统一接入所有外部流量，将静态资源直接由前端代理处理，将动态请求按策略转发至后端的一个或多个 `GoFrame` 应用实例。这种模式广泛应用于生产环境中的动静分离、多域名与 `HTTPS/TLS` 证书统一管理、负载均衡及限流防护等场景。

虽然 `GoFrame` 内置的 `HTTP Server` 也支持提供静态文件服务，但在大并发静态资源缓存、压缩、连接复用与边缘安全治理方面，专业的 `Nginx` 更加成熟高效，因此生产环境推荐通过 `Nginx` 进行代理部署。

## `Nginx`

下面以 `Nginx` 为例，介绍动静分离、`WebSocket` 反向代理以及客户端真实 IP / 协议头安全透传的推荐配置。

> 在 `GoFrame v2` 标准项目脚手架中，静态资源默认存放在项目的 `resource/public` 目录，`HTTP` 服务默认监听 `:8000` 端口（实际部署请按您项目的 `manifest/config/config.yaml` 调整端口与路径）。

### 静态文件后缀

通过文件名后缀匹配，将静态资源直接交由 `Nginx` 从项目 `resource/public` 目录响应，其余动态请求转发至后端 `GoFrame` 应用：

```nginx
server {
    listen       80;
    server_name  goframe.org;

    access_log   /var/log/nginx/gf-app-access.log;
    error_log    /var/log/nginx/gf-app-error.log;

    location ~* \.(gif|jpg|jpeg|png|webp|ico|js|css|eot|ttf|woff|woff2|svg|otf)$ {
        access_log off;
        expires    7d;
        root       /var/www/gf-app/resource/public;
        try_files  $uri @backend;
    }

    location / {
        try_files $uri @backend;
    }

    location @backend {
        proxy_pass                 http://127.0.0.1:8000;
        proxy_redirect             off;
        proxy_set_header           Host               $host;
        proxy_set_header           X-Real-IP          $remote_addr;
        proxy_set_header           X-Forwarded-For    $proxy_add_x_forwarded_for;
        proxy_set_header           X-Forwarded-Proto  $scheme;
    }
}
```

其中，`8000` 为本地 `GoFrame` 应用监听端口，`/var/www/gf-app/resource/public` 对应 `GoFrame v2` 脚手架的默认静态资源目录。在该配置下，访问 `http://goframe.org/my.png` 时会优先由 `Nginx` 直接返回 `/var/www/gf-app/resource/public/my.png`。

### 静态文件目录

通过 URL 路径前缀区分，将 `/public` 前缀下的请求交由 `Nginx` 处理，其余请求转发给后端 `GoFrame` 应用：

```nginx
server {
    listen       80;
    server_name  goframe.org;

    access_log   /var/log/nginx/gf-app-access.log;
    error_log    /var/log/nginx/gf-app-error.log;

    location ^~ /public {
        access_log off;
        expires    7d;
        root       /var/www/gf-app/resource;
        try_files  $uri @backend;
    }

    location / {
        try_files $uri @backend;
    }

    location @backend {
        proxy_pass                 http://127.0.0.1:8000;
        proxy_redirect             off;
        proxy_set_header           Host               $host;
        proxy_set_header           X-Real-IP          $remote_addr;
        proxy_set_header           X-Forwarded-For    $proxy_add_x_forwarded_for;
        proxy_set_header           X-Forwarded-Proto  $scheme;
    }
}
```

此处 `root` 指向 `/var/www/gf-app/resource`，当访问 `http://goframe.org/public/my.png` 时，`Nginx` 会拼接 `$uri` 查找 `/var/www/gf-app/resource/public/my.png`，若文件不存在再回退到 `@backend`。

### `WebSocket` 反向代理

当后端 `GoFrame` 应用提供 `WebSocket` 接口时（详见 [WebSocket服务](https://goframe.org/docs/web/senior-websocket)），`Nginx` 必须启用 `HTTP/1.1` 并透传 `Upgrade` 与 `Connection` 协议升级请求头，同时适当调大长连接的读超时时间：

```nginx
# 在 http { ... } 块中定义连接升级映射
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen       80;
    server_name  goframe.org;

    # WebSocket 路由示例
    location /ws {
        proxy_pass                 http://127.0.0.1:8000;
        proxy_http_version         1.1;
        proxy_set_header           Upgrade            $http_upgrade;
        proxy_set_header           Connection         $connection_upgrade;
        proxy_set_header           Host               $host;
        proxy_set_header           X-Real-IP          $remote_addr;
        proxy_set_header           X-Forwarded-For    $proxy_add_x_forwarded_for;
        proxy_set_header           X-Forwarded-Proto  $scheme;
        proxy_read_timeout         3600s;
        proxy_send_timeout         3600s;
    }
}
```

如果全站路由中混合存在普通 `HTTP` 请求与 `WebSocket` 请求，也可以直接将 `proxy_http_version 1.1`、`Upgrade` 和 `Connection $connection_upgrade` 合并配置到 `@backend` 块中。

### 真实 `IP` 与协议头透传及安全说明

了解 `GoFrame` 源码（`net/ghttp/ghttp_request.go`）对代理头的解析逻辑，有助于正确、安全地配置反向代理：

1. **客户端 IP 解析（`r.GetClientIp()`）**：
   - 优先读取请求头 `X-Forwarded-For` 中的第一段 IP（逗号 `,` 分隔的首个非 `"unknown"` 值）；
   - 若为空，则按顺序回退检查 `Proxy-Client-Ip`、`Wl-Proxy-Client-Ip`、`Http_client_ip`、`Http_x_forwarded_for`、`X-Real-Ip`；
   - 若上述请求头均不存在，最终回退到 `r.GetRemoteIp()`（直接取自 TCP 连接的 `RemoteAddr`）。
2. **请求协议解析（`r.GetSchema()` / `r.GetUrl()`）**：
   - 当连接本身启用了 `TLS` 或请求头 `X-Forwarded-Proto` 为 `https` 时，返回 `"https"`，否则返回 `"http"`。
   - 在生产环境由 `Nginx` 终结 `HTTPS/TLS` 并将明文 `HTTP` 转发给后端 `GoFrame` 实例时，配置 `proxy_set_header X-Forwarded-Proto $scheme;` 可确保业务代码调用 `r.GetSchema()` 与 `r.GetUrl()` 得到正确的 `https` 协议。

:::warning 客户端 `IP` 伪造安全提示
由于 `r.GetClientIp()` 默认优先读取 `X-Forwarded-For` 中的**第一个** IP，而 `$proxy_add_x_forwarded_for` 是在客户端传入的 `X-Forwarded-For` 末尾**追加** `$remote_addr`，因此存在如下安全风险：

- 如果 `Nginx` 是**直接面向公网的最外层代理**（前方没有其他 `CDN` 或负载均衡器），恶意客户端可以自行伪造 `X-Forwarded-For: 1.2.3.4` 请求头，导致 `r.GetClientIp()` 读取到伪造 IP，从而绕过基于 IP 的限流、白名单或污染审计日志。

**生产环境安全配置建议**：
1. **单层代理直面公网**：在 `Nginx` 中直接覆盖而非追加 `X-Forwarded-For`：
   ```nginx
   proxy_set_header X-Forwarded-For $remote_addr;
   proxy_set_header X-Real-IP       $remote_addr;
   ```
2. **多层代理（如 `CDN` / 云 `SLB` -> `Nginx` -> `GoFrame`）**：在 `Nginx` 中启用 `ngx_http_realip_module`，仅信任上游可信网段（`set_real_ip_from <可信网段>;`、`real_ip_header X-Forwarded-For;`、`real_ip_recursive on;`），再向后端透传清洗后的真实客户端 IP。
3. **隔离后端监听地址**：后端 `GoFrame` 服务仅监听 `127.0.0.1:8000` 或内网私有地址（并通过防火墙限制访问来源），防止公网客户端绕过 `Nginx` 直接伪造请求头访问后端端口。
:::
