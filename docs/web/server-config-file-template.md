---
title: "服务配置-配置文件模板"
url: "https://goframe.org/docs/web/server-config-file-template"
markdown_url: "https://goframe.org/docs/web/server-config-file-template.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 服务配置"
published: "2024-10-21"
updated: "2026-12-18"
description: "提供GoFrame框架v2.10.6完整准确的HTTP Server配置文件模板，涵盖ServerConfig全部可配置参数及真实默认值，包括基本监听与服务发现配置、OpenAPI与SwaggerUI、静态文件与路由重写、Cookie安全属性、Session有效期与存储、服务日志与滚动切分、PProf、平滑重启以及v2.10.6新增的autoDecodingBodyDisabled请求体自动嗅探解析控制。"
keywords: ["GoFrame", "GoFrame框架", "服务配置", "配置文件模板", "ServerConfig", "HTTP Server", "httpserver", "TLS/HTTPS", "静态文件服务", "日志配置", "Cookie配置", "CookieSameSite", "Sessions配置", "AutoDecodingBodyDisabled", "ClientMaxBodySize", "Graceful"]
---

# 服务配置-配置文件模板

所有的配置项请参考 `ServerConfig` 对象属性：[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig)

:::note
- 配置根节点除 `server` 外，从 `v2` 起也支持使用 `httpserver` 作为备选配置节点名称（当不存在 `server` 节点时自动匹配 `httpserver`）。
- 模板中部分可选功能字段（如 `httpsAddr`、`openapiPath`、`swaggerPath`、`serverRoot`、`searchPaths`、`logger.path`）给出了常见示例值，实际默认均为空（关闭状态），请按需启用或注释。
- 仅限 Go 代码运行的指针/接口/回调函数属性（如 `Listeners`、`TLSConfig`、`Handler`、`View`、`SessionStorage`）无法通过配置文件设置，需通过 Go 代码配置方法指定。
:::

以下为完整配置文件模板：

