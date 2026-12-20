---
title: "HTTPS & TLS"
url: "https://goframe.org/docs/web/senior-https"
markdown_url: "https://goframe.org/docs/web/senior-https.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍如何在GoFrame框架中构建与配置安全可靠的HTTPS及TLS服务。详细说明EnableHTTPS、SetTLSConfig、SetHTTPSAddr、SetHTTPSPort与GetListenedHTTPSPort等核心方法签名与YAML配置文件选项，涵盖使用openssl生成本地测试自签名证书、单个Server实例同时监听HTTP与HTTPS双协议、将证书打包进gres内置资源管理器实现单文件部署、通过SetTLSConfig配合GetCertificate实现动态加载与热更新证书，以及利用Let’s Encrypt与Certbot申请并自动续期免费SSL证书的完整指南。"
keywords: ["GoFrame", "GoFrame框架", "HTTPS", "TLS", "EnableHTTPS", "SetTLSConfig", "SetHTTPSAddr", "SetHTTPSPort", "GetListenedHTTPSPort", "GetCertificate", "动态证书热更新", "gres资源打包", "Certbot", "Let's Encrypt", "SSL证书", "ghttp"]
---

# HTTPS & TLS

## 核心方法与配置

在 `GoFrame` 中启用 `HTTPS` 与自定义 `TLS` 非常简便，`ghttp.Server` 提供了以下核心方法（均无 `error` 返回值；若 `EnableHTTPS` 传入的证书或密钥文件不存在，将在启动配置阶段直接输出致命日志并退出）：

```go
func (s *Server) EnableHTTPS(certFile, keyFile string, tlsConfig ...*tls.Config)
func (s *Server) SetTLSConfig(tlsConfig *tls.Config)
func (s *Server) SetHTTPSAddr(address string)
func (s *Server) SetHTTPSPort(port ...int)
func (s *Server) GetListenedHTTPSPort() int
```

方法与对应配置项说明：

| 方法 | 对应 `config.yaml` 配置项 | 说明 |
| --- | --- | --- |
| `EnableHTTPS(certFile, keyFile, tlsConfig...)` | `httpsCertPath` / `httpsKeyPath` | 配置证书与私钥路径并启用 `HTTPS`，可选第 3 参数 `tlsConfig` 用于自定义 `*tls.Config`；同时支持从 `gres` 资源管理器读取打包证书 |
| `SetTLSConfig(tlsConfig)` | —（仅 Go 代码配置） | 直接传入自定义 `*tls.Config` 并启用 `HTTPS`，支持基于 `GetCertificate` 动态加载或热更新证书（无需静态证书文件） |
| `SetHTTPSAddr(address)` | `httpsAddr` | 设置 `HTTPS` 监听地址，如 `":443"`、`"0.0.0.0:8443"`，多地址以英文逗号 `,` 分隔 |
| `SetHTTPSPort(port...)` | `httpsAddr` | 设置一个或多个 `HTTPS` 监听端口，传 `0` 表示由系统分配随机空闲端口 |
| `GetListenedHTTPSPort()` | — | 获取当前 `Server` 实际监听的 `HTTPS` 端口号（特别适合配合随机端口 `SetHTTPSPort(0)` 使用） |

## HTTPS 基础服务

### 准备工作

本地演示时，可以使用 `openssl` 命令生成自签名测试证书与私钥文件：

1. 使用常用的 `RSA` 算法生成私钥文件：

    ```shell
    openssl genrsa -out server.key 2048
    ```

    （可选）也可以使用 `ECDSA` 算法生成私钥文件：

    ```shell
    openssl ecparam -genkey -name secp384r1 -out server.key
    ```

2. 根据私钥文件生成自签名证书文件：

    ```shell
    openssl req -new -x509 -key server.key -out server.crt -days 365
    ```

3. （可选）从私钥导出公钥文件：

    ```shell
    openssl rsa -in server.key -out server.key.public
    ```

`openssl` 支持丰富的算法与参数，如需深入了解可通过 `man openssl` 查看。以下是在本地 `Ubuntu` 环境下生成的完整过程参考：

```bash
$ openssl genrsa -out server.key 2048
Generating RSA private key, 2048 bit long modulus
.........................+++
.....................................................................+++
unable to write 'random state'
e is 65537 (0x10001)

$ openssl req -new -x509 -key server.key -out server.crt -days 365
You are about to be asked to enter information that will be incorporated
into your certificate request.
What you are about to enter is what is called a Distinguished Name or a DN.
There are quite a few fields but you can leave some blank
For some fields there will be a default value,
If you enter '.', the field will be left blank.
-----
Country Name (2 letter code) [AU]:CH
State or Province Name (full name) [Some-State]:SiChuan
Locality Name (eg, city) []:Chengdu
Organization Name (eg, company) [Internet Widgits Pty Ltd]:John.cn
Organizational Unit Name (eg, section) []:Dev
Common Name (e.g. server FQDN or YOUR name) []:John
Email Address []:john@johng.cn

$ openssl rsa -in server.key -out server.key.public
writing RSA key

$ ll
total 20
drwxrwxr-x  2 john john 4096 Apr 23 21:26 ./
drwxr-xr-x 90 john john 4096 Apr 23 20:55 ../
-rw-rw-r--  1 john john 1383 Apr 23 21:26 server.crt
-rw-rw-r--  1 john john 1675 Apr 23 21:25 server.key
-rw-rw-r--  1 john john 1675 Apr 23 21:26 server.key.public
```

