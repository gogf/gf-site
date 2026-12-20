---
title: "HTTPS & TLS"
url: "https://goframe.org/en/docs/web/senior-https"
markdown_url: "https://goframe.org/en/docs/web/senior-https.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to building and configuring HTTPS and TLS services in GoFrame. Covers exact signatures and YAML options for EnableHTTPS, SetTLSConfig, SetHTTPSAddr, SetHTTPSPort, and GetListenedHTTPSPort, generating self-signed OpenSSL certificates, serving HTTP and HTTPS from a single server, loading certificates embedded via gres, dynamic certificate hot reloading with GetCertificate (v2.10.3+), and obtaining free certificates from Let's Encrypt."
keywords: ["GoFrame", "GoFrame Framework", "HTTPS", "TLS", "EnableHTTPS", "SetTLSConfig", "SetHTTPSAddr", "SetHTTPSPort", "GetListenedHTTPSPort", "GetCertificate", "Dynamic Certificate Reload", "gres Resource Packing", "Certbot", "Let's Encrypt", "SSL Certificate", "ghttp"]
---

# HTTPS & TLS

## Core Methods & Configuration

Enabling `HTTPS` and customizing `TLS` in `GoFrame` is straightforward. `ghttp.Server` provides the following core methods (none of them return an `error`; if a certificate or key file passed to `EnableHTTPS` cannot be found, the server logs a fatal error and exits):

```go
func (s *Server) EnableHTTPS(certFile, keyFile string, tlsConfig ...*tls.Config)
func (s *Server) SetTLSConfig(tlsConfig *tls.Config)
func (s *Server) SetHTTPSAddr(address string)
func (s *Server) SetHTTPSPort(port ...int)
func (s *Server) GetListenedHTTPSPort() int
```

Method and configuration reference:

| Method | `config.yaml` Key | Description |
| --- | --- | --- |
| `EnableHTTPS(certFile, keyFile, tlsConfig...)` | `httpsCertPath` / `httpsKeyPath` | Configures certificate and private key paths and enables `HTTPS`; accepts an optional 3rd `*tls.Config` parameter and supports certificates packed into `gres` |
| `SetTLSConfig(tlsConfig)` | — (Go code only) | Directly supplies a custom `*tls.Config` and enables `HTTPS`, supporting dynamic certificate loading/reloading via `GetCertificate` without static certificate files |
| `SetHTTPSAddr(address)` | `httpsAddr` | Sets the `HTTPS` listening address (e.g., `":443"`, `"0.0.0.0:8443"`); multiple addresses are separated by `,` |
| `SetHTTPSPort(port...)` | `httpsAddr` | Sets one or more `HTTPS` listening ports; pass `0` to bind a random free port |
| `GetListenedHTTPSPort()` | — | Returns the actual listened `HTTPS` port (especially useful with random port `SetHTTPSPort(0)`) |

## Basic HTTPS Service

### Preparation

For local testing, you can generate a self-signed certificate and private key using `openssl`:

1. Generate an `RSA` private key:

    ```shell
    openssl genrsa -out server.key 2048
    ```

    (Optional) Or generate an `ECDSA` private key:

    ```shell
    openssl ecparam -genkey -name secp384r1 -out server.key
    ```

2. Generate a self-signed certificate from the key:

    ```shell
    openssl req -new -x509 -key server.key -out server.crt -days 365
    ```

3. (Optional) Extract the public key file from the private key:

    ```shell
    openssl rsa -in server.key -out server.key.public
    ```

`openssl` supports many algorithms and flags; consult `man openssl` for full details. Below is a sample terminal session on `Ubuntu`:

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

During certificate creation, you can press Enter to leave prompts blank or fill in values as needed.

### Example Code

Start a standalone `HTTPS` server using the generated certificate and key files:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("Hello world from HTTPS!")
	})
	s.EnableHTTPS("server.crt", "server.key")
	s.SetPort(8199)
	s.Run()
}
```

When only `HTTPS` is enabled and neither `SetHTTPSPort` nor `SetHTTPSAddr` is called, `Server` automatically uses the port configured by `SetPort(8199)` (or `SetAddr`) for `HTTPS` (defaulting to `:443` if neither is set). When serving both `HTTP` and `HTTPS` simultaneously, configure their ports separately via `SetPort`/`SetAddr` and `SetHTTPSPort`/`SetHTTPSAddr`.

Visit [https://127.0.0.1:8199/](https://127.0.0.1:8199/) in your browser:

![](https://goframe.org/markdown/5dc4bd89fa1808fd5bd803fbb51d8436.png)

Because the locally generated certificate is self-signed rather than issued by a browser-trusted Certificate Authority (CA), the browser displays a security warning.

![](https://goframe.org/markdown/cf2c20d3a4af3e5f3efe850b5fa89bc1.png)

Click `Advanced` -> `Proceed to 127.0.0.1 (unsafe)` to view the response:

![](https://goframe.org/markdown/725593f084b193851698d89a35a2bc40.png)

## Serving Both `HTTPS` and `HTTP` on One Server

In many deployments, a single service needs to accept both `HTTP` and `HTTPS` traffic with identical routing logic. `ghttp.Server` natively supports listening on both protocols within a **single `Server` instance**:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("You can see this content through both HTTP and HTTPS!")
	})
	s.EnableHTTPS("server.crt", "server.key")
	s.SetHTTPSPort(443)
	s.SetPort(80)
	s.Run()
}
```

