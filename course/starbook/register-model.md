---
title: "2.2.数据模型"
url: "https://goframe.org/course/starbook/register-model"
markdown_url: "https://goframe.org/course/starbook/register-model.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第二章-用户注册"
published: "2024-11-16"
updated: "2024-12-17"
description: "在数据库中创建名为users的数据表用于储存用户信息，包括用户名和密码等字段，支持自动递增主键标识。通过修改配置文件和执行GF-CLI命令生成数据模型和数据访问对象，生成的四个文件在model和dao层负责管理数据结构和数据访问，GoFrame框架通过ORM实现对数据表的操作。"
keywords: ["GoFrame框架", "数据表", "数据库", "数据模型", "GF-CLI", "数据访问对象", "创建时间", "用户信息", "电子邮件地址", "自动递增"]
---

# 2.2.数据模型

## 建立数据表
---
在您的数据库中执行以下`sql`语句创建一张名为 `users` 的数据表，用于储存用户信息。

```sql
CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL,
  password CHAR(32) NOT NULL,
  email VARCHAR(100),
  created_at DATETIME,
  updated_at DATETIME
);
```

| 字段名          | 类型             | 解释                            |
| ------------ | -------------- | ----------------------------- |
| `id`         | `INT UNSIGNED` | 主键，自动递增，唯一标识用户                |
| `username`   | `VARCHAR(50)`  | 用户名，不允许为空                     |
| `password`   | `CHAR(32)`     | 用户密码hash 值，固定长度为32个字符 ，不允许为空， |
| `email`      | `VARCHAR(100)` | 用户的电子邮件地址，可以为空                |
| `created_at` | `DATETIME`     | 创建时间                          |
| `updated_at` | `DATETIME`     | 记录最后更新时间                      |
## 生成数据模型
---
修改工具配置文件：

*hack/config.yaml*
```yaml
gfcli:
  gen:
    dao:
      - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/star"
```

> `hack/config.yaml` 与 `manifest/config/config.yaml` 两个配置文件不要混淆，前者是用于开发工具的配置文件，后者是用于业务配置的文件。

执行`GF-CLI`命令生成数据模型：
```bash
$ gf gen dao
```

执行成功后，会在`model`层和`dao`层生成四个文件：
```text
internal/model/do/users.go
internal/model/entity/users.go
internal/dao/internal/users.go
internal/dao/users.go
```

`model`层用作`GoFrame`管理数据结构，与数据表一一对应，不允许用户修改。`model/do/users.go`用作数据写入对象，采用泛型设计，方便数据入库；`model/entity/users.go`用作数据读取对象，类型与数据表保持一致。

`dao`层管理数据访问对象，`GoFrame ORM`通过它实现对数据表的增删改查。`dao/internal/users.go`保存内部对象实现，不允许用户修改，也不对外暴露。`dao/users.go`实例化数据访问对象并对外暴露，用户可以在这里添加自定义的方法。
