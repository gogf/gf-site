---
title: "3.1.前置准备"
url: "https://goframe.org/course/proxima-book/word-prepare"
markdown_url: "https://goframe.org/course/proxima-book/word-prepare.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第三章-单词服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "详细介绍了单词服务的初始化过程，包括使用 GoFrame CLI 创建服务、配置数据库连接、设置项目结构等基础准备工作。"
keywords: ["GoFrame", "word service setup", "microservice initialization", "database configuration", "project structure", "service preparation"]
---

# 3.1.前置准备

搞定了第一个微服务后，第二个微服务开发起来自然轻车熟路。

## 代码初始化
---
执行以下命令，建立名为`word`的服务，同样保存在`app`目录下。

```bash
$ gf init app/word -a
initializing...
initialization done! 
you can now run "cd app/word && gf run main.go" to start your journey, enjoy!
```

如法炮制，删除下列文件，留下一个空白的环境。
```text
app/word/api/*
app/word/internal/controller/*
app/word/internal/cmd/cmd.go
```

进入微服务仓库，开始正式开发。
```bash
$ cd app/word
```

## 生成数据模型
---
### 建立数据表
在`word`数据库下，执行`SQL`语句，建立保存用户数据的表：
```sql
CREATE TABLE `words` (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    uid INT UNSIGNED NOT NULL,
    word VARCHAR ( 255 ) NOT NULL,
    definition TEXT,
    example_sentence TEXT,
    chinese_translation VARCHAR ( 255 ),
    pronunciation VARCHAR ( 255 ),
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
      - link: "mysql:root:12345678@tcp(srv.com:3306)/word"  
        descriptionTag: true
```

```bash
$ gf gen dao
generated: D:\project\proxima\app\word\internal\dao\words.go
generated: D:\project\proxima\app\word\internal\dao\internal\words.go
generated: D:\project\proxima\app\word\internal\model\do\words.go
generated: D:\project\proxima\app\word\internal\model\entity\words.go
done!
```

### 生成pbentity模型
*app/user/hack/config.yaml*
```bash
gfcli:
  gen:  
    dao:  
      - link: "mysql:root:12345678@tcp(srv.com:3306)/word"  
        descriptionTag: true  
  
    pbentity:  
      - link: "mysql:root:12345678@tcp(srv.com:3306)/word"
```

```bash
$ gf gen pbentity
generated: D:\project\proxima\app\word\manifest\protobuf\pbentity\words.proto
done!
