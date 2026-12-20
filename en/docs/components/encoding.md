---
title: "Codec"
url: "https://goframe.org/en/docs/components/encoding"
markdown_url: "https://goframe.org/en/docs/components/encoding.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive overview of all 13 subpackages under GoFrame's encoding module, covering structured format codecs (JSON, XML, YAML, TOML, INI, Properties), transport and web escaping codecs (Binary, BASE64, URL, HTML), classic non-cryptographic Hash functions, Charset conversion, and Zlib/GZip/Zip compression utilities to help developers choose the right package."
keywords: ["GoFrame", "GoFrame framework", "encoding", "decoding", "codec", "gjson", "gbinary", "gbase64", "ghash", "ghtml", "gurl", "gxml", "gini", "gyaml", "gtoml", "gproperties", "gcharset", "gcompress", "data conversion"]
---

# Codec

## Overview

The `encoding` module in `GoFrame` provides **13** focused, composable packages covering structured data/configuration codecs (`JSON`, `XML`, `YAML`, `TOML`, `INI`, `Properties`), binary and web encoding/escaping (`Binary`, `BASE64`, `URL`, `HTML`), classic non-cryptographic hashing (`Hash`), character set conversion (`Charset`), and compression/archiving (`Zlib`/`GZip`/`Zip`).

## All 13 Packages at a Glance

