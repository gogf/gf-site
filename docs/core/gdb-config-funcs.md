---
title: "ORM使用配置-配置方法"
url: "https://goframe.org/docs/core/gdb-config-funcs"
markdown_url: "https://goframe.org/docs/core/gdb-config-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM使用配置"
published: "2024-11-01"
updated: "2026-12-18"
description: "详细介绍GoFrame框架gdb模块的编程式配置管理接口与数据结构，完整列出ConfigNode的28个导出字段与Role常量定义，涵盖SetConfig、SetConfigGroup、AddConfigNode、SetDefaultConfigGroup、GetConfigGroup、GetAllConfig、GetDefaultGroup、IsConfigured等包级方法，以及DB实例运行时动态连接池配置方法。"
keywords: ["GoFrame", "GoFrame框架", "ORM使用配置", "ConfigNode", "ConfigGroup", "gdb.SetConfig", "gdb.SetConfigGroup", "gdb.GetConfigGroup", "gdb.GetAllConfig", "gdb.Role", "SetMaxIdleConnTime", "SetMaxConnLifeTime", "数据库集群", "读写分离", "负载均衡", "连接池配置"]
---

# ORM使用配置-配置方法

:::tip
以下为 `gdb` 数据库模块的底层编程式配置管理介绍。在常规业务项目中通常更推荐使用配置文件管理（参见 [ORM使用配置-配置文件](https://goframe.org/docs/core/gdb-config-file)）；如果您需要自行通过 Go 代码动态注册或读取数据库配置，请阅读本章节。
:::

## 数据结构

`gdb` 数据库管理模块的内部配置数据结构定义如下：

`ConfigNode` 用于存储单个数据库节点的连接与行为配置；`ConfigGroup` 用于管理由多个数据库节点组成的配置分组（一般一个分组对应一个业务数据库集群）；`Config` 用于管理多个 `ConfigGroup` 配置分组。

**配置管理特点：**

1. 支持多节点数据库集群管理；
2. 每个节点可以单独配置连接属性与超时/连接池策略；
3. 支持单例模式管理数据库实例化对象；
4. 支持按分组名称管理与获取实例化的数据库操作对象；
5. 支持 12 个官方数据库驱动，可通过 `ConfigNode.Type` 或 `ConfigNode.Link` 指定（详见 [ORM驱动支持与特性说明](https://goframe.org/docs/core/gdb-drivers)）；
6. 支持 `Master-Slave` 读写分离，可通过 `ConfigNode.Role`（`RoleMaster` / `RoleSlave`）配置；
7. 支持客户端的负载均衡管理，可通过 `ConfigNode.Weight` 配置权重，值越大优先级越高。

```go
// 数据库配置对象
type Config map[string]ConfigGroup

// 数据库分组配置
type ConfigGroup []ConfigNode

// 数据库主从角色类型与常量
type Role string

const (
    RoleMaster Role = "master"
    RoleSlave  Role = "slave"
)

const (
    DefaultGroupName = "default" // 默认分组名称
)

// 数据库节点配置项（一个分组配置可包含多个节点配置项）
type ConfigNode struct {
    Host                 string        `json:"host"`                 // 地址（IP 或域名）
    Port                 string        `json:"port"`                 // 端口
    User                 string        `json:"user"`                 // 账号
    Pass                 string        `json:"pass"`                 // 密码
    Name                 string        `json:"name"`                 // 数据库名称
    Type                 string        `json:"type"`                 // 数据库类型：mysql, mariadb, tidb, oceanbase, pgsql, gaussdb, mssql, oracle, dm, sqlite, clickhouse（sqlitecgo 亦填 sqlite）
    Link                 string        `json:"link"`                 // (可选)自定义连接信息，设置该字段后，解析结果会覆盖 Host/Port/User/Pass/Name/Type
    Extra                string        `json:"extra"`                // (可选)不同数据库的额外特性配置，由底层数据库 driver 定义
    Role                 Role          `json:"role"`                 // (可选，默认为 RoleMaster)数据库主从角色：RoleMaster("master") 或 RoleSlave("slave")
    Debug                bool          `json:"debug"`                // (可选)开启调试模式
    Prefix               string        `json:"prefix"`               // (可选)表名前缀
    DryRun               bool          `json:"dryRun"`               // (可选)开启空跑模式（SELECT 正常执行，INSERT/UPDATE/DELETE 不执行）
    Weight               int           `json:"weight"`               // (可选)用于负载均衡的权重计算，单节点时无意义
    Charset              string        `json:"charset"`              // (可选，默认为 "utf8")字符编码
    Protocol             string        `json:"protocol"`             // (可选，默认为 "tcp")网络连接协议（参考 net.Dial，如 tcp/udp/unix/file）
    Timezone             string        `json:"timezone"`             // (可选)时区配置，例如 "Local"、"UTC"、"Asia/Shanghai"
    Namespace            string        `json:"namespace"`            // (可选)数据库 Schema 命名空间（如 PostgreSQL/GaussDB 中 Name 为库名、Namespace 为 search_path）
    MaxIdleConnCount     int           `json:"maxIdle"`              // (可选，默认 10)连接池最大闲置连接数
    MaxOpenConnCount     int           `json:"maxOpen"`              // (可选，默认 0 无限制)连接池最大打开连接数
    MaxConnLifeTime      time.Duration `json:"maxLifeTime"`          // (可选，默认 30*time.Second)连接对象可重复使用的最大生存时间，Go 代码中直接赋值请使用 time.Duration（如 30 * time.Second）
    MaxIdleConnTime      time.Duration `json:"maxIdleTime"`          // (可选，v2.10 新增，默认 0 不限制)空闲连接最大存活时间，仅 > 0 时调用 sql.DB.SetConnMaxIdleTime
    QueryTimeout         time.Duration `json:"queryTimeout"`         // (可选，默认 0 无限制)DQL 查询语句超时时长
    ExecTimeout          time.Duration `json:"execTimeout"`          // (可选，默认 0 无限制)DML 写入语句超时时长
    TranTimeout          time.Duration `json:"tranTimeout"`          // (可选，默认 0 无限制)事务块执行超时时长
    PrepareTimeout       time.Duration `json:"prepareTimeout"`       // (可选，默认 0 无限制)预处理语句执行超时时长
    CreatedAt            string        `json:"createdAt"`            // (可选)自动创建时间字段名称
    UpdatedAt            string        `json:"updatedAt"`            // (可选)自动更新时间字段名称
    DeletedAt            string        `json:"deletedAt"`            // (可选)软删除时间字段名称
    TimeMaintainDisabled bool          `json:"timeMaintainDisabled"` // (可选)是否完全关闭时间自动维护特性
}
```

:::warning
请注意字段拼写与类型：连接最大生存时间字段名为 **`MaxConnLifeTime`**（`T` 为大写），类型为 `time.Duration`（在 Go 代码中直接赋值时单位为纳秒，请使用 `30 * time.Second` 等写法）；角色字段 `Role` 的类型为 `gdb.Role`（推荐使用常量 `gdb.RoleMaster` / `gdb.RoleSlave`）。
:::

特别说明：`gdb` 配置管理最大的**特点**是，同一进程中所有的数据库集群信息都使用同一个全局配置管理模块统一维护，**不同业务的数据库集群配置使用不同的分组名称**进行注册和获取。

## 包级配置管理方法

以下是 `gdb` 包原生导出的全局配置注册与查询函数。接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb)

```go
// 设置全局数据库配置，覆盖原有全部配置，并清空已缓存的实例
func SetConfig(config Config) error

// 设置指定分组的配置节点列表（同名分组覆盖），并清空已缓存的实例
func SetConfigGroup(group string, nodes ConfigGroup) error

// 向指定分组追加一个数据库节点配置
func AddConfigNode(group string, node ConfigNode) error

// 向默认分组（"default"）追加一个数据库节点配置
func AddDefaultConfigNode(node ConfigNode) error

// 设置默认分组（"default"）的配置节点列表
func SetDefaultConfigGroup(nodes ConfigGroup) error

// [已废弃 Deprecated] 请使用 SetDefaultConfigGroup 替代
func AddDefaultConfigGroup(nodes ConfigGroup) error

// 获取指定分组的配置节点列表；若分组不存在则返回 error
func GetConfigGroup(group string) (ConfigGroup, error)

// [已废弃 Deprecated] 请使用 GetConfigGroup 替代
func GetConfig(group string) ConfigGroup

// 获取所有已注册的数据库配置信息（从 v2.10.0 开始支持）
func GetAllConfig() Config

// 设置默认分组名称（获取默认数据库对象时将读取该分组配置）
func SetDefaultGroup(name string)

// 获取当前默认分组名称
func GetDefaultGroup() string

// 判断当前是否已注册任意数据库配置
func IsConfigured() bool
```

### 使用示例

默认分组表示获取数据库对象时不指定分组名称时默认读取的分组，例如 `gdb.NewByGroup()` 或 `gdb.Instance()`。下面演示通过 `gdb.SetConfig` 注册全局配置并获取数据库对象：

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

    // 获取配置分组 "user-center" 的数据库操作对象
    db, err := gdb.NewByGroup("user-center")
    if err != nil {
        panic(err)
    }
    _ = db
}
```

## `DB` 实例动态配置方法

除了在初始化阶段通过配置文件或 `ConfigNode` 指定连接池参数外，`gdb.DB` 接口还提供了一组运行时动态设置连接池参数及读取当前节点配置的方法：

```go
// 获取当前 DB 对象使用的节点配置
GetConfig() *ConfigNode

