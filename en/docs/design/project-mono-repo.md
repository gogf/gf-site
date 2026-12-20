---
title: "Mono-Repo Management"
url: "https://goframe.org/en/docs/design/project-mono-repo"
markdown_url: "https://goframe.org/en/docs/design/project-mono-repo.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design / 工程开发设计"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to GoFrame framework's support for microservices mono-repo management, covering gf init scaffolding commands for mono-repos and sub-services, go.work multi-module coordination, repository scope division, visibility control, API compatibility, Docker and Kustomize deployment, and built-in Makefile engineering commands."
keywords: ["GoFrame", "GoFrame Framework", "Microservices", "Mono-Repo Management", "Single Repo Management", "Code Development", "Permission Management", "Service Collaboration", "Code Repository", "Containerization Support", "kustomize", "go.work", "gf init", "Makefile", "Framework Commands"]
---

# Mono-Repo Management

This article aims to introduce `GoFrame` framework's support for microservices-mono-repo management mode, guiding developers on how to conduct code development and collaboration in a microservices-mono-repo management mode.

## 1. Pre-reading

Before starting this chapter, it is recommended to first understand the basic concepts and respective pros and cons of monolith repositories (`monolith`), microservices-multi-repo management (`multi-repo`), and microservices-mono-repo management (`mono-repo`): [What are the advantages and disadvantages of monolith and multi-repo, and which solution is better for microservices?](https://johng.cn/management/monorepo-vs-multirepo)

Management constraints of code repositories do not belong to the framework’s responsibilities. The `GoFrame` framework's scaffold supports initializing both single-repository (`mono-repo`) and standalone/multi-repository (`monolith/multi-repo`) projects to meet the needs of different teams. The specific repository management strategy is up to each team based on its own requirements, scenarios, and habits.

Use `gf init` to scaffold a mono-repo project and add new sub-services (for full options, see [Project Creation](https://goframe.org/en/docs/cli/init)):

```bash
# 1. Initialize a mono-repo project (using the built-in template-mono template)
gf init my-mono-repo -m

# 2. Enter the app directory and create a new sub-service (using the built-in template-mono-app template)
cd my-mono-repo/app
gf init user-svc -a
```

By default, a mono-repo maintains a single root `go.mod` to unify dependency versions across all services, and `gf init <app> -a` automatically computes the module import path relative to the parent module (for example, `my-mono-repo/app/user-svc`). If certain sub-services or shared components need independent `go.mod` files within the same repository, you can place a Go workspace file (`go.work`) at the repository root (via `go work init` and `go work use ./app/svc-a ./app/svc-b`) so cross-service local resolution, IDE navigation, and multi-module builds work seamlessly without publishing intermediate versions.
:::tip
To simplify and clarify the description of microservices-mono-repo management (`mono-repo`), we will refer to it as **large repo management** moving forward.
:::
## 2. Large Repo Management

### 1. Division of Repository Responsibilities

As noted in the pre-reading article, there's no silver bullet in the world, and large repos have both advantages and disadvantages. The most apparent drawbacks are **permission control** and **repository bloating**. To better manage the code repository and avoid the higher costs associated with these two drawbacks, we recommend minimizing the scope of microservices in a large repository as much as possible. The decision of which microservices need to be maintained in the repository depends on the frequency of cooperation between services.

#### 1) When intra-team cooperation frequency is higher than inter-team

- A typical scenario is for **non-microservice architecture products**, where service management responsibilities can be divided according to each business team. This way, the team can maintain scattered services in a unified code repository, fully utilizing the advantages of large repo management to improve intra-team development and maintenance efficiency.
- Another scenario is when the number of business microservices is not high (for example, within `50`), merging them into a large repository for management is feasible. Note that the number of services in large repo management is not determined by the number of people in the organizational structure.

#### 2) When cooperation frequency is high between multiple teams

If the number of business microservices is high, and interactions and collaborations between services are frequent, merging these services into a large repository for management can significantly improve collaboration efficiency. This typically occurs when microservices are within the same product line, across teams but not across centers or departments. Since this involves collaboration across multiple teams, it requires certain managerial authorization to drive.
:::tip
Microservice management is not only about code organization but also about organizational management.
:::
### 2. How Microservices Collaborate in a Large Repo

#### 1) Management of Code Visibility

The only thing that can be exposed between services is the interface, namely the `API`. The internal logic of each service should not be visible externally. Go language has a beneficial `internal` feature which can satisfy visibility management requirements. As shown in the large repo code example below, several services are managed under the `app` directory, each exposing its own `api` directory for direct reference by other services (enhancing collaboration efficiency), but the internal business logic is contained in the `internal` directory, not visible (and therefore inaccessible) to other services.

![](https://goframe.org/markdown/f9028ffb7bc51e7496f1d55b79091f73.png)

#### 2) Service Interface Invocation

Protocol files should be maintained separately in each service's directory. If the protocol file requires compilation, the compiled file should also be stored in its own service directory. The caller does not need to recompile and manage the target service's protocol files separately. For instance, with `HTTP API` interface definitions, the caller can directly reference the target service's `API` interface definition (in the following screenshot, `khaos-shark` is the caller, `khaos-oss` is the service provider).

![](https://goframe.org/markdown/b0035d25d52202b3f1b38d18980bf3ff.png)

The same logic applies to `RPC` interface calls between microservices (in the following screenshot, `user-api` is the caller, `user-rpc` is the service provider).

![](https://goframe.org/markdown/f02efd1e4c03b3cb111cb7b9015290ee.png)

#### 3) Strict Compatibility Requirements

As introduced above, through large repo code management, all services within the large repo maintain consistent versions. When the service `API` relied upon is updated, the caller's service (using the `SDK`) will also automatically get updated. This requires all services within the repository to **strictly ensure interface compatibility**, otherwise, there may be issues with interface invocation: at best, the caller's service compilation fails requiring code adjustments, at worst, it compiles successfully but throws runtime errors affecting the business. Publicly shared large repo base components will also be affected by compatibility issues.

Key points for ensuring compatibility in code design:

- **Do not arbitrarily delete or modify interface parameters, parameter names, types, or validation logic.**
- **When an interface must undergo non-compatible updates, use interface versioning management (such as `v1, v2, v3...`).**
- **Public components should rely on stable and mature external components as much as possible. If a custom component is necessary, ensure the compatibility of exposed methods.** _For example: basic functions like `json.Marshal&Unmarshal` may be wrapped by some libraries/functions, but later users may not know or trust this function, leading to redundant rewrites. Over time, these libraries/functions become unmaintained._

### 3. Microservice Containerization Support under Large Repos

#### 1) Unified Image Repository Management

Scattered image repositories can reduce efficiency in service containerization management and maintenance. To facilitate unified service containerization management, we recommend using a unified image repository for services under a large repo. The image repository address is maintained in the tool configuration files for each service:

![](https://goframe.org/markdown/424878f3a64d0cca7899c6fd13a8b9c7.png)

#### 2) Unified Compile, Submit Commands

The framework provides commonly used commands to compile programs, build images, and submit images.

- `make build`

Compiles the program to generate binary files.

For more information, please refer to the documentation: [Cross-Compiling](https://goframe.org/en/docs/cli/build)

- `make image`

Compiles the program and builds the image, generating a `Docker` image.

Use `make image TAG=xxx` to specify the tag name of the compiled image.

For more information, please refer to the documentation: [Image Building](https://goframe.org/en/docs/cli/docker)

- `make image.push`

Compiles the program, builds the image, and pushes it to the configured image repository.

Use `make image.push TAG=xxx` to specify the tag name of the compiled image.

#### 3) Unified Deployment, Debugging Commands

The framework offers common commands for containerized deployment of `Kubernetes` clusters, as well as integrated compile-deploy development commands.

- `make deploy _ENV=develop`

Deploys the current service to the `Kubernetes` cluster connected via local `kubeconfig`, where `_ENV` specifies the target environment directory under `manifest/deploy/kustomize/overlays/${_ENV}` (such as `develop`, `staging`, or `production`). Deployment `YAML` files are managed using the industry-standard `kustomize` tool. For detailed documentation, please refer to: [https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/](https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/)

![](https://goframe.org/markdown/353b86069be6e3cb8834aab4aad32e84.png)

- `make image.push deploy TAG=xxx _ENV=develop`

This is an integrated development and debugging command that builds the binary, builds and pushes the `Docker` image (tagged with `TAG`), deploys the `Kubernetes` manifests (from `overlays/${_ENV}`), and restarts the deployment in a single command.

:::tip
Note the variable conventions in the scaffolded `hack/hack.mk`: `TAG` sets the Docker image tag for `make image` / `make image.push`, whereas `make deploy` uses `_ENV` to select the `manifest/deploy/kustomize/overlays/${_ENV}` directory.
:::

### 4. Other Framework Commands under Large Repos

The framework provides a rich set of built-in tool commands defined in `hack/hack-cli.mk` and `hack/hack.mk`. These commands are typically executed inside a specific service directory, such as `./app/service-name`:

#### 1) `make cli`

Installs or upgrades the local `gf` `CLI` tool to the latest stable version.

#### 2) `make up`

Runs `gf up -a` to upgrade the local GoFrame framework and `CLI` tool to the latest stable community release.

For more information, please refer to: [Version Upgrade](https://goframe.org/en/docs/cli/up)

#### 3) `make ctrl`

Runs `gf gen ctrl` to parse interface definitions under `api` and automatically generate `controller` skeletons, interface constraints, and client `SDK` code.

For more information, please refer to: [Controller Generating](https://goframe.org/en/docs/cli/gen-ctrl)

#### 4) `make dao`

Runs `gf gen dao` to generate `DAO/DO/Entity` code files.

For more information, please refer to: [Dao/Do/Entity Generating](https://goframe.org/en/docs/cli/gen-dao)

#### 5) `make service`

Runs `gf gen service` to parse `internal/logic` and automatically generate the `internal/service` interface layer. In `GoLand IDE`, this command is often paired with a `File Watcher` for automatic regeneration on save.

For more information, please refer to: [Service Generating](https://goframe.org/en/docs/cli/gen-service)

#### 6) `make enums`

Runs `gf gen enums` to parse the specified code directory (defaults to `api`) and automatically generate enum loading code.

For more information, please refer to: [Enums Maintenance](https://goframe.org/en/docs/cli/gen-enums)

#### 7) `make pb`

Runs `gf gen pb` to compile `.proto` protocol files under `manifest/protobuf` and generate `Go` / `gRPC` code into the `api` directory.

For more information, please refer to: [Protobuf Compiling](https://goframe.org/en/docs/cli/gen-pb)

#### 8) `make pbentity`

Runs `gf gen pbentity` to automatically generate `protobuf` entity definitions from database table schemas.

For more information, please refer to: [Protobuf Entity Generating](https://goframe.org/en/docs/cli/gen-pbentity)

#### 9) More Commands

For more command support, please refer to the framework's official CLI documentation: [CLI Tool](https://goframe.org/en/docs/cli)
