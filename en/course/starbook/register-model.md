---
title: "2.2 Data Model"
url: "https://goframe.org/en/course/starbook/register-model"
markdown_url: "https://goframe.org/en/course/starbook/register-model.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第二章-用户注册"
published: "2024-11-24"
updated: "2026-12-18"
description: "Create a data table named users in the database to store user information, including fields such as username and password with an auto-increment primary key. Modify the configuration file and run the GF-CLI command to generate data models and data access objects across the model and dao layers for GoFrame ORM operations."
keywords: ["GoFrame framework", "data table", "database", "data model", "GF-CLI", "data access object", "creation time", "user information", "email address", "auto-increment"]
---

# 2.2 Data Model

## Create Data Table
---
Execute the following `SQL` statement in your database to create a table named `users` for storing user information.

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

| Field Name   | Type           | Description                                                             |
| ------------ | -------------- | ----------------------------------------------------------------------- |
| `id`         | `INT UNSIGNED` | Primary key, auto-increment, uniquely identifies a user                 |
| `username`   | `VARCHAR(50)`  | Username, cannot be null                                                |
| `password`   | `CHAR(32)`     | User password hash value, fixed length of 32 characters, cannot be null |
| `email`      | `VARCHAR(100)` | User's email address, nullable                                          |
| `created_at` | `DATETIME`     | Creation time                                                           |
| `updated_at` | `DATETIME`     | Last update time                                                        |

## Generate Data Model
---
Modify the CLI tool configuration file:

*hack/config.yaml*
```yaml
gfcli:
  gen:
    dao:
      - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/star"
```

> Do not confuse `hack/config.yaml` with `manifest/config/config.yaml`: the former is the configuration file for development tools, while the latter is for business configuration.

Run the `GF-CLI` command to generate the data model:
```bash
$ gf gen dao
```

Upon successful execution, four files are generated in the `model` and `dao` layers:
```text
internal/model/do/users.go
internal/model/entity/users.go
internal/dao/internal/users.go
internal/dao/users.go
```

The `model` layer is used by `GoFrame` to manage data structures, mapping one-to-one with database tables, and should not be modified manually. `model/do/users.go` serves as the data write object, adopting a generic design to simplify inserting and updating data; `model/entity/users.go` serves as the data read object, with field types matching the database table.

The `dao` layer manages data access objects, through which `GoFrame ORM` performs CRUD operations on database tables. `dao/internal/users.go` holds the internal object implementation, which should not be modified manually and is not exposed externally. `dao/users.go` instantiates and exposes the data access object, where you can add custom methods.
