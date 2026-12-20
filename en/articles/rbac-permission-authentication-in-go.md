---
title: "Adding Complete Permission Authentication to Go Applications"
url: "https://goframe.org/en/articles/rbac-permission-authentication-in-go"
markdown_url: "https://goframe.org/en/articles/rbac-permission-authentication-in-go.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Community"
category: "Community / 社区投稿"
published: "2025-03-17"
updated: "2026-12-18"
description: "Use Go middleware and metadata to implement unified API authorization, and design and build a complete RBAC permission authentication system covering both metadata-based unified middleware and database-driven dynamic permission management."
keywords: ["permission authentication", "RBAC", "GoFrame", "middleware", "metadata", "API authorization", "Go permission management", "access control", "user roles", "API permissions"]
---

# Adding Complete Permission Authentication to Go Applications

## 1. Introduction

In `Web` application development, permission authentication is a vital pillar of system security. A well-designed permission authentication system effectively controls user access to resources, prevents unauthorized operations, and keeps code clean and maintainable. As applications scale and business logic grows more complex, permission management becomes increasingly important and challenging.

This article walks through how to design and implement an efficient permission authentication system using the `GoFrame` framework—without relying on heavy third-party libraries—by leveraging `GoFrame`'s built-in features such as middleware and API metadata. By reading this guide, you will understand the core concepts of permission authentication and learn how to apply these techniques in real-world projects.

## 2. Implementing API Authorization with Middleware

Before designing the dedicated permission authentication module, let's first look at how to achieve unified authorization using middleware. Middleware is a powerful feature in `GoFrame` that allows inserting custom logic at various stages of request handling, making it ideal for cross-cutting concerns such as access control. Implementing authorization through middleware offers greater flexibility and maintainability by cleanly separating authentication logic from business logic.

### 2.1 Traditional Permission Authorization Approach

In traditional `Web` application development, API authorization is typically handled by dividing endpoints into separate route groups and attaching different middleware to each group for permission checks. For example:

```go
func main() {
    s := g.Server()

    // Public endpoints, no authentication required
    s.Group("/public", func(group *ghttp.RouterGroup) {
        group.Bind(
            controller.Login,
            controller.Register,
            // Other public endpoints...
        )
    })

    // Endpoints requiring user login
    s.Group("/api", func(group *ghttp.RouterGroup) {
        // Add JWT authentication middleware
        group.Middleware(middleware.JWTAuth)
        group.Bind(
            controller.User,
            controller.Order,
            // Other endpoints requiring login...
        )
    })

    // Endpoints requiring administrator privileges
    s.Group("/admin", func(group *ghttp.RouterGroup) {
        // Add JWT authentication middleware
        group.Middleware(middleware.JWTAuth)
        // Add administrator permission verification middleware
        group.Middleware(middleware.AdminAuth)
        group.Bind(
            controller.Admin,
            controller.System,
            // Other admin endpoints...
        )
    })

    s.Run()
}
```

This approach has several drawbacks:

1. **Complex route maintenance**: As the number of endpoints grows, you must carefully track which route group each endpoint belongs to.
2. **Inflexible permission levels**: Whenever specific endpoints require special permissions, you may have to create yet another route group.
3. **High maintenance cost**: Adjusting an endpoint's permission level often requires moving it across different route groups.
4. **Code duplication**: Multiple route groups may end up repeating similar middleware definitions.

### 2.2 Metadata-Based Permission Authorization

`GoFrame` provides powerful API metadata management capabilities that significantly improve API maintainability and lower maintenance costs, especially in projects with a large number of endpoints.

The key advantages of metadata management include:

1. **Centralized management**: All metadata for an endpoint is declared in one place, making it easy to maintain and review.
2. **Automatic API documentation generation**: API documentation can be generated automatically from the metadata.
3. **Flexible permission control**: Permission-related rules can be declared directly in endpoint metadata for flexible access control.

#### 2.2.1 API Metadata Management in `GoFrame`

In `GoFrame`, you can declare endpoint metadata using the `g.Meta` struct tag. For example:

