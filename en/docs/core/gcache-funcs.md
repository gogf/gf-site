---
title: "Caching - Methods"
url: "https://goframe.org/en/docs/core/gcache-funcs"
markdown_url: "https://goframe.org/en/docs/core/gcache-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Caching"
published: "2024-11-24"
updated: "2024-11-24"
description: "Methods for using cache management in the GoFrame framework, including basic set and get operations, adapter setup methods, and cache update strategies. Users can learn how to efficiently manage and operate cache data in the GoFrame framework through example code."
keywords: ["GoFrame", "cache management", "data storage", "methods introduction", "efficient caching", "Go language", "interface implementation", "cache adapter", "data processing", "cache updating"]
---

# Caching - Methods

:::tip
The following is a list of commonly used methods. The documentation may lag behind new features in the code. For more methods and examples, please refer to the code documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache)
:::
## `Set`

- Description: Use `key-value` pairs to set cache, and key-values can be of any type.
- Signature:

```go
Set(ctx context.Context, key interface{}, value interface{}, duration time.Duration) error
```

- Example: Set the `slice` to cache with the key name `k1`.

```go
func ExampleCache_Set() {
      c := gcache.New()
      c.Set(ctx, "k1", g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9}, 0)
      fmt.Println(c.Get(ctx, "k1"))

      // Output:
      // [1,2,3,4,5,6,7,8,9] <nil>
}
```

## `SetAdapter`

- Description: `SetAdapter` changes the underlying adapter of this cache object. Note that this setup function is not concurrency safe.
- Signature:

```go
SetAdapter(adapter Adapter)
```

- Example: You can implement any cache adapter according to your needs by implementing the interface method.

```go
func ExampleCache_SetAdapter() {
      c := gcache.New()
      adapter := gcache.New()
      c.SetAdapter(adapter)
      c.Set(ctx, "k1", g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9}, 0)
      fmt.Println(c.Get(ctx, "k1"))

      // Output:
      // [1,2,3,4,5,6,7,8,9] <nil>
}
```

## `SetIfNotExist`

- Description: Sets the corresponding key value `value` and returns `true` when the specified `key` does not exist. Otherwise, it does nothing and returns `false`.
- Signature:

```go
SetIfNotExist(ctx context.Context, key interface{}, value interface{}, duration time.Duration) (ok bool, err error)
```

- Example: Directly `judging and writing` through `SetIfNotExist`, and set the expiration time.

```go
func ExampleCache_SetIfNotExist() {
      c := gcache.New()
      // Write when the key name does not exist, and set the expiration time to 1000 milliseconds
      k1, err := c.SetIfNotExist(ctx, "k1", "v1", 1000*time.Millisecond)
      fmt.Println(k1, err)

      // Returns false when the key name already exists
      k2, err := c.SetIfNotExist(ctx, "k1", "v2", 1000*time.Millisecond)
      fmt.Println(k2, err)

      // Print the current list of key values
      keys1, _ := c.Keys(ctx)
      fmt.Println(keys1)

      // It does not expire if `duration` == 0. It deletes the `key` if `duration` < 0 or given `value` is nil.
      c.SetIfNotExist(ctx, "k1", 0, -10000)

      // Wait 1 second for K1: V1 to expire automatically
      time.Sleep(1200 * time.Millisecond)

      // Print the current key-value pair again and find that K1: V1 has expired
      keys2, _ := c.Keys(ctx)
      fmt.Println(keys2)

      // Output:
      // true <nil>
      // false <nil>
      // [k1]
      // [<nil>]
}
```

## `SetMap`

- Description: Set key-value pairs in batches, the input parameter type is `map[interface{}]interface{}`.
- Signature:

```go
SetMap(ctx context.Context, data map[interface{}]interface{}, duration time.Duration) error
```

- Example:

```go
func ExampleCache_SetMap() {
       c := gcache.New()
      // map[interface{}]interface{}
      data := g.MapAnyAny{
          "k1": "v1",
          "k2": "v2",
          "k3": "v3",
      }
      c.SetMap(ctx, data, 1000*time.Millisecond)

      // Gets the specified key value
      v1, _ := c.Get(ctx, "k1")
      v2, _ := c.Get(ctx, "k2")
      v3, _ := c.Get(ctx, "k3")

      fmt.Println(v1, v2, v3)

      // Output:
      // v1 v2 v3
}
```

