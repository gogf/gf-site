---
title: "Deployment - Standalone"
url: "https://goframe.org/en/docs/deploy/standalone"
markdown_url: "https://goframe.org/en/docs/deploy/standalone.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Deployment"
category: "Deployment"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to standalone deployment of GoFrame applications on *nix (Linux, macOS, *BSD) and Windows servers. Covers background daemon management with nohup, tmux, supervisor, systemctl (systemd), screen, and Windows NSSM, non-privileged user security best practices, and specifying production config files via --gf.gcfg.file or GF_GCFG_FILE."
keywords: ["GoFrame", "GoFrame framework", "standalone deployment", "server deployment", "Linux deployment", "Ubuntu deployment", "background daemon", "process management", "supervisor", "systemctl", "systemd", "nohup", "tmux", "screen", "NSSM", "GF_GCFG_FILE", "gf.gcfg.file"]
---

# Deployment - Standalone

Once compiled into a single binary, a `GoFrame` application can be deployed directly onto a server and managed as a background daemon process. This deployment pattern is simple and lightweight, making it well suited for small-to-medium `API` services, internal utilities, or single-host setups.

We recommend `*nix` operating systems (`Linux`, `macOS`, `*BSD`). The examples below use `Ubuntu` to illustrate common standalone deployment tools.

:::tip Specifying Production Configuration Files
In standalone deployments, you typically separate development and production configs (for example `config.prod.yaml`). `GoFrame`'s default file configuration component (`gcfg`) lets you specify the configuration file name and directory via **command-line flags** or **environment variables** (CLI flags take precedence over environment variables; see [File Configuration](https://goframe.org/en/docs/core/gcfg-file)):

- **CLI flags**: `--gf.gcfg.file=config.prod.yaml`, `--gf.gcfg.path=/etc/gf-app/config`
- **Environment variables**: `GF_GCFG_FILE=config.prod.yaml`, `GF_GCFG_PATH=/etc/gf-app/config`
:::

## `*nix`

### 1. `nohup`

You can run the binary in the background with `nohup` so it continues running after the remote `SSH` session disconnects. `nohup` is pre-installed on virtually all `Linux` distributions:

```bash
nohup ./gf-app --gf.gcfg.file=config.prod.yaml > /var/log/gf-app.log 2>&1 &
```

> `nohup` is only suitable for temporary testing or minimal setups because it does not automatically restart crashed processes. Use `systemctl` or `supervisor` in production.

### 2. `tmux`

`tmux` is a terminal multiplexer for `Linux` that keeps persistent terminal sessions alive even if your `SSH` connection drops. On `Ubuntu`, install it via `sudo apt-get install -y tmux`.

Steps:

1. Create a new session: `tmux new -s gf-app`;
2. Start your application inside the session: `./gf-app --gf.gcfg.file=config.prod.yaml`;
3. Press `Ctrl + B`, release, then press `D` to detach the session into the background;
4. Reattach later with `tmux attach -t gf-app`.

### 3. `supervisor`

`supervisor` is a `Python`-based process control system that runs standard CLI applications as background daemons, monitors their status, and automatically restarts them on unexpected exits. Official website: [http://supervisord.org/](http://supervisord.org/).

Reference configuration `/etc/supervisor/conf.d/gf-app.conf`:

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

:::warning Avoid Running Application Services as `root`
In production, do **not** run your application under `user = root`. Follow the principle of least privilege by running the service under a dedicated non-privileged user (such as `www-data` or a dedicated `gfapp` account) granted read/execute access to the application directory (e.g., `/var/www/gf-app`) and write access to the log directory (e.g., `/var/log/gf-app`).
:::

Steps:

1. Start the `supervisor` service with `sudo service supervisor start`;
2. Create `/etc/supervisor/conf.d/gf-app.conf` using the example above;
3. Open the management console via `sudo supervisorctl`;
4. Run `reload` to re-read all configuration files and restart all processes managed by `supervisor`;
5. To apply changes without restarting unrelated processes, run `reread` followed by `update`, and then `start gf-app`;
6. Check running status with `status`.

Common pitfalls and tips:

1. After modifying `.conf` files, run `reread` + `update` (or `reload`) in `supervisorctl` for changes to take effect;
2. `directory` should generally not be omitted—it sets the working directory so relative resource and config paths resolve properly, and should appear before `command`;
3. Use an absolute path in `command` so the executable is always found. You can also pass the config filename via environment variables such as `environment = GF_GCFG_FILE="config.prod.yaml"`.

### 4. `systemctl` (Recommended)

`Systemd` is the standard service manager on modern `Linux` distributions, with `systemctl` as its primary control CLI (the same mechanism used to manage `MySQL`, `Nginx`, and system daemons). It is the preferred choice for standalone production deployments.

Reference unit file `/etc/systemd/system/gfapp.service`:

```ini
[Unit]
# Unit description
Description=GoFrame App Service
# Wait for network readiness (add mysql.service if depending on a local database)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
# Run as a non-privileged user
User=www-data
Group=www-data
# Application working directory
WorkingDirectory=/data/server/gfapp
# Specify production config via environment variable (or use EnvironmentFile=/etc/gfapp/env)
Environment="GF_GCFG_FILE=config.prod.yaml"
# Startup command (--gf.gcfg.file CLI flag is also supported and overrides the env var)
ExecStart=/data/server/gfapp/gfapp --gf.gcfg.file=config.prod.yaml
# Always restart on failure
Restart=always
# Delay in seconds before restarting
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Steps:

1. Create `/etc/systemd/system/gfapp.service` with the content above;
2. Run `sudo systemctl daemon-reload` to reload unit files;
3. Run `sudo systemctl start gfapp` to start the service;
4. Run `sudo systemctl status gfapp` to inspect service status (stream live logs with `sudo journalctl -u gfapp -f`);
5. Run `sudo systemctl enable gfapp` to enable startup on boot;
6. Note: the service name `gfapp` corresponds to the unit filename `gfapp.service`;
7. Common commands: `start`, `stop`, `restart`, `status`, `enable`, and `disable`.

### 5. `screen`

`GNU Screen` is a classic terminal multiplexer that allows maintaining multiple persistent shell sessions and switching between them freely.

Installation:

```bash
# Debian / Ubuntu
sudo apt install -y screen

# CentOS / RHEL
sudo yum install -y screen
```

**Common options:**

1. `screen -S yourname`: Create a new session named `yourname`;
2. `screen -ls`: List all active sessions;
3. `screen -r yourname`: Reattach to session `yourname`;
4. `screen -d yourname`: Detach a session remotely;
5. `screen -d -r yourname`: Detach elsewhere and reattach to `yourname`.

**Usage:**

1. Run `screen -S gfapp` to create a session;
2. Start the app inside the session: `./gf-app --gf.gcfg.file=config.prod.yaml`;
3. Press `Ctrl + A` followed by `D` to detach temporarily;
4. Run `screen -r gfapp` to reattach (if already `Attached`, use `screen -Dr gfapp`);
5. Run `screen -X -S gfapp quit` to terminate the session and stop the program.

## `Windows`

### 1. `NSSM`

On `Windows Server`, `NSSM` (Non-Sucking Service Manager) is recommended for wrapping compiled `gf-app.exe` binaries as native `Windows` services with working directory setup, startup arguments (such as `--gf.gcfg.file=config.prod.yaml`), environment variables, and automatic restart on failure. Reference guide: [NSSM Windows Service Wrapper Guide (Zhihu)](https://zhuanlan.zhihu.com/p/455904037).
