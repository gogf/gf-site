---
title: "ORM - Transaction"
url: "https://goframe.org/en/docs/core/gdb-transaction"
markdown_url: "https://goframe.org/en/docs/core/gdb-transaction.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM事务处理"
published: "2024-11-24"
updated: "2024-11-24"
description: "Using the ORM component of the GoFrame framework for transaction operations is very simple and safe, with two methods: conventional operation and closure operation. Conventional operation begins a transaction with Begin, returning a transaction interface gdb.TX, while closure operation encapsulates transaction logic using the Transaction method and automatically manages transaction closure, supporting nested transactions. It is recommended to use closure operation to ensure transaction safety."
keywords: ["GoFrame", "GoFrame framework", "ORM transaction", "transaction handling", "closure operation", "transaction safety", "nested transaction", "database", "transaction interface", "Go development"]
---

# ORM - Transaction

Using the `GoFrame ORM` component for transaction operations is very simple and safe, and can be achieved through two methods.

1. Conventional Operation: After starting a transaction through `Begin`, it returns a transaction operation interface `gdb.TX`, which can then be used for operations and chain operations as introduced in previous sections. Conventional operations are prone to missing transaction closures, posing certain transaction safety risks.
2. Closure Operation: Transactions are handled in the form of closure methods using `Transaction`, where all transaction logic is implemented within the closure, and the transaction is automatically closed after the closure ends to ensure transaction safety. Additionally, closure operations support very convenient **nested transactions**, which are transparent and seamless in business operations.

:::tip
We recommend all transaction operations be uniformly implemented using the `Transaction` closure method.
:::

Interface Documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#TX](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#TX)

## Directory Index

- [ORM Transaction - Methods](https://goframe.org/en/docs/core/gdb-transaction-basic.md): Basic operations for ORM transaction handling in the GoFrame framework, including how to use the Begin, Commit, and…
- [ORM Transaction - Closure](https://goframe.org/en/docs/core/gdb-transaction-closure.md): The advantages of using closure operations for ORM transaction handling in the GoFrame framework, including reducing…
- [ORM Transaction - Nested](https://goframe.org/en/docs/core/gdb-transaction-nested.md): Using the ORM functionality in the GoFrame framework to handle nested transactions. The article explains in detail the…
- [ORM Transactions - Propagation](https://goframe.org/en/docs/core/gdb-transaction-propagation.md): GoFrame ORM transaction propagation provides a flexible transaction management mechanism, supporting various…
- [ORM Transactions - Isolation Levels](https://goframe.org/en/docs/core/gdb-transaction-isolation-level.md): A comprehensive guide to GoFrame ORM transaction isolation levels, including basic concepts, characteristics of…
- [ORM Transactions - Read-Only Mode](https://goframe.org/en/docs/core/gdb-transaction-readonly.md): A comprehensive guide to GoFrame ORM transaction read-only mode, including basic concepts, advantages, application…
