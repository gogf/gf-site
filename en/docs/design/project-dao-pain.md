---
title: "Pain Points and Improvements In ORM Component"
url: "https://goframe.org/en/docs/design/project-dao-pain"
markdown_url: "https://goframe.org/en/docs/design/project-dao-pain.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design / 工程开发设计 / DAO封装设计"
published: "2024-11-24"
updated: "2026-12-18"
description: "Introduces the advantages of DAO design in the GoFrame framework alongside common ORM component pain points and engineering solutions. Through DAO encapsulation, automatic field mapping and filtering, Columns() methods that eliminate string hardcoding, OpenTelemetry observability, and model decoupling, it greatly improves database development efficiency and maintainability."
keywords: ["DAO", "GoFrame", "GoFrame Framework", "Data Access Object", "ORM", "GRPC", "Database Optimization", "Code Encapsulation", "Automatic Mapping", "SQL Logs", "Code Generation", "Columns", "OpenTelemetry", "Observability", "Model Decoupling"]
---

# Pain Points and Improvements In ORM Component

The design of `DAO` (Data Access Object) is actually a significant part of the engineering practices in the `GoFrame` framework.

The `DAO` design, combined with the `ORM` component of `GoFrame`, offers strong performance and ease of use, which can greatly enhance development and maintenance efficiency. After reading this chapter, individuals should be able to understand and appreciate the advantages of using DAO database access object design.

:::info
I review this article every year to see if any parts can be removed. However, I am always disappointed because this article still applies to the current situation. I have even added new content this year.
:::

## 1. Current `ORM` Usage Example

### 1. Need to Define Models

