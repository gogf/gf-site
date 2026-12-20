---
title: "Random"
url: "https://goframe.org/en/docs/components/util-grand"
markdown_url: "https://goframe.org/en/docs/components/util-grand.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Utilities"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to GoFrame's high-performance random utility package util/grand, powered by an asynchronous crypto/rand buffered channel for both cryptographic randomness and high concurrency. Covers Intn and N integer intervals, D(min, max time.Duration) random duration generation, B/S/Str/Digits/Letters/Symbols byte and string generators, Perm permutations, Meet/MeetProb probability checks, and compilable examples."
keywords: ["GoFrame", "GoFrame Framework", "grand", "util/grand", "random number", "random integer", "random string", "random duration", "grand.D", "grand.Intn", "grand.N", "grand.S", "grand.Str", "grand.Perm", "probability calculation", "crypto/rand"]
---

# Random

## Basic Introduction

The `grand` package (`github.com/gogf/gf/v2/util/grand`) wraps and optimizes random generation operations. Under the hood, a background goroutine reads random bytes from `crypto/rand` into a buffered channel (`bufferChan`), delivering both high-quality randomness and very high concurrent read performance.

**Usage:**

```go
import "github.com/gogf/gf/v2/util/grand"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/util/grand](https://pkg.go.dev/github.com/gogf/gf/v2/util/grand)

**Common Methods:**

```go
func Intn(max int) int
func N(min, max int) int
func D(min, max time.Duration) time.Duration
func B(n int) []byte
func S(n int, symbols ...bool) string
func Str(s string, n int) string
func Digits(n int) string
func Letters(n int) string
func Symbols(n int) string
func Perm(n int) []int
func Meet(num, total int) bool
func MeetProb(prob float32) bool
```

## Characters

```text
Type    Characters
Numeric 0123456789
English abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ
Special !"#$%&'()*+,-./:;<=>?@[\]^_`{|}~
```

## Random Integers

1. `Intn(max int) int`: Returns a random integer greater than or equal to `0` and **less than `max`**, i.e., the half-open interval `[0, max)`. If `max <= 0`, it returns `max` directly. Internally it uses 32-bit unsigned random numbers, so the result is less than `math.MaxUint32`.
2. `N(min, max int) int`: Returns a random integer between `min` and `max`, supporting negative numbers and including both endpoints, i.e., the closed interval `[min, max]`. If `min >= max`, it returns `min` directly.

## Random Duration

- `D(min, max time.Duration) time.Duration`: Returns a random `time.Duration` in the closed interval `[min, max]`.
  - If `min >= max`, it returns `min` directly.
  - When `min != 0`, shared trailing factors of `10` between `min` and `max` are factored out before sampling and restored afterwards, preserving the input granularity (for example, `grand.D(time.Second, 3*time.Second)` stays on whole seconds: `1s`, `2s`, or `3s`).
  - For spans exceeding 32 bits (beyond ~4.29s at nanosecond resolution), `D` automatically uses 64-bit uniform random sampling so the entire range is reachable.

## Random Bytes & Strings

1. `B(n int) []byte`: Returns random binary `[]byte` data of length `n` (returns `nil` when `n <= 0`).
2. `S(n int, symbols ...bool) string`: Returns a random string of length `n` containing digits and letters. The optional `symbols` parameter specifies whether special characters may be included (defaults to `false`).
3. `Str(s string, n int) string`: Randomly picks `n` characters from the given string `s`, supporting `Unicode` characters such as Chinese or Japanese. For example, `grand.Str("中文123abc", 3)` may return `1a文`.
4. `Digits(n int) string`: Returns a random numeric string of length `n`.
5. `Letters(n int) string`: Returns a random English letter string (uppercase and lowercase) of length `n`.
6. `Symbols(n int) string`: Returns a random special-character string of length `n`.

## Permutations & Probability Calculations

1. `Perm(n int) []int`: Returns a pseudo-random permutation of the integers in `[0, n)`.
2. `Meet(num, total int) bool`: Given `num` and `total` (typically `num <= total`), randomly determines whether the probability `num / total` is met. For example, `grand.Meet(1, 100)` evaluates a 1% probability.
3. `MeetProb(prob float32) bool`: Given a floating-point probability `prob` (typically `0 <= prob <= 1.0`), randomly determines whether that probability is met. For example, `grand.MeetProb(0.005)` evaluates a 0.5% probability.

## Usage Example

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/util/grand"
)

func main() {
	fmt.Println("Intn(10):", grand.Intn(10))
	fmt.Println("N(-5, 5):", grand.N(-5, 5))
	fmt.Println("D(1s, 3s):", grand.D(time.Second, 3*time.Second))
	fmt.Println("S(8):", grand.S(8))
	fmt.Println("S(8, true):", grand.S(8, true))
	fmt.Println("Str:", grand.Str("中文123abc", 4))
	fmt.Println("Digits(6):", grand.Digits(6))
	fmt.Println("Letters(6):", grand.Letters(6))
	fmt.Println("Perm(5):", grand.Perm(5))
	fmt.Println("Meet(1, 2):", grand.Meet(1, 2))
	fmt.Println("MeetProb(0.5):", grand.MeetProb(0.5))
}
```
