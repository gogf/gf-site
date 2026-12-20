---
title: "ORM Model - Master/Slave"
url: "https://goframe.org/en/docs/core/gdb-chaining-master-slave"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-master-slave.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "Implement application-layer master-slave routing, read-write separation, and explicit node switching with GoFrame gdb. Covers Model.Master()/Model.Slave() for handling replication lag in chaining queries, as well as DB.Master()/DB.Slave() for accessing raw *sql.DB pools and DB.PingMaster()/DB.PingSlave() for node health checks."
keywords: ["GoFrame", "GoFrame Framework", "gdb", "ORM Chaining Operations", "Master-Slave Switching", "Read-Write Separation", "Database Configuration", "Master", "Slave", "PingMaster", "PingSlave", "Replication Lag", "Node Switching", "Health Check", "Load Balancing"]
---

# ORM Model - Master/Slave

## Introduction

`gdb` supports application-layer master-slave clustering and read-write separation out of the box. Simply configure `role` (`master` or `slave`) on each node in your configuration file, and `gdb` automatically routes write operations to `master` nodes and read operations to `slave` nodes (falling back to `master` when no `slave` nodes are configured). Below is a simple one-master, one-slave configuration:

```yaml
database:
  default:
    - type: "mysql"
      link: "root:12345678@tcp(192.168.1.1:3306)/test"
      role: "master"
    - type: "mysql"
      link: "root:12345678@tcp(192.168.1.2:3306)/test"
      role: "slave"
```

Routing writes to `Master` and reads to `Slave` effectively distributes database load and improves availability. However, in scenarios requiring strong read-after-write consistency (where master-slave replication lag of `1–500ms` would cause stale reads), you can explicitly direct specific read operations to the `Master` node.

## Master/Slave Switching in Chaining Operations

In `Model` chaining operations, use `Master()` and `Slave()` to explicitly choose which node executes the query:

```go
func (m *Model) Master() *Model
func (m *Model) Slave() *Model
```

Consider a high-traffic order system where users are immediately redirected to their order list after placing an order. If the list query reads from a slave node by default, replication lag may hide the newly created order. Forcing that query onto the master node solves the problem:

1. Creating an order requires no explicit node specification because write operations always route to the `Master` node by default:

   ```go
   _, err := g.Model("order").Ctx(ctx).Data(g.Map{
       "uid":   1000,
       "price": 99.99,
   }).Insert()
   ```

2. Immediately querying the order list uses `Master()` to read directly from the master node and avoid replication lag:

   ```go
   list, err := g.Model("order").Ctx(ctx).Master().Where("uid", 1000).All()
   ```

3. Similarly, to explicitly target a slave node (effective only when `slave` nodes are configured), call `Slave()`:

   ```go
   list, err := g.Model("order").Ctx(ctx).Slave().Where("uid", 1000).All()
   ```

## Raw Connection Access and Health Checks

In addition to chaining-level `Model.Master()` / `Model.Slave()`, the `gdb.DB` interface provides low-level methods to obtain the underlying master/slave `*sql.DB` pools and perform connectivity health checks:

```go
// Returns the underlying *sql.DB connection pool for a master node (optional schema override)
Master(schema ...string) (*sql.DB, error)

// Returns the underlying *sql.DB connection pool for a slave node (optional schema override; falls back to master if no slave is configured)
Slave(schema ...string) (*sql.DB, error)

// Checks connectivity and authentication for a master node (calls master.PingContext)
PingMaster() error

// Checks connectivity and authentication for a slave node (calls slave.PingContext)
PingSlave() error
```

Example usage:

```go
db := g.DB()

// 1. Check master and slave connectivity during startup or health probes
if err := db.Ctx(ctx).PingMaster(); err != nil {
    g.Log().Errorf(ctx, "master node ping failed: %+v", err)
}
if err := db.Ctx(ctx).PingSlave(); err != nil {
    g.Log().Errorf(ctx, "slave node ping failed: %+v", err)
}

// 2. Retrieve raw *sql.DB pools directly when needed (optional schema parameter supported)
masterSqlDB, err := db.Master()
slaveSqlDB, err := db.Slave("analytics")
```

:::tip
- When multiple master or slave nodes are configured, `gdb` performs weighted random load balancing based on each node's `weight`;
- Inside a transaction (`TX`), all reads and writes run on the `Master` connection associated with that transaction to guarantee transactional consistency.
:::