| Package | Documentation | Core Capabilities | Typical Use Cases |
| --- | --- | --- | --- |
| `gjson` | [General Codec](https://goframe.org/en/docs/components/encoding-gjson) | Unified parsing, hierarchical path querying, runtime mutation, and cross-format conversion for `JSON`/`XML`/`YAML`/`TOML`/`INI`/`Properties` | Navigating nested dynamic payloads, runtime config manipulation, format conversion |
| `gbinary` | [Binary](https://goframe.org/en/docs/components/encoding-gbinary) | Bidirectional conversion between Go basic types and `[]byte` in default Little-Endian (`Le*`) or Big-Endian (`Be*`), byte padding, and bit-level (`Bit`) APIs | TCP/UDP binary protocol frames, binary file format parsing |
| `gbase64` | [BASE64](https://goframe.org/en/docs/components/encoding-gbase64) | Standard `BASE64` encoding/decoding for bytes, strings, and files, including `Must*` panic helpers | Text-safe binary transport, image/certificate encoding, HTTP Basic auth |
| `ghash` | [Classic Hash Functions](https://goframe.org/en/docs/components/encoding-ghash) | Classic 32-bit and 64-bit non-cryptographic hash functions (`BKDR`, `DJB`, `FNV`, `AP`, `RS`, `SDBM`, `PJW`, etc.) | Hash sharding, bloom filters, in-memory indexing, lightweight fingerprinting |
| `ghtml` | [HTML](https://goframe.org/en/docs/components/encoding-ghtml) | `HTML` tag stripping, entity and special-character escaping/unescaping, and in-place `Map`/`Struct` string escaping | Web XSS prevention, plain-text extraction from HTML, form payload sanitization |
| `gurl` | [URL](https://goframe.org/en/docs/components/encoding-gurl) | `URL` encoding/decoding (`Encode`/`Decode`/`RawEncode`/`RawDecode`), query parameter building, and `URL` parsing | Building HTTP query strings, callback URL encoding, URI decomposition |
| `gxml` | [XML](https://goframe.org/en/docs/components/encoding-gxml) | Bidirectional conversion between `XML` and `map[string]any`, plus `XML`-to-`JSON` conversion | Third-party XML integrations (payment callbacks, SOAP) and XML payload generation |
| `gini` | [INI](https://goframe.org/en/docs/components/encoding-gini) | Decoding, encoding, and `JSON` conversion for `INI` data | Reading, writing, and migrating legacy `.ini` configuration files |
| `gyaml` | [YAML](https://goframe.org/en/docs/components/encoding-gyaml) | Powered by `go.yaml.in/yaml/v3` (`YAML 1.2`) for encoding, indented output, `Map`/struct decoding, and `JSON` conversion | Application configs, Kubernetes/CI manifests |
| `gtoml` | [TOML](https://goframe.org/en/docs/components/encoding-gtoml) | Decoding, encoding, and `JSON` conversion for `TOML` data | Reading and generating `.toml` configuration files |
| `gproperties` | [Properties](https://goframe.org/en/docs/components/encoding-gproperties) | `UTF-8` parsing of Java-style `.properties` files, dotted-key to nested `map` conversion, and `JSON` conversion | Cross-language config centers and Java `.properties` compatibility |
| `gcharset` | [Charset Conversion](https://goframe.org/en/docs/components/encoding-gcharset) | Conversion across Chinese, Japanese, Korean, Unicode, and ISO/Windows character encodings | Converting legacy GBK/GB18030/Big5 files or API responses to `UTF-8` |
| `gcompress` | [Compression](https://goframe.org/en/docs/components/encoding-gcompress) | In-memory `Zlib`, in-memory/stream/file `GZip`, and multi-path `Zip` archiving with `Zip Slip`-safe extraction | Payload compression, log archiving, batch zip downloads, safe archive extraction |

## Choosing the Right Package

- **Unified multi-format handling & dynamic path access**: Start with [General Codec](https://goframe.org/en/docs/components/encoding-gjson), which integrates `gxml`, `gyaml`, `gtoml`, `gini`, and `gproperties` internally for auto-detection, path-based querying, and cross-format conversion.
- **Single-format serialization or struct tags**: When working with one specific format (such as `yaml` struct tags), import its dedicated package directly (`gyaml`, `gxml`, `gtoml`, `gini`, `gproperties`).
- **Transport, escaping, charset, hashing & compression**: Pick `gbinary` (endianness/bit packing), `gbase64`, `gurl`, `ghtml` (XSS escaping), `gcharset` (character sets), `gcompress` (`Zlib`/`GZip`/`Zip`), or `ghash` (non-cryptographic hashes; for cryptographic hashing and encryption, see [Crypto](https://goframe.org/en/docs/components/crypto)).

## Component List

## Directory Index

- **[General Codec](https://goframe.org/en/docs/components/encoding-gjson.md)** (8 docs): The gjson module in the GoFrame framework provides powerful data encoding and parsing capabilities, supporting the…
- [Binary](https://goframe.org/en/docs/components/encoding-gbinary.md): Complete guide to the encoding/gbinary package in GoFrame for converting between Go basic data types and byte slices as…
- [BASE64](https://goframe.org/en/docs/components/encoding-gbase64.md): Complete guide to the encoding/gbase64 package in GoFrame wrapping Go's base64.StdEncoding with 13 public functions for…
- [Classic Hash Functions](https://goframe.org/en/docs/components/encoding-ghash.md): Implementation of classic hash functions in Go language, providing ways to use hash functions for uint32 and uint64…
- [HTML](https://goframe.org/en/docs/components/encoding-ghtml.md): Complete guide to the encoding/ghtml package in GoFrame for HTML tag stripping, HTML entity and special-character…
- [URL](https://goframe.org/en/docs/components/encoding-gurl.md): Complete guide to the encoding/gurl package in GoFrame for URL query encoding and decoding, RFC 3986 raw encoding and…
- [XML](https://goframe.org/en/docs/components/encoding-gxml.md): Complete guide to the encoding/gxml package in GoFrame, built on github.com/clbanning/mxj/v2 for XML decoding, encoding…
- [INI](https://goframe.org/en/docs/components/encoding-gini.md): Complete guide to the encoding/gini package in GoFrame for decoding, encoding, and converting INI content to JSON.…
- [YAML](https://goframe.org/en/docs/components/encoding-gyaml.md): Complete guide to the encoding/gyaml package in GoFrame for encoding, indented serialization, map decoding, struct…
- [TOML](https://goframe.org/en/docs/components/encoding-gtoml.md): Complete guide to the encoding/gtoml package in GoFrame, built on github.com/BurntSushi/toml for encoding, decoding,…
- [Charset Conversion](https://goframe.org/en/docs/components/encoding-gcharset.md): Complete guide to the encoding/gcharset package in GoFrame, built on golang.org/x/text/encoding/ianaindex for…
- [Compression](https://goframe.org/en/docs/components/encoding-gcompress.md): Complete guide to the encoding/gcompress package in GoFrame supporting Zlib in-memory compression, GZip…
- [Properties](https://goframe.org/en/docs/components/encoding-gproperties.md): Complete guide to the encoding/gproperties package in GoFrame for decoding, encoding, and converting .properties…
