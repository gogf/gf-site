---
title: "3.1.前置准备"
url: "https://goframe.org/course/proxima-book/word-prepare"
markdown_url: "https://goframe.org/course/proxima-book/word-prepare.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第三章-单词服务"
published: "2024-12-17"
updated: "2026-12-18"
description: "详细介绍比邻英语本单词微服务开发前的全部前置准备工作，包括使用 GoFrame CLI 命令 gf init app/word -a 在大仓模式下初始化独立子服务、清理示例骨架文件以保留整洁目录结构、在 word 独立数据库中执行建表语句创建保存单词数据的 words 数据表、正确在 app/word/hack/config.yaml 中配置 gfcli.gen.dao 与 gfcli.gen.pbentity 数据库连接，以及在正确工作目录下执行命令自动生成 DAO 与 Protobuf 实体模型文件的完整流程。"
keywords: ["GoFrame", "GoFrame框架", "Proxima-Book", "单词服务", "前置准备", "gf init", "gf gen dao", "gf gen pbentity", "hack/config.yaml", "app/word", "数据模型", "MySQL建表", "words表", "Protobuf实体", "微服务初始化", "代码生成"]
---

# 3.1.前置准备

搞定了第一个微服务后，第二个微服务开发起来自然轻车熟路。

## 代码初始化
---
执行以下命令，建立名为 `word` 的服务，同样保存在 `app` 目录下。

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
在 `word` 数据库下，执行 `SQL` 语句，建立保存单词数据的表：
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
*app/word/hack/config.yaml*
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

:::tip 执行目录提示
请务必确认配置文件位于 `app/word/hack/config.yaml`，并在 `app/word` 目录下执行 `gf gen dao` 与 `gf gen pbentity` 命令，以确保 `GoFrame CLI` 正确读取单词服务的 `gfcli.gen.dao` 和 `gfcli.gen.pbentity` 数据库连接配置。
:::

### 生成pbentity模型
*app/word/hack/config.yaml*
```yaml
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
```
