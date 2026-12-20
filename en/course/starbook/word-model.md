---
title: "4.2 Data Model"
url: "https://goframe.org/en/course/starbook/word-model"
markdown_url: "https://goframe.org/en/course/starbook/word-model.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第四章-单词管理"
published: "2024-11-24"
updated: "2026-12-18"
description: "Create a new database table named words to store word information with a composite unique index on (uid, word) to prevent duplicate entries by the same user, and generate the corresponding GoFrame model and DAO files using gf gen dao."
keywords: ["Create Data Table", "Word Management", "GoFrame Framework", "Generate Data Model", "Word Definition", "Chinese Translation", "Pronunciation", "Proficiency Level", "Composite Unique Index", "gf gen dao"]
---

# 4.2 Data Model

## Create Data Table
---
Create a new table to store words and add a composite unique index on `uid, word` to prevent a single user from adding the same word more than once.
```sql
CREATE TABLE words (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    uid INT UNSIGNED NOT NULL,
    word VARCHAR ( 255 ) NOT NULL,
    definition TEXT,
    example_sentence TEXT,
    chinese_translation VARCHAR ( 255 ),
    pronunciation VARCHAR ( 255 ),
    proficiency_level SMALLINT UNSIGNED,
    created_at DATETIME,
    updated_at DATETIME
);

ALTER TABLE words ADD UNIQUE (uid, word);
```

| Field Name            | Type           | Description                                                |
| --------------------- | -------------- | ---------------------------------------------------------- |
| `id`                  | `INT UNSIGNED` | Primary key, auto-increment, uniquely identifies a word    |
| `uid`                 | `INT UNSIGNED` | User ID indicating which user owns the word                |
| `word`                | `VARCHAR(255)` | The word, cannot be null                                   |
| `definition`          | `TEXT`         | Word definition                                            |
| `example_sentence`    | `TEXT`         | Example sentence                                           |
| `chinese_translation` | `VARCHAR(255)` | Chinese translation of the word                            |
| `pronunciation`       | `VARCHAR(255)` | Pronunciation of the word                                  |
| `proficiency_level`   | `SMALLINT`     | Word proficiency level, where 1 is lowest and 5 is highest |
| `created_at`          | `DATETIME`     | Record creation time                                       |
| `updated_at`          | `DATETIME`     | Record last update time                                    |

## Generate Word Data Model
---
```bash
$ gf gen dao
```

Upon successful execution, the following files will be generated:
```text
internal/model/do/words.go
internal/model/entity/words.go
internal/dao/internal/words.go
internal/dao/words.go
```
