---
title: "I18N"
url: "https://goframe.org/en/docs/core/gi18n"
markdown_url: "https://goframe.org/en/docs/core/gi18n.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / I18N"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of GoFrame's I18N internationalization component implemented by the gi18n module, featuring multi-format decoding with automatic file extension detection, single-file and subdirectory layouts, local file hot reload, gres resource embedding, concurrency-safe context-based language switching, and integration with gview and gerror."
keywords: ["GoFrame", "GoFrame Framework", "I18N", "Internationalization", "Localization", "Multilingual", "gi18n", "gi18n Module", "Go Language", "Hot Reload", "Resource Manager", "Context", "Template Engine", "gerror", "ITextArgs", "Multilingual Support"]
---

# I18N

## Introduction

The `GoFrame` framework provides a full-featured and easy-to-use `I18N` internationalization (localization) component implemented by the `gi18n` module. The translation and lookup methods of `gi18n.Manager` are concurrency-safe, supporting lazy initialization and automatic local file hot reload to help developers quickly build multilingual applications in `Go`.

**Usage:**

```go
import "github.com/gogf/gf/v2/i18n/gi18n"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/i18n/gi18n](https://pkg.go.dev/github.com/gogf/gf/v2/i18n/gi18n)

## Features

The `gi18n` component provides the following notable features:

- **Multi-Format Support with Automatic Extension Detection**: Powered by `gjson`, it supports `toml`, `yaml`, `yml`, `json`, `js`, `xml`, `ini`, and `properties` formats. Since `v2.10.1`, language files from both the local filesystem and `gres` resources are decoded based on their file extensions first, preventing misidentification when translation keys or values contain special characters such as `;`.
- **Single-File and Subdirectory Layouts**: Supports organizing translations as single language-named files (e.g., `en.toml`, `zh-CN.toml`) or as language subdirectories containing multiple modular files (e.g., `zh-CN/user.toml`, `zh-CN/order.yaml`), and allows mixing different file formats across languages.
- **Automatic Path Discovery and Local Hot Reload**: Automatically searches `manifest/i18n`, `manifest/config/i18n`, and `i18n` in priority order by default. For local filesystem directories, built-in `gfsnotify` watching automatically invalidates the cache on file modifications, additions, or deletions and lazily reloads translations without restarting the service.
- **Built-in `gres` Resource Manager Support**: Natively integrates with the resource manager (see [Resource](https://goframe.org/en/docs/core/gres)), allowing i18n files to be packed into the compiled binary and loaded directly from `gres` for convenient single-binary deployment.
- **Concurrency-Safe Language Switching via `Context`**: Supports per-request dynamic language switching via `gi18n.WithLanguage(ctx, lang)` and retrieval via `gi18n.LanguageFromCtx(ctx)`, ensuring concurrency safety in `Web`/`RPC` applications.
- **Rich Translation APIs and Custom Delimiters**: Supports direct key translation (`T` / `Translate`), template variable replacement (default delimiters `{#` and `}`, customizable via `SetDelimiters`), `fmt.Sprintf`-style formatted translation (`Tf` / `TranslateFormat`), and strict key lookup (`GetContent`).
- **Singleton and Independent Instance Modes**: Use `g.I18n()` / `gi18n.Instance()` or package-level shortcut functions for global singleton access, or create isolated `Manager` instances via `gi18n.New(options...)` for independent business domains.
- **Seamless Ecosystem Integration**: Built directly into the `gview` template engine (see [Template Engine](https://goframe.org/en/docs/core/gview)) so i18n tags work out of the box in templates, and works alongside `gerror.ITextArgs` to translate error message templates separately from their formatting arguments (see [Error Handling - I18N Support](https://goframe.org/en/docs/core/gerror-i18n)).

## Documentation

## Directory Index

- [I18N - Configuration](https://goframe.org/en/docs/core/gi18n-config.md): Detailed guide to configuring GoFrame's gi18n internationalization component, covering all supported file formats and…
- [I18N - Example](https://goframe.org/en/docs/core/gi18n-example.md): Comprehensive guide to using the gi18n internationalization component in GoFrame, covering singleton instances (g.I18n…