```go
type LoginReq struct {
    g.Meta   `path:"/login" method:"post" summary:"User login" tags:"Auth" noAuth:"true"`
    Username string `v:"required#Please enter username" dc:"Username"`
    Password string `v:"required#Please enter password" dc:"Password"`
}

type GetUserProfileReq struct {
    g.Meta `path:"/user/profile" method:"get" summary:"Get user profile" tags:"User"`
    // No parameters required; user ID is retrieved from context
}

type AdminOperationReq struct {
    g.Meta        `path:"/admin/operation" method:"post" summary:"Admin operation" tags:"Admin" role:"admin"`
    OperationType string `v:"required#Please select operation type" dc:"Operation type"`
    // Other parameters...
}
```

In the example above, we defined two permission-related fields in the metadata:

- `noAuth:"true"`: Indicates that this endpoint does not require authentication/authorization.
- `role:"admin"`: Indicates that this endpoint requires the `admin` role to access.

#### 2.2.2 Implementing Permission Authorization with Unified Middleware

With metadata support in place, we can build a single unified middleware to handle permission verification across all endpoints:

```go
func AuthMiddleware(r *ghttp.Request) {
    // Retrieve the current route handler
    handler := r.GetServeHandler()

    // Check if the noAuth metadata tag is set to "true"; if so, skip verification
    noAuth := handler.GetMetaTag("noAuth")
    if noAuth == "true" {
        r.Middleware.Next()
        return
    }

    // Retrieve current user info (from context, JWT, Session, etc.)
    userId := r.GetCtxVar("userId").Int()
    if userId == 0 {
        r.Response.WriteJson(ghttp.DefaultHandlerResponse{
            Code:    errcode.Unauthorized.Code(),
            Message: errcode.Unauthorized.Message(),
        })
        return
    }

    // Check whether a specific role is required
    requiredRole := handler.GetMetaTag("role")
    if requiredRole != "" {
        // Verify whether the user holds the required role
        hasRole, err := checkUserRole(userId, requiredRole)
        if err != nil || !hasRole {
            r.Response.WriteJson(ghttp.DefaultHandlerResponse{
                Code:    errcode.Forbidden.Code(),
                Message: errcode.Forbidden.Message(),
            })
            return
        }
    }

    // Additional permission verification logic...

    // Permission check passed; continue processing the request
    r.Middleware.Next()
}

// Register the global middleware in main
func main() {
    s := g.Server()

    // Register global middleware to intercept all requests
    s.Use(AuthMiddleware)

    // Register all endpoints without separating them into permission-based groups
    s.Group("/api", func(group *ghttp.RouterGroup) {
        group.Bind(
            controller.Login, // Includes unauthenticated login endpoints
            controller.User,  // Includes regular user endpoints
            controller.Admin, // Includes admin endpoints
            // Other controllers...
        )
    })

    s.Run()
}
```

This metadata-driven unified middleware approach provides the following benefits:

1. **Simplified route management**: All endpoints can be registered in the same route group without splitting them by permission tier.
2. **Flexible permission configuration**: Access rules are configured right next to the API definition, making them intuitive to read and maintain.
3. **Lower maintenance overhead**: Changing an endpoint's permissions only requires editing its metadata tag rather than moving routes around.
4. **Code reuse**: All authorization checks live in one middleware, eliminating duplicated logic.
5. **High extensibility**: New authorization strategies can be introduced easily by extending the middleware.

This metadata-based authorization approach works especially well for projects with many endpoints and structured access requirements, significantly boosting development efficiency and code maintainability.

## 3. Building a Permission Authentication System in Practice

In the previous section, we explored a metadata-based unified middleware approach, which works great for straightforward scenarios. However, in real-world enterprise applications, permission requirements are often far more complex and dynamic. Hardcoding roles and permission rules in API metadata comes with several limitations:

1. **Lack of flexibility**: Whenever permission rules need to change dynamically, developers must modify the source code and redeploy the application.
2. **Limited scalability**: As the number of roles and permissions grows, metadata annotations become verbose and difficult to manage.
3. **Inability to meet complex business demands**: Enterprise access control often requires multi-dimensional evaluation based on user attributes, time windows, target resources, and more.
4. **No admin management UI**: Administrators cannot adjust permission assignments dynamically through a management portal and must rely on developers to change code.
5. **Difficult auditing and tracking**: Recording and auditing permission change history is difficult, yet essential in systems with strict compliance requirements.

Therefore, in complex enterprise applications, we need a standalone, database-backed permission authentication module. This enables dynamic permission configuration, fine-grained access control, and full auditability to satisfy enterprise security needs.

Next, we will walk through how to design and implement a complete permission authentication module—including database schema design, core feature implementation, and integration with `GoFrame`.

### 3.1 Database Schema Design

The first step in building a comprehensive permission authentication module is designing a solid database schema. We adopt the Role-Based Access Control (`RBAC`) model—a widely used access control paradigm that decouples users, roles, and permissions, linking users to permissions through roles.

Below are the core database tables in our design:

#### 3.1.1 Permission Table (`auth_permission`)

| Column | Type | Description |
| ------ | ---- | ----------- |
| `id` | `int` | Primary key |
| `auth_key` | `varchar(255)` | Permission key, e.g., `get:/user/{id}` or `custom:permission_name` |
| `name` | `varchar(100)` | Permission name |
| `description` | `varchar(255)` | Permission description |
| `status` | `tinyint` | Status: `0` = disabled, `1` = enabled |
| `created_at` | `datetime` | Creation timestamp |
| `updated_at` | `datetime` | Last updated timestamp |

#### 3.1.2 Role Table (`auth_role`)

| Column | Type | Description |
| ------ | ---- | ----------- |
| `id` | `int` | Primary key |
| `name` | `varchar(50)` | Role name |
| `description` | `varchar(255)` | Role description |
| `status` | `tinyint` | Status: `0` = disabled, `1` = enabled |
| `created_at` | `datetime` | Creation timestamp |
| `updated_at` | `datetime` | Last updated timestamp |

#### 3.1.3 Role-Permission Association Table (`auth_role_permission`)

| Column | Type | Description |
| ------ | ---- | ----------- |
| `id` | `int` | Primary key |
| `role_id` | `int` | Role ID |
| `permission_id` | `int` | Permission ID |
| `created_at` | `datetime` | Creation timestamp |

#### 3.1.4 User-Role Association Table (`auth_user_role`)

| Column | Type | Description |
| ------ | ---- | ----------- |
| `id` | `int` | Primary key |
| `user_id` | `int` | User ID |
| `role_id` | `int` | Role ID |
| `created_at` | `datetime` | Creation timestamp |

This schema offers several advantages:

1. It unifies **API permissions** and **custom permissions** via the `auth_key` column: API permissions follow the format `HTTP_METHOD:/route/path`, while custom permissions follow `custom:permission_name`.
2. It adopts the `RBAC` (Role-Based Access Control) model, connecting users to permissions via roles for streamlined administration.
3. The schema is clean, concise, and easy to understand and maintain.

#### 3.1.5 Entity-Relationship Diagram

The diagram below illustrates the relationships among the tables in the permission authentication module:

```mermaid
erDiagram
    auth_permission {
        int id PK "Permission ID, primary key"
        varchar(255) auth_key "Permission identifier"
        varchar(100) name "Permission name"
        varchar(255) description "Permission description"
        tinyint status "Status: 0 disabled, 1 enabled"
        datetime created_at "Created time"
        datetime updated_at "Updated time"
    }

    auth_role {
        int id PK "Role ID, primary key"
        varchar(50) name "Role name"
        varchar(255) description "Role description"
        tinyint status "Status: 0 disabled, 1 enabled"
        datetime created_at "Created time"
        datetime updated_at "Updated time"
    }

    auth_role_permission {
        int id PK "Association ID, primary key"
        int role_id FK "Role ID, foreign key"
        int permission_id FK "Permission ID, foreign key"
        datetime created_at "Created time"
    }

    auth_user_role {
        int id PK "Association ID, primary key"
        int user_id FK "User ID, foreign key"
        int role_id FK "Role ID, foreign key"
        datetime created_at "Created time"
    }

    user {
        int id PK "User ID, primary key"
        varchar(50) username "Username"
        varchar(255) password "Password, typically stored hashed"
        tinyint status "Status: 0 disabled, 1 enabled"
        datetime created_at "Created time"
        datetime updated_at "Updated time"
    }

    auth_role_permission }|--|| auth_role : "A role has multiple permissions"
    auth_role_permission }|--|| auth_permission : "A permission belongs to multiple roles"
    auth_user_role }|--|| user : "A user has multiple roles"
    auth_user_role }|--|| auth_role : "A role is assigned to multiple users"
```

As shown in the diagram, users (`user`) are linked to roles (`auth_role`) via the user-role association table (`auth_user_role`), and roles are linked to permissions (`auth_permission`) via the role-permission association table (`auth_role_permission`). This many-to-many design makes permission management highly flexible: a single user can hold multiple roles, and a single role can grant multiple permissions.

With these tables in place, we have the foundation for a full-featured permission authentication system. Next, we will cover the module's core features and how to implement them.

### 3.2 Core Features of the Permission Authentication Module

Built on the schema above, our permission authentication module needs to provide four core capabilities:

1. **Permission verification**: Check whether a user holds a specific permission—the centerpiece of the entire module.
2. **Permission management**: Create, update, and delete permissions, covering both API permissions and custom permissions.
3. **Role management**: Create, update, and delete roles, and manage role-to-permission assignments.
4. **User-role management**: Manage user-to-role assignments to dynamically control user permissions.

### 3.3 Enhancing Permission Management with Route Information

To verify API permissions, we need the matched route pattern of the incoming request so we can compare it against the permissions stored in the database. `GoFrame` offers convenient APIs for inspecting route metadata, giving us strong support for flexible permission checks.

Inside a `GoFrame` middleware, we can call `GetServeHandler` to retrieve the matched route handler and extract its registered route pattern:

```go
func (m *AuthMiddleware) Auth(r *ghttp.Request) {
    var (
        handler = r.GetServeHandler()        // Get the current route handler
        route   = handler.Handler.Router.Uri // Registered route pattern for the request
        method  = r.Method                   // HTTP method of the request
    )

    // Perform permission verification...
}
```

The struct returned by `GetServeHandler` is defined as follows:

```go
type HandlerItemParsed struct {
    Handler *HandlerItem      // Route handler management object
    Values  map[string]string // Route parameters extracted from the current request
}
```

This mechanism offers three major benefits:

1. It gives you the original route pattern registered on the router rather than the concrete URL path in the request.
2. It supports parameterized route patterns such as `/user/{id}` instead of concrete values like `/user/1`.
3. It simplifies unified permission management, because the permission table only needs to store route templates rather than every concrete request path.

### 3.4 Implementing Permission Authentication via Middleware

`GoFrame`'s middleware mechanism provides an ideal interception point for permission checks.
We can create a dedicated authorization middleware that validates permissions before a request reaches its handler.

#### 3.4.1 Permission Verification Service

To make permission checks easy to invoke from both middleware and business logic, we implement a dedicated permission verification service that encapsulates the underlying database query:

```go
// Check whether a user has permission for the specified API route and HTTP method
func (s *AuthService) CheckUserApiPermission(ctx context.Context, userId int, route, method string) (bool, error) {
    return s.CheckUserPermission(ctx, userId, fmt.Sprintf("%s:%s", strings.ToLower(method), route))
}

// Check whether a user has the specified permission key
func (s *AuthService) CheckUserPermission(ctx context.Context, userId int, authKey string) (bool, error) {
    return s.db.Model("auth_permission p").Fields("1").
        LeftJoin("auth_role_permission rp", "p.id=rp.permission_id").
        LeftJoin("auth_user_role ur", "rp.role_id=ur.role_id").
        Where("ur.user_id=?", userId).
        Where("p.auth_key=?", authKey).
        Where("p.status=?", 1).
        Exist()
}
```