## `Size`

- Description: `Size` returns the `number of items` in the cache.
- Signature:

```go
Size(ctx context.Context) (size int, err error)
```

- Example:

```go
func ExampleCache_Size() {
      c := gcache.New()

      // Add 10 elements without expiration
      for i := 0; i < 10; i++ {
          c.Set(ctx, i, i, 0)
      }

      // Size returns the number of items in the cache.
      n, _ := c.Size(ctx)
      fmt.Println(n)

      // Output:
      // 10
}
```

## `Update`

- Description: `Update` updates the value corresponding to the `key` without changing its `expiration time`, and returns the old value. If `key` does not exist in the cache, the returned `exist` value is `false`.
- Signature:

```go
Update(ctx context.Context, key interface{}, value interface{}) (oldValue *gvar.Var, exist bool, err error)
```

- Example: Add multiple caches through `SetMap` and modify `value` through `Update` with the specified `key`.

```go
func ExampleCache_Update() {
      c := gcache.New()
      c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2", "k3": "v3"}, 0)

      k1, _ := c.Get(ctx, "k1")
      fmt.Println(k1)
      k2, _ := c.Get(ctx, "k2")
      fmt.Println(k2)
      k3, _ := c.Get(ctx, "k3")
      fmt.Println(k3)

      re, exist, _ := c.Update(ctx, "k1", "v11")
      fmt.Println(re, exist)

      re1, exist1, _ := c.Update(ctx, "k4", "v44")
      fmt.Println(re1, exist1)

      kup1, _ := c.Get(ctx, "k1")
      fmt.Println(kup1)
      kup2, _ := c.Get(ctx, "k2")
      fmt.Println(kup2)
      kup3, _ := c.Get(ctx, "k3")
      fmt.Println(kup3)

      // Output:
      // v1
      // v2
      // v3
      // v1 true
      //  false
      // v11
      // v2
      // v3
}
```

## `UpdateExpire`

- Description: `UpdateExpire` updates the expiration time of the `key` and returns the old expiration time value. If `key` does not exist in the cache, it returns `-1`.
- Signature:

```go
UpdateExpire(ctx context.Context, key interface{}, duration time.Duration) (oldDuration time.Duration, err error)
```

- Example: Update the expiration time of `key` through `UpdateExpire` and print to check.

```go
func ExampleCache_UpdateExpire() {
      c := gcache.New()
      c.Set(ctx, "k1", "v1", 1000*time.Millisecond)
      expire, _ := c.GetExpire(ctx, "k1")
      fmt.Println(expire)

      c.UpdateExpire(ctx, "k1", 500*time.Millisecond)

      expire1, _ := c.GetExpire(ctx, "k1")
      fmt.Println(expire1)

      // Output:
      // 1s
      // 500ms
}
```

## `Values`

- Description: Get all values in the cache via `Values`, returned in slice form.
- Signature:

```go
Values(ctx context.Context) (values []interface{}, err error)
```

- Example:

```go
func ExampleCache_Values() {
      c := gcache.New()

      c.Set(ctx, "k1", g.Map{"k1": "v1", "k2": "v2"}, 0)

      // Values returns all values in the cache as slice.
      data, _ := c.Values(ctx)
      fmt.Println(data)

      // May Output:
      // [map[k1:v1 k2:v2]]
}
```

## `Close`

- Description: Close the cache and let `GC` reclaim resources, by default `no need to close`.
- Signature:

```go
Close(ctx context.Context) error
```

- Example: Close the cache by `Close`.

```go
func ExampleCache_Close() {
       c := gcache.New()

      c.Set(ctx, "k1", "v", 0)
      data, _ := c.Get(ctx, "k1")
      fmt.Println(data)

      // Close closes the cache if necessary.
      c.Close(ctx)

      data1, _ := c.Get(ctx, "k1")

      fmt.Println(data1)

       // Output:
      // v
      // v
}
```

## `Contains`

- Description: `Contains` returns `true` if the specified `key` exists in the cache, otherwise it returns `false`.
- Signature:

```go
Contains(ctx context.Context, key interface{}) (bool, error)
```

- Example:

```go
func ExampleCache_Contains() {
       c := gcache.New()

      // Set Cache
      c.Set(ctx, "k", "v", 0)

      data, _ := c.Contains(ctx, "k")
      fmt.Println(data)

      // return false
      data1, _ := c.Contains(ctx, "k1")
      fmt.Println(data1)

       // Output:
      // true
      // false
}
```

## `Data`

- Description: Data is returned as a `map` type with a copy of all `key-value pairs` ('key':'value') in the cache.
- Signature:

```go
Data(ctx context.Context) (data map[interface{}]interface{}, err error)
```

- Example: Get all cached data and return it as `map[interface{}]interface{}`

```go
func ExampleCache_Data() {
        c := gcache.New()

      c.Set(ctx, "k5", "v5", 0)

      data, _ := c.Data(ctx)
      fmt.Println(data)

       // Output:
      // map[k1:v1]
}
```

## `Get`

- Description: `Get` retrieves and returns the associated value for a given `key`. If it doesn't exist, the value is zero or has expired; it returns `nil`.
- Signature:

```go
Get(ctx context.Context, key interface{}) (*gvar.Var, error)
```

- Example:

```go
func ExampleCache_Get() {
         c := gcache.New()

      // Set Cache Object
      c.Set(ctx, "k1", "v1", 0)

      data, _ := c.Get(ctx, "k1")
      fmt.Println(data)
       // Output:
      // v1
}
```

## `GetExpire`

- Description: `GetExpire` retrieves and returns the expiration time of `key` in the cache. Note that if `key` never expires, it returns `0`. If `key` does not exist in the cache, it returns `-1`.
- Signature:

```go
GetExpire(ctx context.Context, key interface{}) (time.Duration, error)
```

- Example:

```go
func ExampleCache_GetExpire() {
      c := gcache.New()

      // Set cache without expiration
      c.Set(ctx, "k", "v", 10000*time.Millisecond)

      expire, _ := c.GetExpire(ctx, "k")
      fmt.Println(expire)

       // Output:
      // 10s
}
```

## `GetOrSet`

- Description: Retrieve and return the value of `key`, or set the `key-value` pair directly if `key` does not exist in the cache.
- Signature:

```go
GetOrSet(ctx context.Context, key interface{}, value interface{}, duration time.Duration) (result *gvar.Var, err error)
```

- Example: Use `GetOrSet` to determine if `key` does not exist, then set it directly, and set the `duration` time.

```go
func ExampleCache_GetOrSet() {
      c := gcache.New()

      data, _ := c.GetOrSet(ctx, "k", "v", 10000*time.Millisecond)
      fmt.Println(data)

      data1, _ := c.Get(ctx, "k")
      fmt.Println(data1)

      // Output:
      // v
      // v
}
```

## `GetOrSetFunc`

- Description: Retrieve and return the value of `key`; if the value corresponding to `key` does not exist, set `key` with the result of the function `func`. If `key` exists in the cache, return its result.
- Signature:

```go
GetOrSetFunc(ctx context.Context, key interface{}, f func(ctx context.Context) (interface{}, error), duration time.Duration) (result *gvar.Var, err error)
```

- Example: The setting of `k1` returns the execution result of `func`, `k2` returns `nil` and does not perform any operation.

```go
func ExampleCache_GetOrSetFunc() {
      c := gcache.New()

      c.GetOrSetFunc(ctx, "k1", func(ctx context.Context) (value interface{}, err error) {
          return "v1", nil
      }, 10000*time.Millisecond)
      v, _ := c.Get(ctx, "k1")
      fmt.Println(v)

      c.GetOrSetFunc(ctx, "k2", func(ctx context.Context) (value interface{}, err error) {
          return nil, nil
      }, 10000*time.Millisecond)
      v1, _ := c.Get(ctx, "k2")
      fmt.Println(v1)

      // Output:
      // v1
}
```

## `GetOrSetFuncLock`

- Description: It is consistent with `GetOrSetFunc`, but cannot repeat or `overwrite registration` of the cache.
- Signature:

```go
GetOrSetFuncLock(ctx context.Context, key interface{}, f func(ctx context.Context) (interface{}, error), duration time.Duration) (result *gvar.Var, err error)
```

- Example: The first time setting returns the execution result of `func`, the operation for the second time setting is invalid.

