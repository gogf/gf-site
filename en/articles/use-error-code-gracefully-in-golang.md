---
title: "How to Use Error Codes Gracefully in Go Development"
url: "https://goframe.org/en/articles/use-error-code-gracefully-in-golang"
markdown_url: "https://goframe.org/en/articles/use-error-code-gracefully-in-golang.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Community"
category: "Community / 社区投稿"
published: "2025-03-11"
updated: "2026-12-18"
description: "This article explores the evolution, use cases, and best practices of error codes, along with practical guidance using GoFrame's gerror component."
keywords: ["goframe", "error code", "gerror", "error handling", "go", "best practices"]
---

# How to Use Error Codes Gracefully in Go Development

## Evolution of Error Codes

The concept of error codes dates back to the early days of computing systems. At the operating system level, error codes typically exist as integers, such as return values and `errno` in `Unix` systems.

### From Operating System to Application Layer

In `Unix/Linux` systems, error codes exist in the form of `errno`, where each code corresponds to a specific error condition, such as `ENOENT` (file does not exist) and `EPERM` (permission denied). This error code mechanism laid the foundation for later application development.

### HTTP Status Codes

With the rise of the `Web`, the `HTTP` protocol introduced status codes such as `200 OK`, `404 Not Found`, and `500 Internal Server Error`. These status codes became the standard for error handling in `Web` applications.

### Microservice Error Codes

In microservice architectures, error codes have become more complex and structured. Modern systems typically adopt multi-level error code structures containing service identifiers, module identifiers, and specific error codes.

## Why Use Error Codes

In modern software development, error codes have become an indispensable component. There are several key reasons to use error codes:

### 1. Standardized Error Handling

- **Systematic Error Identification**: Error codes allow systems to quickly identify and classify errors without parsing error message text.

    ```go
    // Use error codes for conditional checks
    if err := doSomething(); err != nil {
        if code := gerror.Code(err); code == CodeUserNotFound {
            // Handle user not found
        } else if code == CodePermissionDenied {
            // Handle permission denied
        }
    }
    ```

- **Automated Processing**: Automated error handling and monitoring strategies can be implemented based on error codes.

  ```go
  // Error handling in middleware
  func ErrorHandlerMiddleware(r *ghttp.Request) {
      r.Middleware.Next()
      if err := r.GetError(); err != nil {
          code := gerror.Code(err)
          // Categorize and handle based on error code
          switch code {
          case CodeUnauthorized:
              r.Response.WriteStatus(http.StatusUnauthorized)
          case CodeForbidden:
              r.Response.WriteStatus(http.StatusForbidden)
          default:
              r.Response.WriteStatus(http.StatusInternalServerError)
          }
          // Log the error
          g.Log().Error(r.Context(), err)
      }
  }
  ```

### 2. Internationalization Support

- **Language Independence**: Error codes can be mapped to error messages in different languages, enabling internationalization.

  ```go
  // Middleware implementation using gi18n
  func ErrorI18nMiddleware(r *ghttp.Request) {
      r.Middleware.Next()
      // Get error
      if err := r.GetError(); err != nil {
          // Get error code
          code := gerror.Code(err)
          // Get requested language
          lang := r.GetHeader("Accept-Language")
          if lang == "" {
              lang = "en-US" // Default language
          }
          ctx := gi18n.WithLanguage(r.Context(), lang)
          // Retrieve localized error message using gi18n
          message := gi18n.Translate(ctx, code)
          // Return standard response
          r.Response.WriteJson(ghttp.DefaultHandlerResponse{
              Code:    code,
              Message: message,
          })
      }
  }
  ```

### 3. Interface Contract

- **Frontend-Backend Consistency**: Error codes serve as a standard protocol for frontend-backend interaction, ensuring interface consistency. The frontend can trigger different UI behaviors based on the error codes returned by the backend. For example, in the snippet below, the frontend redirects the user to the login flow upon receiving the "user not logged in" error code.
  ```json
  // API response format
  {
      "code": 1001,
      "message": "User not logged in",
      "data": null
  }
  ```

- **Version Compatibility**: Error codes help maintain `API` version compatibility even when error message wording changes.

### 4. Security Considerations

- **Sensitive Information Hiding**: Error codes help hide sensitive details and prevent exposing internal implementation details—such as raw database SQL execution errors—to end users.

- **Preventing Information Leakage**: Returning raw stack traces directly can leak system internals such as architecture, file paths, and source line numbers; using error codes prevents this.

## Integer vs. String Error Codes

There are two common types of error codes: **Integer** and **String**. In `Go` development, choosing between integer and string error codes depends on specific scenarios and requirements. Below are guiding principles and best practices.