#### 3.4.2 Permission Authentication Middleware Implementation

```go
func (m *AuthMiddleware) Auth(r *ghttp.Request) {
    // Retrieve current user ID (assuming authentication has already completed via JWT, Session, etc.)
    userId := r.GetCtxVar("userId").Int()
    if userId == 0 {
        r.Response.WriteJson(ghttp.DefaultHandlerResponse{
            Code:    errcode.Unauthorized.Code(),
            Message: errcode.Unauthorized.Message(),
        })
        return
    }

    var (
        handler = r.GetServeHandler()        // Get the current route handler
        route   = handler.Handler.Router.Uri // Matched route URI pattern
        method  = r.Method                   // HTTP request method
    )

    // Check whether the user has permission for this API endpoint
    hasPermission, err := m.authService.CheckUserApiPermission(userId, route, method)
    if err != nil {
        r.Response.WriteJson(ghttp.DefaultHandlerResponse{
            Code:    errcode.ServerError.Code(),
            Message: errcode.ServerError.Message(),
        })
        return
    }

    if !hasPermission {
        r.Response.WriteJson(ghttp.DefaultHandlerResponse{
            Code:    errcode.PermissionDenied.Code(),
            Message: errcode.PermissionDenied.Message(),
        })
        return
    }

    // Permission check passed; continue processing the request
    r.Middleware.Next()
}
```

#### 3.4.3 Registering the Permission Authentication Middleware

Register the permission authentication middleware in your `GoFrame` application:

```go
func main() {
    s := g.Server()

    // Create permission authentication middleware
    authMiddleware := NewAuthMiddleware()

    // Global middleware
    s.Use(ghttp.MiddlewareHandlerResponse)

    // Route group requiring permission authentication
    s.Group("/api", func(group *ghttp.RouterGroup) {
        // Add JWT authentication middleware (assumed already implemented)
        group.Middleware(JWTAuth)
        // Add permission authentication middleware
        group.Middleware(authMiddleware.Auth)

        // Register controllers
        group.Bind(
            controller.User,
            controller.Order,
            // Other controllers...
        )
    })

    // Start the server
    s.Run()
}
```

With the middleware above, we have implemented the core permission enforcement flow. However, a complete permission management system also needs an admin interface where administrators can configure roles and permissions dynamically.

### 3.5 Admin Permission Configuration and Route Listing

A crucial feature of any admin permission console is listing all registered routes so administrators can easily assign permissions to different roles. Traditionally, collecting and presenting all routes in a user-friendly way is tedious. Fortunately, `GoFrame` provides a built-in API to inspect all registered routes, greatly simplifying this task.

#### 3.5.1 Retrieving the Full Route List with `GetRoutes`

`GoFrame`'s `HTTP Server` provides the `GetRoutes` method, which returns all registered route entries. You can display this list in your admin console so administrators can configure role permissions visually.

`GetRoutes` returns a slice of `[]RouterItem`, where `RouterItem` includes the following fields:

| Field | Type | Description |
| ----- | ---- | ----------- |
| `Handler` | `*HandlerItem` | Route handler object |
| `Server` | `string` | Server name |
| `Address` | `string` | Listening address |
| `Domain` | `string` | Bound domain name |
| `Type` | `HandlerType` | Handler type (`middleware`, `hook`, etc.) |
| `Middleware` | `string` | Bound middleware |
| `Method` | `string` | HTTP request method (`GET`, `POST`, etc.) |
| `Route` | `string` | Route `URI` pattern (e.g., `/api/v1/user/{id}`) |
| `IsServiceHandler` | `bool` | Whether the route is a business service handler |

In practice, we mainly focus on three key fields:

