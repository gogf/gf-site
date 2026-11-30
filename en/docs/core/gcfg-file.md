---
title: "Configuration - File"
url: "https://goframe.org/en/docs/core/gcfg-file"
markdown_url: "https://goframe.org/en/docs/core/gcfg-file.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration"
published: "2024-11-24"
updated: "2024-11-25"
description: "The gcfg component in the GoFrame framework supports multiple configuration file formats such as JSON, XML, YAML, etc., and offers flexible directory configuration and hierarchical access capabilities. It uses an interface-based design, allowing configuration items to be dynamically modified through environment variables and command line parameters. The unique caching mechanism and auto-detect update feature ensure configuration efficiency and real-time capability, making it an ideal choice for configuration management."
keywords: ["GoFrame", "GoFrame framework", "gcfg", "configuration management", "file configuration", "auto detect update", "directory configuration", "multi-format support", "hierarchical access", "caching mechanism"]
---

# Configuration - File

The `gcfg` component uses an interface-based design, with the default implementation based on the file system. Supported data file formats include: `JSON/XML/YAML(YML)/TOML/INI/PROPERTIES`. Developers can flexibly choose their familiar configuration file format for configuration management.

## Configuration File

### Default Configuration File

We recommend using a singleton way to obtain the configuration object. The singleton object will automatically search configuration files according to the file suffix `toml/yaml/yml/json/ini/xml/properties`. By default, it will automatically search and cache configuration files like `config.toml/yaml/yml/json/ini/xml/properties`. When a configuration file is modified externally, it will automatically refresh the cache.

If you want to customize the file format, you can modify the default configuration file name through the `SetFileName` method (e.g., `default.yaml`, `default.json`, `default.xml`, etc.). For example, we can read the database `database` configuration item from the `default.yaml` file in the following way.

```go
// Set the default configuration file to default.yaml
g.Cfg().GetAdapter().(*gcfg.AdapterFile).SetFileName("default.yaml")

// Subsequent reads will fetch the content from default.yaml
g.Cfg().Get(ctx, "database")
```

### Default File Modification

:::tip
The file can be a specific file name or a complete absolute file path.
:::

We can modify the default file name in multiple ways:

1. Modify through the configuration management method `SetFileName`.
2. Modify the command line startup parameter - `gf.gcfg.file`.
3. Modify the specified environment variable - `GF_GCFG_FILE`.

If our executable file is `main`, we can modify the configuration manager's configuration file directory (on `Linux`) in the following way:

1. **Through Singleton Pattern**

```go
g.Cfg().GetAdapter().(*gcfg.AdapterFile).SetFileName("default.yaml")
```

2. **Through Command Line Startup Parameter**

```shell
    ./main --gf.gcfg.file=config.prod.toml
```

3. **Through Environment Variable (commonly used in containers)**
   - Modify the environment variable at startup:

     ```shell
       GF_GCFG_FILE=config.prod.toml; ./main
     ```

   - Use the `genv` module to modify environment variables:

     ```go
       genv.Set("GF_GCFG_FILE", "config.prod.toml")
     ```

## Configuration Directory

### Directory Configuration Method

The `gcfg` configuration manager supports a very flexible multi-directory automatic search function. You can modify the directory management directory to a **unique** directory address using `SetPath`. Meanwhile, we recommend adding multiple search directories through the `AddPath` method. The configuration manager will automatically search in the order of the added directories by priority. It will stop when a matching file path is found. If no configuration file is found in all search directories, it will return a failure.

### Default Directory Configuration

When the `gcfg` configuration manager initializes, it automatically adds the following configuration file search directories:

1. **The current working directory and its `config`, `manifest/config` directories**: For example, when the current working directory is `/home/www`, it will add:
   1. `/home/www`
   2. `/home/www/config`
   3. `/home/www/manifest/config`
2. **The directory where the current executable file is located and its `config`, `manifest/config` directories**: For example, when the binary file is located at `/tmp`, it will add:
   1. `/tmp`
   2. `/tmp/config`
   3. `/tmp/manifest/config`
3. **The directory where the current `main` source code package is located and its `config`, `manifest/config` directories** (valid for source code development environment only): For example, when the `main` package is located at `/home/john/workspace/gf-app`, it will add:
   1. `/home/john/workspace/gf-app`
   2. `/home/john/workspace/gf-app/config`
   3. `/home/john/workspace/gf-app/manifest/config`