```yaml
server:
    # 基本配置
    name:                "default"             # 服务名称，用于服务注册与发现。默认为"default"
    address:             ":8000"               # 本地监听地址。默认":0"（随机空闲端口），多个地址以","号分隔，例如："192.168.2.3:8000,10.0.3.10:8001"；仅当显式置空""且未开启HTTPS时回退到":80"
    httpsAddr:           ":443"                # TLS/HTTPS监听地址（示例值，默认为空即关闭），同时需要配置证书和密钥，格式同address
    httpsCertPath:       ""                    # TLS/HTTPS证书文件本地路径，建议使用绝对路径。默认为空（关闭）
    httpsKeyPath:        ""                    # TLS/HTTPS密钥文件本地路径，建议使用绝对路径。默认为空（关闭）
    endpoints:           []                    # 自定义服务注册端点列表（如["10.0.0.1:8000"]），为空时使用address。默认为空
    readTimeout:         "60s"                 # 请求读取超时时间，一般不需要配置。默认为60秒
    writeTimeout:        "0"                   # 数据返回写入超时时间，一般不需要配置。默认不超时（0）
    idleTimeout:         "60s"                 # 仅当Keep-Alive开启时有效，请求闲置时间。默认为60秒
    maxHeaderBytes:      "10KB"                # 请求Header大小限制，支持字节数（如10240）或可读字符串（如"10KB"）。默认为10240（10KB）
    keepAlive:           true                  # 是否开启Keep-Alive功能。默认true
    serverAgent:         "GoFrame HTTP Server" # 服务端Agent信息（写入Server响应头）。默认为"GoFrame HTTP Server"

    # 接口文档
    openapiPath:         "/api.json"           # OpenAPI接口文档地址（示例值，默认为空即关闭）
    swaggerPath:         "/swagger"            # 内置SwaggerUI展示地址（示例值，默认为空即关闭）
    swaggerUITemplate:   ""                    # 自定义SwaggerUI页面模板内容。默认为空（使用内置模板）

    # 静态服务与URI重写配置
    rewrites:            {}                    # 静态URI重写规则映射（例如："/v1/user": "/v2/user"）。默认为空
    indexFiles:          ["index.html","index.htm"]   # 自动首页静态文件检索。默认为["index.html", "index.htm"]
    indexFolder:         false                        # 当访问静态文件目录时，是否展示目录下的文件列表。默认false，关闭时请求目录将返回403
    serverRoot:          "/var/www"                   # 静态文件服务的目录根路径，配置时自动开启静态文件服务（示例值，默认为空即关闭）
    searchPaths:         ["/home/www","/var/lib/www"] # 提供静态文件服务时额外的文件搜索路径，当根路径找不到时按顺序查找（示例值，默认为空即关闭）
    staticPaths:         []                           # URI前缀到静态目录的映射列表（元素格式：{prefix: "/static", path: "/var/www/static"}），单独配置时建议同时开启fileServerEnabled。默认为空
    fileServerEnabled:   false                        # 静态文件服务总开关，设置serverRoot或searchPaths时会自动开启。默认false

    # Cookie配置
    cookieMaxAge:        "365d"                # Cookie有效期。默认为365天
    cookiePath:          "/"                   # Cookie有效路径，同时影响SessionId Cookie。默认为"/"表示全站所有路径下有效
    cookieDomain:        ""                    # Cookie有效域名，同时影响SessionId Cookie。默认为空，使用当前请求域名
    cookieSameSite:      ""                    # Cookie SameSite属性，可选："lax"、"none"、"strict"（区分小写），同时影响SessionId Cookie。默认为空（浏览器默认模式）
    cookieSecure:        false                 # Cookie Secure属性，为true时仅在HTTPS下传输，同时影响SessionId Cookie。默认false
    cookieHttpOnly:      false                 # Cookie HttpOnly属性，为true时禁止前端JS访问，同时影响SessionId Cookie。默认false

    # Sessions配置
    sessionIdName:       "gfsessionid"         # SessionId的键名名称。默认为"gfsessionid"
    sessionMaxAge:       "24h"                 # Session服务端存储有效期。默认为24小时
    sessionPath:         "/tmp/gsessions"      # Session文件存储目录路径（仅文件存储引擎有效）。默认为当前系统临时目录下的gsessions目录
    sessionCookieMaxAge: "24h"                 # SessionId写入Cookie的有效期，设为"0"表示随浏览器会话过期。默认为24小时
    sessionCookieOutput: true                  # Session特性开启时，是否自动将SessionId输出到Cookie中。默认true

    # 日志基本配置
    # 此配置类似nginx，主要针对HTTP请求日志的记录
    logPath:             ""                    # 日志文件存储目录路径，建议使用绝对路径。默认为空，表示不写入文件
    logLevel:            "all"                 # Server日志输出级别。默认为"all"
    logStdout:           true                  # 日志是否输出到终端。默认为true
    errorStack:          true                  # 当Server捕获到异常时是否记录堆栈信息到日志中。默认为true
    errorLogEnabled:     true                  # 是否记录异常日志信息到日志中。默认为true
    errorLogPattern:     "error-{Ymd}.log"     # 异常错误日志文件格式。默认为"error-{Ymd}.log"
    accessLogEnabled:    false                 # 是否记录访问日志。默认为false
    accessLogPattern:    "access-{Ymd}.log"    # 访问日志文件格式。默认为"access-{Ymd}.log"

    # 日志扩展配置（完整日志组件配置）
    # 此配置主要影响server（ghttp模块）日志，如web服务监听端口号、路由表及请求日志，不会对全局 g.Log 产生影响
    logger:
        path:                  "/var/log/"           # 日志文件路径（示例值，默认为空即不写文件，仅输出到终端）
        file:                  "{Y-m-d}.log"         # 日志文件格式。默认为"{Y-m-d}.log"
        prefix:                ""                    # 日志内容输出前缀。默认为空
        level:                 "all"                 # 日志输出级别。默认为"all"
        timeFormat:            "2006-01-02T15:04:05" # 自定义日志输出的时间格式，使用Golang标准时间格式
        ctxKeys:               []                    # 自定义Context上下文变量名称，自动打印Context变量到日志中。默认为空
        header:                true                  # 是否打印日志的头信息。默认true
        stdout:                true                  # 日志是否同时输出到终端。默认true
        rotateSize:            0                     # 按照日志文件大小对文件进行滚动切分。默认为0，表示关闭滚动切分特性
        rotateExpire:          0                     # 按照日志文件时间间隔对文件滚动切分。默认为0，表示关闭滚动切分特性
        rotateBackupLimit:     0                     # 按照切分的文件数量清理切分文件，当滚动切分特性开启时有效。默认为0，表示不备份，切分则删除
        rotateBackupExpire:    0                     # 按照切分的文件有效期清理切分文件，当滚动切分特性开启时有效。默认为0，表示不备份，切分则删除
        rotateBackupCompress:  0                     # 滚动切分文件的压缩比（0-9）。默认为0，表示不压缩
        rotateCheckInterval:   "1h"                  # 滚动切分的时间检测间隔，一般不需要设置。默认为1小时
        stdoutColorDisabled:   false                 # 关闭终端的颜色打印。默认false（开启颜色）
        writerColorEnable:     false                 # 日志文件是否带上颜色。默认false（不带颜色）

    # PProf配置
    pprofEnabled:            false             # 是否开启PProf性能调试特性。默认为false
    pprofPattern:            ""                # 开启PProf时有效，表示PProf页面访问路径；为空时默认为"/debug/pprof"

    # 平滑重启特性
    graceful:                false             # 是否开启平滑重启特性，开启时将会通过gproc在本地自动分配空闲TCP端口（127.0.0.1）用于进程间通信。默认false
    gracefulTimeout:         2                 # 父进程在平滑重启后等待多少秒退出，默认2秒。若请求耗时大于该值，可能会导致请求中断
    gracefulShutdownTimeout: 5                 # 关闭Server时如果存在正在执行的HTTP请求，Server最多等待多少秒后强制关闭，默认5秒

    # 其他配置
    clientMaxBodySize:        8388608          # 客户端最大Body上传限制大小，影响文件上传大小，支持字节数或"8MB"等字符串，0表示不限制。默认为8*1024*1024=8MB
    formParsingMemory:        1048576          # 解析多媒体表单时的内存缓冲区大小，支持字节数或"1MB"等字符串，一般不需要配置。默认为1024*1024=1MB
    nameToUriType:            0                # 路由注册中使用对象注册时的路由生成规则。默认为0（UriTypeDefault）
    routeOverWrite:           false            # 当遇到重复路由注册时是否强制覆盖。默认为false，重复路由存在时将会在启动时报错退出
    dumpRouterMap:            true             # 是否在Server启动时打印所有的路由列表。默认为true
    autoDecodingBodyDisabled: false            # （v2.10.6新增）是否禁用在Content-Type未显式声明JSON/XML时自动嗅探解析请求体。默认false（保持向后兼容）
```
