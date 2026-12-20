---
title: "Deployment - Container"
url: "https://goframe.org/en/docs/deploy/container"
markdown_url: "https://goframe.org/en/docs/deploy/container.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Deployment"
category: "Deployment"
published: "2024-11-24"
updated: "2026-12-18"
description: "Production guide to containerized Docker deployment for GoFrame applications, covering static cross-compilation via go build and gf build, modern multi-arch base images (alpine:3.20 and debian:bookworm-slim), standardized gf docker and scaffold Makefile workflows with Kustomize, configuration center decoupling (apollo, consul, kubecm, nacos, polaris), and container runtime practices."
keywords: ["container deployment", "GoFrame", "GoFrame framework", "Docker", "Golang", "cross-compilation", "static compilation", "gf build", "gf docker", "Makefile", "Alpine", "Debian", "Dockerfile", "Kustomize", "Kubernetes", "configuration center", "image distribution"]
---

# Deployment - Container

Container deployment packages and runs `GoFrame` applications inside `Docker` containers. It is the most widely adopted and recommended production deployment approach in cloud-native environments.

> The examples below follow the standard `GoFrame v2` project scaffold, with the compiled binary named `main`.

## 1. Compile the Application

Cross-platform static compilation is one of `Go`'s strongest advantages, letting you compile self-contained executables without external dynamic library dependencies directly from your workstation or `CI` runner.

### Option 1: Native `go build`

Run the following command to statically compile a `Linux amd64` binary (change `GOARCH` to `arm64` for `ARM64` servers):

```bash
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o ./temp/linux_amd64/main main.go
```

The resulting `./temp/linux_amd64/main` binary can run directly inside a `Linux amd64` container.

### Option 2: Using `gf build` (Recommended)

`gf build` from the `GoFrame CLI` wraps `go build` for engineering workflows: it disables `CGO` by default, supports multi-OS and multi-architecture builds, automatically embeds build metadata (`Go` version, `GoFrame` version, `Git Commit`, build timestamp, etc., readable via `gbuild`), supports resource packing with `--ps`, and reads defaults from `gfcli.build` in `hack/config.yaml`.

```bash
# Cross-compile a Linux amd64 binary to ./temp/linux_amd64/main
gf build main.go -a amd64 -s linux -n main -p ./temp

# Or build using the gfcli.build section in hack/config.yaml
gf build -ew
```