After starting the server, both [http://127.0.0.1/](http://127.0.0.1/) and [https://127.0.0.1/](https://127.0.0.1/) serve the same content (binding privileged ports `80` and `443` requires `root`/administrator privileges on most systems; use ports like `8080` and `8443` for unprivileged local testing).

When using ephemeral ports (`s.SetPort(0)` and `s.SetHTTPSPort(0)`) or inspecting runtime ports, call `s.GetListenedPort()` for the `HTTP` port and `s.GetListenedHTTPSPort()` for the `HTTPS` port.

## Advanced Usage

### Packing Certificates into `gres` Resource Manager

`EnableHTTPS` resolves certificate and key paths in the following order:

1. Direct filesystem path (`gfile.RealPath`)
2. Relative to the current working directory (`gfile.Pwd()`)
3. Relative to the `main` package directory (`gfile.MainPkgPath()`)
4. **`gres` built-in resource manager** (`gres.Contains(certFile)`)

If you bundle your certificate directory (for example `resource/certs`) into the binary with `gf pack` and import the generated `packed` package, simply pass the packed resource paths to `EnableHTTPS`. GoFrame automatically loads them from memory via `tls.X509KeyPair(gres.GetContent(certFile), gres.GetContent(keyFile))`, enabling single-binary deployment.

### Custom `TLSConfig` & Dynamic Certificate Loading / Hot Reload

When you need to enforce a minimum TLS version, enable mutual TLS (mTLS), serve SNI multi-domain certificates, or **dynamically load/hot-reload certificates without restarting the process** (e.g., via `ACME` or file watchers), call `s.SetTLSConfig(...)` directly or pass the optional 3rd `tlsConfig` argument to `s.EnableHTTPS(certFile, keyFile, tlsConfig)`.

:::tip
Starting with `GoFrame v2.10.3` (#4789), when a custom `*tls.Config` provides a `GetCertificate` callback, `CreateListenerTLS` skips loading static `certFile`/`keyFile` pairs. You can enable `HTTPS` purely with `s.SetTLSConfig(&tls.Config{GetCertificate: ...})` without needing static certificate file paths.
:::

The example below uses `SetTLSConfig` with `GetCertificate` to support zero-downtime certificate reloading while enforcing `TLS 1.2` or higher:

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
	// Call holder.Load(...) again from a cron job or file watcher to hot-reload certificates seamlessly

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

### Enabling HTTPS via Configuration File

You can also configure static certificate paths and HTTPS listening addresses in `config.yaml`:

```yaml
server:
  address:       ":80"
  httpsAddr:     ":443"
  httpsCertPath: "/etc/letsencrypt/live/goframe.org/fullchain.pem"
  httpsKeyPath:  "/etc/letsencrypt/live/goframe.org/privkey.pem"
```

## Using `Let's Encrypt` Free Certificates

Popular free trusted `SSL/TLS` certificate authorities and providers include:

1. `Let's Encrypt`: [https://letsencrypt.org/](https://letsencrypt.org/)
2. `ZeroSSL`: [https://zerossl.com/](https://zerossl.com/)
3. `Cloudflare SSL`: [https://www.cloudflare.com/](https://www.cloudflare.com/)
4. Free `DV SSL` certificates offered by major cloud providers (e.g., Tencent Cloud, Alibaba Cloud)

The sections below walk through obtaining, using, and renewing a free `Let's Encrypt` certificate on `Ubuntu` with `Certbot`.

### Install `Certbot`

`Certbot` official website: [https://certbot.eff.org/](https://certbot.eff.org/)

On `Ubuntu` / `Debian`, install directly via `apt` (see the official documentation for `snap` or other OS instructions):

```bash
sudo apt-get update
sudo apt-get install certbot
```

### Apply for a Certificate

Run the following command (`--standalone` temporarily binds port `80` for `http-01` domain validation):

```bash
certbot certonly --standalone -d your.domain.com --staple-ocsp -m you@example.com --agree-tos
```

Example output:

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

By default, the full certificate chain and private key are saved under `/etc/letsencrypt/live/<domain>/`:

```text
/etc/letsencrypt/live/goframe.org/fullchain.pem
/etc/letsencrypt/live/goframe.org/privkey.pem
```

### Use the Certificate

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("Hello world from HTTPS!")
	})
	s.EnableHTTPS(
		"/etc/letsencrypt/live/goframe.org/fullchain.pem",
		"/etc/letsencrypt/live/goframe.org/privkey.pem",
	)
	s.Run()
}
```

### Certificate Renewal

`Let's Encrypt` certificates are valid for `90` days and can be renewed via:

```bash
certbot renew
```

Example 1: Use `crontab` to attempt daily renewal and trigger a graceful reload on a `GoFrame` server with [Graceful Restart](https://goframe.org/en/docs/web/senior-hot-reload) enabled via `SIGUSR1`:

```cron
# Attempt renewal daily and gracefully reload the GoFrame WebServer upon renewal
0 3 * * * certbot renew --quiet --renew-hook "kill -SIGUSR1 $(pidof process_name)"
```

Example 2: If TLS is terminated by a front-end `nginx` proxy, schedule automatic renewal with a fallback start command:

```cron
# Attempt renewal daily, temporarily stopping nginx to free port 80
0 3 * * * service nginx stop && certbot renew --quiet --renew-hook "service nginx start"
5 3 * * * service nginx start
```
