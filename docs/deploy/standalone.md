---
title: "独立部署"
url: "https://goframe.org/docs/deploy/standalone"
markdown_url: "https://goframe.org/docs/deploy/standalone.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "项目部署"
category: "项目部署"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何将 GoFrame 应用程序独立部署到 *nix（Linux、macOS、*BSD）和 Windows 服务器，涵盖 nohup、tmux、supervisor、systemctl（systemd）、screen 与 Windows NSSM 进程守护方案，提供非特权账号运行安全建议，以及通过 --gf.gcfg.file 命令行参数或 GF_GCFG_FILE 环境变量指定生产配置文件的实用示例。"
keywords: ["GoFrame", "GoFrame框架", "独立部署", "服务器部署", "Linux部署", "Ubuntu部署", "后台守护进程", "进程管理", "supervisor", "systemctl", "systemd", "nohup", "tmux", "screen", "NSSM", "GF_GCFG_FILE", "gf.gcfg.file"]
---

# 独立部署

使用 `GoFrame` 开发的应用程序编译为单个二进制文件后，可以直接独立部署到服务器上，通过进程管理工具将其作为后台守护进程运行。这种模式部署简单、资源开销低，常用于中小型 `API` 服务、内部工具或单机部署场景。

服务器环境推荐使用 `*nix` 系列操作系统（包括 `Linux`、`macOS`、`*BSD`），以下以 `Ubuntu` 为例介绍常见部署方式。

