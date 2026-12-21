---
title: "Regular Expressions - Methods"
url: "https://goframe.org/en/docs/components/text-gregex-funcs"
markdown_url: "https://goframe.org/en/docs/components/text-gregex-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Text Processing / 正则表达式-gregex"
published: "2024-11-24"
updated: "2026-12-21"
description: "Complete reference for all public methods of the GoFrame text/gregex regular expression component, covering IsMatch/IsMatchString checks, Match/MatchAll subpattern extraction, Quote metacharacter escaping, Replace/ReplaceFunc/ReplaceFuncMatch callback replacements, Split regex splitting, and Validate pattern validation with signatures and runnable examples."
keywords: ["GoFrame", "GoFrame framework", "gregex", "regular expressions", "IsMatch", "IsMatchString", "Match", "MatchString", "MatchAll", "MatchAllString", "Quote", "Replace", "ReplaceString", "ReplaceFunc", "ReplaceStringFunc", "ReplaceFuncMatch", "ReplaceStringFuncMatch", "Split", "Validate"]
---

# Regular Expressions - Methods

:::tip
The following is a list of common methods. Documentation updates may lag behind new code features. For more methods and examples, please refer to the code documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/text/gregex](https://pkg.go.dev/github.com/gogf/gf/v2/text/gregex)
:::
> When the function name contains `All`, it will continue to search for non-overlapping follow-ups and return a `slice`.
>
> When the function name contains `String`, the parameters and return values are `string`, otherwise they are `[]byte`.

## `IsMatch/IsMatchString`

- Description: The `IsMatch()` method can test a string to determine whether it matches the pattern of a regular expression. If one match is found, the method returns `true`; otherwise, it returns `false`.
- Format:

```go
IsMatch(pattern string, src []byte) bool
IsMatchString(pattern string, src string) bool
```

- Tip: `gregex` automatically compiles and concurrent-safely caches `*regexp.Regexp` objects under the hood to maximize performance, so there is no need to recompile patterns manually.
- Example:

```go
func ExampleIsMatch() {
      patternStr := `\d+`
      g.Dump(gregex.IsMatch(patternStr, []byte("hello 2022! hello GoFrame!")))
      g.Dump(gregex.IsMatch(patternStr, nil))
      g.Dump(gregex.IsMatch(patternStr, []byte("hello GoFrame!")))

      // Output:
      // true
      // false
      // false
}
```

## `Match/MatchString`

- Description: Used to match substrings. `Match` only returns the first matching result. Unlike native regex methods, `gregex` wraps `FindSubmatch` to directly return a `slice` of the first sub-pattern result.
- Format:

```go
Match(pattern string, src []byte) ([][]byte, error)
MatchString(pattern string, src string) ([]string, error)
```

- Example: Matching parameters in `url`.

```go
func ExampleMatch() {
      patternStr := `(\w+)=(\w+)`
      matchStr := "https://goframe.org/pages/viewpage.action?pageId=1114219&searchId=8QC5D1D2E!"
      // This method looks for the first match index
      result, err := gregex.Match(patternStr, []byte(matchStr))
      g.Dump(result)
      g.Dump(err)

      // Output:
      // [
      //     "pageId=1114219",
      //     "pageId",
      //     "1114219",
      // ]
      // <nil>
}
```

## `MatchAll/MatchAllString`

- Description: Used for matching substrings, `MatchAll` returns all results. Unlike native regex methods, `gregex`'s `MatchAll` wraps `FindAllSubmatch`, returning a `slice` of all result sets, including sub-pattern results within the result sets.
- Format:

```go
MatchAllString(pattern string, src string) ([][]string, error)
MatchAll(pattern string, src []byte) ([][][]byte, error)
```

- Example: The following example matches the parameters in `url`.

```go
func ExampleMatchAll() {
      patternStr := `(\w+)=(\w+)`
      matchStr := "https://goframe.org/pages/viewpage.action?pageId=1114219&searchId=8QC5D1D2E!"
      result, err := gregex.MatchAll(patternStr, []byte(matchStr))
      g.Dump(result)
      g.Dump(err)

      // Output:
      //  [
      //     [
      //         "pageId=1114219",
      //         "pageId",
      //         "1114219",
      //     ],
      //     [
      //         "searchId=8QC5D1D2E",
      //         "searchId",
      //         "8QC5D1D2E",
      //     ],
      // ]
      // <nil>
}

func ExampleMatchAllString() {
      patternStr := `(\w+)=(\w+)`
      matchStr := "https://goframe.org/pages/viewpage.action?pageId=1114219&searchId=8QC5D1D2E!"
      result, err := gregex.MatchAllString(patternStr, matchStr)
      g.Dump(result)
      g.Dump(err)

      // Output:
      // [
      //     [
      //         "pageId=1114219",
      //         "pageId",
      //         "1114219",
      //     ],
      //     [
      //         "searchId=8QC5D1D2E",
      //         "searchId",
      //         "8QC5D1D2E",
      //     ],
      // ]
      // <nil>
}
```

## `Quote`

- Description: Escapes specific symbols in the given regular expression.
- Format:

```go
Quote(s string) string
```

- Example:

```go
func ExampleQuote() {
      result := gregex.Quote(`[1-9]\d+`)
      g.Dump(result)

      // Output:
      // "\[1-9\]\\d\+"
}
```

## `Replace/ReplaceString`

- Description: Used to replace all matching strings and return a copy of the source string.
- Format:

```go
Replace(pattern string, replace, src []byte) ([]byte, error)
ReplaceString(pattern, replace, src string) (string, error)
```

- Example:

```go
func ExampleReplace() {
      var (
          patternStr  = `\d+`
          str         = "hello GoFrame 2020!"
          repStr      = "2021"
          result, err = gregex.Replace(patternStr, []byte(repStr), []byte(str))
      )
      g.Dump(err)
      g.Dump(result)

      // Output:
      // <nil>
      // "hello GoFrame 2021!"
}
```

## `ReplaceFunc/ReplaceStringFunc`

- Description: Used to replace all matching strings and return a copy of the source string. Unlike the `Replace` method, this method allows secondary evaluation or processing within a closure instead of simple replacement.
- Format:

```go
ReplaceFunc(pattern string, src []byte, replaceFunc func(b []byte) []byte) ([]byte, error)
ReplaceStringFunc(pattern string, src string, replaceFunc func(s string) string) (string, error)
```

- Example:

```go
func ExampleReplaceFunc() {
      var (
          patternStr = `(\d+)~(\d+)`
          str        = "hello GoFrame 2018~2020!"
      )
      // In contrast to [ExampleReplace]
      result, err := gregex.ReplaceFunc(patternStr, []byte(str), func(match []byte) []byte {
          g.Dump(match)
          return bytes.Replace(match, []byte("2020"), []byte("2023"), -1)
      })
      g.Dump(result)
      g.Dump(err)

      // ReplaceStringFunc
      resultStr, err := gregex.ReplaceStringFunc(patternStr, str, func(match string) string {
          g.Dump(match)
          return strings.Replace(match, "2020", "2023", -1)
      })
      g.Dump(resultStr)
      g.Dump(err)

      // Output:
      // "2018~2020"
      // "hello GoFrame 2018~2023!"
      // <nil>
      // "2018~2020"
      // "hello GoFrame 2018~2023!"
      // <nil>
}
```

## `ReplaceFuncMatch/ReplaceStringFuncMatch`

> `ReplaceFuncMatch` returns a copy of `src`, where all matches of `regexp` are replaced by the function's return value applied to the matched byte slices. The returned replacement replaces directly.

- Description: Replaces all matches in `src` using a callback function and returns a copy of the source. The callback receives the full match slice `match` (`match[0]` is the full match, and `match[1:]` are all captured sub-pattern groups) for custom inspection or transformation. Starting from `v2.10.7`, sub-matches are extracted directly from the original `src` context via `FindAllSubmatchIndex`, so patterns containing anchors such as `^`, `$`, `\b`, or `\B` produce accurate sub-matches.
- Format:

```go
ReplaceFuncMatch(pattern string, src []byte, replaceFunc func(match [][]byte) []byte) ([]byte, error)
ReplaceStringFuncMatch(pattern string, src string, replaceFunc func(match []string) string) (string, error)
```

- Example:

```go
func ExampleReplaceStringFuncMatch() {
       var (
          patternStr = `([A-Z])\w+`
          str        = "hello Golang 2018~2021!"
      )
      // In contrast to [ExampleReplaceFunc]
      // the result contains the `pattern' of all subpatterns that use the matching function
      result, err := gregex.ReplaceFuncMatch(patternStr, []byte(str), func(match [][]byte) []byte {
          g.Dump(match)
          return []byte("GoFrame")
      })
      g.Dump(result)
      g.Dump(err)

      // ReplaceStringFuncMatch
      resultStr, err := gregex.ReplaceStringFuncMatch(patternStr, str, func(match []string) string {
          g.Dump(match)
          match[0] = "Gf"
          return match[0]
      })
      g.Dump(resultStr)
      g.Dump(err)

      // Output:
      // [
      //     "Golang",
      //     "G",
      // ]
      // "hello GoFrame 2018~2021!" // ReplaceFuncMatch result
      // <nil>
      // [
      //     "Golang",
      //     "G",
      // ]
      // "hello Gf 2018~2021!" // ReplaceStringFuncMatch result
      // <nil>
}
```

## `Split`

- Description: Splits the text content using the specified regular expression (internally calls `r.Split(src, -1)`). Without regex metacharacters, it is equivalent to `strings.Split`; returns `nil` if `pattern` fails to compile.
- Format:

```go
Split(pattern string, src string) []string
```

- Example:

```go
func ExampleSplit() {
      patternStr := `\d+`
      str := "hello2020GoFrame"
      result := gregex.Split(patternStr, str)
      g.Dump(result)

      // Output:
      // [
      //     "hello",
      //     "GoFrame",
      // ]
}
```

## `Validate`

- Description: Wraps the native `compile` method to check if the given regular expression is valid.
- Format:

```go
Validate(pattern string) error
```

- Example:

```go
func ExampleValidate() {
      // Valid match statement
      fmt.Println(gregex.Validate(`\d+`))
      // Mismatched statement
      fmt.Println(gregex.Validate(`[a-9]\d+`))

      // Output:
      // <nil>
      // regexp.Compile failed for pattern "[a-9]\d+": error parsing regexp: invalid character class range: `a-9`
}
```
