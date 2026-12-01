---
title: "Timer - Performance"
url: "https://goframe.org/docs/components/os-gtimer-benchmark"
markdown_url: "https://goframe.org/docs/components/os-gtimer-benchmark.md"
locale: "en"
version: "2.9.x"
section: "Documentation"
category: "Documentation"
published: "2026-01-27"
updated: "2026-01-27"
description: "Detailed information on timer performance testing using the GoFrame framework in a Linux environment. By comparing Benchmark_Add and Benchmark_StartStop, we can more clearly understand the efficiency and resource allocation of the timer under different operations. The test results demonstrate the efficient performance metrics of the Go language when executing timer operations, providing better references for developers using GoFrame."
keywords: ["GoFrame", "GoFrame Framework", "Timer", "Performance Test", "Benchmark", "Go", "gtimer", "linux", "amd64", "github"]
---

# Timer - Performance

## Performance Test

```
goos: linux
goarch: amd64
pkg: github.com/gogf/gf/v2/os/gtimer
Benchmark_Add-12                         4048776               291.9 ns/op           249 B/op          6 allocs/op
Benchmark_StartStop-12                  100000000              10.96 ns/op             0 B/op          0 allocs/op
PASS
ok      command-line-arguments    6.602s
```
