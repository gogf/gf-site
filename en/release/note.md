---
title: "Version Release Notes"
url: "https://goframe.org/en/release/note"
markdown_url: "https://goframe.org/en/release/note.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Release Notes"
category: "Release Notes"
published: "2024-11-24"
updated: "2026-12-18"
description: "GoFrame framework version release notes covering GNU-style version naming rules, definitions of major, minor, and revision versions, backward compatibility guarantees, recommended upgrade workflows with go modules and the gf CLI, and how to use the master branch or pin a specific git revision while following the current master-based contribution workflow."
keywords: ["GoFrame", "GoFrame Framework", "Version Release Notes", "Version Naming Rules", "Version Upgrade", "Compatibility Guarantee", "GNU Style", "Major Version", "Minor Version", "Revision Version", "go modules", "go.mod", "gf up", "master Branch", "git revision", "Version Management"]
---

# Version Release Notes

## Version Naming

`GoFrame` adopts the `GNU` style version naming rule:

`MajorVersion.MinorVersion.Revision`

For example:

`v0.0.1`, `v1.1.0`, `v2.10.6`

Version explanation:
- `MajorVersion`: The major version number of `GoFrame` starts from `0`, from `alpha` to `beta` to the current official version. The major version indicates a completely new framework version, such as major refactoring, major feature changes, or significant incompatible changes.
- `MinorVersion`: The minor version number is increased when there are large new feature releases, significant refactoring or module changes, or incompatibility changes. A minor version release comes with a complete change log and is considered a significant release. It usually occurs every few months.
- `Revision`: The revision number typically involves bug fixes, or adding minor features, minor improvements, or module changes. It increases the revision number while ensuring full backward compatibility. Revision releases are made irregularly and frequently.
- When the major version number increases, the minor and revision numbers are reset to `0`.
- When the minor version number increases, the revision number is reset to `0`.

## Compatibility Guarantee

`GoFrame` promises that every revision release ensures complete backward compatibility for all modules, allowing for easy upgrades.

Due to the rapid development of the `GoFrame` framework, with constant additions of new features and improvements, minor version releases may not guarantee full backward compatibility for all modules. However, every minor version release will provide a complete change log to announce the release. If there are compatibility adjustments for some modules, they will be accompanied by relevant keynotes and often include upgrade operation guidance.

## Version Upgrade Method

For `Golang` project development, it is not recommended to use the `vendor` method directly, nor is it recommended to use the framework's `master` branch directly. It is recommended to use the `go modules` package management method, that is, to manage package versions using `go.mod`.

Before planning any version upgrade, check the latest version number in the repository: [https://github.com/gogf/gf/releases](https://github.com/gogf/gf/releases). Choose a version number for upgrading, modify `go.mod`, save it, and `GoLand IDE` (or running `go mod tidy`) will automatically download the corresponding framework version.

If upgrading to the latest framework version, you can also perform a complete upgrade by executing `gf up -a` in the project's root directory using the `CLI` tool.

## Using Specific Versions

### `master` Branch

The `master` branch is the main development and public testing branch. All unreleased code—including contributor `PR`s—is merged directly into the `master` branch, and after a period of testing, it is tagged for formal release. If certain `issue`s have been fixed and developers want to verify the latest changes right away, they can temporarily try the `master` branch (note: the `master` branch is not recommended for direct production use). The update method is as follows:

```bash
go get -u github.com/gogf/gf/v2@master
```

You can also update to a specific `git revision` (commit hash):

```bash
go get -u github.com/gogf/gf/v2@6841434f6dd39f59ed2d513eb303bcfb12132ae1
```

:::note
`GoFrame` previously maintained a separate `develop` branch, which has been retired. The repository now develops and integrates changes directly on the `master` branch; all contributor `PR`s should target `master` (see `CONTRIBUTING.md` in the repository root).
:::