### 1. Integer Error Codes

Integer error codes are the most common choice. In traditional communication systems, integer error codes were favored primarily to reduce network bandwidth overhead. They offer the following characteristics:

- **Performance Advantage**: Integer comparisons are faster than string comparisons, improving performance in scenarios with frequent error code checks.
- **Storage Efficiency**: Integers occupy less memory, making them better suited for storing large numbers of error codes.
- **Compatibility**: Integer error codes are easier to integrate and interoperate with external systems.
- **Sortability**: Integer error codes can be easily sorted and checked by range.

```go
// Integer error code example
// Using gcode efficiently maintains mappings between integer codes and string descriptions
var (
    CodeSuccess       = gcode.New(0, "success", nil)
    CodeUserNotLogin  = gcode.New(10001, "user not login", nil)
    CodeUserNotFound  = gcode.New(10002, "user not found", nil)
)

func HandleError(err error) {
    if code := gerror.Code(err); code == CodeUserNotLogin {
        // Handle invalid input
    }
}
```

**Suitable Scenarios**:
- High-performance systems
- Scenarios requiring integration with external systems
- Scenarios requiring storage of a large number of error codes

### 2. String Error Codes

String error codes also have distinct advantages in certain scenarios:

- **Readability**: String error codes are more descriptive, making them easier for developers to understand and debug.
- **Flexibility**: They can carry richer semantic information such as module names and error categories.
- **Extensibility**: No need to pre-allocate numeric ranges for every error code, making them well suited for rapid iteration.

```go
// String error code example
// Ignore the integer code parameter when using gcode
// Use the string message field as the error code, with optional detail metadata
var (
    ErrInvalidEmail = gcode.New(0, "user.invalid_email", nil)
    ErrUserBlocked  = gcode.New(0, "user.blocked", nil)
)

func ValidateUser(user User) error {
    if !isValidEmail(user.Email) {
        return gerror.NewCode(ErrInvalidEmail)
    }
    return nil
}
```

**Suitable Scenarios**:
- Scenarios requiring high readability and descriptiveness
- Rapid prototyping and iteration
- Scenarios needing flexible error code expansion

### 3. Selection Guidelines

When choosing an error code type, you can follow this decision tree:

1. Do you need to integrate with other systems?
   - Yes → Prefer integer error codes
   - No → Proceed to the next step
2. Do you have high-performance requirements?
   - Yes → Prefer integer error codes
   - No → Proceed to the next step
3. Do you need rapid iteration and flexible expansion?
   - Yes → Prefer string error codes
   - No → Proceed to the next step
4. Do you prioritize better readability?
   - Yes → Prefer string error codes
   - No → Choose integer error codes

### 4. Best Practices

- **Consistency**: Keep error code types consistent within the same project.
- **Documentation**: Maintain thorough documentation regardless of which type you choose.
- **Conversion Mechanism**: Provide conversion utilities when both types need to be supported.
- **Performance Testing**: Run benchmarks in performance-sensitive scenarios to validate your choice.

## Comparison of Go Error Handling Patterns

### 1. Predefined Error Variables (Sentinel Errors)

A pattern that uses predefined error variables to represent specific error conditions. This pattern is simple and explicit, making it well suited for simple errors in foundational libraries.

```go
// Define a sentinel error
var ErrNotFound = errors.New("not found")

// Usage example
func FindUser(id int) (*User, error) {
    user, exists := users[id]
    if !exists {
        return nil, ErrNotFound
    }
    return user, nil
}
```

**Advantages**:
- Simple and easy to use
- Straightforward error checking (`err == ErrNotFound`)

**Disadvantages**:
- Lacks contextual information
- Difficult to extend and compose

**Suitable Scenarios**: Foundational libraries, simple error cases

### 2. Custom Error Types

Carrying richer error information by defining concrete error types. This pattern fits complex business errors that need to pass additional context.

```go
// Define a custom error type
type NotFoundError struct {
    Resource string
    ID       int
}

func (e *NotFoundError) Error() string {
    return fmt.Sprintf("%s with ID %d not found", e.Resource, e.ID)
}

// Usage example
func FindOrder(id int) (*Order, error) {
    order, exists := orders[id]
    if !exists {
        return nil, &NotFoundError{Resource: "order", ID: id}
    }
    return order, nil
}
```

**Advantages**:
- Carries rich contextual information
- Supports type assertions and error classification

**Disadvantages**:
- Type assertions and type checks can be verbose
- Requires defining many error types

**Suitable Scenarios**: Complex business errors and scenarios requiring structured context propagation

### 3. `pkg/errors` Wrapping

Implementing error wrapping and stack tracing via the third-party `pkg/errors` library, suitable for scenarios that need error traceability.