生成证书时的交互信息可直接回车留空或按需填写。

### 示例代码

使用生成的证书与私钥文件启动一个纯 `HTTPS` 服务：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("来自于HTTPS的：哈喽世界！")
	})
	s.EnableHTTPS("server.crt", "server.key")
	s.SetPort(8199)
	s.Run()
}
```

在仅启用 `HTTPS` 且未单独调用 `SetHTTPSPort` / `SetHTTPSAddr` 时，`Server` 会自动将 `SetPort(8199)`（或 `SetAddr`）设置的端口作为 `HTTPS` 监听端口；若两者均未设置，则默认监听 `:443`。当需要同时监听 `HTTP` 和 `HTTPS` 时，则通过 `SetHTTPSPort` / `SetHTTPSAddr` 与 `SetPort` / `SetAddr` 分别指定端口。

启动后访问 [https://127.0.0.1:8199/](https://127.0.0.1:8199/) ：

![](https://goframe.org/markdown/5dc4bd89fa1808fd5bd803fbb51d8436.png)

因为本地生成的是私有自签名证书，未由浏览器内置的受信任第三方证书颁发机构（CA）签发，浏览器会弹出安全提示。

![](https://goframe.org/markdown/cf2c20d3a4af3e5f3efe850b5fa89bc1.png)

点击 `Advanced` -> `Proceed to 127.0.0.1 (unsafe)` 后，即可看到页面正常输出：

![](https://goframe.org/markdown/725593f084b193851698d89a35a2bc40.png)

## 同 `Server` 同时支持 `HTTPS` 与 `HTTP`

实际业务中经常需要同一个服务同时提供 `HTTP` 与 `HTTPS` 访问（除协议和端口外路由逻辑完全一致）。`ghttp.Server` 支持在**单个 `Server` 实例**下同时监听 `HTTP` 和 `HTTPS`：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("您可以同时通过HTTP和HTTPS方式看到该内容！")
	})
	s.EnableHTTPS("server.crt", "server.key")
	s.SetHTTPSPort(443)
	s.SetPort(80)
	s.Run()
}
```

