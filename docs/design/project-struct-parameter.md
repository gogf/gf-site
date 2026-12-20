---
title: "结构化编程设计"
url: "https://goframe.org/docs/design/project-struct-parameter"
markdown_url: "https://goframe.org/docs/design/project-struct-parameter.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "框架设计"
category: "框架设计 / 工程开发设计"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架下如何通过结构化编程提升工程代码质量，对比controller与service层的非结构化痛点，给出标准的GoFrame v2请求响应与业务入参出参结构体示例，讲解v2.10新增的body:\"*\"整包JSON数组请求体绑定能力，以及gf gen ctrl与gf gen service工具链自动化支撑。"
keywords: ["GoFrame", "GoFrame框架", "结构化编程", "参数管理", "代码设计", "接口优化", "自动化文档生成", "代码维护", "参数校验", "生产力提升", "错误机制", "gen ctrl", "gen service", "body标签", "OpenAPIv3"]
---

# 结构化编程设计

## 一、基本介绍

结构化编程，简单来理解，就是通过定义结构体传递和返回参数。

我们建议在必要的场景下使用结构化定义来管理输入/输出，尤其是在 `controller` 和 `service` 两层的代码设计中。

### 1、 `controller` 非结构化痛点

![](https://goframe.org/markdown/e76d9687eb2d840494ce98a644e05d95.png)

- 难以确定接口输入/输出数据结构，大多数的场景是在代码中硬编码参数接收名称，易把名称写错造成不可预料的问题
- 接口参数往往只定义一个 `HttpRequest/HttpContext` 对象指针，执行结果直接写入到对象，难以确定接口是否成功/失败
- 参数接收、校验、转换处理工作繁琐
- 接口文档生成以及维护极为困难

### 2、 `service` 非结构化痛点

![](https://goframe.org/markdown/f8434f1243e4d9dace23021f0f2132a4.png)

- 当方法参数较多的时，定义丑陋，使用别扭
- 当方法参数数量、类型不太确定时，任意的参数变化都是非兼容的(例如新增参数)，会引起较高的修改成本
- 方法参数注释不简便，以至于绝大部分业务项目都不会有方法参数注释

## 二、结构化编程

### 1、 `controller` 结构化改进

**结构化优点：**

- 通过结构化管理接口输入/输出参数，参数接收不再需要硬编码参数名称，降低维护成本，避免参数名称硬编码错误问题
- 可以做到自动化的参数接收、转换、校验，提高生产力
- 可以规范化接口编写
- 使得接口管理能够像普通的函数管理那么方便，通过返回 `error` 来判断接口处理结果，并可以规范化统一错误机制
- 使得自动化的接口文档生成变为了可能，并保障了接口结构定义和接口文档同步维护

**结构化示例：**

结构定义（`api/content/v1/content.go`）：

```go
package v1

import (
	"github.com/gogf/gf/v2/frame/g"
)

type ContentUpdateReq struct {
	g.Meta     `path:"/content/update/{id}" method:"post" tags:"内容" summary:"修改内容接口"`
	Id         uint     `json:"id"      v:"min:1#请选择需要修改的内容" dc:"内容Id"`
	Type       string   `json:"type"    v:"required#内容模型不能为空" dc:"内容模型"`
	CategoryId uint     `json:"cate"    v:"required#请选择栏目"     dc:"栏目ID"`
	Title      string   `json:"title"   v:"required#请输入标题"     dc:"标题"`
	Content    string   `json:"content" v:"required#请输入内容"     dc:"内容"`
	Brief      string   `json:"brief"   dc:"摘要"`
	Thumb      string   `json:"thumb"   dc:"缩略图"`
	Tags       []string `json:"tags"    dc:"标签名称列表，以JSON存储"`
	Referer    string   `json:"referer" dc:"内容来源，例如github/gitee"`
}

type ContentUpdateRes struct{}
```

方法使用（`internal/controller/content/content_v1_update.go`）：

```go
package content

import (
	"context"

	v1 "your-project/api/content/v1"
	"your-project/internal/model"
	"your-project/internal/service"
)

func (c *ControllerV1) Update(ctx context.Context, req *v1.ContentUpdateReq) (res *v1.ContentUpdateRes, err error) {
	err = service.Content().Update(ctx, model.ContentUpdateInput{
		Id: req.Id,
		ContentCreateUpdateBase: model.ContentCreateUpdateBase{
			Type:       req.Type,
			CategoryId: req.CategoryId,
			Title:      req.Title,
			Content:    req.Content,
			Brief:      req.Brief,
			Thumb:      req.Thumb,
			Tags:       req.Tags,
			Referer:    req.Referer,
		},
	})
	return
}
```

:::tip 整包数组请求体绑定（`v2.10+`）
当 `HTTP` 接口的请求体本身是一个顶层 `JSON` 数组（例如 `[{"title":"a"},{"title":"b"}]`）时，在 `GoFrame v2.10` 及以上版本中无需放弃结构化请求定义，可以直接在请求结构体中为切片字段添加 `body:"*"` 标签（`gtag.Body`）来接收整个请求体，而结构体中的其他普通字段仍可正常接收路径参数或查询参数：

```go
type ContentBatchCreateItem struct {
	Title   string `json:"title"   v:"required#请输入标题" dc:"标题"`
	Content string `json:"content" v:"required#请输入内容" dc:"内容"`
}

type ContentBatchCreateReq struct {
	g.Meta     `path:"/content/batch/{categoryId}" method:"post" mime:"application/json" tags:"内容" summary:"批量创建内容"`
	CategoryId uint                     `json:"categoryId" v:"min:1" dc:"栏目ID"`
	Items      []ContentBatchCreateItem `json:"items"      body:"*"  v:"required" dc:"内容列表"`
}
```

注意：同一个请求结构体中仅允许一个字段标记 `body:"*"`，该字段类型必须为切片（或切片指针），且不能同时与 `in` 标签组合使用。
:::

### 2、 `service` 结构化改进

**结构化优点：**

- 当方法参数较多的时，通过结构体优雅管理参数
- 当方法参数数量、类型不太确定时，参数的增加对方法调用来说都是兼容性的
- 对结构体属性的注释描述更加便捷，提高代码维护质量

**结构化示例：**

在 `internal/model/network.go` 中定义业务入参结构体：

```go
package model

// NetworkUnbindRouteInput 解绑路由的业务输入参数
type NetworkUnbindRouteInput struct {
	AppId        int64  // 应用标识，网络操作必需参数
	Vip          string // 虚拟 IP 地址，例如：192.168.1.1
	UniqVpcId    string // VPC 唯一标识
	UniqSubnetId string // 子网唯一标识
	InstanceId   string // 业务实例唯一标识
	VPort        int    // 待释放的虚拟端口
}
```

在 `internal/logic/network/network.go` 中接收结构化入参实现业务逻辑：

```go
package network

import (
	"context"

	"your-project/internal/model"
)

type sNetwork struct{}

func (s *sNetwork) UnbindRoute(ctx context.Context, in model.NetworkUnbindRouteInput) error {
	vpcId, subnetId, err := s.resolveVpcAndSubnet(ctx, in.AppId, in.UniqVpcId, in.UniqSubnetId)
	if err != nil {
		return err
	}
	return s.deleteRoute(ctx, vpcId, subnetId, in.InstanceId, in.Vip, in.VPort)
}
```

## 三、工具链自动化支撑

`GoFrame v2` 不仅在框架运行时支持结构化参数绑定与校验，还通过官方 `CLI` 工具链将结构化编程落地到完整的开发工作流中：

- **接口到控制器与 SDK 自动生成（`gf gen ctrl`）**：在 `api/<module>/<version>/` 下定义好结构化的 `XxxReq`/`XxxRes` 后，执行 `gf gen ctrl` 即可自动生成 `api` 接口约束定义（`I<Module><Version>`）、`internal/controller` 控制器骨架代码，并可通过 `-k`（`--sdkPath`）同步生成强类型的 `HTTP` 客户端 `SDK`，保证服务端与调用端契约一致。详见：[接口规范-gen ctrl](https://goframe.org/docs/cli/gen-ctrl)。
- **逻辑到业务接口层自动生成（`gf gen service`）**：在 `internal/logic` 中按规范为 `sXxx` 结构体编写采用 `Input`/`Output` 结构化参数的业务方法后，执行 `gf gen service` 即可自动解析并生成 `internal/service` 接口定义与注册函数，实现业务模块间面向接口的彻底解耦。详见：[模块规范-gen service](https://goframe.org/docs/cli/gen-service)。

## 四、注意事项

- `service` / `logic` 层的方法在使用结构化管理输入/输出参数时，结构体中任意参数在编译期都会被视作可选字段。因此需要根据业务场景合理评估可行性，必要时在方法入口处显式校验关键必填字段。