```go
// Error wrapping example
func ProcessOrder(orderID int) error {
    order, err := FindOrder(orderID)
    if err != nil {
        return errors.Wrap(err, "failed to process order")
    }
    // ...
}

// Usage example
func main() {
    err := ProcessOrder(123)
    if err != nil {
        fmt.Printf("%+v\n", err) // Print full stack trace
    }
}
```

**Advantages**:
- Preserves full error stack traces
- Supports chained error tracing

**Disadvantages**:
- Introduces a third-party dependency
- Adds extra memory overhead

**Suitable Scenarios**: Scenarios requiring error tracing and debugging

### 4. `gerror` Error Code System

The `gerror` error code system is the structured error-handling mechanism provided by the `GoFrame` framework. It offers flexible and rich error-handling capabilities designed for enterprise application development.

```go
// Error code definition
var (
    CodeOrderNotFound = gcode.New(2001, "order not found", nil)
)

// Usage example
func GetOrder(orderID int) (*Order, error) {
    order, exists := orders[orderID]
    if !exists {
        return nil, gerror.NewCode(CodeOrderNotFound)
    }
    return order, nil
}

// Error handling
func HandleError(err error) {
    if code := gerror.Code(err); code == CodeOrderNotFound {
        // Handle order not found
    }
}
```

**Advantages**:
- Structured error handling
- Supports error code categorization and management
- Preserves full error stack traces
- Supports chained error tracing

**Disadvantages**:
- Requires framework integration
- Adds extra memory overhead

**Suitable Scenarios**: Error tracing and debugging, enterprise application development, and unified error management

## Engineering Management of Error Codes

Taking the official project structure recommended by `GoFrame` as an example:
- Error codes specific to a business module should be maintained within that business module itself. For example:
    - **User**-related error codes are maintained in `logic/user/user_errcode.go`.
    - **Order**-related error codes are maintained in `logic/order/order_errcode.go`.
- **Common** error codes are maintained in `logic/errcode/errcode.go` so they can be reused across business modules.

### 1. Monolithic Project

```text
project
├── api             # API definitions
├── internal        # Internal implementation
│   ├── logic       # Business logic
│   │   ├── errcode # Common error code definitions
│   │   ├── user
│   │   └── order
...
```

### 2. Monorepo Project

```text
monorepo
├── app         # Services directory
│   ├── app1    # Service 1
│   ├── app2    # Service 2
├── utility     # Utility packages
│   ├── errcode # Common error code definitions
│   ├── utils   # Common utility functions
...
```

Note that in `GoFrame`'s monorepo layout, the `utility` directory does not enforce a strict separation between business and non-business code.
We recommend an evolutionary architecture approach, allowing project maintainers to organize and separate packages as needed.

## Best Practices for Error Codes

Designing a solid error code system is vital for project maintainability and extensibility. Below are practical best practices.

### 1. Error Code Design Principles

- **Uniqueness**: Every error code should be unique to prevent conflicts and ambiguity.

- **Readability**: Error codes should carry clear semantics so developers can easily understand and remember them.

- **Layered Structure**: Use a hierarchical error code format such as "service-module-error". For example:
  ```go
  Error code format: AABBBCCC
  AA: Service identifier, e.g., 10 for the user service
  BBB: Module identifier, e.g., 001 for the authentication module
  CCC: Specific error code, e.g., 001 for user not logged in
  Example: 10001001 represents a "user not logged in" error in the authentication module of the user service
  ```

- **Extensibility**: The error code hierarchy should leave ample room for future expansion.

### 2. Error Code Categorization and Definition

In `GoFrame` projects, error codes can be organized into layers and maintained across categorized source files.
We only need to define and maintain error codes—**defining concrete global error objects is not recommended** for the following reasons:
- Error codes have a one-to-many relationship with error objects; different error objects can carry different formatted messages, for example: ```gerror.NewCodef(1001, `user "%s" not found`, userName)```.
- Error objects should be created dynamically at runtime so they capture the complete call stack at the exact error site, facilitating chained tracing and debugging.
- Error codes propagate naturally across service boundaries and architectural layers, whereas error objects only exist within a single process.
- Of course, for error objects returned by lower-level libraries without error codes, checking sentinel error objects still makes sense—for example, `errors.Is(err, sql.ErrNoRows)`. Developers should choose the right approach for each case.

Below is an example of how to organize error code files and define error codes using `gcode` to maintain mappings between integer codes and string descriptions:

```go
// internal/logic/errors/errors_code.go

// System-level error codes
var (
    CodeSuccess       = gcode.New(0, "success", nil)          // Success
    CodeUnknownError  = gcode.New(1, "unknown", nil)          // Unknown error
    CodeNotAuthorized = gcode.New(401, "not authorized", nil) // Unauthorized
    CodeForbidden     = gcode.New(403, "forbidden", nil)      // Forbidden
    CodeNotFound      = gcode.New(404, "not found", nil)      // Resource not found
    CodeServerError   = gcode.New(500, "internal error", nil) // Internal server error
    // ...
)
```

```go
// internal/logic/errors/errors_code_user.go

// User module error codes (10xx)
var (
    CodeUserNotFound    = gcode.New(1001, "user not found", nil)   // User not found
    CodePasswordInvalid = gcode.New(1002, "invalid password", nil) // Invalid password
    CodeTokenExpired    = gcode.New(1003, "token expired", nil)    // Token expired
    CodeUserDisabled    = gcode.New(1004, "user disabled", nil)    // User disabled
    CodeUserExists      = gcode.New(1005, "user exists", nil)      // User already exists
    // ...
)
```

```go
// internal/logic/errors/errors_code_order.go

// Order module error codes (20xx)
var (
    CodeOrderNotFound  = gcode.New(2001, "order not found", nil) // Order not found
    CodeOrderPaid      = gcode.New(2002, "order paid", nil)      // Order already paid
    CodeOrderCancelled = gcode.New(2003, "order cancelled", nil) // Order cancelled
    CodePaymentFailed  = gcode.New(2004, "payment failed", nil)  // Payment failed
    // ...
)
```

### 3. Practical Usage Example

Creating and handling errors in business logic:

```go
// internal/logic/user/user.go

// Login handles user login
func (l *User) Login(ctx context.Context, username, password string) (string, error) {
    // Check if the user exists
    user, err := l.GetUserByUsername(ctx, username)
    if err != nil {
        return "", err
    }
    if user == nil {
        return "", gerror.NewCode(errors.CodeUserNotFound)
    }
    // Validate password
    if !l.validatePassword(password, user.Password) {
        return "", gerror.NewCode(errors.CodePasswordInvalid)
    }
    // Generate token
    token, err := l.generateToken(user.Id)
    if err != nil {
        return "", gerror.Wrap(err, "generate token failed")
    }
    return token, nil
}
```

### 4. Unified Error Handling at the `API` Layer

Implement API handlers in the controller and return errors directly:

```go
// api/user/v1/user.go

// LoginReq defines the login request
type LoginReq struct {
    g.Meta `path:"/user/login" method:"post" tags:"user" summary:"User login"`
    Username string `v:"required#Username cannot be empty"`
    Password string `v:"required#Password cannot be empty"`
}

// LoginRes defines the login response
type LoginRes struct {
    Token string `json:"token"`
}
```

```go
// internal/controller/user/user.go

// Login handles the user login endpoint
func (c *Controller) Login(ctx context.Context, req *v1.LoginReq) (*v1.LoginRes, error) {
    token, err := c.user.Login(ctx, req.Username, req.Password)
    if err != nil {
        return nil, err
    }
    return &v1.LoginRes{Token: token}, nil
}
```

Intercept errors in middleware to wrap and return a uniform response:

```go
// internal/logic/middleware/middleware_response.go

// Unified response and error interception in middleware
func (l *Logic) Response(r *ghttp.Request) {
    r.Middleware.Next()
    var (
        err  = r.GetError()
        res  = r.GetHandlerResponse()
        msg  = err.Error()
        code = gerror.Code(err)
    )
    r.Response.WriteJson(ghttp.DefaultHandlerResponse{
        Code:    code.Code(),
        Message: msg,
        Data:    res,
    })
}
```

## Error Code Practices in Distributed Systems

### 1. Cross-Service Error Propagation

In microservice architectures, error codes must traverse service boundaries:

```go
// Error code propagation example
type RpcError struct {
    Code    int    `json:"code"`
    Message string `json:"message"`
    Service string `json:"service"`
}

func WrapRpcError(code int, service string) error {
    return gerror.NewCode(code, gerror.Map{
        "service": service,
    })
}

// Gateway-layer error handling
func HandleUpstreamError(err error) {
    if gerror.HasCode(err, CodeServiceUnavailable) {
        // Trigger circuit breaker
        circuitBreaker.Trip()
    }
}
```

### 2. Error Codes and Retry Strategies

Design intelligent retry policies based on error code ranges:

| Error Code Range | Retry Strategy | Wait Time |
| ---------------- | -------------- | --------- |
| `500-599` | Exponential backoff retry `3` times | `100ms, 1s, 10s` |
| `400-499` | No retry | - |
| `100-199` | Immediate retry up to `5` times | `50ms` |
