---
title: "Resource - Best Practices"
url: "https://goframe.org/en/docs/core/gres-practice"
markdown_url: "https://goframe.org/en/docs/core/gres-practice.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Resource Management"
published: "2024-11-24"
updated: "2026-12-18"
description: "Best practices for resource management in the GoFrame framework. Explains how to keep static asset development unaffected during development using the standard GoFrame project structure (internal/packed), and how to configure packSrc and optional packDst (defaulting to internal/packed/build_pack_data.go) in hack/config.yaml so gf build automatically packs resources into the binary and cleans up temporary files afterward."
keywords: ["Resource Management", "GoFrame", "GoFrame Framework", "Project Structure", "Static Files", "Development Phase", "CLI Tool", "Cross Compilation", "gf build", "packSrc", "packDst", "internal/packed", "hack/config.yaml", "Binary File", "Configuration Management", "Development Efficiency"]
---

# Resource - Best Practices

One of the design goals of resource management is to avoid affecting static file development during the development phase, executing packing only at release time and automatically cleaning up temporary files afterward. It only affects the generated binary executable, making it transparent and convenient for developers.

## Prepare the Project

It is recommended to use the official `GoFrame` standard project directory structure and scaffold your project with the `CLI` tool, since the framework's engineering conventions and examples are built around this layout, making it easier to learn and improving development efficiency. In particular, the project includes an `internal/packed` directory dedicated to storing packed resource code; by default, it contains an empty placeholder `go` file that does nothing and is already imported at the top of `main.go`.

![](https://goframe.org/markdown/f684a4fd1a310e760d058df443cf2108.png)

## Development Phase

During the development phase, developers generally do not need to think about resource management — simply develop as usual and place static assets under the `resource` directory as recommended. Static files are read directly from the local filesystem during development.

## Prepare for Release

Once development is complete and you want to embed static assets, template files, or configuration files into the binary executable for single-binary deployment, the resource management component steps in. Configure cross-compilation settings as described in [Cross-Compiling](https://goframe.org/en/docs/cli/build). Use the `CLI` tool to build the executable and manage your build configuration in `hack/config.yaml`. A reference configuration looks like this:

```yaml
gfcli:
  build:
    name:      "my-app"
    arch:      "amd64"
    system:    "linux"
    mod:       "none"
    cgo:       0
    packSrc:   "manifest/config,manifest/i18n,resource/public,resource/template"
    packDst:   "internal/packed/build_pack_data.go"
    version:   ""
    output:    "./bin"
    extra:     ""
```

Please note the `packSrc` configuration option, which specifies the source directories to be automatically packed into the binary executable during compilation (multiple paths separated by `,`). An optional `packDst` option is also supported to specify the temporary generated `Go` file path; its default value is `"internal/packed/build_pack_data.go"`, which can usually be left at the default. Next, run the build command in the project root directory:

```bash
gf build
```

During compilation, this command automatically invokes `gf pack` to package the directories listed in `packSrc` into a temporary `Go` file at `packDst`, compiles the binary, and automatically removes the temporary file afterward (if it did not previously exist).

:::tip
In most production scenarios, configuration files may not need to be embedded into the binary executable. Choose what to pack according to your business requirements.
:::

## Release and Run

Deploy and run the compiled binary executable directly.