```go
func ExampleCache_GetOrSetFuncLock() {
      c := gcache.New()

      c.GetOrSetFuncLock(ctx, "k1", func(ctx context.Context) (value interface{}, err error) {
          return "v1", nil
      }, 0)
      v, _ := c.Get(ctx, "k1")
      fmt.Println(v)

      c.GetOrSetFuncLock(ctx, "k1", func(ctx context.Context) (value interface{}, err error) {
          return "update v1", nil
      }, 0)
      v, _ = c.Get(ctx, "k1")
      fmt.Println(v)

      c.Remove(ctx, g.Slice{"k1"}...)

      // Output:
      // v1
      // v1
}
```

## `Keys`

- Description: All `keys` in the cache are returned in the form of `slice`.
- Signature:

```go
Keys(ctx context.Context) (keys []interface{}, err error)
```

- Example:

```go
func ExampleCache_Keys() {
      c := gcache.New()

      c.SetMap(ctx, g.MapAnyAny{"k1": "v1"}, 0)

      // Print the current list of key values
      keys1, _ := c.Keys(ctx)
      fmt.Println(keys1)

      // Output:
      // [k1]
}
```

## `KeyStrings`

- Description: `KeyStrings` returns all the keys in the cache as a string `slice`.
- Signature:

```go
func (c *Cache) KeyStrings(ctx context.Context) ([]string, error) {
      keys, err := c.Keys(ctx)
      if err != nil {
          return nil, err
      }
      return gconv.Strings(keys), nil
}
```

- Example:

```go
func ExampleCache_KeyStrings() {
      c := gcache.New()

      c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2"}, 0)

      // KeyStrings returns all keys in the cache as string slice.
      keys,_ := c.KeyStrings(ctx)
      fmt.Println(keys)

      // May Output:
      // [k1 k2]
}
```

## `Remove`

- Description: Remove `one or more keys` from the cache, and return the value of the last deleted key.
- Signature:

```go
Remove(ctx context.Context, keys ...interface{}) (lastValue *gvar.Var, err error)
```

- Example:

```go
func ExampleCache_Remove() {
      c := gcache.New()

      c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2"}, 0)

      c.Remove(ctx, "k1")

      data, _ := c.Data(ctx)
      fmt.Println(data)

      // Output:
      // map[k2:v2]
}
```

## `Removes`

- Description: Remove multiple keys from the cache.
- Signature:

```go
func (c *Cache) Removes(ctx context.Context, keys []interface{}) error {
      _, err := c.Remove(ctx, keys...)
      return err
}
```

- Example:

```go
func ExampleCache_Removes() {
      c := gcache.New()

      c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2", "k3": "v3", "k4": "v4"}, 0)

      c.Removes(ctx, g.Slice{"k1", "k2", "k3"})

      data, _ := c.Data(ctx)
      fmt.Println(data)

      // Output:
      // map[k4:v4]
}
```

## `Clear`

- Description: Clear `all cache`.
- Signature:

```go
func (c *Cache) Clear(ctx context.Context) error
```

- Example:

```go
func ExampleCache_Clear() {
      c := gcache.New()

      c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2", "k3": "v3", "k4": "v4"}, 0)

      c.Clear(ctx)

      data, _ := c.Data(ctx)
      fmt.Println(data)

      // Output:
      // map[]
}
```

## `MustGet`

- Description: `MustGet` retrieves and returns the associated value for a given `key`. If it doesn't exist, the value is zero or has expired, it returns `nil`. If `err` is not nil, it will `panic(err)`.
- Signature:

```go
func (c *Cache) MustGet(ctx context.Context, key interface{}) *gvar.Var {
      v, err := c.Get(ctx, key)
      if err != nil {
          panic(err)
      }
      return v
}
```

- Example:

```go
func ExampleCache_MustGet() {
       c := gcache.New()

       c.Set(ctx, "k1", "v1", 0)
       k2 := c.MustGet(ctx, "k2")

       k1 := c.MustGet(ctx, "k1")
      fmt.Println(k1)

      fmt.Println(k2)

       // Output:
      // v1
      //
}
```

## `MustGetOrSet`

- Description: Retrieve and return the value of `key`, or set the `key-value` pair directly if `key` does not exist in the cache. If `err` is not nil, it will `panic(err)`.
- Signature:

