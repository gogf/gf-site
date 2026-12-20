---
title: "Mono-Repo Scaffold"
url: "https://goframe.org/en/quick/scaffold-mono"
markdown_url: "https://goframe.org/en/quick/scaffold-mono.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Project Scaffold"
category: "Project Scaffold"
published: "2026-12-18"
updated: "2026-12-18"
description: "Learn how to bootstrap and develop a multi-service GoFrame Mono-Repo using the official template-mono scaffold and gf init -m / -a commands. This guide covers the directory layout, built-in api-template, svc-template, job-template, and shared utility packages, adding new sub-applications, managing per-service hack/config.yaml and manifest/ files, and running code generation and container builds."
keywords: ["GoFrame", "Mono-Repo", "monorepo", "project scaffold", "template-mono", "template-mono-app", "gf init", "microservices", "multi-service", "api-template", "svc-template", "job-template", "hack/config.yaml", "manifest", "Kustomize", "Docker", "Makefile"]
---

# Mono-Repo Scaffold

## Overview

The earlier scaffold chapters focus on the default **Single-Repo (`template-single`)** layout, which works well for standalone services. When your system grows into multiple tightly collaborating `HTTP API` gateways, backend microservices, and background jobs, the **Mono-Repo** layout lets all services share a single `Go Module` and dependency tree, reuse shared root utilities, and enforce strict implementation boundaries through Go's `internal` package rules.

