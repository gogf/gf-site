---
title: "ORM Configuration - Methods"
url: "https://goframe.org/en/docs/core/gdb-config-funcs"
markdown_url: "https://goframe.org/en/docs/core/gdb-config-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM使用配置"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete reference to programmatic database configuration in GoFrame gdb, detailing all 28 exported fields of ConfigNode and Role constants, package-level configuration functions (SetConfig, SetConfigGroup, AddConfigNode, SetDefaultConfigGroup, GetConfigGroup, GetAllConfig, GetDefaultGroup, IsConfigured), and dynamic DB connection pool methods."
keywords: ["GoFrame", "GoFrame Framework", "ORM Configuration", "ConfigNode", "ConfigGroup", "gdb.SetConfig", "gdb.SetConfigGroup", "gdb.GetConfigGroup", "gdb.GetAllConfig", "gdb.Role", "SetMaxIdleConnTime", "SetMaxConnLifeTime", "Database Cluster", "Read-Write Splitting", "Load Balancing", "Connection Pool"]
---

# ORM Configuration - Methods

:::tip
This chapter describes programmatic configuration management in the `gdb` package. For typical application projects, file-based configuration is generally preferred (see [ORM Configuration - File](https://goframe.org/en/docs/core/gdb-config-file)). Read on if you need to register or inspect database configurations directly in Go code.
:::

## Data Structures

The internal configuration data structures of `gdb` are defined as follows:

`ConfigNode` stores connection and behavior settings for a single database node; `ConfigGroup` represents a slice of nodes belonging to one named group (typically one business database cluster); `Config` maps group names to their `ConfigGroup` definitions.

**Configuration Management Features:**

1. Supports multi-node database cluster management;
2. Allows per-node connection, timeout, and connection-pool settings;
3. Supports singleton management for instantiated database objects;
4. Organizes clusters by group name for clean retrieval;
5. Supports all 12 official database drivers via `ConfigNode.Type` or `ConfigNode.Link` (see [ORM - Drivers & Features](https://goframe.org/en/docs/core/gdb-drivers));
6. Supports `Master-Slave` read-write splitting via `ConfigNode.Role` (`RoleMaster` / `RoleSlave`);
7. Supports client-side weighted load balancing via `ConfigNode.Weight` (higher value means higher priority).

```go
// Global database configuration map
type Config map[string]ConfigGroup

// Database group configuration (slice of nodes)
type ConfigGroup []ConfigNode

// Database node role type and constants
type Role string

const (
    RoleMaster Role = "master"
    RoleSlave  Role = "slave"
)

const (
    DefaultGroupName = "default" // Default group name
)

// Configuration for a single database node
type ConfigNode struct {
    Host                 string        `json:"host"`                 // Server host (IP or domain name)
    Port                 string        `json:"port"`                 // Server port
    User                 string        `json:"user"`                 // Username
    Pass                 string        `json:"pass"`                 // Password
    Name                 string        `json:"name"`                 // Default database name
    Type                 string        `json:"type"`                 // Database type: mysql, mariadb, tidb, oceanbase, pgsql, gaussdb, mssql, oracle, dm, sqlite, clickhouse (use sqlite for sqlitecgo too)
    Link                 string        `json:"link"`                 // (Optional) Unified connection string; parsed fields override Host/Port/User/Pass/Name/Type
    Extra                string        `json:"extra"`                // (Optional) Additional driver-specific parameters
    Role                 Role          `json:"role"`                 // (Optional, default: RoleMaster) Master-slave role: RoleMaster("master") or RoleSlave("slave")
    Debug                bool          `json:"debug"`                // (Optional) Enable debug SQL logging
    Prefix               string        `json:"prefix"`               // (Optional) Table name prefix
    DryRun               bool          `json:"dryRun"`               // (Optional) Simulation mode (SELECT executes; INSERT/UPDATE/DELETE are skipped)
    Weight               int           `json:"weight"`               // (Optional) Weight for load balancing in multi-node clusters
    Charset              string        `json:"charset"`              // (Optional, default: "utf8") Character set
    Protocol             string        `json:"protocol"`             // (Optional, default: "tcp") Network protocol (see net.Dial: tcp/udp/unix/file)
    Timezone             string        `json:"timezone"`             // (Optional) Timezone setting, e.g., "Local", "UTC", "Asia/Shanghai"
    Namespace            string        `json:"namespace"`            // (Optional) Schema namespace (e.g., in PostgreSQL/GaussDB: Name is catalog/dbname, Namespace is search_path)
    MaxIdleConnCount     int           `json:"maxIdle"`              // (Optional, default: 10) Maximum idle connections in pool
    MaxOpenConnCount     int           `json:"maxOpen"`              // (Optional, default: 0, unlimited) Maximum open connections in pool
    MaxConnLifeTime      time.Duration `json:"maxLifeTime"`          // (Optional, default: 30*time.Second) Maximum connection reuse lifetime; pass time.Duration in Go code (e.g., 30 * time.Second)
    MaxIdleConnTime      time.Duration `json:"maxIdleTime"`          // (Optional, added in v2.10, default: 0, unlimited) Maximum idle time before closing; calls sql.DB.SetConnMaxIdleTime only when > 0
    QueryTimeout         time.Duration `json:"queryTimeout"`         // (Optional, default: 0, unlimited) Timeout for DQL operations
    ExecTimeout          time.Duration `json:"execTimeout"`          // (Optional, default: 0, unlimited) Timeout for DML operations
    TranTimeout          time.Duration `json:"tranTimeout"`          // (Optional, default: 0, unlimited) Timeout for transaction blocks
    PrepareTimeout       time.Duration `json:"prepareTimeout"`       // (Optional, default: 0, unlimited) Timeout for prepared statements
    CreatedAt            string        `json:"createdAt"`            // (Optional) Column name for automatic creation timestamp
    UpdatedAt            string        `json:"updatedAt"`            // (Optional) Column name for automatic update timestamp
    DeletedAt            string        `json:"deletedAt"`            // (Optional) Column name for soft-delete timestamp
    TimeMaintainDisabled bool          `json:"timeMaintainDisabled"` // (Optional) Completely disable automatic timestamp maintenance
}
```

:::warning
Pay close attention to field spelling and types: the connection lifetime field is **`MaxConnLifeTime`** (with a capital `T`) of type `time.Duration` (so in Go code specify e.g. `30 * time.Second`, not bare integer seconds), and `Role` has type `gdb.Role` (use `gdb.RoleMaster` / `gdb.RoleSlave`).
:::

Notably, `gdb` maintains all database cluster configurations centrally within the process, using **distinct group names** to register and retrieve clusters for different business domains.

## Package-Level Configuration Functions

Below are the package-level configuration registration and query functions exported by `gdb`. API docs: [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb)

```go
// Sets the global database configuration, overwriting existing settings and clearing cached instances
func SetConfig(config Config) error

// Sets the node list for a named group (overwriting any existing group) and clears cached instances
func SetConfigGroup(group string, nodes ConfigGroup) error

// Appends a single node configuration to the specified group
func AddConfigNode(group string, node ConfigNode) error

// Appends a single node configuration to the default group ("default")
func AddDefaultConfigNode(node ConfigNode) error

// Sets the node list for the default group ("default")
func SetDefaultConfigGroup(nodes ConfigGroup) error

// [Deprecated] Use SetDefaultConfigGroup instead
func AddDefaultConfigGroup(nodes ConfigGroup) error

// Retrieves the node list for the specified group; returns an error if the group does not exist
func GetConfigGroup(group string) (ConfigGroup, error)

// [Deprecated] Use GetConfigGroup instead
func GetConfig(group string) ConfigGroup

// Retrieves all registered database configurations (available since v2.10.0)
func GetAllConfig() Config

// Sets the default group name used when no group name is specified
func SetDefaultGroup(name string)

// Returns the current default group name
func GetDefaultGroup() string

// Reports whether any database configuration has been registered
func IsConfigured() bool
```

### Usage Example

The default group is used whenever a database object is requested without an explicit group name (such as `gdb.NewByGroup()` or `gdb.Instance()`). The example below registers global configuration with `gdb.SetConfig` and opens a group handle:

```go
package main

import (
    "fmt"
    "time"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/database/gdb"
)

func main() {
    err := gdb.SetConfig(gdb.Config{
        "default": gdb.ConfigGroup{
            gdb.ConfigNode{
                Host:            "192.168.1.100",
                Port:            "3306",
                User:            "root",
                Pass:            "123456",
                Name:            "test",
                Type:            "mysql",
                Role:            gdb.RoleMaster,
                Weight:          100,
                Charset:         "utf8mb4",
                Timezone:        "Local",
                MaxConnLifeTime: 30 * time.Second,
                MaxIdleConnTime: 10 * time.Second,
            },
            gdb.ConfigNode{
                Host:   "192.168.1.101",
                Port:   "3306",
                User:   "root",
                Pass:   "123456",
                Name:   "test",
                Type:   "mysql",
                Role:   gdb.RoleSlave,
                Weight: 100,
            },
        },
        "user-center": gdb.ConfigGroup{
            gdb.ConfigNode{
                Host:   "192.168.1.110",
                Port:   "3306",
                User:   "root",
                Pass:   "123456",
                Name:   "test",
                Type:   "mysql",
                Role:   gdb.RoleMaster,
                Weight: 100,
            },
        },
    })
    if err != nil {
        panic(err)
    }

    if gdb.IsConfigured() {
        fmt.Println("default group:", gdb.GetDefaultGroup())
    }

    // Create a DB instance for the "user-center" group
    db, err := gdb.NewByGroup("user-center")
    if err != nil {
        panic(err)
    }
    _ = db
}
```

## Runtime `DB` Configuration Methods

In addition to static configuration via config files or `ConfigNode`, the `gdb.DB` interface exposes instance methods for configuring connection pool settings and reading the active node configuration:

```go
// Returns the active ConfigNode used by this DB instance
GetConfig() *ConfigNode

// Sets the maximum number of idle connections in the pool (default: 10)
SetMaxIdleConnCount(n int)

// Sets the maximum number of open connections in the pool (default: 0, unlimited)
SetMaxOpenConnCount(n int)

// Sets the maximum reuse lifetime of a connection (default: 30*time.Second)
SetMaxConnLifeTime(d time.Duration)

// Sets the maximum idle time before a connection is closed (default: 0; calls sql.DB.SetConnMaxIdleTime only when > 0)
SetMaxIdleConnTime(d time.Duration)
```

Example:

```go
db := g.DB()
db.SetMaxIdleConnCount(16)
db.SetMaxOpenConnCount(100)
db.SetMaxConnLifeTime(time.Minute)
db.SetMaxIdleConnTime(30 * time.Second)

cfg := db.GetConfig()
fmt.Println("current db type:", cfg.Type, "name:", cfg.Name)
```

:::tip
These `SetMax*` methods update `Core`'s dynamic pool configuration and are applied when the underlying `*sql.DB` pool is initialized; call them during application startup before issuing queries.
:::

## Retrieving All Configurations

Starting from `v2.10.0`, `gdb` provides `GetAllConfig` to retrieve all registered database configurations, making validation, export, and runtime diagnostics convenient.

### Function Signature

```go
func GetAllConfig() Config
```

It returns a `Config` (`map[string]ConfigGroup`) containing all registered database groups. To fetch a single group, use `GetConfigGroup(group string) (ConfigGroup, error)`.

### Usage Example

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/database/gdb"
)

func main() {
    // Retrieve all database configurations
    allConfig := gdb.GetAllConfig()

    // Iterate over every configuration group
    for groupName, configGroup := range allConfig {
        fmt.Printf("Database Group: %s\n", groupName)

        // Iterate over every node in the group
        for i, node := range configGroup {
            fmt.Printf("  Node %d:\n", i+1)
            fmt.Printf("    Host: %s\n", node.Host)
            fmt.Printf("    Port: %s\n", node.Port)
            fmt.Printf("    Name: %s\n", node.Name)
            fmt.Printf("    Type: %s\n", node.Type)
            fmt.Printf("    Role: %s\n", node.Role)
        }
    }
}
```

### Use Cases

`GetAllConfig` is primarily useful for:

1. **Configuration Validation**: Verifying all registered database settings at application startup.
2. **Configuration Export**: Exporting active database configurations to files or external stores.
3. **Monitoring and Diagnostics**: Inspecting active configurations at runtime during troubleshooting.
4. **Admin Dashboards**: Rendering read-only or inspection views of database configuration groups.