### Default Directory Modification

:::warning
Note that the parameter modified here must be a directory, not a file path.
:::

We can modify the configuration file search directory of the configuration manager in the following way. The configuration management object will only perform configuration file searches in the specified directory:

1. Manually modify it through the configuration manager's `SetPath` method;
2. Modify the command line startup parameter - `gf.gcfg.path`;
3. Modify the specified environment variable - `GF_GCFG_PATH`;

If our executable file is `main`, we can modify the configuration manager's configuration file directory (under Linux) in the following way:

1. **Through Singleton Pattern**

```go
g.Cfg().GetAdapter().(*gcfg.AdapterFile).SetPath("/opt/config")
```

2. **Through Command Line Startup Parameter**

```shell
    ./main --gf.gcfg.path=/opt/config/
```

3. **Through Environment Variable (commonly used in containers)**
   - Modify the environment variable at startup:

     ```shell
       GF_GCFG_PATH=/opt/config/; ./main
     ```

   - Use the `genv` module to modify environment variables:

     ```go
       genv.Set("GF_GCFG_PATH", "/opt/config")
     ```

## Content Configuration

The `gcfg` package also supports direct content configuration rather than reading configuration files, which is commonly used for dynamically modifying configuration content internally in programs. Implement global configuration through the package configuration methods below:

```go
func (c *AdapterFile) SetContent(content string, file ...string)
func (c *AdapterFile) GetContent(file ...string) string
func (c *AdapterFile) RemoveContent(file ...string)
func (c *AdapterFile) ClearContent()
```

It is important to note that this configuration takes effect globally and has a higher priority than reading from configuration files. Therefore, if we configure the content of `config.toml` through `SetContent("v = 1", "config.toml")` and a `config.toml` file also exists, only the content configured by `SetContent` will be used, and the file content will be ignored.

## Hierarchical Access

With the default file system interface implementation, the `gcfg` component supports accessing configuration data by hierarchy. Hierarchical access is specified by the English `.` by default, where the `pattern` parameter is consistent with the `pattern` parameter of [General Codec](https://goframe.org/en/docs/components/encoding-gjson). For example, the following configuration (`config.yaml`):

```yaml
server:
  address:    ":8199"
  serverRoot: "resource/public"

database:
  default:
    link:   "mysql:root:12345678@tcp(127.0.0.1:3306)/focus"
    debug:  true
```

For example, hierarchical reading of the above configuration file content:

```go
// :8199
g.Cfg().Get(ctx, "server.address")

// true
g.Cfg().Get(ctx, "database.default.debug")
```

## Precautions

As everyone knows, in `Golang`, types like `map/slice` are actually "reference types" (also called "pointer types"). Therefore, when you modify a key-value pair/index item of this type, it will also modify the corresponding underlying data. From the perspective of efficiency, when some `gcfg` retrieval methods return data types as `map/slice`, they do not perform a value copy. Therefore, when you modify the returned data, it will also modify the corresponding underlying data of `gcfg`.

For example:

Configuration file:

```go
// config.json:
`{"map":{"key":"value"}, "slice":[59,90]}`
```

Example code:

```go
var ctx = gctx.New()

m := g.Cfg().MustGet(ctx, "map").Map()
fmt.Println(m)

// Change the key-value pair.
m["key"] = "john"

// It changes the underlying key-value pair.
fmt.Println(g.Cfg().MustGet(ctx, "map").Map())

s := g.Cfg().MustGet(ctx, "slice").Slice()
fmt.Println(s)

// Change the value of specified index.
s[0] = 100

// It changes the underlying slice.
fmt.Println(g.Cfg().MustGet(ctx, "slice").Slice())

// output:
// map[key:value]
// map[key:john]
// [59 90]
// [100 90]
```

## Detecting Updates

The configuration manager uses a **caching mechanism**. When a configuration file is read for the first time, it is cached in memory. The next read will directly fetch it from the cache to improve performance. Meanwhile, the configuration manager provides an **auto-detect update mechanism**. When the configuration file is modified externally, the configuration manager can immediately refresh the cached content of the configuration file.