`GoFrame CLI` embeds both `template-mono` (mono-repo root template) and `template-mono-app` (sub-application template) directly in the `gf` binary, enabling instant offline initialization. For architectural governance and team collaboration guidelines, see [Microservice Mono-Repo Management](https://goframe.org/en/docs/design/project-mono-repo).

## Initializing a Mono-Repo (`gf init -m`)

Create a new mono-repo named `my-mono` with the `-m` (`--mono`) flag:

```bash
gf init my-mono -m
```

Common flag combinations:

```bash
# Create a mono-repo and immediately upgrade GoFrame to the latest version
gf init my-mono -m -u

# Create a mono-repo with a custom Go module path in go.mod
gf init my-mono -m -g "github.com/myorg/my-mono"
```

You can also run `gf init` without arguments to launch the interactive wizard and select `[1] Built-in template` -> `[2] Mono-repo project`, then provide the project name, optional module path, and upgrade preference.

### Mono-Repo Directory Layout

Initializing with `template-mono` produces the following structure:

```text
my-mono/
├── Makefile                    # Root entry point including hack/hack-cli.mk
├── README.MD
├── go.mod                      # Single Go Module & dependency graph for the whole repo
├── go.sum
├── hack/
│   ├── hack-cli.mk             # Auto-install and upgrade targets for gf CLI
│   └── hack.mk                 # Shared build / dao / ctrl / service / pb / image / deploy rules
├── utility/                    # Shared utility packages reused across services
└── app/
    ├── api-template/           # External HTTP API service template (default :8000)
    │   ├── Makefile
    │   ├── main.go
    │   ├── api/hello/v1/
    │   ├── hack/config.yaml
    │   ├── internal/{cmd,consts,controller,dao,model,service}/
    │   ├── manifest/{config,deploy,docker,i18n}/
    │   └── resource/{public,template}/
    ├── svc-template/           # Backend service template (default :8199, with protobuf & sql)
    │   ├── Makefile
    │   ├── main.go
    │   ├── api/echo/v1/
    │   ├── hack/config.yaml
    │   ├── internal/{cmd,consts,controller,dao,model,service}/
    │   ├── manifest/{config,deploy,docker,i18n,protobuf,sql}/
    │   └── resource/
    └── job-template/           # Background cron / daemon job template
        ├── Makefile
        ├── main.go
        ├── hack/config.yaml
        ├── internal/{cmd,consts,dao,model,service}/
        └── manifest/{config,deploy,docker}/
```

## Built-in Modules and Service Templates

| Directory | Role | Included Capabilities |
| --- | --- | --- |
| `app/api-template` | External `HTTP API` / BFF template | Starts `g.Server()` on `:8000`, binds the `GET /hello` strict route, serves `/api.json` and `/swagger`, and includes `resource/` for static assets and templates |
| `app/svc-template` | Backend internal service / microservice base | Starts `g.Server()` on `:8199` with a sample `GET /echo/say` route and pre-created `manifest/protobuf/` and `manifest/sql/user.sql` directories, ready to evolve into a `gRPC` microservice with `gf gen pb` and `contrib/rpc/grpcx` |
| `app/job-template` | Scheduled & background daemon jobs | No external `api/` directory; schedules tasks with `gcron.Add` and handles graceful shutdown via `gproc.AddSigHandlerShutdown` and `g.Listen()` |
| `utility/` | Shared repository-wide utilities | Holds common helpers shared across multiple sub-applications; keep exported APIs strictly backward compatible |
| `hack/` | Shared engineering automation | Provides reusable `make build`, `make dao`, `make ctrl`, `make service`, `make enums`, `make pb`, `make pbentity`, `make image`, and `make deploy` targets |

:::tip Trimming Reference Templates
`api-template`, `svc-template`, and `job-template` are starter blueprints illustrating the three primary workload types. Once you are familiar with them, rename them for your own domains or remove unused templates after scaffolding your services.
:::

## Adding a New Sub-Application (`gf init -a`)

To scaffold a new service (for example, `app/my-svc`) inside an existing mono-repo, run the following command from the repository root:

```bash
cd my-mono
gf init app/my-svc -a
```

Alternatively, run it from inside `app/`:

```bash
cd my-mono/app
gf init my-svc -a
```

The `-a` (`--monoApp`) flag unpacks the embedded `template-mono-app` blueprint and automates three steps:

1. **Shares the root `go.mod`**: No separate `go.mod` is generated inside the sub-application, keeping all services aligned on one dependency graph.
2. **Derives and rewrites import paths**: Inspects the parent `go.mod` module name and computes the sub-application's full Go import path (for example, `my-mono/app/my-svc`), rewriting all generated `.go` imports (such as `my-mono/app/my-svc/internal/cmd`) and formatting the code automatically.
3. **Creates an isolated service layout**: Scaffolds dedicated `main.go`, `api/`, `internal/`, `hack/config.yaml`, `manifest/config/config.yaml`, `manifest/docker/`, `manifest/deploy/kustomize/`, `manifest/protobuf/`, `resource/`, `utility/`, and `Makefile`.

:::info Recommended Post-Creation Steps
1. Update `server.address` in `app/my-svc/manifest/config/config.yaml` (e.g. `:8001`) so multiple local services do not conflict on the default `:8000` port.
2. Update `DEPLOY_NAME` and `DOCKER_NAME` in `app/my-svc/Makefile` to match your service name (e.g. `my-svc`). To reuse the root-level Make rules directly, switch `include ./hack/...` to `include ../../hack/hack-cli.mk` and `include ../../hack/hack.mk`, then remove the duplicate `hack/*.mk` files inside the sub-application.
:::

## Day-to-Day Development and Independent Builds

In a `GoFrame` mono-repo, **source control and Go dependencies are unified at the root, while execution, configuration, code generation, and container deployment happen independently inside each service directory**.

### 1. Running Any Sub-Service Independently

Enter the service directory and run `gf run main.go` (or `go run main.go`):

```bash
# Start the HTTP API template (http://127.0.0.1:8000/hello)
cd my-mono/app/api-template && gf run main.go

# Start the backend service template (http://127.0.0.1:8199/echo/say?content=hi)
cd my-mono/app/svc-template && gf run main.go

# Start the scheduled background job template
cd my-mono/app/job-template && gf run main.go
```

### 2. Managing Per-Service `hack/config.yaml` and `manifest/`

Each service keeps its own development tooling config and deployment manifests isolated from peer services:

- **`app/<service>/hack/config.yaml`**: Development/CI-only configuration for `gf CLI`, defining the service's database schema connection (`gfcli.gen.dao`) and container build/registry settings (`gfcli.docker`):

  ```yaml
  gfcli:
    gen:
      dao:
        - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/my_svc_db"
          descriptionTag: true

    docker:
      build: "-a amd64 -s linux -p temp -ew"
      tagPrefixes:
        - my.image.pub/my-mono
  ```

- **`app/<service>/manifest/config/config.yaml`**: Runtime settings for that service (listen address, logger level, database links, etc.).
- **`app/<service>/manifest/docker/` and `manifest/deploy/kustomize/`**: Service-specific `Dockerfile`, `docker.sh`, and `Kubernetes` `Kustomize` manifests (`base/` and `overlays/develop/`).

### 3. Code Generation and Container Delivery per Service

Always invoke `make` or `gf gen` inside the **target sub-application directory** so generated files and container images are scoped to that service:

```bash
cd my-mono/app/my-svc

# Code generation
make dao        # Runs gf gen dao using this service's hack/config.yaml
make ctrl       # Runs gf gen ctrl from this service's api/ definitions
make service    # Runs gf gen service from this service's internal/logic/
make pb         # Runs gf gen pb from this service's manifest/protobuf/

# Build and deployment
make build              # Build only this service's binary
make image TAG=v1.0.0   # Build this service's Docker image
make image.push         # Build and push the image to the configured registry
make deploy TAG=develop # Deploy via Kustomize to the active Kubernetes cluster
```

### 4. Cross-Service Collaboration and Dependency Upgrades

- **Expose contracts only through `api/`**: Peer services inside the mono-repo can import another service's `api/` package directly (for example, `my-mono/app/svc-template/api/echo/v1`) to share request/response types, while each service's `internal/` implementation stays enforced as private by the Go compiler.
- **Scaling into `gRPC` microservices**: Place `.proto` definitions under `app/my-svc/manifest/protobuf/`, run `make pb` inside the service directory, and wire up `github.com/gogf/gf/contrib/rpc/grpcx/v2` to serve `gRPC` endpoints.
- **Upgrade `GoFrame` once for all services**: Run a single upgrade command from the mono-repo root:

  ```bash
  cd my-mono
  gf up -a
  ```

## Next Steps

- Deep dive into mono-repo governance and collaboration: [Microservice Mono-Repo Management](https://goframe.org/en/docs/design/project-mono-repo)
- Explore all `gf init` flags (including remote templates and interactive mode): [Project Creation - init](https://goframe.org/en/docs/cli/init)
- Build `gRPC` microservices with `grpcx`: [Microservice Development](https://goframe.org/en/docs/micro-service)
- Walk through standard layered API development: [API Development](https://goframe.org/en/quick/scaffold-api)
