---
title: "Step1 - 设计数据表"
url: "https://goframe.org/quick/scaffold-api-sql"
markdown_url: "https://goframe.org/quick/scaffold-api-sql.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "项目脚手架"
category: "项目脚手架 / 接口开发"
published: "2024-11-15"
updated: "2026-12-18"
description: "介绍在 GoFrame 脚手架接口开发前设计并初始化 MySQL 数据表的完整步骤，涵盖兼容 MySQL 8.0+ / 8.4 的无告警建表 SQL（使用 int unsigned 与 utf8mb4 字符集）、通过官方 mysql:8.4 Docker 镜像快速启动本地数据库服务，以及连接数据库并应用表结构的实操示例。"
keywords: ["GoFrame", "GoFrame框架", "数据表设计", "MySQL", "MySQL 8.4", "Docker", "SQL语句", "InnoDB", "utf8mb4", "AUTO_INCREMENT", "varchar", "数据库连接", "用户表", "CRUD", "项目脚手架"]
---

# Step1 - 设计数据表

## 设计数据表

我们先定义一个数据表，以下是本章节示例会用到的数据表 `SQL` 语句：

```sql
CREATE TABLE `user` (
  `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT 'user id',
  `name` varchar(45) DEFAULT NULL COMMENT 'user name',
  `status` tinyint DEFAULT NULL COMMENT 'user status',
  `age` tinyint unsigned DEFAULT NULL COMMENT 'user age',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## 应用数据表

我们需要把这个数据表应用到 `MySQL` 数据库中，便于后续使用。如果本地还没有 `MySQL` 数据库服务，可以使用官方的 `mysql:8.4`（或 `mysql:8.0`）`Docker` 镜像快速启动一个本地实例（同时原生支持 `amd64` 与 `Apple Silicon` `arm64` 架构）：

```bash
docker run -d --name mysql \
  -p 3306:3306 \
  -e MYSQL_DATABASE=test \
  -e MYSQL_ROOT_PASSWORD=12345678 \
  mysql:8.4
```

容器启动完成后，连接数据库并将上述建表 `SQL` 语句应用进去：

```text
$ mysql -h 127.0.0.1 -P 3306 -u root -p
Enter password:
Welcome to the MySQL monitor.  Commands end with ; or \g.
Your MySQL connection id is 12
Server version: 8.4.4 MySQL Community Server - GPL

Copyright (c) 2000, 2025, Oracle and/or its affiliates.

Oracle is a registered trademark of Oracle Corporation and/or its
affiliates. Other names may be trademarks of their respective
owners.

Type 'help;' or '\h' for help. Type '\c' to clear the current input statement.

mysql> use test;
Database changed
mysql> CREATE TABLE `user` (
    ->   `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT 'user id',
    ->   `name` varchar(45) DEFAULT NULL COMMENT 'user name',
    ->   `status` tinyint DEFAULT NULL COMMENT 'user status',
    ->   `age` tinyint unsigned DEFAULT NULL COMMENT 'user age',
    ->   PRIMARY KEY (`id`)
    -> ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
Query OK, 0 rows affected (0.02 sec)

mysql>
```

## 学习小结

在接口开发之前先设计数据库表是比较好的开发习惯。本示例使用 `MySQL` 数据库，需要先搭建或运行本地数据库服务并创建目标数据表。

在完成数据表设计与创建后，下一步我们将使用脚手架工具自动生成对应的数据库操作代码文件。
