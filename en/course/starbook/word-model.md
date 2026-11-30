---
title: "4.2 Data Model"
url: "https://goframe.org/en/course/starbook/word-model"
markdown_url: "https://goframe.org/en/course/starbook/word-model.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第四章-单词管理"
published: "2024-11-24"
updated: "2024-11-24"
description: "Create a new data table to save word information and add a unique index to prevent users from adding duplicates. Generate a data model and customize the ProficiencyLevel type to represent word proficiency, defining five levels. This use of fixed enumeration values improves code readability and maintainability, applicable to various state scenarios."
keywords: ["Create Data Table", "Word Management", "GoFrame Framework", "Generate Data Model", "Customize Data Model", "Word Definition", "Chinese Translation", "Pronunciation Record", "Proficiency Level", "Programming Tips"]
---

# 4.2 Data Model

## Create Data Table
---
Create a new data table to store words and add a combined unique index `uid, word` to restrict a single user from adding the same word multiple times.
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

| Field Name            | Type             | Description                         |
| --------------------- | ---------------- | ----------------------------------- |
| `id`                  | `INT UNSIGNED`   | Primary key, auto-increment, unique ID for words |
| `uid`                 | `INT UNSIGNED`   | User ID, indicates the owner of the word |
| `word`                | `VARCHAR(255)`   | Word, cannot be null                |
| `definition`          | `TEXT`           | Word definition                     |
| `example_sentence`    | `TEXT`           | Example sentence                    |
| `chinese_translation` | `VARCHAR(255)`   | Chinese translation of the word     |
| `pronunciation`       | `VARCHAR(255)`   | Pronunciation of the word           |
| `proficiency_level`   | `SMALLINT`       | Word proficiency level, 1 is lowest, 5 is highest |
| `created_at`          | `DATETIME`       | Record creation time                |
| `updated_at`          | `DATETIME`       | Record last update time             |

## Generate Word Data Model
---
```bash
$ gf gen dao
```

After successful execution, the following files will be generated:
```text
internal/model/do/words.go
internal/model/entity/words.go
internal/dao/internal/words.go
internal/dao/words.go
```

## Customize Data Model
---
Like the user model, replicate the approach in `model` to customize a data model for use as a `Logic` input parameter.

*internal/model/words.go*
```go
package model  
  
type ProficiencyLevel uint  
  
const (  
    ProficiencyLevel1 ProficiencyLevel = iota + 1  
    ProficiencyLevel2  
    ProficiencyLevel3
    ProficiencyLevel4
    ProficiencyLevel5
)  
  
type WordInput struct {  
    Uid                uint  
    Word               string  
    Definition         string  
    ExampleSentence    string  
    ChineseTranslation string  
    Pronunciation      string  
    ProficiencyLevel   ProficiencyLevel  
}
```

Here, we have customized a data type `ProficiencyLevel` to indicate word proficiency and have defined five enumeration values: `ProficiencyLevel1-5` representing the levels from low to high.

This method of using custom types with fixed enumeration values is an advanced programming technique that can be widely applied to various states, such as order status, project stages, etc. Beginners often like to use `int` across the board, resulting in `1,2,3...` numeric states scattered throughout the code, making it less readable and maintainable.
