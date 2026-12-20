---
title: "Logging - Rotation"
url: "https://goframe.org/en/docs/core/glog-rotate"
markdown_url: "https://goframe.org/en/docs/core/glog-rotate.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to the Rotate log rotation feature of the glog component in GoFrame, covering size-based rotation (RotateSize), time-based expiration rotation (RotateExpire), backup count limits (RotateBackupLimit), backup expiration (RotateBackupExpire), gzip compression (RotateBackupCompress), check intervals (RotateCheckInterval), rotated filename conventions, and multi-instance directory isolation best practices."
keywords: ["GoFrame", "GoFrame framework", "glog", "logging component", "log rotation", "log rolling", "RotateSize", "RotateExpire", "RotateBackupLimit", "RotateBackupExpire", "RotateBackupCompress", "RotateCheckInterval", "log compression", "log backup", "log configuration", "file format"]
---

# Logging - Rotation

:::warning
Rolling rotation is currently an experimental feature; feel free to provide feedback if you encounter any issues.
:::

In previous sections, we learned that the `glog` component supports outputting logs by date through log filename patterns. Starting from `GoFrame v1.12`, `glog` also supports log file rolling rotation, controlled by the following configuration fields in `glog.Config`:

```go
RotateSize           int64         `json:"rotateSize"`           // Rotate the logging file if its size > 0 in bytes.
RotateExpire         time.Duration `json:"rotateExpire"`         // Rotate the logging file if its mtime exceeds this duration.
RotateBackupLimit    int           `json:"rotateBackupLimit"`    // Max backup for rotated files, default is 0, means no backups.
RotateBackupExpire   time.Duration `json:"rotateBackupExpire"`   // Max expires for rotated files, which is 0 in default, means no expiration.
RotateBackupCompress int           `json:"rotateBackupCompress"` // Compress level for rotated files using gzip algorithm. It's 0 in default, means no compression.
RotateCheckInterval  time.Duration `json:"rotateCheckInterval"`  // Asynchronously checks the backups and expiration at intervals. It's 1 hour in default.
```

Brief Explanation:

1. `RotateSize` triggers size-based rotation in bytes. Rotation is only activated when this value is greater than `0`.
2. `RotateExpire` triggers rotation when a log file has not been modified for longer than this duration. Rotation is only activated when this value is greater than `0`.
3. `RotateBackupLimit` specifies the maximum number of rotated backup files to retain. The default is `0` (no backups kept—the rotated file is deleted immediately), so in practice it is usually set greater than `0`. Excess rotated files are deleted from oldest to newest.
4. `RotateBackupExpire` configures age-based cleanup of rotated backup files; backup files older than this duration are deleted.
5. `RotateBackupCompress` configures the gzip compression level for rotated files. The default is `0` (no compression); valid compression levels range from `1` to `9`, where `9` is the highest compression level.
6. `RotateCheckInterval` sets the periodic check interval for asynchronous rotation, compression, and cleanup. It defaults to `1` hour and usually does not need to be changed.

## Feature Activation

As shown above, rolling rotation is disabled by default and is only activated when `RotateSize` or `RotateExpire` is configured to a value greater than `0`.

## File Format

The `glog` component uses the fixed log file extension `*.log`. For standardized management, the rotated filename format is also fixed and cannot be customized. When a log file is rotated, it is renamed to `*.rotation_time.log`, where `rotation_time` is formatted as `YYYYMMDDHHMMSSmmmuuu` (year, month, day, hour, minute, second, millisecond, microsecond), for example:

```text
access.log          -> access.20200326101301899002.log
access.20200326.log -> access.20200326.20200326101301899002.log
```

## Configuration Examples

### Example 1: Rotating by Log File Size

```yaml
logger:
  path:                 "/var/log"
  level:                "all"
  stdout:               false
  rotateSize:           "100M"
  rotateBackupLimit:    2
  rotateBackupExpire:   "7d"
  rotateBackupCompress: 9
```

