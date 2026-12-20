---
title: "配置管理-YAML格式"
url: "https://goframe.org/docs/core/gcfg-yaml"
markdown_url: "https://goframe.org/docs/core/gcfg-yaml.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 配置管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 `GoFrame` 框架中使用 `YAML`（`.yaml` / `.yml`）格式进行配置管理的语法规范与示例，底层由 `encoding/gyaml` 解析。系统讲解对象、数组、复合结构、纯量类型、单双引号转义规则、多行字符串折叠与换行保留，以及锚点与别名引用等常用语法。"
keywords: ["GoFrame", "GoFrame框架", "配置管理", "gcfg", "YAML格式", "yml", "gyaml", "数据串行化", "映射", "数组", "纯量", "对象", "字符串", "多行字符串", "锚点引用", "复合结构"]
---

# 配置管理-YAML格式

## 一、简介

`YAML` 语言（发音 `/ˈjæməl/`）的设计目标，就是方便人类读写。它实质上是一种通用的数据串行化格式。`GoFrame` 的 `gcfg` 组件原生支持 `.yaml` 与 `.yml` 后缀配置文件，底层通过 `encoding/gyaml` 进行解析。

它的基本语法规则如下：

> - 大小写敏感
> - 使用缩进表示层级关系
> - 缩进时不允许使用 `Tab` 键，只允许使用空格
> - 缩进的空格数目不重要，只要相同层级的元素左侧对齐即可

`#` 表示注释，从这个字符一直到行尾，都会被解析器忽略。

`YAML` 支持的数据结构有三种：

> - 对象：键值对的集合，又称为映射（`mapping`）/ 哈希（`hashes`）/ 字典（`dictionary`）
> - 数组：一组按次序排列的值，又称为序列（`sequence`）/ 列表（`list`）
> - 纯量（`scalars`）：单个的、不可再分的值

以下分别介绍这三种数据结构。

## 二、对象

对象的一组键值对，使用冒号结构表示。

> ```yaml
> animal: pets
> ```

转为 JavaScript 如下：

> ```javascript
> { animal: 'pets' }
> ```

`YAML` 也允许另一种写法，将所有键值对写成一个行内对象。

> ```yaml
> hash: { name: Steve, foo: bar }
> ```

转为 JavaScript 如下：

> ```javascript
> { hash: { name: 'Steve', foo: 'bar' } }
> ```

## 三、数组

一组连词线开头的行，构成一个数组。

> ```yaml
> - Cat
> - Dog
> - Goldfish
> ```

转为 JavaScript 如下：

> ```javascript
> [ 'Cat', 'Dog', 'Goldfish' ]
> ```

数据结构的子成员是一个数组，则可以在该项下面缩进一个空格。

> ```yaml
> -
>  - Cat
>  - Dog
>  - Goldfish
> ```

转为 JavaScript 如下：

> ```javascript
> [ [ 'Cat', 'Dog', 'Goldfish' ] ]
> ```

数组也可以采用行内表示法。

> ```yaml
> animal: [Cat, Dog]
> ```

转为 JavaScript 如下：

> ```javascript
> { animal: [ 'Cat', 'Dog' ] }
> ```

## 四、复合结构

对象和数组可以结合使用，形成复合结构。

> ```yaml
> languages:
>  - Ruby
>  - Perl
>  - Python
> websites:
>  YAML: yaml.org
>  Ruby: ruby-lang.org
>  Python: python.org
>  Perl: use.perl.org
> ```

转为 JavaScript 如下：

> ```javascript
> { languages: [ 'Ruby', 'Perl', 'Python' ],
>   websites:
>    { YAML: 'yaml.org',
>      Ruby: 'ruby-lang.org',
>      Python: 'python.org',
>      Perl: 'use.perl.org' } }
> ```

## 五、纯量

纯量是最基本的、不可再分的值。以下数据类型都属于纯量：

> - 字符串
> - 布尔值
> - 整数
> - 浮点数
> - Null
> - 时间
> - 日期

数值直接以字面量的形式表示。

> ```yaml
> number: 12.30
> ```

转为 JavaScript 如下：

> ```javascript
> { number: 12.30 }
> ```

布尔值用 `true` 和 `false` 表示。

> ```yaml
> isSet: true
> ```

转为 JavaScript 如下：