启动后，访问 [http://127.0.0.1/](http://127.0.0.1/) 与 [https://127.0.0.1/](https://127.0.0.1/) 都会返回相同内容（部分操作系统监听 `80`/`443` 特权端口需要 `root`/管理员权限，本地测试可改为 `8080` 与 `8443`）。

当使用随机空闲端口（`s.SetPort(0)` 与 `s.SetHTTPSPort(0)`）或需要在运行期查询实际监听的 TLS 端口时，可通过 `s.GetListenedPort()` 获取 `HTTP` 端口、通过 `s.GetListenedHTTPSPort()` 获取 `HTTPS` 端口。

## 进阶用法

### 将证书打包至 `gres` 资源管理器

`EnableHTTPS` 会按以下顺序依次查找证书与密钥文件：

1. 直接路径（`gfile.RealPath`）
2. 当前工作目录（`gfile.Pwd()`）下相对路径
3. `main` 包所在目录下相对路径（`gfile.MainPkgPath()`）
4. **`gres` 内置资源管理器**（`gres.Contains(certFile)`）

当使用 `gf pack` 将证书目录（例如 `resource/certs`）打包编译进二进制文件并导入生成的 `packed` 包后，直接向 `EnableHTTPS` 传入资源内的路径即可，框架底层会自动通过 `tls.X509KeyPair(gres.GetContent(certFile), gres.GetContent(keyFile))` 从内存加载证书，实现单文件部署。

### 自定义 `TLSConfig` 与动态加载/热更新证书

对于需要配置最低 TLS 版本、双向认证（mTLS）、SNI 多域名证书，或在不重启进程的情况下**动态加载/热更新证书**（例如配合 `ACME` 自动签发或证书文件热重载）的场景，可以直接使用 `s.SetTLSConfig(...)`，或在 `s.EnableHTTPS(certFile, keyFile, tlsConfig)` 中传入第 3 个参数。

:::tip
自 `GoFrame v2.10.3`（#4789）起，当自定义 `*tls.Config` 配置了 `GetCertificate` 回调时，底层 `CreateListenerTLS` 不再尝试从静态 `certFile`/`keyFile` 加载证书覆盖，因此仅调用 `s.SetTLSConfig(&tls.Config{GetCertificate: ...})` 即可启用 `HTTPS`，无需提供静态证书文件路径。
:::

以下示例演示基于 `SetTLSConfig` + `GetCertificate` 实现证书动态热加载（同时强制最低使用 `TLS 1.2`）：

```go
package main

import (
	"crypto/tls"
	"sync"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type CertHolder struct {
	mu   sync.RWMutex
	cert *tls.Certificate
}

func (h *CertHolder) Load(certFile, keyFile string) error {
	cert, err := tls.LoadX509KeyPair(certFile, keyFile)
	if err != nil {
		return err
	}
	h.mu.Lock()
	h.cert = &cert
	h.mu.Unlock()
	return nil
}

func (h *CertHolder) GetCertificate(_ *tls.ClientHelloInfo) (*tls.Certificate, error) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	return h.cert, nil
}

func main() {
	holder := &CertHolder{}
	if err := holder.Load("server.crt", "server.key"); err != nil {
		panic(err)
	}
	// 后续可在定时任务或文件监听回调中再次调用 holder.Load(...) 无缝热更新证书

	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("Dynamic TLS certificate enabled!")
	})
	s.SetTLSConfig(&tls.Config{
		MinVersion:     tls.VersionTLS12,
		GetCertificate: holder.GetCertificate,
	})
	s.SetHTTPSAddr(":8443")
	s.Run()
}
```

### 通过配置文件启用 HTTPS

也可以在 `config.yaml` 中配置静态证书路径与 HTTPS 监听地址：

```yaml
server:
  address:       ":80"
  httpsAddr:     ":443"
  httpsCertPath: "/etc/letsencrypt/live/goframe.org/fullchain.pem"
  httpsKeyPath:  "/etc/letsencrypt/live/goframe.org/privkey.pem"
```

## 使用 `Let's Encrypt` 免费证书

常见的免费受信任 `SSL/TLS` 证书颁发机构或渠道包括：

1. `Let's Encrypt`：[https://letsencrypt.org/](https://letsencrypt.org/)
2. `ZeroSSL`：[https://zerossl.com/](https://zerossl.com/)
3. `Cloudflare SSL`：[https://www.cloudflare.com/](https://www.cloudflare.com/)
4. 各大云厂商提供的免费 `DV SSL` 证书（如腾讯云、阿里云等）

以下以 `Ubuntu` 系统下使用 `Let's Encrypt` 与 `Certbot` 为例，介绍申请、使用及自动续期流程。

### 安装 `Certbot`

`Certbot` 官网地址：[https://certbot.eff.org/](https://certbot.eff.org/)

在 `Ubuntu` / `Debian` 系统下可直接安装（其他发行版或 `snap` 安装方式请参见官网文档）：

```bash
sudo apt-get update
sudo apt-get install certbot
```

### 申请证书

使用以下命令申请证书（`--standalone` 模式会临时监听 `80` 端口完成 `http-01` 域名验证）：

```bash
certbot certonly --standalone -d 申请域名 --staple-ocsp -m 邮箱地址 --agree-tos
```

执行示例：

```text
root@ip-172-31-41-204:~# certbot certonly --standalone -d goframe.org --staple-ocsp -m john@goframe.org --agree-tos
Saving debug log to /var/log/letsencrypt/letsencrypt.log
Plugins selected: Authenticator standalone, Installer None
Starting new HTTPS connection (1): acme-v02.api.letsencrypt.org
Obtaining a new certificate
Performing the following challenges:
http-01 challenge for goframe.org
Waiting for verification...
Cleaning up challenges

IMPORTANT NOTES:
 - Congratulations! Your certificate and chain have been saved at:
   /etc/letsencrypt/live/goframe.org/fullchain.pem
   Your key file has been saved at:
   /etc/letsencrypt/live/goframe.org/privkey.pem
```

默认情况下，证书链和私钥文件保存在 `/etc/letsencrypt/live/<域名>/` 目录下：

```text
/etc/letsencrypt/live/goframe.org/fullchain.pem
/etc/letsencrypt/live/goframe.org/privkey.pem
```

### 使用证书

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("来自于HTTPS的：哈喽世界！")
	})
	s.EnableHTTPS(
		"/etc/letsencrypt/live/goframe.org/fullchain.pem",
		"/etc/letsencrypt/live/goframe.org/privkey.pem",
	)
	s.Run()
}
```

### 证书续期

`Let's Encrypt` 证书默认有效期为 `90` 天，到期前可通过以下命令续期：

```bash
certbot renew
```

示例 1：结合 `crontab` 定时续期，并在证书更新后向已开启 [平滑重启特性](https://goframe.org/docs/web/senior-hot-reload) 的 `GoFrame` 服务发送 `SIGUSR1` 信号平滑重载：

```cron
# 每天尝试续期一次，成功后平滑重启 GoFrame WebServer
0 3 * * * certbot renew --quiet --renew-hook "kill -SIGUSR1 $(pidof 进程名称)"
```

示例 2：若由前置 `nginx` 统一管理 TLS 终结，可配合 `crontab` 定时续期并重新加载 `nginx`：

```cron
# 每天尝试续期一次，证书续期需要先暂停占用 80 端口的服务
0 3 * * * service nginx stop && certbot renew --quiet --renew-hook "service nginx start"
5 3 * * * service nginx start
```
