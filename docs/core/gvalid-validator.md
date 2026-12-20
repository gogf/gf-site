---
title: "数据校验-校验对象"
url: "https://goframe.org/docs/core/gvalid-validator"
markdown_url: "https://goframe.org/docs/core/gvalid-validator.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 `GoFrame` 框架数据校验组件 `gvalid` 的核心校验对象 `Validator` 及其完整链式操作方法列表。详细说明支持可选静态标签解析缓存开关的 `New(cached ...bool)` 构造方法，逐一解析关联数据校验、遇错即停、忽略大小写、对象克隆、数组元素遍历校验、国际化组件配置、自定义错误提示与局部自定义规则注册等常用链式方法，并通过单数据校验、结构体校验和映射校验的实际代码示例帮助开发者快速掌握数据校验核心用法。"
keywords: ["GoFrame", "GoFrame框架", "gvalid", "数据校验", "校验对象", "Validator", "链式操作", "New", "cached", "标签缓存", "Foreach", "Bail", "Ci", "I18n", "Assoc", "自定义校验"]
---

# 数据校验-校验对象

## 校验对象

数据校验组件提供了 `Validator` 校验对象，用于数据校验的统一配置管理与便捷的链式操作。

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid](https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid)

```go
type Validator
    func New(cached ...bool) *Validator
    func (v *Validator) Assoc(assoc any) *Validator
    func (v *Validator) Bail() *Validator
    func (v *Validator) Ci() *Validator
    func (v *Validator) Clone() *Validator
    func (v *Validator) Data(data any) *Validator
    func (v *Validator) Foreach() *Validator
    func (v *Validator) I18n(i18nManager *gi18n.Manager) *Validator
    func (v *Validator) Messages(messages any) *Validator
    func (v *Validator) RuleFunc(rule string, f RuleFunc) *Validator
    func (v *Validator) RuleFuncMap(m map[string]RuleFunc) *Validator
    func (v *Validator) Rules(rules any) *Validator
    func (v *Validator) Run(ctx context.Context) Error
```

**简要说明：**

1. `New(cached ...bool)`：创建并返回一个新的校验对象。可选参数 `cached` 用于控制是否开启校验标签解析结果缓存（默认 `false`）：在校验规则为静态定义（如结构体标签）的高频场景下，传入 `true` 可缓存标签解析结果，大幅提升校验性能；若校验规则在运行时动态生成，请保持默认 `false` 以避免缓存无限增长。
2. `Assoc`：用于关联原始数据执行联合校验，具体请查看后续章节介绍。
3. `Bail`：用于设定只要后续的多个校验中有一个规则校验失败，则立即停止校验并返回错误结果。
4. `Ci`：用于设置需要比较值的规则时，不区分大小写（Case-Insensitive）。
5. `Clone`：创建并返回当前 `Validator` 对象的浅拷贝，便于复用既有规则配置。
6. `Data`：用于传递待校验的数据，支持单值、`map` 或 `struct` 类型。
7. `Foreach`：告知校验器将当前待校验值视为数组/切片，并对其中的每个元素依次执行下一条校验规则（仅对紧随其后的一条功能校验规则生效一次）。
8. `I18n`：用于设置当前校验对象的 `I18N` 国际化组件；默认使用框架全局默认的 `gi18n.Instance()` 组件对象。
9. `Messages`：用于传递当前链式操作校验的自定义错误提示信息，支持 `string`、`[]string` 或 `map` 类型。
10. `RuleFunc` / `RuleFuncMap`：用于向当前校验对象注册单个或多个局部自定义校验规则函数。
11. `Rules`：用于传递当前链式操作校验的自定义校验规则，支持 `string`、`[]string` 或 `map[string]string` 类型。
12. `Run`：根据已配置的规则、数据与提示信息执行数据校验并返回校验结果 `Error`。

:::tip
由于数据校验对象是非常常用的组件，因此 `g` 模块中定义了 `g.Validator()` 方法用于快捷创建校验对象（等价于 `gvalid.New()`）。在常规场景下推荐使用 `g.Validator()`；如果希望针对静态结构体标签校验显式启用标签解析缓存，可使用 `gvalid.New(true)`。关于 `g` 模块的介绍请参考：[对象管理](https://goframe.org/docs/core/g)。
:::

## 使用示例

### 单数据校验

```go
var (
	err error
	ctx = gctx.New()
)
err = g.Validator().
	Rules("min:18").
	Data(16).
	Messages("未成年人不允许注册哟").
	Run(ctx)
fmt.Println(err.Error())

// Output:
// 未成年人不允许注册哟
```

```go
var (
	err  error
	ctx  = gctx.New()
	data = g.Map{
		"password": "123",
	}
)

err = g.Validator().Data("").Assoc(data).
	Rules("required-with:password").
	Messages("请输入确认密码").
	Run(ctx)

fmt.Println(err.Error())
```

### `Struct` 数据校验

```go
type User struct {
	Name string `v:"required#请输入用户姓名"`
	Type int    `v:"required#请选择用户类型"`
}
var (
	err  error
	ctx  = gctx.New()
	user = User{}
	data = g.Map{
		"name": "john",
	}
)
if err = gconv.Scan(data, &user); err != nil {
	panic(err)
}
err = g.Validator().Assoc(data).Data(user).Run(ctx)
if err != nil {
	fmt.Println(err.(gvalid.Error).Items())
}

// Output:
// [map[Type:map[required:请选择用户类型]]]
```

### `Map` 数据校验

```go
params := map[string]any{
	"passport":  "",
	"password":  "123456",
	"password2": "1234567",
}
rules := map[string]string{
	"passport":  "required|length:6,16",
	"password":  "required|length:6,16|same:password2",
	"password2": "required|length:6,16",
}
messages := map[string]any{
	"passport": "账号不能为空|账号长度应当在{min}到{max}之间",
	"password": map[string]string{
		"required": "密码不能为空",
		"same":     "两次密码输入不相等",
	},
}
err := g.Validator().Messages(messages).Rules(rules).Data(params).Run(gctx.New())
if err != nil {
	g.Dump(err.Maps())
}
```

执行后，终端输出：

```text
{
    "passport": {
        "length": "账号长度应当在6到16之间",
        "required": "账号不能为空"
    },
    "password": {
        "same": "两次密码输入不相等"
    }
}
```
