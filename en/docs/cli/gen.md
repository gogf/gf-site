---
title: "Code Generating"
url: "https://goframe.org/en/docs/cli/gen"
markdown_url: "https://goframe.org/en/docs/cli/gen.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools / 代码生成-gen"
published: "2024-11-24"
updated: "2024-11-27"
description: "Starting from version v2, the CLI tool is integrated with the latest version of the GoFrame framework, providing developers with code generation features to standardize project code writing and simplify development complexity. Especially in enterprise-level and team projects, the CLI tool can significantly enhance development efficiency, allowing developers to focus on business logic."
keywords: ["Code Generation", "GoFrame", "CLI Tool", "Project Development", "Enterprise-Level Project", "Code Standards", "Team Collaboration", "Development Efficiency", "ORM Models", "Protobuf Files"]
---

# Code Generating

:::info
Starting from version `v2`, the latest version of the `CLI` tool features will be compiled with the latest version of the `GoFrame` framework. If there is a compatibility issue between the auto-generated code of the local `CLI` tool and the project's `GoFrame` framework version, it is recommended to upgrade the project framework version or customize the installation of an older version of the `CLI` tool. For the installation method of the old version of the CLI tool, refer to the repository homepage introduction: [https://github.com/gogf/gf-cli](https://github.com/gogf/gf-cli)
:::
## Important Note🔥

- The code generation function provided by the `CLI` tool aims to **standardize project code writing**, **simplify project development complexity**, and **allow developers to focus on business logic itself**.
- The `CLI` tool itself requires a certain degree of prior learning and understanding cost (try to understand why), but once proficient, everyone's development work will be twice as effective with half the effort.
- The code generation function of the `CLI` tool will be highly beneficial for enterprise-level projects and multi-member team projects. However, for small single-person projects, developers can evaluate whether to use it based on personal preference. The `GoFrame` framework itself only provides basic components and adopts a modular and flexible design without strict requirements on project code; however, the `CLI` tool will have some restrictions to ensure that each member of the team maintains consistent pace and style, preventing developers from writing code too freely.

## Usage

```text
$ gf gen -h
USAGE
    gf gen COMMAND [OPTION]

COMMAND
    ctrl        parse api definitions to generate controller/sdk go files
    dao         automatically generate go files for dao/do/entity
    enums       parse go files in current project and generate enums go file
    pb          parse proto files and generate protobuf go files
    pbentity    generate entity message files in protobuf3 format
    service     parse struct and associated functions from packages to generate service go file

DESCRIPTION
    The "gen" command is designed for multiple generating purposes.
    It's currently supporting generating go files for ORM models, protobuf and protobuf entity files.
    Please use "gf gen dao -h" for specified type help.
```

## Documentation

## Directory Index

- [Controller Generating](https://goframe.org/en/docs/cli/gen-ctrl.md): Generate API interface controllers and SDK code using GoFrame to help developers reduce repetitive code work,…
- [Dao/Do/Entity Generating](https://goframe.org/en/docs/cli/gen-dao.md): Usage and parameter configuration of the gen dao command in the GoFrame framework. The gen dao command is a key tool…
- [Service Generating](https://goframe.org/en/docs/cli/gen-service.md): Encapsulate and manage business logic in the GoFrame framework by generating module API definitions and registration…
- [Enums Maintenance](https://goframe.org/en/docs/cli/gen-enums.md): Use GoFrame command line tool to maintain and generate enum value information, especially for enum parameters in…
- [Protobuf Compilation](https://goframe.org/en/docs/cli/gen-pb.md): Use the command line tool in the GoFrame framework to compile proto files, generating the corresponding protobuf Go…
- [DB Table To Protobuf](https://goframe.org/en/docs/cli/gen-pbentity.md): Use the GoFrame framework's command line tool gf to generate proto data structure files pbentity based on database…