// 设置连接池最大闲置连接数（默认 10）
SetMaxIdleConnCount(n int)

// 设置连接池最大打开连接数（默认 0，表示无限制）
SetMaxOpenConnCount(n int)

// 设置连接对象可重复使用的最大生存时间（默认 30*time.Second）
SetMaxConnLifeTime(d time.Duration)

// 设置空闲连接在被关闭前的最大空闲时长（默认 0，仅 > 0 时调用 sql.DB.SetConnMaxIdleTime）
SetMaxIdleConnTime(d time.Duration)
```

使用示例：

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
上述 `SetMax*` 方法会写入 `Core` 的动态连接池配置中，并在底层连接池（`*sql.DB`）首次建立时生效；建议在应用初始化阶段完成设置。
:::

## 获取所有配置

从版本 `v2.10.0` 开始，`gdb` 提供了 `GetAllConfig` 方法用于获取所有已注册的数据库配置信息，方便进行配置验证、配置导出与运行时诊断。

### 方法定义

```go
func GetAllConfig() Config
```

该方法返回类型为 `Config`（即 `map[string]ConfigGroup`），包含了所有已注册的数据库分组配置；若只需查询单个分组，可使用 `GetConfigGroup(group string) (ConfigGroup, error)`。

### 使用示例

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/database/gdb"
)

func main() {
    // 获取所有数据库配置
    allConfig := gdb.GetAllConfig()

    // 遍历所有配置分组
    for groupName, configGroup := range allConfig {
        fmt.Printf("数据库分组: %s\n", groupName)

        // 遍历分组中的所有节点
        for i, node := range configGroup {
            fmt.Printf("  节点 %d:\n", i+1)
            fmt.Printf("    Host: %s\n", node.Host)
            fmt.Printf("    Port: %s\n", node.Port)
            fmt.Printf("    Name: %s\n", node.Name)
            fmt.Printf("    Type: %s\n", node.Type)
            fmt.Printf("    Role: %s\n", node.Role)
        }
    }
}
```

### 应用场景

`GetAllConfig` 方法主要用于以下场景：

1. **配置验证**：在应用启动时验证所有数据库配置是否完整正确。
2. **配置导出**：将当前数据库配置导出到文件或其他存储介质。
3. **监控和诊断**：在运行时检查数据库配置，辅助故障排查。
4. **配置管理界面**：为管理后台提供配置查看与巡检功能。
