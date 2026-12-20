---
title: "随机数-grand"
url: "https://goframe.org/docs/components/util-grand"
markdown_url: "https://goframe.org/docs/components/util-grand.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 实用工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架实用工具中的高性能随机数模块util/grand，解析其基于加密随机源异步缓冲通道兼顾随机质量与高并发读取性能的底层设计。文章全面涵盖半开区间与闭区间随机整数生成方法、闭区间随机时间间隔生成及粒度保持机制、随机字节与支持多语言字符的随机字符串方法、随机排列以及概率命中计算方法，并提供可直接编译运行的完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "grand", "util/grand", "随机数", "随机整数", "随机字符串", "随机时间间隔", "grand.D", "grand.Intn", "grand.N", "grand.S", "grand.Str", "grand.Perm", "概率计算", "crypto/rand"]
---

# 随机数-grand

## 基本介绍

`grand` 模块（`github.com/gogf/gf/v2/util/grand`）实现了对随机数操作的封装与性能优化。底层通过后台协程从 `crypto/rand` 异步预生成随机字节并写入缓冲通道（`bufferChan`），在保证高质量随机性的同时实现了极高的并发读取性能。

**使用方式**：

```go
import "github.com/gogf/gf/v2/util/grand"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/util/grand](https://pkg.go.dev/github.com/gogf/gf/v2/util/grand)

**常用方法**：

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

## 字符列表

```text
字符类型  字符列表
数字字符  0123456789
英文字符  abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ
特殊字符  !"#$%&'()*+,-./:;<=>?@[\]^_`{|}~
```

## 随机整数

1. `Intn(max int) int`：返回大于等于 `0` 且**小于 `max`** 的随机整数，即半开区间 `[0, max)`。若 `max <= 0`，直接返回 `max`；内部基于 `32` 位无符号随机数取模，结果小于 `math.MaxUint32`。
2. `N(min, max int) int`：返回 `min` 到 `max` 之间的随机整数，支持负数，包含两端边界，即闭区间 `[min, max]`；若 `min >= max`，直接返回 `min`。

## 随机时间间隔

- `D(min, max time.Duration) time.Duration`：返回闭区间 `[min, max]` 内的随机 `time.Duration` 时间间隔。
  - 若 `min >= max`，直接返回 `min`。
  - 当 `min != 0` 时，会先提取 `min` 与 `max` 共同的 `10` 的幂次因子再采样，采样结束后再乘回，从而保持输入的时间粒度（例如 `grand.D(time.Second, 3*time.Second)` 只会在 `1s`、`2s`、`3s` 整秒值中均匀选取）。
  - 内部针对超过 `32` 位范围的大跨度时间间隔（如大于约 `4.29s` 且粒度精细至纳秒级）会自动采用 `64` 位均匀随机采样，确保完整覆盖区间。

## 随机字节与字符串

1. `B(n int) []byte`：返回指定长度 `n` 的随机二进制 `[]byte` 数据（`n <= 0` 返回 `nil`）。
2. `S(n int, symbols ...bool) string`：返回指定长度的数字与英文字母随机字符串，第二个可选参数 `symbols` 用于指定返回的随机字符串中**是否**包含特殊字符，默认为 `false`。
3. `Str(s string, n int) string`：从给定字符列表 `s` 中随机选取并组成长度为 `n` 的字符串，支持 `Unicode` 字符（例如中文、日文等）。例如，`grand.Str("中文123abc", 3)` 可能返回 `1a文`。
4. `Digits(n int) string`：返回指定长度的纯数字随机字符串。
5. `Letters(n int) string`：返回指定长度的纯英文字母随机字符串（含大小写）。
6. `Symbols(n int) string`：返回指定长度的纯特殊字符随机字符串。

## 随机排列与概率计算

1. `Perm(n int) []int`：返回整数区间 `[0, n)` 的一个伪随机排列切片。
2. `Meet(num, total int) bool`：指定分子 `num` 与总数 `total`（通常 `num <= total`），随机计算是否命中 `num / total` 的概率。例如，`grand.Meet(1, 100)` 随机判断是否命中百分之一的概率。
3. `MeetProb(prob float32) bool`：给定概率浮点数 `prob`（通常 `0 <= prob <= 1.0`），随机计算是否命中该概率。例如，`grand.MeetProb(0.005)` 随机判断是否命中千分之五的概率。

## 使用示例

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
