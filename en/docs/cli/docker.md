---
title: "Image Building"
url: "https://goframe.org/en/docs/cli/docker"
markdown_url: "https://goframe.org/en/docs/cli/docker.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2024-11-24"
updated: "2026-12-18"
description: "The gf docker command in the GoFrame CLI packages a GoFrame project into a Docker image and optionally pushes it to one or more registries. Starting from v2.5, binary compilation is disabled by default (gf build runs only when -b/--build is explicitly specified and MAIN is non-empty); it uses manifest/docker/Dockerfile by default, automatically executes manifest/docker/docker.sh before docker build when present, and supports configuration via CLI flags or the gfcli.docker node in hack/config.yaml."
keywords: ["GoFrame", "GoFrame framework", "Docker image building", "gf docker", "Makefile build", "binary build", "gf build", "Dockerfile", "docker.sh", "multi-registry push", "tagPrefixes", "tagName", "auto push", "hack/config.yaml", "gfcli.docker"]
---

# Image Building

:::tip
Starting from `v2.5`, to keep CLI commands decoupled, `gf docker` **no longer compiles the binary by default** (`-b`/`--build` defaults to an empty string). It is recommended to use `Makefile` targets to compose `gf build`, `gf gen enums`, and `gf docker` (standard project templates provide `make build`, `make enums`, and `make docker`), which is cleaner and easier to maintain.
:::

## Usage

```text
$ gf docker -h
USAGE
    gf docker [MAIN] [OPTION]

ARGUMENT
    MAIN    main file path for "gf build", it's "main.go" in default. empty string for no binary build

OPTION
    -f, --file           file path of the Dockerfile. it's "manifest/docker/Dockerfile" in default
    -s, --shell          path of the shell file which is executed before docker build
    -b, --build          binary build options before docker image build, it's "-a amd64 -s linux" in default
    -t, --tag            full tag for this docker, pattern like "xxx.xxx.xxx/image:tag"
    -tn, --tagName       tag name for this docker, pattern like "image:tag". this option is required with TagPrefixes
    -tp, --tagPrefixes   tag prefixes for this docker, which are used for docker push. this option is required with
                         TagName
    -p, --push           auto push the docker image to docker registry if "-t" option passed
    -e, --extra          extra build options passed to "docker image"
    -h, --help           more information about this command

EXAMPLE
    gf docker
    gf docker -t hub.docker.com/john/image:tag
    gf docker -p -t hub.docker.com/john/image:tag
    gf docker main.go
    gf docker main.go -t hub.docker.com/john/image:tag
    gf docker main.go -t hub.docker.com/john/image:tag
    gf docker main.go -p -t hub.docker.com/john/image:tag
    gf docker main.go -p -tp ["hub.docker.com/john","hub.docker.com/smith"] -tn image:tag

DESCRIPTION
    The "docker" command builds the GF project to a docker images.
    It runs "gf build" firstly to compile the project to binary file.
    It then runs "docker build" command automatically to generate the docker image.
    You should have docker installed, and there must be a Dockerfile in the root of the project.
```

### Execution Flow and Prerequisites

`gf docker` executes the following steps in order:

1. **Optional binary compilation**: Only when `MAIN` is non-empty (default `main.go`) **and** `-b`/`--build` is explicitly provided does it run `gf build <MAIN> <build> --exitWhenError`. If `-b`/`--build` is omitted, binary compilation is skipped.
2. **Optional pre-build shell script**: Checks whether the file specified by `-s`/`--shell` (default `manifest/docker/docker.sh`) exists. If present, its contents are executed before `docker build` (`.sh` files are automatically skipped on `Windows`).
3. **Docker image build**: Runs `docker build` using the `Dockerfile` specified by `-f`/`--file` (default `manifest/docker/Dockerfile`) with `.` as the build context. When multiple `tagPrefixes` are combined with `tagName`, the first tag is built with `docker build` and each additional tag is created with `docker tag`.
4. **Optional image push**: When `-p`/`--push` is enabled and tags are non-empty, runs `docker push` for every generated tag.

Prerequisites:

- `docker` is installed and accessible in `PATH`;
- The `Dockerfile` specified by `-f`/`--file` exists (defaults to `manifest/docker/Dockerfile`, not the project root).

### Parameter Description