```go
func (c *Cache) MustGetOrSet(ctx context.Context, key interface{}, value interface{}, duration time.Duration) *gvar.Var {
      v, err := c.GetOrSet(ctx, key, value, duration)
      if err != nil {
          panic(err)
      }
      return v
}
```

- Example:

```go
func ExampleCache_MustGetOrSet() {

      // Create a cache object,
      // Of course, you can also easily use the gcache package method directly
      c := gcache.New()

      // MustGetOrSet acts like GetOrSet, but it panics if any error occurs.
      k1 := c.MustGetOrSet(ctx, "k1", "v1", 0)
      fmt.Println(k1)

      k2 := c.MustGetOrSet(ctx, "k1", "v2", 0)
      fmt.Println(k2)

      // Output:
      // v1
      // v1

}
```

## `MustGetOrSetFunc`

- Description: Retrieve and return the value of `key`; if the value corresponding to `key` does not exist, set `key` with the result of the function `func`. If `key` exists in the cache, return its result. If `err` is not nil, it will `panic(err)`.
- Signature:

```go
func (c *Cache) MustGetOrSetFunc(ctx context.Context, key interface{}, f func(ctx context.Context) (interface{}, error), duration time.Duration) *gvar.Var {
      v, err := c.GetOrSetFunc(ctx, key, f, duration)
      if err != nil {
          panic(err)
      }
      return v
}
```

- Example:

```go
func ExampleCache_MustGetOrSetFunc() {
      c := gcache.New()

      c.MustGetOrSetFunc(ctx, 1, func(ctx context.Context) (interface{}, error) {
          return 111, nil
      }, 10000*time.Millisecond)
      v := c.MustGet(ctx, 1)
      fmt.Println(v)

      c.MustGetOrSetFunc(ctx, 2, func(ctx context.Context) (interface{}, error) {
          return nil, nil
      }, 10000*time.Millisecond)
      v1 := c.MustGet(ctx, 2)
      fmt.Println(v1)

      // Output:
      // 111
      //
}
```

## `MustGetOrSetFuncLock`

- Description: It is consistent with `MustGetOrSetFunc`, but cannot repeat or `overwrite registration` of the cache. If `err` is not nil, it will `panic(err)`.
- Signature:

```go
func (c *Cache) MustGetOrSetFuncLock(ctx context.Context, key interface{}, f func(ctx context.Context) (interface{}, error), duration time.Duration) *gvar.Var {
      v, err := c.GetOrSetFuncLock(ctx, key, f, duration)
      if err != nil {
          panic(err)
      }
      return v
}
```

- Example:

```go
func ExampleCache_MustGetOrSetFuncLock() {
      c := gcache.New()

      c.MustGetOrSetFuncLock(ctx, "k1", func(ctx context.Context) (interface{}, error) {
          return "v1", nil
      }, 0)
      v := c.MustGet(ctx, "k1")
      fmt.Println(v)

      // Modification failed
      c.MustGetOrSetFuncLock(ctx, "k1", func(ctx context.Context) (interface{}, error) {
          return "update v1", nil
      }, 0)
      v = c.MustGet(ctx, "k1")
      fmt.Println(v)

      // Output:
      // v1
      // v1
}
```

## `MustContains`

- Description: `Contains` returns `true` if the specified `key` exists in the cache, otherwise it returns `false`. If `err` is not nil, it will `panic(err)`.
- Signature:

```go
func (c *Cache) MustContains(ctx context.Context, key interface{}) bool {
      v, err := c.Contains(ctx, key)
      if err != nil {
          panic(err)
      }
      return v
}
```

- Example:

```go
func ExampleCache_MustContains() {
      c := gcache.New()

      // Set Cache
      c.Set(ctx, "k", "v", 0)

      // Contains returns true if `key` exists in the cache, or else returns false.
      // return true
      data := c.MustContains(ctx, "k")
      fmt.Println(data)

      // return false
      data1 := c.MustContains(ctx, "k1")
      fmt.Println(data1)

      // Output:
      // true
      // false

}
```

## `MustGetExpire`

- Description:  `MustGetExpire` retrieves and returns the expiration time of `key` in the cache. Note that if `key` never expires, it returns `0`. If `key` does not exist in the cache, it returns `-1`, if `err` is not nil, it will `panic(err)`.
- Signature:

