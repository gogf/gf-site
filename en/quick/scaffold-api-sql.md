---
title: "Step1 - Design Data Structure"
url: "https://goframe.org/en/quick/scaffold-api-sql"
markdown_url: "https://goframe.org/en/quick/scaffold-api-sql.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Project Scaffold"
category: "Project Scaffold / 接口开发"
published: "2024-11-24"
updated: "2026-12-18"
description: "Design and initialize the MySQL data table before building CRUD APIs with the GoFrame scaffold. This guide provides warning-free MySQL 8.0+ / 8.4 table DDL using int unsigned and utf8mb4, launches a local database instance with the official mysql:8.4 Docker image, and applies the schema step by step."
keywords: ["GoFrame", "GoFrame framework", "data table design", "MySQL", "MySQL 8.4", "Docker", "SQL schema", "InnoDB", "utf8mb4", "AUTO_INCREMENT", "varchar", "database setup", "user table", "CRUD", "project scaffold"]
---

# Step1 - Design Data Structure

## Design Data Structure SQL

First, let's define the database table. Below is the `SQL` schema used throughout this chapter's example:

```sql
CREATE TABLE `user` (
  `id` int unsigned NOT NULL AUTO_INCREMENT COMMENT 'user id',
  `name` varchar(45) DEFAULT NULL COMMENT 'user name',
  `status` tinyint DEFAULT NULL COMMENT 'user status',
  `age` tinyint unsigned DEFAULT NULL COMMENT 'user age',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## Apply Data Structure SQL

Next, apply this table schema to a `MySQL` database for subsequent steps. If you do not have a local `MySQL` server running, you can start one quickly with the official `mysql:8.4` (or `mysql:8.0`) `Docker` image, which natively supports both `amd64` and `Apple Silicon` (`arm64`):

```bash
docker run -d --name mysql \
  -p 3306:3306 \
  -e MYSQL_DATABASE=test \
  -e MYSQL_ROOT_PASSWORD=12345678 \
  mysql:8.4
```

Once the container is up, connect to `MySQL` and execute the table creation `SQL`:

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

## Learning Summary

Designing the database schema before implementing APIs is a solid engineering habit. Since this example uses `MySQL`, we first spin up a database instance and create the `user` table.

With the table in place, we will use the `GoFrame` CLI tool in the next step to automatically generate the corresponding database access files.