See [Cross-Compilation (gf build)](https://goframe.org/en/docs/cli/build) for full details.

## 2. Build the Container Image

Package the statically compiled executable into a `Docker` image for distribution and deployment. Choose an actively maintained official multi-architecture (`amd64` / `arm64`) base image:

- **`alpine:3.20`** (recommended): Lightweight, producing final `GoFrame` images of roughly `20MB - 40MB`. Install `ca-certificates` and `tzdata` if your service makes outbound `HTTPS` calls or relies on local timezones.
- **`debian:bookworm-slim`**: Recommended when your project enables `CGO`, requires full `glibc` compatibility, or needs richer diagnostic utilities.

:::warning
The legacy `loads/alpine:3.8` image referenced in older guides and templates is based on `Alpine 3.8`, which reached End-of-Life (EOL) in 2020 and lacks modern `arm64` multi-arch support. Do not use it in production; migrate to actively maintained official images such as `alpine:3.20` or `debian:bookworm-slim`.
:::

### Reference `Dockerfile`

In the standard `GoFrame v2` scaffold, the `Dockerfile` lives at `manifest/docker/Dockerfile`:

```dockerfile
FROM alpine:3.20

LABEL maintainer="john@goframe.org"

###############################################################################
#                                INSTALLATION
###############################################################################

# Install root CA certificates and timezone data (keep as needed)
RUN apk add --no-cache ca-certificates tzdata

ENV TZ=Asia/Shanghai
ENV WORKDIR=/app

WORKDIR $WORKDIR

# Copy the compiled binary and ensure it is executable
COPY ./temp/linux_amd64/main $WORKDIR/main
RUN chmod +x $WORKDIR/main

# Copy static resources and configuration files (adjust to your architecture)
COPY resource $WORKDIR/resource
COPY manifest/config $WORKDIR/manifest/config

###############################################################################
#                                   START
###############################################################################
EXPOSE 8000
CMD ["./main"]
```

:::tip
Use the exec form `CMD ["./main"]` instead of the shell form `CMD ./main` so the `Go` process runs as `PID 1` and receives `SIGTERM` directly for graceful server shutdown.
:::

### Manual Build with `docker build`

Run from the project root directory:

```bash
docker build -t main:latest -f manifest/docker/Dockerfile .
```

### Build and Push with `gf docker` (Recommended)

The `GoFrame CLI` provides `gf docker` to standardize image building and multi-registry pushing. It uses `manifest/docker/Dockerfile` by default and automatically runs `manifest/docker/docker.sh` before `docker build` if the script exists:

```bash
# Build a single image tag from manifest/docker/Dockerfile (does not run gf build by default)
gf docker -t main:latest

# Cross-compile the Linux binary first with gf build, then build and push the image
gf docker main.go -b "-a amd64 -s linux -n main -p ./temp" -p -t registry.example.com/my-ns/main:v1.0.0

# Build and push to multiple registries (-tp and -tn must be used together)
gf docker -p -tp '["registry.example.com/my-ns","ccr.ccs.tencentyun.com/my-ns"]' -tn main:v1.0.0
```

:::note
Starting from `GoFrame v2.5`, `-b`/`--build` in `gf docker` defaults to an empty string and **does not automatically run `gf build`**. Pass `-b` explicitly when you want integrated binary compilation, or orchestrate `make build` followed by `make image` via `Makefile` as shown below. See [Image Building (gf docker)](https://goframe.org/en/docs/cli/docker) for full options and `hack/config.yaml` reference.
:::

### Notes

In production architectures, **static assets** and **configuration files** are frequently decoupled from the application image:

- **Decoupled front-end/back-end projects**: Front-end assets (such as `Vue` or `React` builds) are typically served via `CDN` or `Nginx`, so `resource/public` does not need to be bundled into the back-end image.
- **Configuration centers and `Kubernetes ConfigMap`**: When using a remote configuration center, production files under `manifest/config` are normally kept out of the image. The official `GoFrame` community repository `contrib/config/` provides adapters for **`apollo`**, **`consul`**, **`kubecm`** (`Kubernetes ConfigMap`), **`nacos`**, and **`polaris`**—see [Configuration Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib).

Adjust the `COPY resource` and `COPY manifest/config` directives in the `Dockerfile` above according to your deployment architecture.

## 3. Standardized Workflow (`Makefile` and `Kustomize`)

A standard `GoFrame v2` project initialized with `gf init` includes a `Makefile` (importing `hack/hack.mk`), `hack/config.yaml`, `manifest/docker/Dockerfile`, and `manifest/deploy/kustomize` manifests, giving you a ready-to-use build, image, and `Kubernetes` deployment workflow.

### Core `Makefile` Targets

| Command | Underlying Action | Description |
| --- | --- | --- |
| `make build` | `gf build -ew` | Cross-compiles the binary according to `gfcli.build` in `hack/config.yaml`, exiting immediately on error. |
| `make image` | `gf docker -tn ...` | Automatically tags the image using the short `Git` commit hash (or a custom `TAG=v1.0.0`) and builds with `manifest/docker/Dockerfile`. |
| `make image.push` | `make image PUSH=-p` | Builds the image and automatically pushes it to registries configured under `gfcli.docker.tagPrefixes` in `hack/config.yaml`. |
| `make deploy` | `kustomize build` + `kubectl apply` | Renders `manifest/deploy/kustomize/overlays/<env>`, applies manifests to the current `kubectl` context, and triggers a rolling `Deployment` update. |

### `hack/config.yaml` Example

Centralize build and registry settings in `hack/config.yaml`:

```yaml
gfcli:
  build:
    name: "main"
    arch: "amd64"
    system: "linux"
    path: "./temp"
  docker:
    file: "manifest/docker/Dockerfile"
    shell: "manifest/docker/docker.sh"
    tagPrefixes:
      - registry.example.com/my-ns
```

Then run your build, push, and deploy workflow cleanly:

```bash
# 1. Compile the Linux binary
make build

# 2. Build and push the container image (tagged with Git commit hash or explicit TAG)
make image.push TAG=v1.0.0

# 3. Deploy to Kubernetes with Kustomize (specify overlay environment, e.g. _ENV=develop)
make deploy _ENV=develop
```

## 4. Run the Container Image

When running locally or on a standalone host, map the container port to the host using `-p` (the default `GoFrame v2` scaffold listens on `:8000`):

```bash
docker run -d --name gf-app -p 8000:8000 main:latest
```

To mount an external production configuration directory and select a specific configuration file via environment variable (see [File Configuration](https://goframe.org/en/docs/core/gcfg-file)):

```bash
docker run -d \
  --name gf-app \
  -p 8000:8000 \
  -v /etc/gf-app/config:/app/manifest/config:ro \
  -e GF_GCFG_FILE=config.prod.yaml \
  main:latest
```

## 5. Image Distribution

Push built container images to a public or private container registry for distribution:

- **Docker Hub**: [https://hub.docker.com/](https://hub.docker.com/)
- **Alibaba Cloud Container Registry (ACR)**: [https://www.aliyun.com/product/acr](https://www.aliyun.com/product/acr)
- **GitHub Container Registry (GHCR)**: [https://ghcr.io](https://ghcr.io)
- **Self-hosted Enterprise Registry (Harbor)**: [https://goharbor.io/](https://goharbor.io/)

## 6. Container Orchestration

In enterprise production environments, `Docker` containers are typically managed with `Kubernetes` (recommended; the official scaffold includes `manifest/deploy/kustomize` out of the box) or `Docker Swarm` for autoscaling, service discovery, rolling updates, and health checks. Refer to the official resources below:

- [https://kubernetes.io/](https://kubernetes.io/)
- [https://kustomize.io/](https://kustomize.io/)
- [https://docs.docker.com/engine/swarm/](https://docs.docker.com/engine/swarm/)
