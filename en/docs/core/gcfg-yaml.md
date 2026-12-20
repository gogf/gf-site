---
title: "Configuration - YAML"
url: "https://goframe.org/en/docs/core/gcfg-yaml"
markdown_url: "https://goframe.org/en/docs/core/gcfg-yaml.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration"
published: "2024-11-24"
updated: "2026-12-18"
description: "A practical guide to YAML (.yaml / .yml) configuration syntax in the GoFrame framework, parsed via encoding/gyaml. Covers objects, arrays, composite structures, scalars, single vs. double quote escaping rules, multiline literal and folded blocks, and anchor/alias references with JavaScript conversion examples."
keywords: ["GoFrame", "GoFrame framework", "configuration management", "gcfg", "YAML format", "yml", "gyaml", "data serialization", "mapping", "array", "scalar", "object", "string", "multiline string", "anchors and aliases", "composite structure"]
---

# Configuration - YAML

## I. Introduction

The design goal of the `YAML` language (pronounced `/ˈjæməl/`) is human readability and writability. It is essentially a general-purpose data serialization format. `GoFrame`'s `gcfg` component natively supports `.yaml` and `.yml` configuration files, parsed under the hood via `encoding/gyaml`.

Its basic syntax rules are as follows:

> - Case sensitive
> - Uses indentation to represent hierarchical relationships
> - Tabs are not allowed for indentation; only spaces are permitted
> - The exact number of spaces for indentation does not matter as long as elements at the same level are left-aligned

`#` indicates a comment; everything from this character to the end of the line is ignored by the parser.

`YAML` supports three data structures:

> - Object: A collection of key-value pairs, also known as `mapping` / `hashes` / `dictionary`
> - Array: An ordered sequence of values, also known as `sequence` / `list`
> - Scalars: Single, indivisible values

These three data structures are described below.

## II. Object

A set of key-value pairs in an object is represented using a colon structure.

> ```yaml
> animal: pets
> ```

Converted to JavaScript as follows:

> ```javascript
> { animal: 'pets' }
> ```

`YAML` also allows writing all key-value pairs as an inline object.

> ```yaml
> hash: { name: Steve, foo: bar }
> ```

Converted to JavaScript as follows:

> ```javascript
> { hash: { name: 'Steve', foo: 'bar' } }
> ```

## III. Array

A set of lines starting with a hyphen constitutes an array.

> ```yaml
> - Cat
> - Dog
> - Goldfish
> ```

Converted to JavaScript as follows:

> ```javascript
> [ 'Cat', 'Dog', 'Goldfish' ]
> ```

If a sub-member of the data structure is an array, you can indent it with a space under that item.

> ```yaml
> -
>  - Cat
>  - Dog
>  - Goldfish
> ```

Converted to JavaScript as follows:

> ```javascript
> [ [ 'Cat', 'Dog', 'Goldfish' ] ]
> ```

Arrays can also be represented using inline notation.

> ```yaml
> animal: [Cat, Dog]
> ```

Converted to JavaScript as follows:

> ```javascript
> { animal: [ 'Cat', 'Dog' ] }
> ```

## IV. Composite Structures

Objects and arrays can be combined to form composite structures.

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

Converted to JavaScript as follows:

> ```javascript
> { languages: [ 'Ruby', 'Perl', 'Python' ],
>   websites:
>    { YAML: 'yaml.org',
>      Ruby: 'ruby-lang.org',
>      Python: 'python.org',
>      Perl: 'use.perl.org' } }
> ```

## V. Scalars

Scalars are the most basic, indivisible values. The following data types are scalars:

> - String
> - Boolean
> - Integer
> - Float
> - Null
> - Time
> - Date

Numeric values are represented directly as literals.

> ```yaml
> number: 12.30
> ```

Converted to JavaScript as follows:

> ```javascript
> { number: 12.30 }
> ```

Boolean values are represented by `true` and `false`.

> ```yaml
> isSet: true
> ```

Converted to JavaScript as follows:

> ```javascript
> { isSet: true }
> ```

`null` is represented by `~`.

> ```yaml
> parent: ~
> ```

Converted to JavaScript as follows:

> ```javascript
> { parent: null }
> ```

Time uses `ISO8601` format.

> ```yaml
> iso8601: 2001-12-14t21:59:43.10-05:00
> ```

Converted to JavaScript as follows:

> ```javascript
> { iso8601: new Date('2001-12-14t21:59:43.10-05:00') }
> ```

Date uses the composite `ISO8601` year-month-day format.

> ```yaml
> date: 1976-07-31
> ```

Converted to JavaScript as follows:

> ```javascript
> { date: new Date('1976-07-31') }
> ```

`YAML` allows using two exclamation marks to explicitly cast data types.

> ```yaml
> e: !!str 123
> f: !!str true
> ```

Converted to JavaScript as follows:

> ```javascript
> { e: '123', f: 'true' }
> ```

## VI. Strings

Strings are the most common and also the most complex data type.

Strings are not quoted by default.

> ```yaml
> str: This is a line of string
> ```

Converted to JavaScript as follows:

> ```javascript
> { str: 'This is a line of string' }
> ```

If a string contains spaces or special characters, it should be enclosed in quotes.

> ```yaml
> str: 'Content: string'
> ```

Converted to JavaScript as follows:

> ```javascript
> { str: 'Content: string' }
> ```

Both single and double quotes can be used. Single quotes do not escape special characters, while double quotes do escape special characters.

> ```yaml
> s1: 'Content\nString'
> s2: "Content\nString"
> ```

Converted to JavaScript as follows:

> ```javascript
> { s1: 'Content\\nString', s2: 'Content\nString' }
> ```

If a single-quoted string contains a single quote, two consecutive single quotes must be used to escape it.

> ```yaml
> str: 'labor''s day'
> ```

Converted to JavaScript as follows:

> ```javascript
> { str: 'labor\'s day' }
> ```

Strings can be written across multiple lines; starting from the second line, at least one space of indentation is required. Line breaks are converted into spaces.

> ```yaml
> str: This is a
>   multiline
>   string
> ```

Converted to JavaScript as follows:

> ```javascript
> { str: 'This is a multiline string' }
> ```

Multiline strings can use `|` to preserve line breaks or `>` to fold line breaks.

> ```yaml
> this: |
>   Foo
>   Bar
> that: >
>   Foo
>   Bar
> ```

Converted to JavaScript as follows:

> ```javascript
> { this: 'Foo\nBar\n', that: 'Foo Bar\n' }
> ```

`+` preserves trailing line breaks at the end of a text block, while `-` removes trailing line breaks.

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

Converted to JavaScript as follows:

> ```javascript
> { s1: 'Foo\n', s2: 'Foo\n\n\n', s3: 'Foo' }
> ```

`HTML` tags can also be embedded inside strings.

> ```yaml
> message: |
> 
>   <p style="color: red">
>     Paragraph
>   </p>
> ```

Converted to JavaScript as follows:

> ```javascript
> { message: '\n<p style="color: red">\n  Paragraph\n</p>\n' }
> ```

## VII. References

Anchors `&` and aliases `*` can be used for references.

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

Equivalent to the following code:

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

`&` creates an anchor (`defaults`), `<<` merges into the current mapping, and `*` references the anchor.

Here is another example:

> ```yaml
> - &showell Steve
> - Clark
> - Brian
> - Oren
> - *showell
> ```

Converted to JavaScript as follows:

> ```javascript
> [ 'Steve', 'Clark', 'Brian', 'Oren', 'Steve' ]
> ```