:::tip 生产环境配置文件指定方式
在独立部署中，通常需要区分开发与生产配置文件（例如 `config.prod.yaml`）。`GoFrame` 默认的文件配置组件（`gcfg`）支持通过**命令行参数**或**环境变量**灵活指定配置文件名与配置目录（命令行参数优先级高于环境变量，详见 [配置管理-文件配置](https://goframe.org/docs/core/gcfg-file)）：

- **命令行参数**：`--gf.gcfg.file=config.prod.yaml`、`--gf.gcfg.path=/etc/gf-app/config`
- **环境变量**：`GF_GCFG_FILE=config.prod.yaml`、`GF_GCFG_PATH=/etc/gf-app/config`
:::

## `*nix`

### 1. `nohup`

可以使用简单的 `nohup` 命令将应用程序放到后台运行，即使远程 `SSH` 连接断开也不会中断进程。主流 `Linux` 发行版均默认内置 `nohup`：

```bash
nohup ./gf-app --gf.gcfg.file=config.prod.yaml > /var/log/gf-app.log 2>&1 &
```

> `nohup` 仅适合临时调试或极简场景，不支持进程异常崩溃自动拉起；生产环境推荐使用 `systemctl` 或 `supervisor`。

### 2. `tmux`

`tmux` 是一款 `Linux` 下的终端复用工具，可以开启独立的持久终端会话运行应用程序，即使 `SSH` 断开也不会影响程序执行。在 `Ubuntu` 系统下执行 `sudo apt-get install -y tmux` 即可安装。

使用步骤如下：

1. 新建会话：`tmux new -s gf-app`；
2. 在新终端窗口中启动应用：`./gf-app --gf.gcfg.file=config.prod.yaml`；
3. 按快捷键 `Ctrl + B`，松开后再按 `D` 将当前会话分离到后台；
4. 需要查看输出时，执行 `tmux attach -t gf-app` 重新接入之前的会话。

### 3. `supervisor`

`supervisor` 是使用 `Python` 开发的通用进程管理工具，能将普通命令行程序托管为后台守护进程（`daemon`），实时监控状态并在异常退出时自动重启。官方网站：[http://supervisord.org/](http://supervisord.org/)。

参考配置 `/etc/supervisor/conf.d/gf-app.conf` 如下：

```ini
[program:gf-app]
user           = www-data
directory      = /var/www/gf-app
command        = /var/www/gf-app/main --gf.gcfg.file=config.prod.yaml
environment    = GF_GCFG_PATH="/var/www/gf-app/manifest/config"
stdout_logfile = /var/log/gf-app/stdout.log
stderr_logfile = /var/log/gf-app/stderr.log
autostart      = true
autorestart    = true
```

:::warning 避免使用 `root` 运行应用进程
生产环境**不建议**在 `supervisor` 中配置 `user = root` 运行业务服务，遵循最小权限原则应使用专门的非特权账号（如 `www-data` 或新建的专用账号 `gfapp`），并提前授予该账号对工作目录（如 `/var/www/gf-app`）的读/执行权限以及对日志目录（如 `/var/log/gf-app`）的写权限。
:::

使用步骤如下：

1. 使用 `sudo service supervisor start` 启动 `supervisor` 服务；
2. 创建应用配置文件 `/etc/supervisor/conf.d/gf-app.conf`，内容参考上述示例；
3. 使用 `sudo supervisorctl` 进入 `supervisor` 管理终端；
4. 使用 `reload` 重新读取配置文件并重启当前 `supervisor` 管理的所有进程；
5. 若不想影响其他正在运行的服务，可使用 `reread` 与 `update` 仅加载新增或变更的配置，随后使用 `start gf-app` 启动指定的应用程序；
6. 使用 `status` 指令查看当前 `supervisor` 管理的进程运行状态。

常见注意事项：

1. 修改 `.conf` 配置文件后，需要在 `supervisorctl` 中执行 `reread` + `update`（或 `reload`）才能生效；
2. `directory` 配置通常不可缺少，用于指定进程工作目录（确保相对路径的资源或配置文件能正确加载），建议配置在 `command` 之前；
3. `command` 需要使用可执行文件的绝对路径，避免找不到程序文件；如需通过环境变量传递配置文件名，也可以配置 `environment = GF_GCFG_FILE="config.prod.yaml"`。

### 4. `systemctl`（推荐）

`Systemd` 是现代主流 `Linux` 发行版的标准系统与服务管理器，`systemctl` 是其核心管理命令（例如 `MySQL`、`Nginx` 等基础服务均通过它管理），生产环境优先推荐使用。更多用法可参考 [阮一峰对于 Systemd 的解读](http://www.ruanyifeng.com/blog/2016/03/systemd-tutorial-commands.html) 第四、五章节。

参考服务单元文件 `/etc/systemd/system/gfapp.service` 如下：

```ini
[Unit]
# 单元描述
Description=GoFrame App Service
# 等待网络就绪（如有本地数据库依赖也可附加 mysql.service）
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
# 建议使用非特权用户运行服务
User=www-data
Group=www-data
# 程序工作目录
WorkingDirectory=/data/server/gfapp
# 通过环境变量指定生产配置（也可改用 EnvironmentFile=/etc/gfapp/env）
Environment="GF_GCFG_FILE=config.prod.yaml"
# 启动命令（也支持通过命令行参数 --gf.gcfg.file=config.prod.yaml 指定，命令行优先级更高）
ExecStart=/data/server/gfapp/gfapp --gf.gcfg.file=config.prod.yaml
# 异常退出自动重启
Restart=always
# 重启间隔秒数
RestartSec=5

[Install]
WantedBy=multi-user.target
```

使用方法：

1. 创建应用服务文件 `/etc/systemd/system/gfapp.service`，内容参考上述示例；
2. 执行 `sudo systemctl daemon-reload` 重新加载服务配置；
3. 执行 `sudo systemctl start gfapp` 启动服务；
4. 执行 `sudo systemctl status gfapp` 查看服务运行状态（查看实时日志可使用 `sudo journalctl -u gfapp -f`）；
5. 执行 `sudo systemctl enable gfapp` 将服务设为开机自启动；
6. 注意：服务名 `gfapp` 与 `/etc/systemd/system/gfapp.service` 文件名对应；
7. 常见管理命令：`start`（启动）、`stop`（停止）、`restart`（重启）、`status`（查看状态）、`enable`（开启开机自启）、`disable`（取消开机自启）。

### 5. `screen`

`GNU Screen` 是一款经典的命令行终端复用工具，支持同时维护多个持久会话并在其间自由切换。

安装方式：

```bash
# Debian / Ubuntu
sudo apt install -y screen

# CentOS / RHEL
sudo yum install -y screen
```

**常用参数：**

1. `screen -S yourname`：新建一个名为 `yourname` 的会话；
2. `screen -ls`：列出当前所有会话；
3. `screen -r yourname`：恢复到 `yourname` 会话；
4. `screen -d yourname`：远程分离（`detach`）某个会话；
5. `screen -d -r yourname`：分离原终端连接并恢复到 `yourname` 会话。

**使用方法：**

1. 执行 `screen -S gfapp` 创建会话；
2. 在新窗口中执行 `./gf-app --gf.gcfg.file=config.prod.yaml`；
3. 按 `Ctrl + A` 后按 `D` 暂时离开当前会话；
4. 执行 `screen -r gfapp` 返回窗口；若提示会话已被占用（`Attached`），可使用 `screen -Dr gfapp`；
5. 执行 `screen -X -S gfapp quit` 结束该会话与程序。

## `Windows`

### 1. `NSSM`

在 `Windows Server` 环境下，推荐使用 `NSSM`（Non-Sucking Service Manager）将编译后的 `gf-app.exe` 封装为标准的 `Windows` 系统服务，同样支持设置工作目录、命令行参数（如 `--gf.gcfg.file=config.prod.yaml`）、环境变量与异常自动重启。可参考教程：[小巧又实用的NSSM封装windows服务工具介绍 - 知乎](https://zhuanlan.zhihu.com/p/455904037)。