- `Method`: HTTP request method, such as `GET`, `POST`, `PUT`, `DELETE`, etc.
- `Route`: Route pattern, such as `/api/v1/user/{id}`.
- `IsServiceHandler`: Indicates whether the entry is a service handler; typically we filter for routes where this is `true`.

These fields provide detailed route information for the admin permission configuration UI, making it easy for administrators to understand and assign permissions. In production, you can transform this data into whatever structure your frontend prefers.

#### 3.5.2 Retrieving Route Groups and Descriptions

When presenting a route list in the admin console, we usually also want each endpoint's group/category and human-readable description for better organization. We can extract this extra metadata directly from the API struct definitions.

#### 3.5.3 Defining API Metadata

`GoFrame` supports defining metadata on `API` request structs via the `g.Meta` tag. For example:

```go
type GetUserReq struct {
    g.Meta `path:"/user/{id}" tags:"User" method:"get" summary:"Get user list with basic info."`
    Id     int `dc:"User ID"`
}
```

In this struct, the `g.Meta` tag encodes metadata such as the route path, `HTTP` method, `API` tags, and summary. `GoFrame` uses this metadata during route registration, and our permission module can reuse it as well. Specifically, we focus on two metadata fields:
- `tags`: Identifies the API group or category.
- `summary`: Describes what the endpoint does.

For more details on API metadata, refer to the relevant sections in the official `GoFrame` documentation.

#### 3.5.4 Retrieving Group and Description Metadata

In `GoFrame`, you can call `GetMetaTag` on `HandlerItem` to read metadata tags defined on an endpoint. The example below shows how to collect the route list along with its metadata:

```go
func (c *Controller) GetRoutesWithMeta(ctx context.Context, req *GetRoutesWithMetaReq) (*GetRoutesWithMetaRes, error) {
    // Retrieve all registered routes
    var (
        r      = g.RequestFromCtx(ctx)
        routes = r.Server.GetRoutes()
    )
    // Process route info and format it for frontend display
    for _, route := range routes {
        // Skip non-service routes such as middleware and hooks
        if !route.IsServiceHandler {
            continue
        }
        // Extract route metadata tags
        var (
            tags    = route.Handler.GetMetaTag("tags")    // Tags / group
            summary = route.Handler.GetMetaTag("summary") // Brief description
        )
        // Build response data structure...
    }
    // Return result...
}
```

With this, you obtain the group and description for every route, allowing the frontend to organize permissions cleanly by category with clear descriptions.

#### 3.5.5 Permission Configuration Workflow

In the admin console, configuring role permissions follows a straightforward workflow:

1. **Display the route list**: Call `GetRoutes` to fetch all routes and render them on the admin page.
2. **Select permissions**: Administrators check the permissions (routes) to grant to each role.
3. **Save permissions**: Persist the selected role-permission mappings to the database.

### 3.6 Implementing Custom Permissions

So far, we have focused on route-based API access control. In real applications, however, authorization is not limited to HTTP routes. Often we need to gate specific actions or business capabilities—such as exporting data, managing users, or moderating content—that do not map one-to-one to a single `API` route and must be managed independently. Accordingly, our design also supports custom permissions for fine-grained access control.

To distinguish API permissions from custom permissions, we use a dedicated naming convention for `auth_key`: custom permissions use the prefix `custom:permission_name`, such as `custom:manage_users` or `custom:export_data`. This keeps both permission types neatly separated inside the same permission table.

In business logic, you can check a custom permission like this:

```go
func (s *userService) ExportUserData(ctx context.Context, userId int) (string, error) {
    // Verify whether the user has permission to export data
    hasPermission, err := s.authService.CheckUserPermission(ctx, userId, "custom:export_data")
    if err != nil {
        return "", err
    }
    if !hasPermission {
        return "", gerror.New("no permission to export data")
    }

    // Execute export logic...
    return "exported data path", nil
}
```

## 4. Best Practice Recommendations

### 4.1 Permission Granularity Control

Design permission granularity to match real business needs: overly fine-grained permissions increase administrative overhead, while overly coarse permissions fail to satisfy fine-grained access control requirements.

### 4.2 Using Permission Caching

