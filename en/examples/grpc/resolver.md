---
title: "Service Resolver"
url: "https://goframe.org/en/examples/grpc/resolver"
markdown_url: "https://goframe.org/en/examples/grpc/resolver.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Examples"
category: "Examples / grpc / resolver"
published: "2025-01-23"
updated: "2026-02-11"
description: "Demonstrates gRPC service resolver implementation with etcd integration in GoFrame for dynamic service discovery and resolution. This example showcases how to configure service resolver with etcd as the service registry, register gRPC services to etcd with automatic heartbeat, discover and resolve services dynamically using resolver API, handle service instance updates and removals automatically, implement client-side service discovery, and manage service health monitoring. Features include etcd-based service registry, automatic service registration and deregistration, dynamic service resolution, health check integration, automatic failover on service changes, and production-ready connection management. Ideal for building cloud-native microservices with dynamic service discovery, implementing service mesh patterns, scaling services without client reconfiguration, and ensuring high availability through automatic service resolution."
keywords: ["grpc", "resolver", "etcd", "goframe"]
---

# `gRPC` - Service Resolver

Github Source: https://github.com/gogf/examples/tree/main/grpc/resolver

## Description

This example demonstrates how to use service resolver with `etcd` in `gRPC` services using `GoFrame`. It shows how to:
- Configure service resolver with `etcd`
- Register services to `etcd`
- Discover services using resolver
- Handle service updates

## Structure

```text
.
├── client/              # Client example
│   └── client.go        # Client with service resolver
├── controller/          # Service controllers
│   └── helloworld.go    # Hello service implementation
├── protobuf/            # Protocol buffer definitions
│   └── helloworld.proto # Service and message definitions
├── server/              # Server example
│   └── server.go        # Server with service registration
├── go.mod               # Go module file
└── go.sum               # Go module checksums
```

## Features

The example showcases the following features:
1. Service Resolution
   - `etcd` integration
   - Service registration
   - Service discovery
   - Update handling

2. Client Usage
   - Resolver configuration
   - Service discovery
   - Connection management
   - Error handling

3. Server Features
   - Service registration
   - `etcd` integration
   - Health checking
   - Metadata management

## Requirements

- [Go](https://golang.org/dl/) `1.22` or higher
- [Git](https://git-scm.com/downloads)
- [GoFrame](https://goframe.org)
- [gRPC](https://grpc.io/docs/languages/go/quickstart/)

## Prerequisites

1. Running `etcd` instance:
   ```bash
   # Using Docker
   docker run -d --name etcd -p 2379:2379 -e ALLOW_NONE_AUTHENTICATION=yes bitnami/etcd:3.4.24
   ```

2. Protocol buffer compiler:
   ```bash
   # For macOS
   brew install protobuf
   
   # Install protoc-gen-go and protoc-gen-go-grpc
   go install google.golang.org/protobuf/cmd/protoc-gen-go@latest
   go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@latest
   ```

## Usage

1. Generate protocol buffer code:
   ```bash
   cd protobuf
   protoc --go_out=paths=source_relative:. --go-grpc_out=paths=source_relative:. *.proto
   ```

2. Start the server:
   ```bash
   cd server
   go run server.go
   ```

3. Run the client:
   ```bash
   cd client
   go run client.go
   ```

## Implementation Details

The example demonstrates:
1. Service registration with `etcd`
2. Service discovery using resolver
