---
title: "2.4 Business Optimization"
url: "https://goframe.org/en/course/starbook/register-optimization"
markdown_url: "https://goframe.org/en/course/starbook/register-optimization.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第二章-用户注册"
published: "2024-11-24"
updated: "2026-12-18"
description: "Covers four key optimizations for the StarBook user registration workflow: enabling gvalid validation via the v struct tag on request business fields with i18n customization (including alpha, alpha-dash, alpha-num, lowercase, numeric, and uppercase rules), preventing duplicate usernames with code checks and unique database indexes, hashing passwords with gmd5, and refactoring Logic parameters into RegisterInput."
keywords: ["GoFrame", "GoFrame Framework", "Registration Optimization", "Parameter Validation", "gvalid", "Username Validation", "Password Encryption", "gmd5", "i18n Localization", "validation.toml", "alpha-dash", "Unique Index", "Struct Refactoring", "Validation Rules", "Password Security", "RegisterInput"]
---

# 2.4 Business Optimization

There are several important issues to optimize in the current registration workflow:
- Request parameters are not validated, so empty or arbitrary values can still be inserted into the database. Username, password, and email should all be required with sensible validation rules—for example, password length between `6` and `16` characters, and email matching `xx@xx.xx`.
- Duplicate usernames should be prohibited.
- Passwords must never be stored in plain text and should be hashed before saving.
- `logic/Register` accepts too many individual parameters, which hurts readability and maintainability; user fields should be grouped into an input struct instead.

## Parameter Validation
---
`GoFrame` provides built-in parameter validation powered by the `gvalid` component. Simply add the `v` (or full `valid`) struct tag to the **business fields of the request struct** to enable automatic validation. Note that the `v` tag belongs on concrete parameter fields such as `Username`, `Password`, and `Email`, whereas the embedded `g.Meta` field declares endpoint metadata such as `path` and `method`.

*api/users/v1/users.go*
```go
package v1

import "github.com/gogf/gf/v2/frame/g"

type RegisterReq struct {
	g.Meta   `path:"users/register" method:"post"`
	Username string `json:"username" v:"required|length:3,12"`
	Password string `json:"password" v:"required|length:6,16"`
	Email    string `json:"email" v:"required|email"`
}

type RegisterRes struct {
}
```

