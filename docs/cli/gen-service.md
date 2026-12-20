---
title: "模块规范-gen service"
url: "https://goframe.org/docs/cli/gen-service"
markdown_url: "https://goframe.org/docs/cli/gen-service.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具 / 代码生成-gen"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架的业务模块规范化管理工具gf gen service，通过AST分析internal/logic业务逻辑层代码自动生成internal/service接口定义与logic.go注册代码，并自动检测更新main.go匿名导入。支持通过hack/config.yaml的gfcli.gen.service节点配置参数、通过gen:\"extend\"标签与类型定义继承嵌套结构体方法，以及基于文件头部DO NOT EDIT注释实现自动与人工维护接口共存。"
keywords: ["GoFrame", "GoFrame框架", "gf gen service", "Golang", "业务逻辑", "logic层", "service接口", "模块管理", "接口定义", "代码生成", "gen extend", "结构体嵌套", "自动注册", "main.go", "循环依赖", "hack/config.yaml"]
---

# 模块规范-gen service

:::warning
该功能特性为 **实验性特性**。建议开发者以 `logic` 下的模块划分为主，梳理模块间关联关系，避免循环依赖，充分利用 `Golang` 编译器的循环依赖检测特性编写更高质量的项目代码。
:::
:::tip
该功能特性从 `v2.1` 版本开始提供。
:::

## 基本介绍

### 设计背景

在业务项目实践中，业务逻辑封装往往是最复杂的部分，同时，业务模块之间的依赖十分复杂、边界模糊，较难采用 `Golang` 包管理的形式。如何有效管理项目中的业务逻辑封装部分，对于每个采用 `Golang` 开发的项目都是必定会遇到的难题。

在标准的软件设计流程中，模块与模块之间的依赖会先明确接口定义，在软件开发的实施过程中再通过代码来具体实现。但在大部分高节奏的互联网工程下，并没有严谨的软件设计流程，甚至开发人员的质量水平也参差不齐，大部分开发人员首先关心的是如何去实现需求场景对应的功能逻辑，尽可能地提高开发效率。

### 设计目标

1. 提供一种代码管理方式，可以通过具体模块实现直接生成模块接口定义、模块注册代码。
2. 简化业务逻辑实现与接口分离的实现，降低模块方法与接口定义的重复操作，提高模块与模块之间的透明度与调用便捷性。

### 设计实现

1. 增加 `logic` 分类目录，将所有业务逻辑代码迁移到 `logic` 分类目录下，采用包管理形式来管理业务模块。
2. 业务模块之间的依赖通过接口化解耦，将原有的 `service` 分类调整为接口目录。这样每个业务模块将会各自维护、更加灵活。
3. 可以按照一定的编码规范，从 `logic` 业务逻辑代码生成 `service` 接口定义代码。同时，也允许人工维护这部分 `service` 接口。

## 注意事项
:::warning
再次提醒，通过 `logic` 实现去生成 `service` 接口 **并不是一个代码管理的标准化做法**，只是提供另一个 **可供选择的**、便捷的代码管理方式。这种管理方式有优点也有缺点：优点是针对复杂业务或微服务场景自动生成并同步模块接口非常方便；缺点是各模块通过 `service` 接口与 `init()` 注册解耦，绕过了 `Golang` 编译器在包级别检测循环依赖的特性（需要团队自行梳理模块边界）。对于结构体嵌入继承方法，需显式添加 `` `gen:"extend"` `` 标签（详见下文 FAQ）。
:::
**框架的工程管理当然也支持标准的接口代码管理方式**，即支持先定义 `service` 接口，再编码 `logic` 具体实现。需要注意的是，人工维护的 `service` 源代码中不能保留顶部工具生成的 `DO NOT EDIT` 注释信息（工具自动依据文件头部是否包含该注释来判断该文件是否允许覆盖，因此没有单独的 `overwrite` 参数😈）。很多同学复制粘贴时把文件顶部注释保留了，会导致手动维护的接口文件被工具覆盖。具体见截图注释：

