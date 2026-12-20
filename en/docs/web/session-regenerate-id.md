---
title: "Session - RegenerateId"
url: "https://goframe.org/en/docs/web/session-regenerate-id"
markdown_url: "https://goframe.org/en/docs/web/session-regenerate-id.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Session"
published: "2025-03-17"
updated: "2026-12-18"
description: "A complete guide to regenerating Session IDs with RegenerateId and MustRegenerateId in GoFrame to prevent session fixation attacks. Clearly distinguishes default Cookie mode (automatic Set-Cookie output) from pure Header mode without cookies (explicitly returning newId), with runnable login/info/logout examples and security recommendations."
keywords: ["GoFrame", "GoFrame Framework", "Session Management", "gsession", "RegenerateId", "MustRegenerateId", "Session Fixation", "Session Security", "Set-Cookie", "SessionCookieOutput", "gfsessionid", "User Authentication", "Cookie", "Security Best Practices", "HTTP Server"]
---

# Session - RegenerateId

## Introduction to Session Fixation Attacks

Session fixation is a common web application vulnerability where an attacker hijacks a user's session by forcing the user to authenticate with an attacker-chosen session identifier (`Session ID`). A typical attack proceeds as follows:

1. The attacker obtains a valid `Session ID` (by visiting the target site or via another channel);
2. The attacker tricks the victim into visiting the site with that `Session ID` (for example, via a crafted URL or `XSS`);
3. The victim logs into the application using that preset `Session ID`;
4. After authentication succeeds, the preset `Session ID` becomes bound to the victim's account;
5. The attacker reuses the same `Session ID` to impersonate the victim and access sensitive resources or perform unauthorized actions.

Because the attacker never needs to know the victim's password, session fixation can completely bypass authentication controls.

## Preventing Session Fixation Attacks

The standard defense against session fixation is to regenerate the `Session ID` immediately after a user authenticates (logs in) or undergoes a privilege change. Even if an attacker previously planted a `Session ID`, replacing it upon login invalidates the attacker's identifier.

## `RegenerateId` and `MustRegenerateId`

`GoFrame` provides the `RegenerateId` and `MustRegenerateId` methods on `gsession.Session` to safely rotate session identifiers.

### Implementation Principle

`RegenerateId` performs the following steps:

1. Generates a new `Session ID` via the session's `IdFunc` or the storage's `New` method (falling back to `gsession.NewSessionId()`);
2. Copies the current session data to the new `Session ID` via storage `SetSession`;
3. Optionally deletes the old session data immediately via `RemoveAll` when `deleteOld` is `true`;
4. Updates the current session's `id` to the new `Session ID` and marks the session as `dirty`.

This seamlessly migrates session data while preventing reuse of the old identifier.

### `RegenerateId` Method

- Description: Generates a new `Session ID` for the current session while preserving all existing session data. Recommended immediately after successful login.
- Signature:

```go
RegenerateId(deleteOld bool) (newId string, err error)
```

- Parameters:
  - `deleteOld`: Controls whether the old session data is removed immediately:
    - `true`: Deletes the old session data immediately (recommended);
    - `false`: Keeps the old session data until it expires according to its `TTL`.
- Return Values:
  - `newId`: The newly generated `Session ID`;
  - `err`: Any error encountered during the operation.

### `MustRegenerateId` Method

- Description: Behaves identically to `RegenerateId`, except it panics if an error occurs. Useful when `Session ID` regeneration is mandatory.
- Signature:

```go
MustRegenerateId(deleteOld bool) string
```

- Parameters:
  - `deleteOld`: Same meaning as in `RegenerateId`.
- Return Value:
  - The newly generated `Session ID`.

### Cookie Mode vs. Pure Header Mode Delivery

:::warning
Be sure to distinguish how the new `Session ID` is delivered to clients in Cookie mode versus pure Header mode:

- **Cookie Mode (default, `SessionCookieOutput = true`)**: Once `RegenerateId` updates the session's ID and marks it `dirty`, `ghttp.Server` automatically writes the new `Session ID` into the HTTP **`Set-Cookie`** response header (standard HTTP Cookie mechanism, default cookie name `gfsessionid`). Browsers and cookie-enabled clients automatically send the updated cookie on subsequent requests.
- **Pure Header Mode without Cookies (or `SessionCookieOutput = false`)**: `ghttp.Server` does **not** automatically write the new `Session ID` into a custom response header (such as `gfsessionid`)! If your client does not use cookies and instead submits the `Session ID` via a request header (`r.GetSessionId()` checks the cookie first and falls back to the `SessionIdName` request header when empty), your handler **must capture and return the `newId` from `RegenerateId`**—for example, in the `JSON` response body or via a custom response header (`r.Response.Header().Set(r.Server.GetSessionIdName(), newId)`)—so the client can submit the new ID on subsequent requests.
:::

### Usage Example

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	s := g.Server()

	// Mock login endpoint
	s.BindHandler("/login", func(r *ghttp.Request) {
		username := r.Get("username").String()
		// password := r.Get("password").String()

		// Assume username and password verification succeeds here
		// password ...

		// Store authenticated user information in the Session
		r.Session.MustSet("user", g.Map{
			"username":   username,
			"login_time": gtime.Now(),
		})

		// Important: Regenerate Session ID after login to prevent session fixation attacks.
		// Passing true immediately deletes the old session data.
		// In default Cookie mode (SessionCookieOutput=true), the server automatically sends the new Session ID via Set-Cookie.
		// In pure Header mode without cookies, you must capture newId and return it in the response body or a custom response header.
		newId, err := r.Session.RegenerateId(true)
		if err != nil {
			r.Response.WriteJson(g.Map{
				"code":    500,
				"message": "Failed to regenerate Session ID",
			})
			return
		}

		// Return newId explicitly for clients using pure Header mode
		r.Response.WriteJson(g.Map{
			"code":       0,
			"message":    "Login successful",
			"session_id": newId,
		})
	})

	// Get user info endpoint
	// Browsers send the updated Cookie automatically; pure Header clients must send the new session_id in the request header (default: gfsessionid)
	s.BindHandler("/user/info", func(r *ghttp.Request) {
		user := r.Session.MustGet("user")
		if user.IsNil() {
			r.Response.WriteJson(g.Map{
				"code":    403,
				"message": "Not logged in or session expired",
			})
			return
		}
		r.Response.WriteJson(g.Map{
			"code":    0,
			"message": "Retrieved successfully",
			"data":    user,
		})
	})

	// Logout endpoint
	s.BindHandler("/logout", func(r *ghttp.Request) {
		// Clear all session data
		_ = r.Session.RemoveAll()
		r.Response.WriteJson(g.Map{
			"code":    0,
			"message": "Logout successful",
		})
	})

	s.SetPort(8000)
	s.Run()
}
```

### Security Recommendations

1. **Regenerate `Session ID` After Login**: Always call `RegenerateId` after a user authenticates to defend against session fixation attacks.
2. **Regenerate `Session ID` After Sensitive Operations**: Also consider regenerating the `Session ID` after password updates, role changes, or privilege escalations.
3. **Delete Old Session Data**: Pass `deleteOld = true` to immediately remove the previous session record so the old identifier cannot be reused.
4. **Always Use `HTTPS`**: Transmit session identifiers exclusively over `HTTPS` to prevent eavesdropping or man-in-the-middle hijacking.
5. **Configure Secure `Cookie` Attributes**: Configure `cookieHttpOnly: true`, `cookieSecure: true`, and `cookieSameSite: "lax"` (or `"strict"`) in `ServerConfig` to protect the `Session ID` cookie against `XSS` and `CSRF` attacks. See [Cookie](https://goframe.org/en/docs/web/cookie) for details.
