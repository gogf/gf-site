---
title: "Private Modules"
url: "https://goframe.org/en/docs/install-go/private-go-module"
markdown_url: "https://goframe.org/en/docs/install-go/private-go-module.md"
locale: "en"
version: "2.10.x(Latest)"
section: "References"
category: "References / 准备开发环境"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to version resolution and private dependency management with Go Modules in GoFrame projects. Accurately explains how Minimal Version Selection (MVS) picks the lowest version satisfying all declared requirements for reproducible builds, and demonstrates configuring GOPRIVATE, GONOPROXY, GONOSUMDB, and GoLand for internal Git repositories."
keywords: ["private dependency management", "Go Modules", "Minimal Version Selection", "MVS", "GoFrame", "GoFrame framework", "third-party packages", "GOPRIVATE", "GONOPROXY", "GONOSUMDB", "GOPROXY", "module dependencies", "private repository", "go.mod", "GoLand", "Golang"]
---

# Private Modules

## Version Selection Algorithm

When multiple dependencies in a project require different versions of the same third-party module, `Go Modules` resolves versions using the official **Minimal Version Selection (`MVS`)** algorithm. See the official reference manual: [https://go.dev/ref/mod#minimal-version-selection](https://go.dev/ref/mod#minimal-version-selection).

For example, suppose your project depends on module `A` (whose `go.mod` declares `require D v1.0.0`) and module `B` (whose `go.mod` declares `require D v1.1.1`), while module `D` has already published a newer `v1.5.0` release upstream. In this scenario, `MVS` selects version `v1.1.1` of `D` for the build.

:::note Why is it called "Minimal Version Selection"?
Newcomers to `Go Modules` often wonder why it is called **Minimal** Version Selection when it chooses the higher version `v1.1.1` over `v1.0.0`.

Each `require` directive in `go.mod` specifies a **minimum required version** (module `A` requires `D >= v1.0.0` and module `B` requires `D >= v1.1.1`). Unlike package managers that eagerly pull the newest release available upstream (such as `v1.5.0`), `MVS` selects the **minimum version that simultaneously satisfies every declared requirement** across the module graph (`v1.1.1`). This guarantees deterministic, reproducible builds across machines and over time without silently pulling untested newer releases.
:::

## Private Dependency Management

If your project only depends on public modules and `go.mod` already resolves everything smoothly, you can skip this section. If you work with internal enterprise repositories and encounter download or checksum verification errors, this section provides the standard solution.

Common private dependency challenges in real-world projects include:

1. In addition to public modules like `GoFrame`, your project depends on internal shared libraries or business modules hosted on private repositories (such as self-hosted `GitLab`, `Gitea`, or private `GitHub` organizations) that must not be queried through public `GOPROXY` servers or the public `GOSUMDB` checksum database;
2. Internal repositories may use self-signed certificates, intranet hostnames, or `SSH` authentication, causing public proxy fetches to fail with `404` or checksum errors;
3. In `CI/CD` build pipelines, you need a clean way to fetch public dependencies via `GOPROXY` while fetching private modules directly from internal hosts without hitting the public checksum database.

The standard solution is to configure `GOPRIVATE` with comma-separated glob patterns matching your private module domains or path prefixes. Setting `GOPRIVATE` automatically acts as the default for both `GONOPROXY` and `GONOSUMDB`, ensuring matching modules bypass public proxies and checksum databases.

Persist the configuration with `go env -w` (recommended):

```bash
go env -w GOPROXY=https://goproxy.cn,direct
go env -w GOPRIVATE=git.xxx.com,*.corp.example.com
```

Or specify it inline in shell / `CI/CD` build scripts:

```bash
export GOPROXY=https://goproxy.cn,direct
export GOPRIVATE=git.xxx.com
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o main main.go
```

:::tip
- `GOPRIVATE` is supported since `Go 1.13` (`GoFrame v2.10.5+` requires `Go >= 1.25.0`).
- If your private repository only allows `SSH` access, configure `git config --global url."git@git.xxx.com:".insteadOf "https://git.xxx.com/"` so `go get` authenticates over `SSH` automatically.
:::

To configure `GOPRIVATE` in `GoLand`, set it in the `Environment` field under `Go Modules` settings:

![Configure GOPRIVATE in GoLand](https://goframe.org/markdown/9bab70ea1f17890c926592e79ca4a929.png)
