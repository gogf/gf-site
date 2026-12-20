---
title: "2.1 Prerequisites"
url: "https://goframe.org/en/course/proxima-book/user-overview"
markdown_url: "https://goframe.org/en/course/proxima-book/user-overview.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第二章-用户服务"
published: "2024-12-17"
updated: "2026-12-18"
description: "This section covers the prerequisites for the user service, including initializing the service with GoFrame CLI, configuring the database, and generating DAO and pbentity data models."
keywords: ["GoFrame", "microservice setup", "user service initialization", "database configuration", "project structure", "service preparation"]
---

# 2.1 Prerequisites

Most aspects of microservice development are identical to monolithic services—in fact, often even simpler. This section covers basic preparations that you should already be quite comfortable with.

## Code Initialization
---
`GoFrame` provides a command to initialize a microservice repository. Run the following command to create a service named `user` under the `app` directory.

```bash
$ gf init app/user -a
initializing...
initialization done! 
you can now run "cd app/user && gf run main.go" to start your journey, enjoy!
```

Once initialized, a microservice is created under `app`. It is essentially the same as a monolithic service, except without the `go.mod` and `go.sum` files.

Delete the following files to start with a clean environment:
```text
app/user/api/*
app/user/internal/controller/*
app/user/internal/cmd/cmd.go
```

Afterward, navigate into the microservice repository to begin development:
```bash
$ cd app/user
```

## Generating Data Models
---
### Creating the Table
In the `user` database, execute the following `SQL` statement to create a table for storing user data:
```sql
CREATE TABLE `users` (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL,
  password CHAR(32) NOT NULL,
  email VARCHAR(100),
  created_at DATETIME,
  updated_at DATETIME
);
```

### Generating DAO Models
*app/user/hack/config.yaml*
```yaml
gfcli:  
  gen:  
    dao:  
      - link: "mysql:root:12345678@tcp(srv.com:3306)/user"  
        descriptionTag: true
```

```bash
$ gf gen dao
generated: D:\project\proxima\app\user\internal\dao\users.go
generated: D:\project\proxima\app\user\internal\dao\internal\users.go
generated: D:\project\proxima\app\user\internal\model\do\users.go
generated: D:\project\proxima\app\user\internal\model\entity\users.go
done!
```

> Note: Make sure to execute the `gf gen dao` command inside the microservice repository—that is, in the `app/user` directory. The same applies to subsequent commands.

### Generating `pbentity` Models
*app/user/hack/config.yaml*
```yaml
gfcli:
  gen:  
    dao:  
      - link: "mysql:root:12345678@tcp(srv.com:3306)/user"  
        descriptionTag: true  
  
    pbentity:  
      - link: "mysql:root:12345678@tcp(srv.com:3306)/user"
```

```bash
$ gf gen pbentity
generated: D:\project\proxima\app\user\manifest\protobuf\pbentity\users.proto
done!
```

### Differences from `gen dao`

- `gen dao` generates `go` files primarily used internally within the microservice, such as for `ORM` operations;
- `gen pbentity` generates `proto` files primarily used for `gRPC` communication between microservices.
