---
title: "2.1.前置准备"
url: "https://goframe.org/course/proxima-book/user-overview"
markdown_url: "https://goframe.org/course/proxima-book/user-overview.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第二章-用户服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "本节介绍了用户服务的前置准备工作，包括使用 GoFrame CLI 初始化服务、配置数据库连接、设置项目结构等基础内容。"
keywords: ["GoFrame", "microservice setup", "user service initialization", "database configuration", "project structure", "service preparation"]
---

# 2.1.前置准备

微服务开发的大部分内容，都和单体服务一致，甚至比单体服务简单许多。本章是一些基础准备，想必各位都驾轻就熟。

## 代码初始化
---
`GoFrame`为我们准备好了初始化微服务仓库的命令。执行以下命令，建立名为`user`的服务，并保存在`app`目录下。

```bash
$ gf init app/user -a
initializing...
initialization done! 
you can now run "cd app/user && gf run main.go" to start your journey, enjoy!
```

成功后，会在`app`下建立一个微服务。其实和单体服务没什么两样，就是缺少了`go.mod`和`go.sum`文件。

将下列文件全部删除，留下一个空白的环境。
```text
app/user/api/*
app/user/internal/controller/*
app/user/internal/cmd/cmd.go
```

完成后，进入微服务仓库，开始正式开发。
```bash
$ cd app/user
```

## 生成数据模型
---
### 建立数据表
在`user`数据库下，执行`SQL`语句，建立保存用户数据的表：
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

### 生成dao模型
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

> 注意，应该在微服务仓库下执行`gf gen dao`命令，也就是`app/user`目录下，这里不要弄错了。后续其他的相关操作也类似。

### 生成pbentity模型
*app/user/hack/config.yaml*
```bash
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

### 与 `gen dao` 的差别

- `gen dao` 生成的数据是`go`文件，主要在微服务内部使用，例如`ORM`操作；
- `gen pbentity`生成的数据是`proto`文件，主要用作`gRPC`微服务之间的通讯。
