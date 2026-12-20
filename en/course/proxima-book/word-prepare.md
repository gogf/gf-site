---
title: "3.1 Prerequisites"
url: "https://goframe.org/en/course/proxima-book/word-prepare"
markdown_url: "https://goframe.org/en/course/proxima-book/word-prepare.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第三章-单词服务"
published: "2024-12-17"
updated: "2026-12-18"
description: "A detailed guide to prerequisites for the Proxima Notebook Word microservice in GoFrame v2.10.6, covering sub-service initialization with gf init app/word -a, creating the words table in the word database, configuring gfcli.gen.dao and gfcli.gen.pbentity inside app/word/hack/config.yaml, and generating DAO and Protobuf entity model files."
keywords: ["GoFrame", "GoFrame Framework", "Proxima-Book", "word service", "prerequisites", "gf init", "gf gen dao", "gf gen pbentity", "hack/config.yaml", "app/word", "data models", "MySQL schema", "words table", "Protobuf entity", "microservice initialization", "code generation"]
---

# 3.1 Prerequisites

After successfully implementing our first microservice, developing the second one will be straightforward as we are now familiar with the workflow.

## Code Initialization
---
Execute the following command to create a service named `word` in the `app` directory.

```bash
$ gf init app/word -a
initializing...
initialization done!
you can now run "cd app/word && gf run main.go" to start your journey, enjoy!
```

Following the same process as before, remove the following files to start with a clean environment:
```text
app/word/api/*
app/word/internal/controller/*
app/word/internal/cmd/cmd.go
```

Navigate to the microservice directory to begin development:
```bash
$ cd app/word
```

## Generating Data Models
---
### Creating Database Tables
Execute the following `SQL` statement in the `word` database to create the table for storing word data:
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

### Generating DAO Models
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

:::tip Working Directory Note
Make sure the configuration file is located at `app/word/hack/config.yaml` and run `gf gen dao` and `gf gen pbentity` inside the `app/word` directory so `GoFrame CLI` correctly loads the `gfcli.gen.dao` and `gfcli.gen.pbentity` database connection settings for the Word service.
:::

### Generating Protocol Buffer Entity Models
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
