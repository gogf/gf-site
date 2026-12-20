---
title: "Deployment - Proxy"
url: "https://goframe.org/en/docs/deploy/proxy"
markdown_url: "https://goframe.org/en/docs/deploy/proxy.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Deployment"
category: "Deployment"
published: "2024-11-24"
updated: "2026-12-18"
description: "Production guide to deploying GoFrame v2 applications behind an Nginx reverse proxy. Aligns static asset serving with the default resource/public scaffold directory, covers suffix and prefix separation, WebSocket Upgrade/Connection proxying, X-Forwarded-Proto forwarding for GetSchema(), and security best practices for client real IP forwarding with ghttp.Request.GetClientIp()."
keywords: ["Proxy Deployment", "GoFrame", "GoFrame framework", "Reverse Proxy", "Nginx", "Static Files", "resource/public", "WebServer", "Dynamic Requests", "Load Balancing", "WebSocket", "X-Forwarded-For", "X-Forwarded-Proto", "GetClientIp", "GetSchema", "Real IP"]
---

# Deployment - Proxy

Proxy deployment places a dedicated third-party `WebServer` (such as `Nginx`) in front of your application to terminate incoming traffic, serve static assets directly, and selectively forward dynamic requests to one or more backend `GoFrame` instances. This pattern is standard in production for static/dynamic separation, multi-domain and `HTTPS/TLS` certificate management, load balancing, and edge security controls.

Although `GoFrame`'s built-in `HTTP Server` can serve static files directly, specialized web servers like `Nginx` offer superior static caching, compression, connection handling, and edge traffic management. Placing `Nginx` in front is therefore strongly recommended for production web deployments.

## `Nginx`

Below are recommended `Nginx` configurations covering static/dynamic separation, `WebSocket` reverse proxying, and secure real client IP and scheme forwarding.

> In the standard `GoFrame v2` project scaffold, static files reside in `resource/public` and the `HTTP` server listens on `:8000` by default (adjust paths and ports to match your `manifest/config/config.yaml`).

### Static File Suffix

Route requests matching static file extensions directly to `Nginx` from the project's `resource/public` directory, forwarding all other requests to the backend `GoFrame` server:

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

Here, `8000` is the local `GoFrame` server listening port and `/var/www/gf-app/resource/public` matches the default `GoFrame v2` scaffold static directory. Under this configuration, `http://goframe.org/my.png` is served directly by `Nginx` from `/var/www/gf-app/resource/public/my.png`.

### Static File Directory

Separate static and dynamic traffic by URL path prefix, serving `/public` via `Nginx` and proxying all other paths to the backend `GoFrame` application:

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

With `root` set to `/var/www/gf-app/resource`, a request for `http://goframe.org/public/my.png` resolves to `/var/www/gf-app/resource/public/my.png`, falling back to `@backend` if the file does not exist.

### `WebSocket` Reverse Proxy

When your backend `GoFrame` application exposes `WebSocket` endpoints (see [WebSocket Service](https://goframe.org/en/docs/web/senior-websocket)), `Nginx` must use `HTTP/1.1`, forward the `Upgrade` and `Connection` headers, and configure an appropriate read/send timeout for long-lived connections:

```nginx
# Define the upgrade header mapping inside the http { ... } block
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen       80;
    server_name  goframe.org;

    # WebSocket endpoint example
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

If `HTTP` and `WebSocket` endpoints share routes, you can place `proxy_http_version 1.1`, `Upgrade`, and `Connection $connection_upgrade` directly inside the `@backend` location block.

### Client Real `IP`, Scheme Forwarding, and Security Notes

Understanding how `GoFrame` (`net/ghttp/ghttp_request.go`) reads proxy headers helps you configure reverse proxies accurately and securely:

1. **Client IP resolution (`r.GetClientIp()`)**:
   - First reads the leftmost IP address from the `X-Forwarded-For` header (split by `,`, ignoring `"unknown"`);
   - If empty, falls back in order to `Proxy-Client-Ip`, `Wl-Proxy-Client-Ip`, `Http_client_ip`, `Http_x_forwarded_for`, and `X-Real-Ip`;
   - If none of these headers are present, falls back to `r.GetRemoteIp()` (extracted from the TCP connection's `RemoteAddr`).
2. **Request scheme resolution (`r.GetSchema()` / `r.GetUrl()`)**:
   - Returns `"https"` when `r.TLS != nil` or when the `X-Forwarded-Proto` header equals `https`; otherwise returns `"http"`.
   - When `Nginx` terminates `HTTPS/TLS` and forwards plain `HTTP` to the backend `GoFrame` instance, setting `proxy_set_header X-Forwarded-Proto $scheme;` ensures `r.GetSchema()` and `r.GetUrl()` report `https` accurately.

:::warning Preventing Client `IP` Spoofing
Because `r.GetClientIp()` prioritizes the **first** IP in `X-Forwarded-For`, whereas `$proxy_add_x_forwarded_for` **appends** `$remote_addr` to any `X-Forwarded-For` header supplied by the client, there is an important security implication:

- If `Nginx` is your **outermost edge proxy directly exposed to the public internet** (with no trusted `CDN` or load balancer in front), a malicious client can forge `X-Forwarded-For: 1.2.3.4`, causing `r.GetClientIp()` to return the spoofed IP and potentially bypassing IP rate limits, allowlists, or corrupting audit logs.

**Production security recommendations**:
1. **Single-tier internet-facing proxy**: Overwrite rather than append `X-Forwarded-For` in `Nginx`:
   ```nginx
   proxy_set_header X-Forwarded-For $remote_addr;
   proxy_set_header X-Real-IP       $remote_addr;
   ```
2. **Multi-tier proxy (`CDN` / Cloud `LB` -> `Nginx` -> `GoFrame`)**: Enable `ngx_http_realip_module` in `Nginx` (`set_real_ip_from <trusted-cidr>;`, `real_ip_header X-Forwarded-For;`, `real_ip_recursive on;`) so only trusted upstream proxy CIDRs are honored before passing the verified client IP to `GoFrame`.
3. **Restrict backend network binding**: Bind the backend `GoFrame` server to `127.0.0.1:8000` or a private internal subnet (enforced by firewall rules) so external clients cannot bypass `Nginx` and inject forged headers directly.
:::
