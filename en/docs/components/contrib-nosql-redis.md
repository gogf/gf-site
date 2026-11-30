---
title: "NoSQL Redis"
url: "https://goframe.org/en/docs/components/contrib-nosql-redis"
markdown_url: "https://goframe.org/en/docs/components/contrib-nosql-redis.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / NoSQL Redis"
published: "2024-11-24"
updated: "2024-11-27"
description: "Implementation of NoSQL Redis client in the GoFrame framework, mainly through the gredis component for Redis operations, using connection pool design and command channel method, ensuring the component's universality and scalability. This article provides installation and reference guidelines, emphasizing gredis's notable features and linking to the relevant interface documentation. Developers can implement over 100 common methods through community components and support various advanced features, including cluster operations."
keywords: ["GoFrame framework", "gredis component", "Redis client", "connection pool design", "command channel", "Redis operations", "GoFrame documentation", "interface design", "NoSQL Redis", "community component"]
---

# NoSQL Redis

## Introduction

The `Redis` client is implemented by the `gredis` component, which adopts a connection pool design at the bottom layer. 
:::tip
To ensure universality and scalability, the `gredis` component uses the **command channel** method to execute `Redis` operations. When you are unsure how to pass parameters for the command channel, you can refer to the parameter passing of the terminal command line. In other words, all operations remain consistent with the parameter passing of command lines.
:::
**Usage:**

Installation:

```bash
go get -u github.com/gogf/gf/contrib/nosql/redis/v2
```

Reference:

```go
import (
    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    // other imported packages.
)
```

**Interface Documentation:**

- [https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis](https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis)
- [https://github.com/gogf/gf/tree/master/contrib/nosql/redis](https://github.com/gogf/gf/tree/master/contrib/nosql/redis)

**Brief Introduction:**

`gredis` uses a connection pool to manage `Redis` connections. You can manage the connection pool properties through the `Config` configuration object or the `Set*` methods, and obtain pool statistics through the `Stats` method. `gredis` uses an interface-based design to decouple the underlying dependency on `redis`. It implements over `100+` common methods using a community component approach and provides a grouping method for managing interfaces.
:::warning
The `gredis.Redis` client object provides a `Close` method, which is used to close the `Redis` client (and also the client's connection pool), not the connection object. Developers generally will not use it; non-advanced users should not use it.
:::

## Features

`gredis` has the following notable features:

- Easy to use, powerful features
- Unified configuration for components
- Provides community component implementation of `100+` common methods
- Supports both single instance and cluster operations
- Supports all features of `Redis` services
- Supports `OpenTelemetry` observability
- Supports singleton objects and dynamic object creation
- Interface design with high flexibility and extensibility

## Documentation

## Directory Index

- [Redis - Configuration](https://goframe.org/en/docs/components/contrib-nosql-redis-config.md): Use the gredis component in the GoFrame framework for Redis configuration management. We recommend managing Redis…
- [Redis - Examples](https://goframe.org/en/docs/components/contrib-nosql-redis-example.md): Examples of performing basic operations in Redis using the GoFrame framework, including Set/Get, SetEx, HSet/HGetAll,…
- [Redis - Do](https://goframe.org/en/docs/components/contrib-nosql-redis-do-and-serialization.md): In applications built with the GoFrame framework, interact with Redis commands and automatically serialize and…
- [Redis - Conn](https://goframe.org/en/docs/components/contrib-nosql-redis-conn.md): Use the Conn object of Redis in the GoFrame framework for long connection operations, such as publish/subscribe…
- [Redis - Interface](https://goframe.org/en/docs/components/contrib-nosql-redis-interface.md): Implement an interface-designed Redis component using gredis in the GoFrame framework, which has strong flexibility and…
