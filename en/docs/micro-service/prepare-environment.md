---
title: "Preparation"
url: "https://goframe.org/en/docs/micro-service/prepare-environment"
markdown_url: "https://goframe.org/en/docs/micro-service/prepare-environment.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Microservices"
category: "Microservices"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete environment preparation guide for microservice development with GoFrame v2.10.6. Covers the Go >= 1.25.0 baseline requirement, cross-platform installation of protoc and the Go plugins protoc-gen-go and protoc-gen-go-grpc (via Homebrew on macOS or go install on Linux/Windows/macOS with PATH setup), and upgrading the GoFrame CLI to the latest v2.10.x release for gf gen pb, gf gen pbentity, and template-mono mono-repo scaffolding."
keywords: ["environment preparation", "microservices", "gRPC protocol", "GoFrame", "GoFrame framework", "Go 1.25.0", "dependency installation", "CLI development tool", "protoc", "protoc-gen-go", "protoc-gen-go-grpc", "protobuf", "go install", "brew", "template-mono", "framework tools"]
---

# Preparation

The following microservice chapters focus primarily on the `gRPC` protocol, introducing microservice development, scaffold components, and CLI tooling.

## `Go` Version Requirement

`GoFrame v2.10.6` and its `gRPC` scaffold module (`contrib/rpc/grpcx`) require **`Go >= 1.25.0`**. Verify your local `Go` toolchain version first:

```bash
go version
```

If an upgrade is needed, download `Go 1.25.0` or newer from the [official Go download page](https://go.dev/dl/).

## Dependency Installation

Before proceeding, familiarize yourself with `gRPC` concepts and install the `protoc` compiler together with the Go code-generation plugins:

- [https://grpc.io/](https://grpc.io/)
- [https://grpc.io/docs/languages/go/quickstart/](https://grpc.io/docs/languages/go/quickstart/)

### Option 1: `macOS` (`Homebrew`)

On `macOS`, you can install `gRPC` (including `protoc`) and the Go plugins directly via `Homebrew`:

```bash
brew install grpc protoc-gen-go protoc-gen-go-grpc
```

### Option 2: Cross-Platform (`Linux` / `Windows` / `macOS`)

On `Linux`, `Windows`, or whenever you prefer managing plugin versions through the Go toolchain, follow these two steps:

1. **Install the `protoc` compiler**:
   - `Debian` / `Ubuntu`: `sudo apt update && sudo apt install -y protobuf-compiler`
   - `macOS`: `brew install protobuf`
   - `Windows` or other platforms: Download the prebuilt archive from [Protocol Buffers Releases](https://github.com/protocolbuffers/protobuf/releases) and add its `bin` directory to your system `PATH`.

2. **Install the Go plugins via `go install`**:

```bash
go install google.golang.org/protobuf/cmd/protoc-gen-go@latest
go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@latest
```

:::tip Check Your `PATH`
Binaries installed via `go install` are placed in `$(go env GOPATH)/bin` (or `GOBIN`). Make sure this directory is in your `PATH` so `protoc` and `gf gen pb` can locate the plugins:

```bash
export PATH="$PATH:$(go env GOPATH)/bin"
```
:::

### Verify Installation

Confirm that all tools are properly installed and reachable:

```bash
protoc --version
protoc-gen-go --version
protoc-gen-go-grpc --version
```

Once installed, see the [gRPC Go Quick Start](https://grpc.io/docs/languages/go/quickstart/) to get familiar with basic `protoc` usage.

## Framework Tools

Basic microservice code generation was introduced in `GoFrame CLI v2.4`. When developing with `GoFrame v2.10.6`, **we recommend installing or upgrading to the latest `v2.10.x` CLI release** for full support of the latest `gf gen pb`, `gf gen pbentity`, and mono-repo (`template-mono`) scaffolding features.

Check your installed `CLI` version with:

```bash
gf -v
```

For installation and upgrade instructions, refer to [CLI Tool](https://goframe.org/en/docs/cli).

Key `GoFrame CLI` commands for `gRPC` microservice development:

- `gf init my-mono -m` / `gf init app/my-svc -a`: Scaffold multi-service mono-repos and sub-services using the built-in `template-mono` and `template-mono-app` templates (see [Mono-Repo Scaffold](https://goframe.org/en/quick/scaffold-mono)).
- `gf gen pbentity`: Generate `protobuf` entity message definitions from database table schemas (outputting to `manifest/protobuf/pbentity` by default).
- `gf gen pb`: Invoke `protoc` to compile `.proto` files, automatically inject struct tags from comments, and generate `API` stubs and controller skeletons (see [Project Structure](https://goframe.org/en/docs/micro-service/structure)).
