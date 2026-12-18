---
slug: '/docs/cli/doc'
title: 'Offline Docs'
sidebar_position: 13
hide_title: true
keywords: [GoFrame, GoFrame framework, gf doc, offline documentation, local docs, HTTP static server, CLI tool, gh-pages, gf-site, download proxy, mirror acceleration, hack/config.yaml, gfcli.doc, offline browsing, static site]
description: 'The gf doc command in the GoFrame CLI automatically downloads and extracts the static documentation archive from the gh-pages branch of gogf/gf-site on GitHub, then launches a local HTTP static file server (defaulting to http://127.0.0.1:8080). Developers can customize the storage path, listening port, GitHub mirror proxy prefix, and update or clean actions via CLI flags or the gfcli.doc configuration node in hack/config.yaml.'
---

## Overview

The `gf doc` command deploys and serves the official `GoFrame` documentation site locally, making it easy to browse documentation in **offline**, **intranet**, or **low-bandwidth** environments.

When running `gf doc`, the tool automatically performs the following workflow:

1. Checks whether the extracted documentation directory (`gf-site-gh-pages`) already exists in the local cache directory; if so, it skips downloading and extraction.
2. Otherwise, downloads the static site archive from the `gh-pages` branch of `gogf/gf-site` on `GitHub` (`https://github.com/gogf/gf-site/archive/refs/heads/gh-pages.zip`) and extracts it locally.
3. Starts a built-in `HTTP` static file server listening on port `8080` by default, allowing you to browse the complete documentation offline at `http://127.0.0.1:8080`.

## Usage

```text
$ gf doc -h
USAGE
    gf doc [OPTION]

OPTION
    -p, --path     download docs directory path, default is "%temp%/goframe"
    -o, --port     http server port, default is 8080
    -u, --update   clean docs directory and update docs
    -c, --clean    clean docs directory
    -x, --proxy    proxy for download, such as https://hub.gitmirror.com/;https://ghproxy.com/;https://ghproxy.net/;https://ghps.cc/
    -h, --help     more information about this command
```

## Options

`gf doc` supports all of the following command-line options:

| Option | Short | Default | Description |
| --- | --- | --- | --- |
| `--path` | `-p` | `goframe/docs` under system temp dir | Root directory for storing downloaded docs. When omitted, defaults to the OS temp directory (`gfile.Temp("goframe/docs")`); when `<path>` is given, files are stored under `<path>/docs` and extracted to `<path>/docs/gf-site-gh-pages`. |
| `--port` | `-o` | `8080` | Listening port for the local `HTTP` static server (`http://127.0.0.1:<port>`). |
| `--update` | `-u` | `false` | Removes the existing local docs directory, re-downloads and extracts the latest archive, and then starts the server. |
| `--clean` | `-c` | `false` | Removes the local cached docs directory and exits immediately without downloading or starting the `HTTP` server. |
| `--proxy` | `-x` | Empty | `GitHub` download mirror proxy prefix, concatenated directly before the download `URL` (`proxy + DocURL`), e.g. `https://ghproxy.net/`. |

:::tip Passing Boolean Options
In `GoFrame v2.10.6`, `--update` (`-u`) and `--clean` (`-c`) are not marked as orphan flags. Pass an explicit boolean value such as `-u=true` / `--update=true` or `-c=true` / `--clean=true`, or set them to `true` in the configuration file.
:::

:::note About the `--proxy` Prefix
`--proxy` constructs the final download address via direct string concatenation:

```text
Final URL = <proxy> + "https://github.com/gogf/gf-site/archive/refs/heads/gh-pages.zip"
```

Include a trailing slash `/` at the end of the proxy prefix when needed (for example `https://ghproxy.net/`). Availability of third-party public mirrors may vary over time; choose an accessible mirror for your network environment.
:::

## Configuration File Support

`gf doc` binds to the `gfcli.doc` configuration node, enabling you to persist frequently used settings (such as a custom storage directory, port, and mirror proxy) in `hack/config.yaml` (or the framework's default configuration file). Command-line flags take precedence over config file values.

Example configuration in `hack/config.yaml`:

```yaml
gfcli:
  doc:
    path:   "/data/goframe"
    port:   8090
    proxy:  "https://ghproxy.net/"
    update: false
    clean:  false
```

After saving the configuration, run `gf doc` directly to launch the local documentation server with those settings.

## Examples

### 1. Start Local Offline Docs with Defaults

```bash
gf doc
```

Sample output on first run:

```text
Directory where the document is downloaded: /tmp/goframe/docs
File does not exist, start downloading: https://github.com/gogf/gf-site/archive/refs/heads/gh-pages.zip
Download successful, time-consuming: 12.345s
Start unzipping the file...
Download and unzip successful
Access address http://127.0.0.1:8080 in /tmp/goframe/docs/gf-site-gh-pages
```

On subsequent runs, `gf doc` detects the cached directory and starts the server immediately:

```text
Directory where the document is downloaded: /tmp/goframe/docs
Document already exists, no need to download and unzip
Access address http://127.0.0.1:8080 in /tmp/goframe/docs/gf-site-gh-pages
```

### 2. Custom Storage Path, Port, and Download Proxy

```bash
# Cache docs under ./local-docs (actual directory: ./local-docs/docs), listen on port 9090, and download via proxy
gf doc -p ./local-docs -o 9090 -x https://ghproxy.net/
```

### 3. Update Cached Offline Docs

```bash
# Clean the old cache, re-download the latest gh-pages docs, and start the server
gf doc -u=true
```

### 4. Clean Cached Docs Only

```bash
# Remove the default cache directory and exit
gf doc -c=true

# Remove a custom cache directory (removes ./local-docs/docs)
gf doc -p ./local-docs -c=true
```

:::info Automatic Cleanup on Unzip Failure
If a downloaded archive is corrupted or incomplete and fails to extract, `gf doc` automatically removes the broken `.zip` file so the next execution performs a fresh download.
:::

## Related Documentation

- [CLI Tool](./开发工具.md)
- [Configuration](../核心组件/配置管理/配置管理.md)