For frequently checked permissions, leverage caching to boost performance:

```go
func (s *AuthService) CheckUserPermission(ctx context.Context, userId int, authKey string) (bool, error) {
    // Query with ORM caching enabled
    var (
        cacheKey  = fmt.Sprintf("user_perm_%d_%s", userId, authKey)
        authModel = s.db.Model("auth_permission p").Fields("1").
            LeftJoin("auth_role_permission rp", "p.id=rp.permission_id").
            LeftJoin("auth_user_role ur", "rp.role_id=ur.role_id").
            Where("ur.user_id=?", userId).
            Where("p.auth_key=?", authKey).
            Where("p.status=?", 1).
            Cache(gdb.CacheOption{
                Duration: 10 * time.Minute, // Cache TTL of 10 minutes
                Name:     cacheKey,         // Cache key name
                Force:    false,            // Do not force cache; query DB on cache miss
            })
    )
    return authModel.Exist()
}
```

### 4.3 Preloading Permissions

After a user logs in, you can preload all of the user's permissions into cache in a single query to minimize database lookups. Depending on your cache expiration policy, `GoFrame` offers two built-in components:
- `gmap`: Goroutine-safe in-memory map suitable for long-lived cached data with no automatic expiration (or periodic manual cleanup).
- `gcache`: Goroutine-safe cache suitable for short-lived cached data with configurable TTL expiration.

Below is an example using `gcache` to preload and cache user permissions:

```go
// Load all user permissions into cache
func (s *AuthService) LoadUserPermissions(ctx context.Context, userId int) error {
    // Query all active permissions for the user
    perms, err := s.db.Model("auth_permission p").Fields("p.auth_key").
        LeftJoin("auth_role_permission rp", "p.id=rp.permission_id").
        LeftJoin("auth_user_role ur", "rp.role_id=ur.role_id").
        Where("ur.user_id=?", userId).
        Where("p.status=?", 1).
        Array()
    if err != nil {
        return err
    }

    // Convert permission list into a map for O(1) lookup
    permMap := make(map[string]bool)
    for _, perm := range perms {
        permMap[perm.String()] = true
    }

    // s.permCache is a gcache.Cache instance
    // Store the permission map in cache with a 30-minute TTL
    s.permCache.Set(fmt.Sprintf("perm:%d", userId), permMap, 30*time.Minute)
    return nil
}

// Fast permission check backed by cache
func (s *AuthService) CheckUserPermissionFast(ctx context.Context, userId int, authKey string) (bool, error) {
    // Cache key
    cacheKey := fmt.Sprintf("perm:%d", userId)

    // Attempt to fetch the user's permission map from cache
    if v := s.permCache.Get(cacheKey); v != nil {
        if permMap, ok := v.(map[string]bool); ok {
            // Look up directly in the permission map in O(1) time
            return permMap[authKey], nil
        }
    }

    // Cache miss: preload user permissions first
    if err := s.LoadUserPermissions(ctx, userId); err != nil {
        return false, err
    }

    // Fetch again from cache
    if v := s.permCache.Get(cacheKey); v != nil {
        if permMap, ok := v.(map[string]bool); ok {
            return permMap[authKey], nil
        }
    }

    // Fallback to database query if still unavailable
    return s.CheckUserPermission(ctx, userId, authKey)
}
```

### 4.4 Cache Invalidation Strategy on Permission Updates

Whenever permissions change, promptly invalidate the corresponding cache entries. This approach pairs well with distributed caching services such as `Redis`:

```go
// Clear a user's cached permissions
func (s *AuthService) ClearUserPermissionCache(userId int) {
    // s.permCache is a gcache.Cache instance backed by a Redis cache adapter
    cacheKey := fmt.Sprintf("perm:%d", userId)
    s.permCache.Remove(cacheKey)
}
```

### 4.5 Automatic Route Permission Synchronization

In development environments, you can enable automatic syncing of routes into the permission table; in production environments, consider requiring manual confirmation before applying updates to prevent accidental changes.
