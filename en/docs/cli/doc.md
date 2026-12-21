---
title: "Docs Download"
url: "https://goframe.org/en/docs/cli/doc"
markdown_url: "https://goframe.org/en/docs/cli/doc.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2026-12-01"
updated: "2026-12-21"
description: "Download the official GoFrame documentation from pages.goframe.org with gf doc and serve it locally for offline reading. Supports Chinese, English and bilingual docs, the latest and archived versions, a per-language lite archive and a full archive. The command runs an interactive wizard for version and download source selection, probes GitHub and built-in mirrors for connectivity, reuses downloaded copies and can download a corrupted archive again."
keywords: ["GoFrame", "GoFrame framework", "gf command line", "documentation download", "gf doc", "offline docs", "local documentation server", "interactive wizard", "mirror acceleration", "proxy download", "multilingual docs", "archived docs", "CLI tool", "GoFrame documentation", "lite edition"]
---

# Docs Download

`gf doc` downloads the official documentation from [pages.goframe.org](https://pages.goframe.org/) to the local disk and starts a local `HTTP` server, which is handy for offline reading and for networks where the site is hard to reach.

The command ships with an interactive wizard: choose a language, a documentation version, an edition (`lite`/`full`) and a reachable download source, then it downloads the archive and serves it on `127.0.0.1`. Downloaded copies are reused, so repeated runs are fast; download and extraction failures are reported clearly, and a corrupted archive can be downloaded again.

:::info
Starting from `v2.10.7`, the rewritten `gf doc` command with its interactive download wizard, multilingual/multi-version offline docs, and local cache reuse is officially included in released `gf` binaries. See [Tool Installation](https://goframe.org/en/docs/cli/install) for installation or upgrade instructions.
:::

## Usage

- `gf doc`
- `gf doc [OPTION]`

With no options the wizard asks for the language, the version, the download edition and the download source, then starts the local server:

```text
GoFrame Docs
Project version: v2.9.2
? Documentation language  Chinese (recommended) / English / Chinese + English
? Documentation version   2.10.x (latest), ~210 MB / 2.9.x (matches project), ~184 MB / ...
? Download edition        Lite (recommended, ~210 MB) / Full (~1.7 GB, compatibility only)
Checking connectivity for gh-pages-lite-zh.zip ...
  GitHub official          0.42s
  ghfast.top               0.31s
  ...
? Download source         GitHub official (official, 0.42s) / ghfast.top (third-party, 0.31s) / Custom proxy...
? Start a local documentation server after download?  Yes
```

The server only listens on `http://127.0.0.1:8080`; open that address to read the documentation offline.

## Interactive Wizard

The wizard runs only when no explicit selection is given and stdin is a terminal. Its steps are:

| Step | Prompt | Behaviour |
| --- | --- | --- |
| 1 | `Documentation language` | `Chinese (recommended)`, `English`, or `Chinese + English`. |
| 2 | `Documentation version` | Lists every version of the chosen language. The latest version is marked, the version matching the project `go.mod` is marked `(matches project)`, and sizes are shown when known. Skipped when the language has only one version. |
| 3 | `Download edition` | `Lite` (per-language archive) or `Full` (~1.7 GB, compatibility only). |
| 4 | Connectivity check | Probes the archive URL of the resolved branch through GitHub and every built-in mirror concurrently, printing the latency of each reachable source and the failure reason of unreachable ones. |
| 5 | `Download source` | The reachable sources, official first and then by latency, plus `Custom proxy...`. If nothing is reachable, it asks for a proxy prefix directly. |
| 6 | `Start a local documentation server after download?` | `Yes` serves the documentation after the download, `No` only downloads it. |

`Esc` or `Ctrl+C` cancels the current prompt, prints `Cancelled.` and exits without touching the cache.

When the selected documentation is already cached, the wizard first prints the local copies and asks `Use existing local documentation?`, offering each cached copy plus `Download or update documentation...`. If an already extracted archive is selected later, it asks whether to serve it, download it again, or cancel.

The wizard is skipped entirely when any of `--lang`, `--edition`, `--doc-version`, `--proxy` or `--source` is given, when `--no-input` is set, or when stdin is not a terminal. The download then uses the URL built from the given options and the defaults.

## Options

| Option | Default | Description |
| --- | --- | --- |
| `-p, --path` | system temp dir | Download root directory. Documentation is stored under `<path>/docs`. |
| `-o, --port` | `8080` | Local `HTTP` server port. The server always binds `127.0.0.1`. |
| `-u, --update` | `false` | Clear the cache of the selected archive and download it again. |
| `-c, --clean` | `false` | Remove the whole documentation cache and exit. |
| `-x, --proxy` | none | Download proxy prefix, for example `https://gh-proxy.com/`. A single prefix is expected; it is used verbatim in front of the GitHub archive URL. |
| `-s, --source` | none | Custom archive URL ending with `.zip`. Skips the remote catalog and all mirror probing. |
| `-l, --lang` | `zh` | Documentation language: `zh`, `en` or `both`. |
| `-e, --edition` | `lite` | Archive edition: `lite` or `full`. |
| `-V, --doc-version` | `auto` | Documentation version: `auto`, `latest`, or a concrete identifier such as `2.9.x`. |
| `-L, --list` | `false` | Print the available documentation catalog and exit. |
| `--no-serve` | `false` | Download only, do not start the `HTTP` server. |
| `--no-input` | `false` | Disable all interactive prompts. |

`--clean`, `--update`, `--list`, `--no-serve` and `--no-input` are one-shot switches: they are not part of the interactive flow and cannot be combined with a wizard selection.

The regular options also support the configuration file, for example in `hack/config.yaml` at the project root:

```yaml
gfcli:
  doc:
    lang: zh
    edition: lite
    port: 9000
```

## Versions and Editions

`--doc-version auto` (the default) reads the `github.com/gogf/gf/v2` requirement from the `go.mod` file in the current directory, converts `v2.9.2` into `2.9.x`, and uses that documentation when it exists. If the project version has no matching documentation, or no `go.mod` is found, the latest documentation is used with a printed notice.

`latest` resolves to the current latest documentation version, `2.10.x`. Concrete identifiers such as `2.9.x`, `2.8.x` or `1.16.x` select a frozen snapshot. An unavailable combination is an error, not a silent fallback.

Editions:

- `lite` downloads a single-language archive of one version. This is the recommended edition and the only one that supports `--lang both`.
- `full` downloads the complete `gh-pages` branch of [gogf/gf-site](https://github.com/gogf/gf-site), about 1.7 GB. It exists for compatibility; it always contains both languages and ignores `--lang` and `--doc-version`, printing a notice when either was set.

`--lang both` is only available for the latest version. Because only `zh` and `en` snapshots are published for archived versions, requesting `both` with `2.9.x` fails:

```text
language "both" only supports the latest documentation version, got "2.9.x"
```

The catalog is discovered at runtime, in order, from the GitHub REST branches API (5 second timeout, using `GITHUB_TOKEN` or `GH_TOKEN` when set), from `git ls-remote` (10 second timeout), and finally from the catalog compiled into the binary. New versions are therefore discovered without upgrading `gf`, and the command still works when GitHub is unreachable.

`gf doc -L` prints the resolved catalog, marking latest versions with `*` and ending with the full edition:

```text
$ gf doc -L
Documentation catalog source: git ls-remote
LANGUAGE  VERSION  BRANCH                   EDITION  SIZE
zh        2.10.x*  gh-pages-lite-zh         lite     ~210 MB
zh        2.9.x    gh-pages-lite-zh-2.9.x   lite     ~184 MB
zh        2.8.x    gh-pages-lite-zh-2.8.x   lite     ~182 MB
...
zh        1.16.x   gh-pages-lite-zh-1.16.x  lite     ~98 MB
en        2.10.x*  gh-pages-lite-en         lite     ~261 MB
en        2.9.x    gh-pages-lite-en-2.9.x   lite     ~181 MB
both      2.10.x*  gh-pages-lite            lite     ~472 MB
both      -        gh-pages                 full     ~1.7 GB
```

## Sources and Mirrors

By default the archive is downloaded from GitHub. In restricted networks the wizard probes the built-in mirrors first and only offers the reachable ones:

`GitHub official`, `gh-proxy.com`, `ghfast.top`, `gh-proxy.org`, `gh.monlor.com`, `ghproxy.imciel.com`, `ghproxy.cn`, `cors.isteed.cc`, `ghproxy.net`, `mirror.ghproxy.com`, `hub.gitmirror.com`, `ghproxy.homeboyc.cn`, `github.akams.cn`.

Each probe sends `HEAD` (falling back to `GET` when a mirror rejects `HEAD`) against the real archive URL with a 4 second timeout. Probes run concurrently, reachable sources come first, the official source stays ahead of the mirrors, and the rest are ordered by latency.

Outside the wizard there is no probing: pass `--proxy https://ghfast.top/` to download through a specific mirror, or `--source https://example.com/docs.zip` to download from an arbitrary absolute `http(s)` URL. The two options are mutually exclusive, and `--source` cannot be used with `--list`.

## Cache and Downloads

The cache root is `<path>/docs`, defaulting to `<system temp>/goframe/docs`:

```text
<root>/
  lite/
    zh/
      2.10.x/
        gf-site-gh-pages-lite-zh.zip
        gf-site-gh-pages-lite-zh/        # extracted site, entry file index.html
    en/
      2.9.x/
        ...
  gf-site-gh-pages/                      # full edition
```

Before any network request the command looks for an extracted `index.html` under the cache and reuses it, so repeated runs start the server immediately. `--update` deletes only the selected archive (for the full edition, its archive and directory) and downloads it again; `--clean` deletes the whole cache root.

Downloads are written to `<archive>.part` and renamed to `<archive>.zip` only after the transfer completes, so a partial transfer is never extracted as a complete archive. Interrupted downloads are not resumed; running the command again starts over.

On a terminal the progress is drawn with an interactive progress bar; when output is redirected the command prints a progress line every 5 seconds or 10 percent instead.

The archive is extracted into a `.staging-<branch>` directory and moved into place atomically, so an interrupted extraction never leaves a half-populated documentation directory. If extraction fails the archive is treated as corrupted: interactively the command offers to download it again once, otherwise it fails with a hint to run `gf doc --update`.

## Local Server

After a successful download the command serves the extracted site on `127.0.0.1:<port>`:

```text
Access address http://127.0.0.1:8080 in /tmp/goframe/docs/lite/zh/2.10.x/gf-site-gh-pages-lite-zh
```

The static site uses extension-less URLs, so the server indexes every `*.html` page and maps `/docs/cli` to `docs/cli.html` before falling back to the file server. Only loopback connections are accepted; use `--no-serve` when the documentation is only needed on disk.

## Examples

```shell
# Interactive: choose language, version, edition and mirror
gf doc

# Chinese latest documentation, downloaded only, in a custom directory
gf doc -l zh -V latest --no-serve -p /data/docs

# English documentation matching the project go.mod, through a mirror, port 9000
gf doc -l en -x https://ghfast.top/ -o 9000

# Bilingual latest documentation
gf doc -l both

# Frozen Chinese 2.9.x snapshot
gf doc -l zh -V 2.9.x

# Full archive for compatibility (both languages, ignores -l and -V)
gf doc -e full --no-serve

# Custom archive, for restricted networks
gf doc -s https://example.com/gf-site-gh-pages-lite-zh.zip

# Refresh the selected documentation
gf doc -l zh -u

# Inspect the catalog without downloading
gf doc -L

# Remove every cached copy
gf doc -c
```

## FAQ

- **The catalog falls back to built-in entries.** The GitHub API was rate limited or blocked, and `git ls-remote` failed too. Set `GITHUB_TOKEN` to raise the API limit; downloads still work through a mirror.
- **Every source is reported unreachable.** The network cannot reach GitHub or any built-in mirror. Enter a custom proxy in the wizard, or pass `--source` with an internal archive URL.
- **`language "both" only supports the latest documentation version`.** Archived bilingual archives are not published; request `zh` or `en` instead.
- **`documentation for language "en" version "2.8.x" is not available`.** Only `zh` snapshots exist before `2.9.x`; pick a version listed by `gf doc -L`.
- **The port is already in use.** Pass another port with `-o`.
- **The archive keeps failing to extract.** Run `gf doc --update` to discard the cached archive and download it again.