Brief Explanation:

- `rotateSize` supports human-readable size strings in configuration files, such as `100M`, `200MB`, `500KB`, `1Gib`, etc. In this example, the log file rotates whenever its size exceeds `100M`.
- `rotateBackupExpire` also supports duration strings such as `1h`, `30m`, `1d6h`, `7d`, etc. Here, rotated files are automatically removed after `7d`.
- Setting `rotateBackupCompress` to `9` uses the highest gzip compression level to minimize disk usage. Note that rotation and compression are separate operations: compression runs asynchronously during periodic checks and converts rotated files into `*.log.gz`. Higher compression levels consume more `CPU` resources.

### Example 2: Rotating by File Modification Expiration

```yaml
logger:
  path:                 "/var/log"
  level:                "all"
  stdout:               false
  rotateExpire:         "1d"
  rotateBackupLimit:    1
  rotateBackupExpire:   "7d"
  rotateBackupCompress: 9
```

Here, `rotateExpire` is set to `1d`, meaning if a log file has not been modified or written to for more than one day, `glog` automatically rotates it and compresses it during the periodic check.

## Considerations

Because different logger instances may have different rotation settings, enabling rotation on multiple logger instances that point to the same directory (or nested parent/child directories) will cause rotation checks to conflict and produce unexpected results. Therefore, we recommend one of the following two approaches:

1. Use the single global default logger singleton (`g.Log()`), and separate subdirectories or filenames via `Cat` or `File`.
2. Configure **distinct, non-overlapping** `path` directories for each named logger instance (`g.Log("name")`) so each instance manages its own rotation independently.

For example, suppose a service produces two categories of business logs: `order` and `promo`.

### Approach 1: Share the Default Singleton `g.Log()` with `Cat`

Assuming the global `logger.path` is set to `/var/log` (with the default filename pattern `{Y-m-d}.log`):

1. Output order logs with `g.Log().Cat("order").Print(ctx, "order log")`, producing files such as `/var/log/order/2026-01-05.log`.
2. Output promotion logs with `g.Log().Cat("promo").Print(ctx, "promo log")`, producing files such as `/var/log/promo/2026-01-05.log`.

### Approach 2: Use Named Singletons `g.Log("order")` / `g.Log("promo")` with Separate Directories

:::warning
Calling `g.Log("order")` does **not** automatically use the instance name as the log filename (for example, it does not generate `/var/log/order.log` by default). Its default filename pattern remains `{Y-m-d}.log`, and if `logger.order` is not defined in the configuration file, it falls back to the top-level `logger` configuration—causing multiple instances to share the same directory and conflict during rotation.
:::

Therefore, when enabling rotation across multiple named logger instances, explicitly configure a separate `path` directory (and optionally a custom `file` pattern) for each instance in your configuration file:

```yaml
logger:
  order:
    path:                 "/var/log/order"
    file:                 "order-{Y-m-d}.log" # Optional; defaults to "{Y-m-d}.log"
    level:                "all"
    stdout:               false
    rotateSize:           "100M"
    rotateBackupLimit:    2
    rotateBackupExpire:   "7d"
    rotateBackupCompress: 9
  promo:
    path:                 "/var/log/promo"
    file:                 "promo-{Y-m-d}.log" # Optional; defaults to "{Y-m-d}.log"
    level:                "all"
    stdout:               false
    rotateSize:           "100M"
    rotateBackupLimit:    2
    rotateBackupExpire:   "7d"
    rotateBackupCompress: 9
```

With this configuration in place, each instance writes and rotates independently:

1. Output order logs via `g.Log("order").Print(ctx, "order log")`, generating files such as `/var/log/order/order-2026-01-05.log` (or `/var/log/order/2026-01-05.log` if `file` is omitted).
2. Output promotion logs via `g.Log("promo").Print(ctx, "promo log")`, generating files such as `/var/log/promo/promo-2026-01-05.log` (or `/var/log/promo/2026-01-05.log` if `file` is omitted).