![](https://goframe.org/markdown/77daf5d299eabade856d950ab3161f94.png) Basic User Table (for demonstration purposes only, real table has dozens of fields)

![](https://goframe.org/markdown/f4e8c70ee25ec329f2b64bb3a53ff503.png) Doctor Information Table (for demonstration purposes only, real table has hundreds of fields)

### 2. `GRPC` Interface Implementation Example

A simple `GRPC` information query interface.

![](https://goframe.org/markdown/b45b3af0a0bdc9ad30f739e31d0039ae.png) A simple `GRPC` data query interface

## 2. Description of Current Pain Points

### 1. Must Define `tag` to Associate Table Structure with `struct` Properties, Cannot Achieve Automatic Mapping

There is already a certain correlation rule between table fields and entity object property names, making it unnecessary to define and maintain a large number of `tags`.

![](https://goframe.org/markdown/f1bb2d203d4fe4f2c44bbc7e14b7832a.png)

A large number of unnecessary `tag` definitions used to map database table fields to entity object properties

### 2. Does Not Support Specifying Fields to Query via the Return Object

You cannot specify query fields via the structure of the returned object. Either you can only `SELECT *` or manually input query fields through additional methods, which is inefficient.

![](https://goframe.org/markdown/70e01c869632543b846b04a1696e9737.png)

Common `SELECT *` operation, unable to specify query fields based on the interface object

### 3. Unable to Automatically Filter Field Names of Input Object Properties

Once the input and output data structures are defined, the output data structure already contains the field names we need to query. Developers define a return object with the expectation that only the fields needed will be queried, automatically filtering out unnecessary properties.

### 4. Need to Create Intermediate Query Result Objects for Assignment and Conversion

Query results do not support intelligent `struct` conversion, requiring an additional intermediate `model` model and using other tools to copy, which is inefficient.

![](https://goframe.org/markdown/05bf7722da09a27e7ca82bf6e0f89271.png)

Existence of an intermediate temporary model object for taking query results and assigning values to the return structure object

### 5. Need to Pre-initialize Return Objects Regardless of Whether Data is Queried

This approach is inelegant, impacts performance, and is not `GC` friendly. Expectation is to auto-create return objects only when data is queried and do nothing if no data is found.

![](https://goframe.org/markdown/239f4b75b4b77e85bca523371a7dd1b4.png)

Need to pre-initialize return objects regardless of whether data is queried

### 6. Entire Project Uses Low-Level Bare `DB` Object Operations Without Object Encapsulation

Most `Golang` beginners seem to prefer using a global `DB` object to create a specific table `Model` object for `CRUD` operations. This approach lacks a layered code design, **resulting in high coupling between data operations and business logic**.

![](https://goframe.org/markdown/d73fdaa5b76b831db0a2c1069742c218.png)

Primitive database object operation without `DAO` encapsulation

### 7. Ubiquitous String Hardcoding, such as Table Names and Field Hardcoding

For instance, if the field `userId` is accidentally written as `UserId` or `userid`, and tests do not fully cover this, it could lead to a new accident under certain circumstances.

![](https://goframe.org/markdown/46d8aae38995327c6ce26832d21f628b.png)

Extensive string hardcoding

### 8. Too Many Pointer Property Definitions Caused by the Underlying ORM

Pointer property objects lay hidden risks for business logic processing, requiring developers to switch between pointers and properties in the code logic, especially since basic types often need to pass parameters by re-evaluation. If the input parameter is of `interface{}` type, it is easier to cause `BUG`.

![](https://goframe.org/markdown/620c8a9a4a47de0243748d588aa0bb51.png)

`BUG` example, inappropriate use of pointer properties causing logical errors in address comparison.

![](https://goframe.org/markdown/daa08ad1e9102f4ac964a8176a80e061.png)

This also affects the design of business model structure definitions, leading developers to form incorrect habits (upper business model pointer properties often cater to the lower-level data table entity objects for convenient data transmission).

![](https://goframe.org/markdown/bba716ea66e03727826ae6401ce01b2d.png)

Notably, a common mistake is using the lower-level data entity model as the top-level business model. This issue is particularly evident when pointer properties are used in the lower-level data entity objects.

### 9. Support for Observability: Tracing, Metrics, Logging

As the most critical core component of business projects, supporting observability is crucial.

### 10. Data Set and Code Data Entity Structure Mismatch

When data entity structures are manually maintained, there is often a risk of inconsistency between data sets and code data entity structures, resulting in high development and maintenance costs.

## 3. Improvement Design

1. No special tag definitions needed for query result objects, fully automatic association mapping

2. Support automatic identification of query fields based on the specified object instead of all `SELECT *`

3. Support automatic filtering of non-existent field contents based on the specified object

4. Use `DAO` object encapsulation code design, operating data tables via object methods

5. `DAO` objects encapsulate associated table and field names to avoid string hardcoding

6. No need to predefine entity objects for receiving results, nor create intermediate entities for interface return object assignment and conversion

7. Query result objects are not pre-initialized, automatically created only when data is queried

8. Built-in support for `OpenTelemetry` standards, achieving observability, greatly improving maintenance efficiency, reducing costs

9. Support for `SQL` log output capabilities, with on/off switch functionality

10. Decoupling of data models, data operations, and business logic, supporting automated generation of `Dao` and `Model` code tools, ensuring consistency of data sets and code data structure, improving development efficiency, and facilitating the implementation of standards

11. Etc.

Below is an improved `GoFrame v2` code example using `DAO` design:

First, define the business input/output models in `internal/model` (no redundant ORM mapping tags are needed, and the structs remain decoupled from external `api` layer `Req`/`Res` definitions):

```go
package model

// DoctorGetInfoInput defines the business input model for querying doctor information.
type DoctorGetInfoInput struct {
	UserId uint64
}

// DoctorInfo defines the doctor profile fields.
type DoctorInfo struct {
	UserId       uint64
	DepartmentId uint64
	Title        string
	Hospital     string
}

// UserInfo defines the basic user profile fields.
type UserInfo struct {
	Id       uint64
	Nickname string
	Avatar   string
	Phone    string
}

// DoctorGetInfoOutput defines the business output model for querying doctor information.
type DoctorGetInfoOutput struct {
	DoctorInfo *DoctorInfo
	UserInfo   *UserInfo
}
```

Then perform the database queries through `DAO` objects in the `internal/logic/doctor` business logic layer:

```go
package doctor

import (
	"context"

	"your-project/internal/dao"
	"your-project/internal/model"
)

type sDoctor struct{}

// GetInfo queries doctor details along with the associated basic user information.
func (s *sDoctor) GetInfo(ctx context.Context, in model.DoctorGetInfoInput) (out *model.DoctorGetInfoOutput, err error) {
	// Nested pointer objects DoctorInfo / UserInfo do not need pre-initialization.
	out = &model.DoctorGetInfoOutput{}

	// Query doctor information:
	// 1. dao.DoctorUser encapsulates data access for the doctor_user table.
	// 2. Ctx(ctx) propagates context with built-in OpenTelemetry tracing support.
	// 3. Fields(out.DoctorInfo) automatically identifies and filters columns from the target struct, avoiding SELECT *.
	// 4. dao.DoctorUser.Columns().UserId retrieves the column name via method call, eliminating string hardcoding.
	// 5. Scan(&out.DoctorInfo) initializes the pointer object only when data is found; otherwise it stays nil.
	err = dao.DoctorUser.Ctx(ctx).
		Fields(out.DoctorInfo).
		Where(dao.DoctorUser.Columns().UserId, in.UserId).
		Scan(&out.DoctorInfo)
	if err != nil {
		return nil, err
	}

	// Query basic user information.
	err = dao.User.Ctx(ctx).
		Fields(out.UserInfo).
		Where(dao.User.Columns().Id, in.UserId).
		Scan(&out.UserInfo)
	if err != nil {
		return nil, err
	}

	return out, nil
}
```

:::tip
In `GoFrame v2`, `DAO` objects auto-generated by `gf gen dao` expose table column names through the `Columns()` method (such as `dao.User.Columns().Id`). In addition, the business logic layer (`logic`/`service`) should accept and return `model.XxxInput` / `model.XxxOutput` rather than external `api` `Req`/`Res` structs, leaving `controller` to handle API-to-model conversion for better reusability and layer decoupling.
:::