> ```javascript
> { isSet: true }
> ```

`null` 用 `~` 表示。

> ```yaml
> parent: ~
> ```

转为 JavaScript 如下：

> ```javascript
> { parent: null }
> ```

时间采用 `ISO8601` 格式。

> ```yaml
> iso8601: 2001-12-14t21:59:43.10-05:00
> ```

转为 JavaScript 如下：

> ```javascript
> { iso8601: new Date('2001-12-14t21:59:43.10-05:00') }
> ```

日期采用复合 `ISO8601` 格式的年、月、日表示。

> ```yaml
> date: 1976-07-31
> ```

转为 JavaScript 如下：

> ```javascript
> { date: new Date('1976-07-31') }
> ```

`YAML` 允许使用两个感叹号，强制转换数据类型。

> ```yaml
> e: !!str 123
> f: !!str true
> ```

转为 JavaScript 如下：

> ```javascript
> { e: '123', f: 'true' }
> ```

## 六、字符串

字符串是最常见，也是最复杂的一种数据类型。

字符串默认不使用引号表示。

> ```yaml
> str: 这是一行字符串
> ```

转为 JavaScript 如下：

> ```javascript
> { str: '这是一行字符串' }
> ```

如果字符串之中包含空格或特殊字符，需要放在引号之中。

> ```yaml
> str: '内容： 字符串'
> ```

转为 JavaScript 如下：

> ```javascript
> { str: '内容： 字符串' }
> ```

单引号和双引号都可以使用，单引号不会对特殊字符转义，双引号会对特殊字符转义。

> ```yaml
> s1: '内容\n字符串'
> s2: "内容\n字符串"
> ```

转为 JavaScript 如下：

> ```javascript
> { s1: '内容\\n字符串', s2: '内容\n字符串' }
> ```

单引号之中如果还有单引号，必须连续使用两个单引号转义。

> ```yaml
> str: 'labor''s day'
> ```

转为 JavaScript 如下：

> ```javascript
> { str: 'labor\'s day' }
> ```

字符串可以写成多行，从第二行开始，必须有一个单空格缩进。换行符会被转为空格。

> ```yaml
> str: 这是一段
>   多行
>   字符串
> ```

转为 JavaScript 如下：

> ```javascript
> { str: '这是一段 多行 字符串' }
> ```

多行字符串可以使用 `|` 保留换行符，也可以使用 `>` 折叠换行。

> ```yaml
> this: |
>   Foo
>   Bar
> that: >
>   Foo
>   Bar
> ```

转为 JavaScript 代码如下：

> ```javascript
> { this: 'Foo\nBar\n', that: 'Foo Bar\n' }
> ```

`+` 表示保留文字块末尾的换行，`-` 表示删除字符串末尾的换行。

> ```yaml
> s1: |
>   Foo
> s2: |+
>   Foo
> 
> 
> s3: |-
>   Foo
> ```

转为 JavaScript 代码如下：

> ```javascript
> { s1: 'Foo\n', s2: 'Foo\n\n\n', s3: 'Foo' }
> ```

字符串之中可以插入 `HTML` 标记。

> ```yaml
> message: |
> 
>   <p style="color: red">
>     段落
>   </p>
> ```

转为 JavaScript 如下：

> ```javascript
> { message: '\n<p style="color: red">\n  段落\n</p>\n' }
> ```

## 七、引用

锚点 `&` 和别名 `*`，可以用来引用。

> ```yaml
> defaults: &defaults
>   adapter:  postgres
>   host:     localhost
> development:
>   database: myapp_development
>   <<: *defaults
> test:
>   database: myapp_test
>   <<: *defaults
> ```

等同于下面的代码：

> ```yaml
> defaults:
>   adapter:  postgres
>   host:     localhost
> development:
>   database: myapp_development
>   adapter:  postgres
>   host:     localhost
> test:
>   database: myapp_test
>   adapter:  postgres
>   host:     localhost
> ```

`&` 用来建立锚点（`defaults`），`<<` 表示合并到当前数据，`*` 用来引用锚点。

下面是另一个例子：

> ```yaml
> - &showell Steve
> - Clark
> - Brian
> - Oren
> - *showell
> ```

转为 JavaScript 代码如下：

> ```javascript
> [ 'Steve', 'Clark', 'Brian', 'Oren', 'Steve' ]
> ```