```go
func (c *Cache) MustGetExpire(ctx context.Context, key interface{}) time.Duration {
      v, err := c.GetExpire(ctx, key)
      if err != nil {
          panic(err)
      }
      return v
}
```

- Example:

```go
func ExampleCache_MustGetExpire() {
      c := gcache.New()

      // Set cache without expiration
      c.Set(ctx, "k", "v", 10000*time.Millisecond)

      // MustGetExpire acts like GetExpire, but it panics if any error occurs.
      expire := c.MustGetExpire(ctx, "k")
      fmt.Println(expire)

      // May Output:
      // 10s
}
```

## `MustSize`

- Description:  `MustSize` returns the number of items in the cache. If `err` is not nil, it will `panic(err)`.
- Signature:

```go
func (c *Cache) MustSize(ctx context.Context) int {
      v, err := c.Size(ctx)
      if err != nil {
          panic(err)
      }
      return v
}
```

- Example:

```go
func ExampleCache_MustSize() {
      c := gcache.New()

      // Add 10 elements without expiration
      for i := 0; i < 10; i++ {
          c.Set(ctx, i, i, 0)
      }

      // Size returns the number of items in the cache.
      n := c.MustSize(ctx)
      fmt.Println(n)

      // Output:
      // 10
}
```

## `MustData`

- Description: Data is returned as a `map` type with a copy of all `key-value pairs` ('key':'value') in the cache. If `err` is not nil, it will `panic(err)`.
- Signature:

```go
func (c *Cache) MustData(ctx context.Context) map[interface{}]interface{} {
      v, err := c.Data(ctx)
      if err != nil {
          panic(err)
      }
      return v
}
```

- Example:

```go
func ExampleCache_MustData() {
      c := gcache.New()

      c.SetMap(ctx, g.MapAnyAny{"k1": "v1"}, 0)

      data := c.MustData(ctx)
      fmt.Println(data)

      // Set Cache
      c.Set(ctx, "k5", "v5", 0)
      data1, _ := c.Get(ctx, "k1")
      fmt.Println(data1)

      // Output:
      // map[k1:v1]
      // v1
}
```

## `MustKeys`

- Description: `MustKeys` returns all keys in the cache in the form of `(slice)`, if `err` is not nil, it will `panic(err)`.
- Signature:

```go
func (c *Cache) MustKeys(ctx context.Context) []interface{} {
      v, err := c.Keys(ctx)
      if err != nil {
          panic(err)
      }
      return v
}
```

- Example:

```go
func ExampleCache_MustKeys() {
      c := gcache.New()

      c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2"}, 0)

      // MustKeys acts like Keys, but it panics if any error occurs.
      keys1 := c.MustKeys(ctx)
      fmt.Println(keys1)

      // May Output:
      // [k1 k2]

}
```

## `MustKeyStrings`

- Description: `MustKeyStrings` returns all the keys in the cache as a string `(slice)`. If `err` is not nil, it will `panic(err)`.
- Signature:

```go
func (c *Cache) MustKeyStrings(ctx context.Context) []string {
      v, err := c.KeyStrings(ctx)
      if err != nil {
          panic(err)
      }
      return v
}
```

- Example:

```go
func ExampleCache_MustKeyStrings() {
      c := gcache.New()

      c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2"}, 0)

      // MustKeyStrings returns all keys in the cache as string slice.
      // MustKeyStrings acts like KeyStrings, but it panics if any error occurs.
      keys := c.MustKeyStrings(ctx)
      fmt.Println(keys)

      // May Output:
      // [k1 k2]
}
```

## `MustValues`

- Description: `MustValues` returns all values in the cache in the form of `(slice)`. If `err` is not nil, it will `panic(err)`.
- Signature:

```go
func (c *Cache) MustValues(ctx context.Context) []interface{} {
      v, err := c.Values(ctx)
      if err != nil {
          panic(err)
      }
      return v
}
```

- Example:

```go
func ExampleCache_MustValues() {
      c := gcache.New()

      // Write value
      c.Set(ctx, "k1", "v1", 0)

      // Values returns all values in the cache as slice.
      data := c.MustValues(ctx)
      fmt.Println(data)

      // Output:
      // [v1]
}
```