Multiple validation rules are separated by `|`: `required` marks the field as mandatory, `length:3,12` restricts the length to `3–12` characters, and `email` accepts only valid email addresses. All built-in validation rules are documented in the [Developer's Manual](https://goframe.org/en/docs/core/gvalid-rules).

Test with an empty username request:

```bash
$ curl -X POST http://127.0.0.1:8000/v1/users/register -H "Content-Type: application/json" -d "{\"password\":\"123456\", \"email\":\"tyyn1022@gmail.com\"}"

{
    "code":51,
    "message":"The Username field is required",
    "data":null
}
```

`The Username field is required` tells us that the username cannot be empty.

If you want to customize or localize these validation messages, you can configure them using the framework's `i18n` component.

### Parameter Validation i18n
Refer to the [GitHub source example](https://github.com/gogf/gf/blob/master/util/gvalid/testdata/i18n/en/validation.toml) and place your language file under `manifest/i18n/<lang>/validation.toml` (for example, `manifest/i18n/en/validation.toml`, or `manifest/i18n/zh-CN/validation.toml` for Chinese). The template below includes the built-in rules available in `GoFrame v2.10.x`, such as `alpha`, `alpha-dash`, `alpha-num`, `lowercase`, `numeric`, and `uppercase`:

*manifest/i18n/en/validation.toml*
```toml
"gf.gvalid.rule.required"             = "{field} field cannot be empty"
"gf.gvalid.rule.required-if"          = "{field} field cannot be empty"
"gf.gvalid.rule.required-if-all"      = "{field} field cannot be empty"
"gf.gvalid.rule.required-unless"      = "{field} field cannot be empty"
"gf.gvalid.rule.required-with"        = "{field} field cannot be empty"
"gf.gvalid.rule.required-with-all"    = "{field} field cannot be empty"
"gf.gvalid.rule.required-without"     = "{field} field cannot be empty"
"gf.gvalid.rule.required-without-all" = "{field} field cannot be empty"
"gf.gvalid.rule.alpha"                = "{field} value `{value}` must contain only alphabetic characters"
"gf.gvalid.rule.alpha-dash"           = "{field} value `{value}` must contain only alpha-numeric characters, hyphens, and underscores"
"gf.gvalid.rule.alpha-num"            = "{field} value `{value}` must contain only alpha-numeric characters"
"gf.gvalid.rule.lowercase"            = "{field} value `{value}` must contain only lowercase alphabetic characters"
"gf.gvalid.rule.numeric"              = "{field} value `{value}` must be numeric"
"gf.gvalid.rule.uppercase"            = "{field} value `{value}` must contain only uppercase alphabetic characters"
"gf.gvalid.rule.date"                 = "{field} value `{value}` does not match date format Y-m-d, e.g.: 2001-02-03"
"gf.gvalid.rule.datetime"             = "{field} value `{value}` does not match datetime format Y-m-d H:i:s, e.g.: 2001-02-03 12:00:00"
"gf.gvalid.rule.date-format"          = "{field} value `{value}` does not match the format: {pattern}"
"gf.gvalid.rule.email"                = "{field} value `{value}` is not a valid email address"
"gf.gvalid.rule.phone"                = "{field} value `{value}` is not a valid phone number"
"gf.gvalid.rule.phone-loose"          = "{field} value `{value}` is not a valid phone number"
"gf.gvalid.rule.telephone"            = "{field} value `{value}` is not a valid telephone number"
"gf.gvalid.rule.passport"             = "{field} value `{value}` is not a valid passport format (must start with a letter, contain only letters, digits, and underscores, length 6-18)"
"gf.gvalid.rule.password"             = "{field} value `{value}` is not a valid password format (6-18 visible characters)"
"gf.gvalid.rule.password2"            = "{field} value `{value}` is not a valid password format (6-18 visible characters containing uppercase, lowercase, and digits)"
"gf.gvalid.rule.password3"            = "{field} value `{value}` is not a valid password format (6-18 visible characters containing uppercase, lowercase, digits, and special characters)"
"gf.gvalid.rule.postcode"             = "{field} value `{value}` is not a valid postal code"
"gf.gvalid.rule.resident-id"          = "{field} value `{value}` is not a valid resident ID number"
"gf.gvalid.rule.bank-card"            = "{field} value `{value}` is not a valid bank card number"
"gf.gvalid.rule.qq"                   = "{field} value `{value}` is not a valid QQ number"
"gf.gvalid.rule.ip"                   = "{field} value `{value}` is not a valid IP address"
"gf.gvalid.rule.ipv4"                 = "{field} value `{value}` is not a valid IPv4 address"
"gf.gvalid.rule.ipv6"                 = "{field} value `{value}` is not a valid IPv6 address"
"gf.gvalid.rule.mac"                  = "{field} value `{value}` is not a valid MAC address"
"gf.gvalid.rule.url"                  = "{field} value `{value}` is not a valid URL"
"gf.gvalid.rule.domain"               = "{field} value `{value}` is not a valid domain"
"gf.gvalid.rule.length"               = "{field} value `{value}` length must be between {min} and {max} characters"
"gf.gvalid.rule.min-length"           = "{field} value `{value}` minimum length must be {min}"
"gf.gvalid.rule.max-length"           = "{field} value `{value}` maximum length must be {max}"
"gf.gvalid.rule.size"                 = "{field} value `{value}` length must be {size}"
"gf.gvalid.rule.between"              = "{field} value `{value}` must be between {min} and {max}"
"gf.gvalid.rule.min"                  = "{field} value `{value}` minimum value must be {min}"
"gf.gvalid.rule.max"                  = "{field} value `{value}` maximum value must be {max}"
"gf.gvalid.rule.json"                 = "{field} value `{value}` must be valid JSON"
"gf.gvalid.rule.xml"                  = "{field} value `{value}` must be valid XML"
"gf.gvalid.rule.array"                = "{field} value `{value}` must be an array"
"gf.gvalid.rule.integer"              = "{field} value `{value}` must be an integer"
"gf.gvalid.rule.float"                = "{field} value `{value}` must be a float"
"gf.gvalid.rule.boolean"              = "{field} value `{value}` must be a boolean"
"gf.gvalid.rule.same"                 = "{field} value `{value}` must be the same as field {field1} value `{value1}`"
"gf.gvalid.rule.different"            = "{field} value `{value}` must be different from field {field1} value `{value1}`"
"gf.gvalid.rule.in"                   = "{field} value `{value}` must be within range: {pattern}"
"gf.gvalid.rule.not-in"               = "{field} value `{value}` must not be within range: {pattern}"
"gf.gvalid.rule.enums"                = "{field} value `{value}` must be one of the enum values: {enums}"
"gf.gvalid.rule.regex"                = "{field} value `{value}` does not match regex: {pattern}"
"gf.gvalid.rule.not-regex"            = "{field} value `{value}` must not match regex: {pattern}"
"gf.gvalid.rule.__default__"          = "{field} value `{value}` is invalid"
"CustomMessage"                       = "Custom Error"
"project id must between {min}, {max}"  = "Project ID must be greater than or equal to {min} and less than or equal to {max}"
```

Update `main.go` to set the global `i18n` language (change `"en"` to `"zh-CN"` or any other locale directory you configure under `manifest/i18n/`):

*main.go*
```go
package main

import (
	"errors"

	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"

	"star/internal/cmd"
)

func main() {
	var err error

	// Configure global i18n language
	g.I18n().SetLanguage("en")

	// Check if the database is reachable
	err = connDb()
	if err != nil {
		panic(err)
	}

	cmd.Main.Run(gctx.GetInitCtx())
}

// connDb checks whether the database connection is healthy
func connDb() error {
	err := g.DB().PingMaster()
	if err != nil {
		return errors.New("failed to connect to the database")
	}
	return nil
}
```

Send the request again:

```bash
$ curl -X POST http://127.0.0.1:8000/v1/users/register -H "Content-Type: application/json" -d "{\"password\":\"123456\", \"email\":\"tyyn1022@gmail.com\"}"

{
    "code":51,
    "message":"Username field cannot be empty",
    "data":null
}
```

As you can see, `message` now uses the custom localized prompt from `validation.toml`.

## Prevent Duplicate Usernames
---
Usernames are a primary credential for login. Allowing two accounts with the same username would cause serious logical errors. Therefore, we must check whether the username already exists before inserting into the database, and return an error if it does.

*internal/logic/users/users_register.go*
```go
package users

import (
	"context"

	"github.com/gogf/gf/v2/errors/gerror"

	"star/internal/dao"
	"star/internal/model/do"
)

func (u *Users) Register(ctx context.Context, username, password, email string) error {
	if err := u.checkUser(ctx, username); err != nil {
		return err
	}

	_, err := dao.Users.Ctx(ctx).Data(do.Users{
		Username: username,
		Password: password,
		Email:    email,
	}).Insert()
	if err != nil {
		return err
	}
	return nil
}

func (u *Users) checkUser(ctx context.Context, username string) error {
	count, err := dao.Users.Ctx(ctx).Where("username", username).Count()
	if err != nil {
		return err
	}
	if count > 0 {
		return gerror.New("user already exists")
	}
	return nil
}
```

Test the endpoint:

```bash
$ curl -X POST http://127.0.0.1:8000/v1/users/register -H "Content-Type: application/json" -d "{\"username\":\"oldme\", \"password\":\"123456\", \"email\":\"tyyn1022@gmail.com\"}"

{
    "code":50,
    "message":"user already exists",
    "data":null
}
```

Application-level checks alone are not sufficient under concurrency; add a unique index on the database table to enforce username uniqueness:

```sql
ALTER TABLE users ADD UNIQUE (username);
```

## Password Encryption
---
Storing passwords in plain text is very insecure. A common practice is to hash the password before saving it to the database (for example, using `md5` or `SHA-1`).

Add an `encryptPassword` method to the `Users` struct to handle password hashing:

*internal/logic/users/users.go*
```go
package users

import "github.com/gogf/gf/v2/crypto/gmd5"

type Users struct {
}

func New() *Users {
	return &Users{}
}

func (u *Users) encryptPassword(password string) string {
	return gmd5.MustEncryptString(password)
}
```

The `gmd5` component makes `md5` hashing straightforward. Update the registration logic to call `u.encryptPassword`:

*internal/logic/users/users_register.go*
```go
package users

...

func (u *Users) Register(ctx context.Context, username, password, email string) error {
	if err := u.checkUser(ctx, username); err != nil {
		return err
	}

	_, err := dao.Users.Ctx(ctx).Data(do.Users{
		Username: username,
		Password: u.encryptPassword(password),
		Email:    email,
	}).Insert()
	if err != nil {
		return err
	}
	return nil
}

...
```

Delete the previously inserted test user:

```sql
DELETE FROM users WHERE id = 1;
```

Call the registration endpoint again to verify that the password is stored hashed:

```bash
$ curl -X POST http://127.0.0.1:8000/v1/users/register -H "Content-Type: application/json" -d "{\"username\":\"oldme\", \"password\":\"123456\", \"email\":\"tyyn1022@gmail.com\"}"
```

Result:

| ID  | Username | Password                         | Email              | Created_At          | Updated_At          |
| --- | -------- | -------------------------------- | ------------------ | ------------------- | ------------------- |
| 1   | oldme    | e10adc3949ba59abbe56e057f20f883e | tyyn1022@gmail.com | 2024-11-08 10:36:48 | 2024-11-08 10:36:48 |

## Register Function Optimization
---
Define a `RegisterInput` struct inside the `users` logic package as the input parameter for the `Logic` layer, and refactor `Register` accordingly:

*internal/logic/users/users_register.go*
```go
package users

import (
	"context"

	"github.com/gogf/gf/v2/errors/gerror"

	"star/internal/dao"
	"star/internal/model/do"
)

type RegisterInput struct {
	Username string
	Password string
	Email    string
}

func (u *Users) Register(ctx context.Context, in RegisterInput) error {
	if err := u.checkUser(ctx, in.Username); err != nil {
		return err
	}

	_, err := dao.Users.Ctx(ctx).Data(do.Users{
		Username: in.Username,
		Password: u.encryptPassword(in.Password),
		Email:    in.Email,
	}).Insert()
	if err != nil {
		return err
	}
	return nil
}

func (u *Users) checkUser(ctx context.Context, username string) error {
	count, err := dao.Users.Ctx(ctx).Where("username", username).Count()
	if err != nil {
		return err
	}
	if count > 0 {
		return gerror.New("user already exists")
	}
	return nil
}
```

Update the `Controller` layer to pass `users.RegisterInput`:

*internal/controller/users/users_v1_register.go*
```go
package users

import (
	"context"

	"star/api/users/v1"
	"star/internal/logic/users"
)

func (c *ControllerV1) Register(ctx context.Context, req *v1.RegisterReq) (res *v1.RegisterRes, err error) {
	err = c.users.Register(ctx, users.RegisterInput{
		Username: req.Username,
		Password: req.Password,
		Email:    req.Email,
	})
	return nil, err
}
```
