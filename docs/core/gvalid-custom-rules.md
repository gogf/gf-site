---
title: "数据校验-自定义规则"
url: "https://goframe.org/docs/core/gvalid-custom-rules"
markdown_url: "https://goframe.org/docs/core/gvalid-custom-rules.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验 / 数据校验-自定义规则"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍`GoFrame`框架`gvalid`组件的自定义校验规则功能，虽然`gvalid`已内置几十种常用校验规则，但在特殊业务场景下开发者可以自定义可重复使用的校验规则。本章节作为自定义规则的导航页面，引导开发者掌握高灵活性、高复用性的校验特性，满足复杂的业务数据校验需求。"
keywords: ["GoFrame", "GoFrame框架", "gvalid", "自定义校验", "数据校验", "业务场景", "校验规则", "灵活性", "可复用性", "校验特性"]
---

# 数据校验-自定义规则

虽然 `gvalid` 已经内置了常见的数十种校验规则，但是在部分业务场景下我们需要自定义校验规则，特别是一些可以重复使用的业务相关的校验规则。当然， `gvalid` 如此的强大和贴心，她已经为您考虑得如此周全。自定义校验规则可以实现灵活性强，可复用性高的校验特性。

## 目录导航

- [自定义规则-规则注册](https://goframe.org/docs/core/gvalid-custom-rules-register.md)：全面讲解`GoFrame`框架`gvalid`组件的自定义校验规则注册机制，包括规则函数定义、输入参数数据结构`RuleFuncInput`和`RuleFunc`类型说明。详细介绍全局规则和局部规则两种注册方式，内置`i18n`支持。提供…
- [自定义规则-完整数据校验](https://goframe.org/docs/core/gvalid-custom-rules-handle-input-parameters.md)：详细讲解`GoFrame`框架`gvalid`组件如何使用自定义规则对结构体进行完整校验。通过在结构体中嵌入`g.Meta`元数据并绑定自定义校验规则名称，实现对整个结构体对象的校验。以`UserCreateReq`用户创建请求为例，展示…
