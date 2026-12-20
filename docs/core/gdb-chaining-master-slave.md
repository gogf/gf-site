---
title: "ORM链式操作-主从切换"
url: "https://goframe.org/docs/core/gdb-chaining-master-slave"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-master-slave.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "在 GoFrame 框架中使用 gdb 实现应用层主从配置、读写分离与手动节点切换。详细讲解链式操作 Model.Master()/Model.Slave() 解决主从同步延迟问题的实战用法，并补充原生连接层 DB.Master()/DB.Slave() 获取底层连接以及 DB.PingMaster()/DB.PingSlave() 健康检查方法。"
keywords: ["GoFrame", "GoFrame框架", "gdb", "ORM链式操作", "主从切换", "读写分离", "数据库配置", "Master", "Slave", "PingMaster", "PingSlave", "主从延迟", "节点切换", "健康检查", "数据库负载均衡"]
---

# ORM链式操作-主从切换

## 基本介绍

`gdb` 支持在应用层直接配置数据库主从集群与读写分离，只需在配置文件中为各节点设置 `role`（`master` 或 `slave`），`gdb` 内部就会根据操作类型自动路由读写请求（写操作走主节点，读操作走从节点；未配置从节点时读操作自动回退到主节点）。以下是一个一主一从的配置示例：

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

在绝大多数场景中，写入请求路由到 `Master` 主节点、读取请求路由到 `Slave` 从节点，可以有效分摊数据库压力并提升整体可用性。但在某些对数据实时性要求较高的场景中（例如刚写入的数据需要立刻读出），由于主从复制往往存在 `1~500ms` 的同步延迟，我们需要显式指定某次读操作在 `Master` 主节点上执行。

## 链式操作主从切换

在 `Model` 链式操作中，开发者可以通过 `Master()` 和 `Slave()` 方法显式指定当前操作的执行节点：

```go
func (m *Model) Master() *Model
func (m *Model) Slave() *Model
```

以下以高流量订单系统为例：创建订单后需要立即跳转到订单列表页展示最新订单。如果列表页默认查询从节点，用户可能会因主从同步延迟而看不到刚创建的订单，此时在订单列表查询中强制指定 `Master()` 即可解决：

1. 创建订单时无需手动指定节点，写入操作默认在 `Master` 主节点上执行：

   ```go
   _, err := g.Model("order").Ctx(ctx).Data(g.Map{
       "uid":   1000,
       "price": 99.99,
   }).Insert()
   ```

2. 创建后立即查询订单列表时，使用 `Master()` 强制从主节点读取，避免主从同步延迟导致读不到最新数据：

   ```go
   list, err := g.Model("order").Ctx(ctx).Master().Where("uid", 1000).All()
   ```

3. 同样地，如需显式指定某个链式查询在从节点执行（仅在配置了 `slave` 节点时生效），可调用 `Slave()`：

   ```go
   list, err := g.Model("order").Ctx(ctx).Slave().Where("uid", 1000).All()
   ```

## 原生连接获取与健康检查

除链式操作的 `Model.Master()` / `Model.Slave()` 外，`gdb.DB` 接口在原生连接层面还提供了直接获取主从 `*sql.DB` 连接池及执行主从节点健康检查的方法：

```go
// 获取主节点底层 *sql.DB 连接池对象（可选传入 schema 切换库名）
Master(schema ...string) (*sql.DB, error)

// 获取从节点底层 *sql.DB 连接池对象（可选传入 schema 切换库名；未配置从节点时自动回退到主节点）
Slave(schema ...string) (*sql.DB, error)

// 检查主节点连通性与鉴权状态（底层调用 master.PingContext）
PingMaster() error

// 检查从节点连通性与鉴权状态（底层调用 slave.PingContext）
PingSlave() error
```

使用示例：

```go
db := g.DB()

// 1. 启动探活或健康检查接口中检测主从节点状态
if err := db.Ctx(ctx).PingMaster(); err != nil {
    g.Log().Errorf(ctx, "master node ping failed: %+v", err)
}
if err := db.Ctx(ctx).PingSlave(); err != nil {
    g.Log().Errorf(ctx, "slave node ping failed: %+v", err)
}

// 2. 按需获取底层原生 *sql.DB 主/从连接池对象（支持可选 schema 参数）
masterSqlDB, err := db.Master()
slaveSqlDB, err := db.Slave("analytics")
```

:::tip
- 在多主或多从配置下，`gdb` 会按照节点的 `weight` 权重自动进行随机负载均衡选点；
- 在事务（`TX`）中，所有读写操作默认均在开启事务的 `Master` 主节点连接上执行，以保证事务一致性。
:::
