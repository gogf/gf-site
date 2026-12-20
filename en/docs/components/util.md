---
title: "Utilities"
url: "https://goframe.org/en/docs/components/util"
markdown_url: "https://goframe.org/en/docs/components/util.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Utilities"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview and index of all 9 utility sub-packages under GoFrame's util directory: grand (random), guid (unique ID), gmeta (struct metadata), gconv (type conversion), gvalid (validation), gpage (pagination, deprecated), gutil (utility functions), gtag (struct tag management), and gmode (runtime mode management), helping developers quickly locate and adopt framework utilities."
keywords: ["Utilities", "GoFrame", "GoFrame Framework", "util", "grand", "guid", "gmeta", "gconv", "gvalid", "gpage", "gutil", "gtag", "gmode", "Tool Library", "Components", "Development Efficiency"]
---

# Utilities

## Basic Introduction

The `util` directory (`github.com/gogf/gf/v2/util`) brings together `9` high-frequency utility packages in `GoFrame`, covering random generation, global unique IDs, struct metadata, type conversion, data validation, struct tag management, runtime mode management, and common collection, reflection, and exception-handling helpers.

## Component Index

| Document | Package Path | Description |
| --- | --- | --- |
| [Random](https://goframe.org/en/docs/components/util-grand) | `util/grand` | High-performance random integers, durations, bytes, strings, permutations, and probability checks backed by `crypto/rand` buffering |
| [Unique Number](https://goframe.org/en/docs/components/util-guid) | `util/guid` | Fast `32`-byte global unique string generator supporting default mode and up to `2` custom byte-slice inputs |
| [Metadata](https://goframe.org/en/docs/components/util-gmeta) | `util/gmeta` | Embeds `gmeta.Meta` (`g.Meta`) in structs to attach and dynamically retrieve struct-level metadata tags at runtime |
| [Type Conversion](https://goframe.org/en/docs/components/util-gconv) | `util/gconv` | Versatile type conversion and struct/map scanning engine with generics and custom converters |
| [Data Validation](https://goframe.org/en/docs/components/util-gvalid) | `util/gvalid` | Declarative data and struct validation engine with built-in rules, custom rules, and `i18n` error messages |
| [Pagination](https://goframe.org/en/docs/components/util-gpage) | `util/gpage` | Server-side template pagination helper (**marked `Deprecated` since `v2.10.0`**, scheduled for removal in `v3.0`) |
| [Utility Functions](https://goframe.org/en/docs/components/util-gutil) | `util/gutil` | Common development helpers including pretty dumping, safe goroutines/try-catch, deep copy, comparators, Map/Slice/List/Struct, and reflection utilities |
| [Tag Management-gtag](https://goframe.org/en/docs/components/util-gtag) | `util/gtag` | Standard framework `Struct Tag` constants, field mapping priorities, `{key}` placeholder expansion, and global enum storage |
| [Running Mode-gmode](https://goframe.org/en/docs/components/util-gmode) | `util/gmode` | Application runtime/release mode management (`DEVELOP`/`TESTING`/`STAGING`/`PRODUCT`) with automatic detection |

## Related Documentation

## Directory Index

- [Random](https://goframe.org/en/docs/components/util-grand.md): Detailed guide to GoFrame's high-performance random utility package util/grand, powered by an asynchronous crypto/rand…
- [Unique Number](https://goframe.org/en/docs/components/util-guid.md): Detailed guide to GoFrame's util/guid package for generating high-performance 32-byte global unique strings composed of…
- [Metadata](https://goframe.org/en/docs/components/util-gmeta.md): Detailed guide to the util/gmeta metadata package in GoFrame, explaining how to embed gmeta.Meta (aliased as g.Meta)…
- [Type Conversion](https://goframe.org/en/docs/components/util-gconv.md): The type conversion feature in the GoFrame framework is implemented by the gconv module. By referring to specific…
- [Data Validation](https://goframe.org/en/docs/components/util-gvalid.md): GoFrame framework's gvalid module, which is the core component for implementing data and form validation. gvalid plays…
- [Pagination](https://goframe.org/en/docs/components/util-gpage.md): Overview of GoFrame's util/gpage utility package for web pagination management, covering dynamic, static, Ajax, and…
- [Utility Functions](https://goframe.org/en/docs/components/util-gutil.md): Comprehensive guide to GoFrame's util/gutil package covering pretty data dumping (Dump/DumpWithType/DumpWithOption/Dump…
- [Tag Management-gtag](https://goframe.org/en/docs/components/util-gtag.md): Comprehensive guide to GoFrame util/gtag struct tag management, covering all 41 standard struct tag constants and short…
- [Running Mode-gmode](https://goframe.org/en/docs/components/util-gmode.md): Detailed guide to the GoFrame util/gmode package for application release/runtime mode management. Covers the five…
