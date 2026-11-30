---
title: "4.2.数据模型"
url: "https://goframe.org/course/starbook/word-model"
markdown_url: "https://goframe.org/course/starbook/word-model.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第四章-单词管理"
published: "2024-11-16"
updated: "2025-01-02"
description: "创建新的数据表保存单词信息，并加入联合唯一索引限制用户重复添加。生成数据模型并自定义ProficiencyLevel类型，用于表示单词掌握程度，定义五个等级。此种使用固定枚举值的技巧提升代码可读性维护性，适用于多种状态场景。"
keywords: ["建立数据表", "单词管理", "GoFrame框架", "数据模型生成", "自定义数据模型", "单词定义", "中文翻译", "发音记录", "掌握程度", "程序设计技巧"]
---

# 4.2.数据模型

## 建立数据表
--- 
建立一张新的数据表，用以保存单词，并且加上联合唯一索引`uid, word`，限制单个用户不能添加相同的单词。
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

| 字段名                   | 类型             | 解释               |
| --------------------- | -------------- | ---------------- |
| `id`                  | `INT UNSIGNED` | 主键，自动递增，唯一标识单词   |
| `uid`                 | `INT UNSIGNED` | 用户id，标记该单词所属用户   |
| `word`                | `VARCHAR(255)` | 单词，不允许为空         |
| `definition`          | `TEXT`         | 单词定义             |
| `example_sentence`    | `TEXT`         | 示例句子             |
| `chinese_translation` | `VARCHAR(255)` | 单词的中文翻译          |
| `pronunciation`       | `VARCHAR(255)` | 单词的发音            |
| `proficiency_level`   | `SMALLINT`     | 单词掌握程度，1级最低，5级最高 |
| `created_at`          | `DATETIME`     | 记录创建时间           |
| `updated_at`          | `DATETIME`     | 记录最后更新时间         |

## 生成单词数据模型
---
```bash
$ gf gen dao
```

执行成功后，会生成下列文件：
```text
internal/model/do/words.go
internal/model/entity/words.go
internal/dao/internal/words.go
internal/dao/words.go
```
