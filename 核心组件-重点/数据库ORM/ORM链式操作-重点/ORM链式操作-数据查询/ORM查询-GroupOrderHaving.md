---
title: "ORM查询-Group/Order/Having"
url: "https://goframe.org/核心组件-重点/数据库ORM/ORM链式操作-重点/ORM链式操作-数据查询/ORM查询-GroupOrderHaving"
markdown_url: "https://goframe.org/核心组件-重点/数据库ORM/ORM链式操作-重点/ORM链式操作-数据查询/ORM查询-GroupOrderHaving.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "Group/Order 分组与排序"
---

# ORM查询-Group/Order/Having

## `Group/Order` 分组与排序

`Group` 方法用于查询分组， `Order` 方法用于查询排序。使用示例：

```go
// 获取默认配置的数据库对象(配置名称为"default")
db := g.DB()

// SELECT COUNT(*) total,age FROM `user` GROUP BY age
db.Model("user").Fields("COUNT(*) total,age").Group("age").All()

// SELECT * FROM `student` ORDER BY class asc,course asc,score desc
db.Model("student").Order("class asc,course asc,score desc").All()
```

同时， `goframe` 的 `ORM` 提供了一些常用的排序方法：

```go
// 按照指定字段递增排序
func (m *Model) OrderAsc(column string) *Model
// 按照指定字段递减排序
func (m *Model) OrderDesc(column string) *Model
// 随机排序
func (m *Model) OrderRandom() *Model
```

使用示例：

```go
// SELECT `id`,`title` FROM `article` ORDER BY `created_at` ASC
db.Model("article").Fields("id,title").OrderAsc("created_at").All()

// SELECT `id`,`title` FROM `article` ORDER BY `views` DESC
db.Model("article").Fields("id,title").OrderDesc("views").All()

// SELECT `id`,`title` FROM `article` ORDER BY RAND()
db.Model("article").Fields("id,title").OrderRandom().All()
```

## `Having` 条件过滤

`Having` 方法用于查询结果的条件过滤。使用示例：

```go
// SELECT COUNT(*) total,age FROM `user` GROUP BY age HAVING total>100
db.Model("user").Fields("COUNT(*) total,age").Group("age").Having("total>100").All()

// SELECT * FROM `student` ORDER BY class HAVING score>60
db.Model("student").Order("class").Having("score>?", 60).All()
```
