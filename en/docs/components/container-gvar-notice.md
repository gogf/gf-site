---
title: "Generic - Precautions"
url: "https://goframe.org/en/docs/components/container-gvar-notice"
markdown_url: "https://goframe.org/en/docs/components/container-gvar-notice.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 泛型类型-gvar"
published: "2024-11-24"
updated: "2026-12-18"
description: "Precautions for using GoFrame's gvar.Var runtime dynamic universal variable. While gvar.Var simplifies dynamic data handling, overusing it in business models obscures concrete static types and weakens compile-time checking; use it in foundational components or truly dynamic fields, and prefer concrete types and compile-time generic containers elsewhere."
keywords: ["GoFrame", "GoFrame framework", "gvar", "gvar.Var", "g.Var", "runtime dynamic type", "universal variable", "generic types", "business models", "long-term maintenance", "foundational components", "middleware projects", "compiled languages", "type safety", "type checking"]
---

# Generic - Precautions

## Precautions

Although the `gvar.Var` (aliased as `g.Var`) runtime dynamic type (universal variable) provided by the framework significantly simplifies dynamic data handling, it should be used with caution — and never abused — in business models. Because `gvar.Var` wraps `any` at runtime, it obscures the actual static data type of fields, which does more harm than good for long-term maintenance, especially in complex business projects. Data type definitions in business models should be as explicit, meaningful, and immutable as possible so a compiled language like Go can perform compile-time type checking and optimization and keep the codebase maintainable over time.

:::note Do Not Confuse `gvar.Var` with Go Compile-Time Generics
The caveats on this page apply specifically to `gvar.Var` (`*g.Var`) as a **runtime dynamic type (universal variable)**. Native Go 1.18+ **compile-time generics** and `GoFrame v2.10+` compile-time generic containers (such as `TArray[T]`, `KVMap[K, V]`, `TQueue[T]`, etc.) preserve full compile-time type checking and do not erase static types — they are recommended whenever types are known at compile time.
:::

For example, here is an anti-pattern from a real-world business model shared by a community member:

```go
type MiDispatchData struct {
	Status      *g.Var `json:"status"`
	BrandId     *g.Var `json:"brand_id"`
	AreaId      *g.Var `json:"area_id"`
	Year        *g.Var `json:"year"`
	Month       *g.Var `json:"month"`
	Day         *g.Var `json:"day"`
	Hour        *g.Var `json:"hour"`
	RequestTime *g.Var `json:"request_time"`
	Source      *g.Var `json:"source"`
	BikeId      *g.Var `json:"bike_id"`
	BikeType    *g.Var `json:"bike_type"`
	Lon         *g.Var `json:"lon"`
	Lat         *g.Var `json:"lat"`
	SiteId      *g.Var `json:"site_id"`
	BikeMac     *g.Var `json:"bike_mac"`
}
```

While this approach allows the program to run and cover business logic, it forfeits the compile-time type-checking advantages of Go (effectively turning fields into dynamically typed variables), making it very hard during later maintenance to tell each field's true data type and constraints from the struct definition alone.

## Recommendations

- `gvar.Var` runtime dynamic types are best suited for foundational components, middleware libraries, and dynamic boundary layers (such as configuration reads or dynamic cache/database result parsing).
- In standard business models (request/response DTOs, domain entities, database models), declare explicit concrete Go types (e.g., `int64`, `string`, `float64`, `*gtime.Time`), and prefer compile-time generic containers such as `TArray[T]` and `KVMap[K, V]` for typed collections.
- Only use `*gvar.Var` (`*g.Var`) in place of `any` when a specific business field genuinely carries multiple meanings or an unfixed dynamic type.