| Parameter | Short | Default | Description |
| --- | --- | --- | --- |
| `MAIN` | - | `main.go` | Entry `Go` file path passed to `gf build`; only takes effect when `-b`/`--build` is also set. |
| `file` | `-f` | `manifest/docker/Dockerfile` | Path to the `Dockerfile`. |
| `shell` | `-s` | `manifest/docker/docker.sh` | Shell script path executed automatically before `docker build`. Skipped if the file does not exist; `.sh` scripts are skipped on `Windows`. |
| `build` | `-b` | Empty string `""` | Build options passed to `gf build` prior to building the Docker image. Empty by default, meaning **no binary compilation is performed by default**; when explicitly set (for example, `"-a amd64 -s linux -p ./temp"`), `gf build` is executed with `--exitWhenError` appended automatically. |
| `tag` | `-t` | Empty | Full image tag for a single target, e.g. `hub.docker.com/john/image:tag`. |
| `tagName` | `-tn` | Empty | Image name and tag suffix, e.g. `image:tag`. **Must be used together with `tagPrefixes`** (`required-with:TagPrefixes` validation rule); passing `-tn` alone fails validation. |
| `tagPrefixes` | `-tp` | Empty | List of registry prefixes for building and pushing to multiple registries. **Must be used together with `tagName`** (`required-with:TagName` validation rule). |
| `push` | `-p` | `false` | Automatically run `docker push` for all tagged images after building. |
| `extra` | `-e` | Empty | Extra flags passed directly to `docker build` (e.g. `"--platform linux/amd64 --no-cache"`). |

:::note
The brief text for `-b` and the `DESCRIPTION` section in `gf docker -h` still contain legacy wording from earlier versions. Actual runtime behavior follows the parameter table and execution flow above: `-b` defaults to empty (no automatic `gf build`), `-f` defaults to `manifest/docker/Dockerfile`, and `-s` defaults to `manifest/docker/docker.sh`.
:::

## Usage Examples

### Building and Pushing a Single Image Tag

For a single image tag, use `-t`/`--tag` (do not pass `-tn` by itself):

```bash
# Build and push directly from manifest/docker/Dockerfile (without running gf build)
gf docker -p -t loads/gf-demos:test

# Cross-compile the Linux binary via gf build first, then build and push the image
gf docker main.go -b "-a amd64 -s linux -p ./bin" -p -t loads/gf-demos:test
```

Sample output:

```text
$ gf docker main.go -b "-a amd64 -s linux -p ./bin" -p -t loads/gf-demos:test
2026-01-15 10:47:28.207 start building...
2026-01-15 10:47:28.207 go build -o ./bin/linux_amd64/main main.go
2026-01-15 10:47:35.894 done!
Sending build context to Docker daemon  37.63MB
Step 1/8 : FROM loads/alpine:3.8
 ---> f9fb622e6db2
Step 2/8 : ENV WORKDIR /app
 ---> Using cache
 ---> 3e7129c087c9
Step 3/8 : ADD ./bin/linux_amd64/main $WORKDIR/main
 ---> 3661a9dea494
Step 4/8 : RUN chmod +x $WORKDIR/main
 ---> Running in 1d49d5d91080
Removing intermediate container 1d49d5d91080
 ---> a03ee04e3380
...
Successfully built fbbc05842901
Successfully tagged loads/gf-demos:test
The push refers to repository [docker.io/loads/gf-demos]
b4025b95a79f: Preparing
...
```

### Pushing to Multiple Registries

Combine `-tp`/`--tagPrefixes` and `-tn`/`--tagName` to tag and push to multiple registries in one command:

```bash
gf docker -p -tp '["hub.docker.com/john","ccr.ccs.tencentyun.com/john"]' -tn my-app:v1.0.0
```

## Configuration File Example

It is recommended to maintain Docker build settings under the `gfcli.docker` node in `hack/config.yaml`:

```yaml
gfcli:
  docker:
    build: "-a amd64 -s linux -p temp"
    file: "manifest/docker/Dockerfile"
    shell: "manifest/docker/docker.sh"
    tagPrefixes:
      - ccr.ccs.tencentyun.com/my-namespace
      - hkccr.ccs.tencentyun.com/my-namespace
```

With `tagPrefixes` configured in `hack/config.yaml`, routine releases only need `-tn` and `-p`:

```bash
gf docker -p -tn my-app:v1.0.0
```
