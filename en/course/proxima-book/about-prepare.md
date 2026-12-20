---
title: "1.3 Environment Setup"
url: "https://goframe.org/en/course/proxima-book/about-prepare"
markdown_url: "https://goframe.org/en/course/proxima-book/about-prepare.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第一章-基础信息"
published: "2024-12-17"
updated: "2026-12-18"
description: "A comprehensive guide to setting up the development environment for the Proxima Notebook microservices tutorial with GoFrame v2.10.6, covering the Go >= 1.25.0 and GoFrame CLI version baseline, gRPC and Protocol Buffers compiler and Go plugin installation, gRPC testing tools, etcd service registry deployment via Docker Compose, and creating isolated user and word databases for microservices."
keywords: ["GoFrame", "GoFrame Framework", "Proxima-Book", "microservices environment setup", "Go 1.25.0", "GoFrame v2.10.6", "gRPC", "Protocol Buffers", "Protobuf", "protoc", "protoc-gen-go", "protoc-gen-go-grpc", "etcd", "docker-compose", "MySQL", "microservices development", "development tools"]
---

# 1.3 Environment Setup

If your installed versions are newer than the baseline below, there is generally no need to worry as `GoFrame v2` maintains strong backward compatibility; however, make sure your environment satisfies the minimum `Go >= 1.25.0` requirement.

## GoFrame
---
We will skip the basic installation steps for `Golang` and `GoFrame`. The baseline versions used in this tutorial are:
- `Go >= 1.25.0` (for example, `go version go1.25.0 windows/amd64` or newer)
- `GoFrame v2.10.6` (with matching `GoFrame CLI v2.10.x` recommended)

:::warning Version Compatibility Requirement
The `GoFrame v2.10.6` core module (`github.com/gogf/gf/v2`) and all extension modules installed later in this tutorial (`contrib/rpc/grpcx/v2`, `contrib/drivers/mysql/v2`, and `contrib/registry/etcd/v2`) declare **`go 1.25.0`** as their minimum Go version in `go.mod`.

Before proceeding, verify your local toolchain with `go version` and `gf -v` to confirm **`Go >= 1.25.0`**, and set the `go` directive in your project root `go.mod` to `go 1.25.0` (or higher) during project initialization. Otherwise, running `gf up` or `go get` for the `contrib` modules above will fail with a Go version compatibility error. For cross-platform installation details, see [Microservice Development - Environment Setup](https://goframe.org/en/docs/micro-service/prepare-environment).
:::

## gRPC
---
`gRPC` is a Remote Procedure Call (RPC) framework developed by `Google`, built on top of `HTTP/2`. It uses `Protobuf` (Protocol Buffers) as its default serialization format.

`Go` provides `gRPC` code generation support through the `gRPC-go` plugins. Install them using the following commands:
```bash
$ go install google.golang.org/protobuf/cmd/protoc-gen-go@latest
$ go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@latest
```

:::tip PATH Environment Variable
Plugins installed via `go install` are placed in `$(go env GOPATH)/bin` (or `GOBIN`) by default. Make sure that directory is in your system `PATH`; otherwise, `protoc` or `gf gen pb` will fail to locate the plugins.
:::

### gRPC Testing Tools
After developing `gRPC` interfaces, you will need testing tools to verify their functionality. Popular options include `Postman`, `Apifox`, and `Apipost`. They are similar in capability, so choose whichever you prefer.

Throughout this book, test results are presented in `json` format, for example:
```json
grpc 127.0.0.1:32001.account.v1.Account.UserRegister
{
    "username": "oldme",
    "password": "123456",
    "email": "tyyn1022@gmail.com"
}
{
    "id": 1
}
```

These represent the request address, request parameters, and response parameters, respectively.

## Protocol Buffers
---
`Protobuf` (Protocol Buffers) is `Google`'s data serialization format for structured data. It uses `.proto` files to define message structures, which are then compiled into language-specific code.

Download the appropriate release for your operating system from [Protocol Buffers Releases](https://github.com/protocolbuffers/protobuf/releases). On `macOS`, you can install the dependencies with `brew`:

```bash
$ brew install grpc protoc-gen-go protoc-gen-go-grpc
```

Verify that the installation succeeded:
```bash
$ protoc --version
libprotoc 26.1
```

## etcd
---
`etcd` is a distributed key-value store commonly used for service discovery in distributed systems. There are several ways to install it; here is a reference `docker-compose.yaml` file:

```yaml
version: "3.7"

services:
    etcd:
        image: "bitnami/etcd:3.5"
        container_name: "etcd"
        restart: "always"
        ports:
            - 2379:2379
        environment:
            - TZ=Asia/Shanghai
            - ALLOW_NONE_AUTHENTICATION=yes
            - ETCD_ADVERTISE_CLIENT_URLS=http://etcd:2379
```

Once installed successfully, visiting `http://<IP>:2379/version` in your browser should display output similar to:
```json
{"etcdserver": "3.5.17", "etcdcluster": "3.5.0"}
```

If you want to go further—such as setting up an `etcd` cluster or learning `etcd` basics—check out [this article](https://oldme.net/article/32).

## Database
---
`MySQL` installation is straightforward, and you can use other databases if preferred.

Note that in a microservices architecture, each individual service should own its own database. Therefore, we need to create two databases named `user` and `word`:

```sql
CREATE DATABASE `user`;
CREATE DATABASE `word`;
```