![](https://goframe.org/markdown/f4b70fc856dfcb17c4680839e32bb78b.png)

## 命令使用

该命令通过分析给定的 `logic` 业务逻辑模块目录下的代码，自动生成 `service` 目录接口代码以及 `logic.go` 注册文件。
:::info
需要注意：

1. 由于该命令是根据业务模块生成 `service` 接口，因此只会解析二级目录下的 `.go` 代码文件，并不会无限递归分析代码文件。以 `logic` 目录为例，该命令只会解析 `logic/xxx/*.go` 文件。因此，需要 `logic` 层代码结构满足一定规范。
2. 不同业务模块中定义的结构体名称在生成 `service` 接口名称时可能会重复覆盖，因此需要在设计业务模块时保证名称不能冲突。
:::
该命令的示例项目请参考：[https://github.com/gogf/gf-demo-user](https://github.com/gogf/gf-demo-user)

### 手动模式

如果是手动执行命令行，直接在项目根目录下执行 `gf gen service` 即可。

```text
$ gf gen service -h
USAGE
    gf gen service [OPTION]

OPTION
    -s, --srcFolder         source folder path to be parsed. default: internal/logic (default: "internal/logic")
    -d, --dstFolder         destination folder path storing automatically generated go files. default: internal/service (default: "internal/service")
    -f, --dstFileNameCase   destination file name storing automatically generated go files, cases are as follows:
                            | Case            | Example            |
                            |---------------- |--------------------|
                            | Lower           | anykindofstring    |
                            | Camel           | AnyKindOfString    |
                            | CamelLower      | anyKindOfString    |
                            | Snake           | any_kind_of_string | default
                            | SnakeScreaming  | ANY_KIND_OF_STRING |
                            | SnakeFirstUpper | rgb_code_md5       |
                            | Kebab           | any-kind-of-string |
                            | KebabScreaming  | ANY-KIND-OF-STRING | (default: "Snake")
    -w, --watchFile         used in file watcher, it re-generates all service go files only if given file is under
                            srcFolder
    -a, --stPattern         regular expression matching struct name for generating service. default: ^s([A-Z]\w+)$ (default: "^s([A-Z]\\w+)$")
    -p, --packages          produce go files only for given source packages(source folders)
    -i, --importPrefix      custom import prefix to calculate import path for generated importing go file of logic
    -l, --clear             delete all generated go files that are not used any further
    -h, --help              more information about this command

EXAMPLE
    gf gen service
    gf gen service -f Snake
```
:::tip
如果使用框架推荐的项目工程脚手架，并且系统安装了 `make` 工具，也可以使用 `make service` 快捷指令。
:::

参数说明：

| 名称 | 必须 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `srcFolder` | 否 | `internal/logic` | 指向 `logic` 代码目录地址 |
| `dstFolder` | 否 | `internal/service` | 指向生成的 `service` 接口文件存放目录 |
| `dstFileNameCase` | 否 | `Snake` | 生成的接口文件名称格式 |
| `stPattern` | 否 | `^s([A-Z]\w+)$` | 使用正则表达式匹配 `logic` 层业务结构体名称，捕获分组提取 `service` 接口名称。默认正则下，所有以小写 `s` 开头且紧跟大写字母的结构体均会被识别为业务模块（例如 `sUser` -> `IUser`/`User`，`sMetaData` -> `IMetaData`/`MetaData`） |
| `watchFile` | 否 | - | 用在代码文件监听中，代表当前发生变更的代码文件路径，仅当该文件位于 `srcFolder` 下时触发对应包的重新生成 |
| `packages` | 否 | - | 仅生成指定子包目录名列表的接口文件（字符串数组；通过命令行传参时可传入 `JSON` 字符串数组，命令行组件会自动转换） |
| `importPrefix` | 否 | 自动通过 `go.mod` 计算 | 自定义生成 `logic.go` 中业务子包导入路径的前缀 |
| `clear` | 否 | `false` | 自动删除 `logic` 中已不存在对应模块的接口文件（仅删除包含 `DO NOT EDIT` 头部注释的自动维护文件，不会删除人工维护文件） |

### 配置文件支持

支持在 `hack/config.yaml` 中通过 `gfcli.gen.service` 节点统一管理参数配置：

```yaml title="hack/config.yaml"
gfcli:
  gen:
    service:
      srcFolder:       "internal/logic"
      dstFolder:       "internal/service"
      dstFileNameCase: "Snake"
      stPattern:       '^s([A-Z]\w+)$'
      packages:
        - user
        - order
      importPrefix:    ""
      clear:           false
```

### 自动模式

#### `GoLand/IDEA`

如果您使用的是 `GoLand IDE`，可以使用我们提供的配置文件：[watchers.xml](gen-service-watchers.xml)，监听代码文件修改时自动生成接口文件。使用方式如下图：

![](https://goframe.org/markdown/447830160c7c3f14c1ce09b34906047f.png)

#### `Visual Studio Code`

如果您使用的是 `Visual Studio Code`，可以安装插件 [RunOnSave](https://marketplace.visualstudio.com/items?itemName=emeraldwalk.RunOnSave)，随后配置插件：

```json
"emeraldwalk.runonsave": {
    "commands": [
        {
            "match": ".*logic.*go",
            "isAsync": true,
            "cmd": "gf gen service"
        }
    ]
}
```

## 具体使用手摸手

### Step1：引入我们提供的配置

我们建议您在使用 `GoLand IDE` 时，使用我们提供的配置文件：[watchers.xml](gen-service-watchers.xml)。

### Step2：编写您的业务逻辑代码

![](https://goframe.org/markdown/84a59977f8a236410b20573a9377ed9b.png)

### Step3：生成接口及服务注册文件

如果您已经按照 `Step1` 做好了配置，那么这一步可以忽略，因为在您编写代码的时候，`service` 便同时生成了接口定义文件。

否则，每一次在您开发/更新完成 `logic` 业务模块后，手动执行一下 `gf gen service`（或 `make service`）命令即可。

![](https://goframe.org/markdown/8f5ee2dc2c553ee9dd169930ff50003d.png)

### Step4：注意服务的实现注入部分（仅一次）

只有在生成完成接口文件后，您才能在每个业务模块中加上接口的具体实现注入。该方法每个业务模块加一次即可。

![](https://goframe.org/markdown/aebae0b3b3055119b3818da0515e0c28.png)

### Step5：确认启动文件中引入接口实现注册（通常自动完成）

除了生成 `service` 接口文件之外，`gf gen service` 还会生成 `internal/logic/logic.go` 注册文件，用于在程序启动时将各业务模块的具体实现自动注册到 `service` 中。

![](https://goframe.org/markdown/ceddac49d9a4585f334902157d542e0d.png)

执行 `gf gen service` 时，工具会**自动检测项目根目录的 `main.go`**，若尚未引入 `_ "<模块名>/internal/logic"`，会自动将其插入到 `main.go` 的 `import (...)` 顶部（位于已有匿名导入如 `packed` 之后）并执行格式化。

如果您自定义了启动文件位置或未使用多行 `import (...)` 块导致未能自动注入，请手动确认将其放在 `main.go` 导入列表顶部（若有 `packed` 包引入则放在 `packed` 包之后），后面保留一个空行：

![](https://goframe.org/markdown/864c4ad138cca78ac03d7e2d3fbf7a02.png)

### Step6：Start & Enjoy

启动 `main.go` 即可。

## 常见问题 FAQ

### 如何在 `logic` 中通过结构体嵌套或类型定义继承方法

`gf gen service` 支持以下两种方式自动继承并生成嵌入/基础结构体的公开方法到对应的 `service` 接口中：

1. **匿名嵌入字段并添加 `` `gen:"extend"` `` 标签**（支持值嵌入、指针嵌入、跨包类型别名嵌入以及多级嵌套；若子结构体重写了同名方法，则保留子结构体的方法签名）：

```go
package user

import "context"

type sVipUser struct {
	sUser `gen:"extend"`
}

type sSuperVipUser struct {
	*sVipUser `gen:"extend"`
}

func (s *sVipUser) GetVipLevel(ctx context.Context) (vipLevel int, err error) {
	return 1, nil
}
```

:::info
如果不希望将嵌入结构体的方法暴露到当前 `service` 接口中，只需省略 `` `gen:"extend"` `` 标签即可。
:::

2. **使用类型定义（`type sChild sBase` 或 `type sChild pkg.Base`）**：当以已有结构体定义新业务类型时，工具同样会自动继承目标结构体上的公开方法。

如果遇到更特殊的接口抽象需求，也可以删除 `service` 文件顶部的 `DO NOT EDIT` 注释转为人工维护接口定义；人工维护的接口文件不会被工具覆盖，手动与自动维护可以在同一项目中并存。

### 快速定位接口的具体实现

**项目业务模块采用接口化解耦后体验非常棒！但是我在开发和调试过程中，想要快速找到指定接口的具体实现有点困难，能给点指导思路吗？**

> 这里推荐使用 `GoLand IDE` 的接口实现定位功能，具体如图。找到接口定义后，点击左边的小图标即可快速跳转到具体实现。如果 `GoLand` 不显示小图标，可以尝试升级到最新版本的 `GoLand`。

![](https://goframe.org/markdown/bbcc72eb46954b60c49be42a8ecebe35.png)

或者在左侧没有小图标的时候，可以右键选择 `Go To → Implementation(s)`：

![](https://goframe.org/markdown/4168ae8d0afee067e885e603eda37ccf.png)
