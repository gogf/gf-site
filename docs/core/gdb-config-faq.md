---
title: "ORM Configuration - FAQ"
url: "https://goframe.org/docs/core/gdb-config-faq"
markdown_url: "https://goframe.org/docs/core/gdb-config-faq.md"
locale: "en"
version: "2.9.x"
section: "Documentation"
category: "Documentation"
published: "2026-01-27"
updated: "2026-01-27"
description: "Implement database account password encryption in configuration files within the GoFrame framework to prevent the leakage of sensitive information. Users can decrypt the encrypted fields when connecting to the database by customizing a Driver. Using mysql as an example, the code examples demonstrate how to wrap the mysql driver and override its Open method to ensure the security and flexibility of database connections."
keywords: ["GoFrame", "GoFrame framework", "database encryption", "custom Driver", "mysql", "password decryption", "configuration file encryption", "ORM interface development", "database account protection", "database connection"]
---

# ORM Configuration - FAQ

## How to Implement Database Account Password Encryption in Configuration Files

In certain scenarios, database account passwords cannot be configured in plaintext within configuration files and must be encrypted. During the database connection, the encrypted fields in the configuration file need to be decrypted. This requirement can be achieved by customizing a `Driver` (for detailed information about `Driver`, please refer to the chapter: [ORM - Interface](https://goframe.org/docs/core/gdb-interface)). Taking `mysql` as an example, we can write our own `Driver`, wrap the `mysql driver` from the framework community components, and override its `Open` method. Code example:

https://goframe.org/en/examples/database/encoded-pass
