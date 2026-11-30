---
title: "3.4 Summary"
url: "https://goframe.org/en/course/starbook/session-summary"
markdown_url: "https://goframe.org/en/course/starbook/session-summary.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第三章-会话管理"
published: "2024-11-24"
updated: "2024-11-24"
description: "With GoFrame, accomplish user session management, implementing login and user information retrieval. Understand GoFrame in depth through token generation and user information interface declaration. Introduce middleware for user permission authentication applied in grouped routing. When using JWT, address the logout issue with blacklist and whitelist mechanisms, discussing their pros, cons, and implementation methods."
keywords: ["GoFrame", "User Session Management", "Login Functionality", "User Information Retrieval", "Token Generation", "Permission Authentication", "Middleware Usage", "Grouped Routing", "JWT", "Blacklist and Whitelist Mechanism"]
---

# 3.4 Summary

In this chapter, we used `GoFrame` to complete the management of user sessions, providing the two major features of **login** and **user information retrieval**, deepening our understanding of `GoFrame` and learning the following content:
- Declare a user struct to generate `Token`;
- Parse `Token` to extract user information and provide a user information retrieval interface;
- Basic usage of middleware to complete user permission authentication;
- Register middleware in grouped routing.

## About Logging Out
---
Why didn't we develop a logout feature? This is because `JWT` is essentially a stateless token, and once issued, the server does not store it. This means that when using `JWT`, logging out cannot be as simple as destroying a session on the server-side as in traditional sessions. There are roughly two solutions for handling `JWT` logout, each with its pros and cons:

1. **Blacklist Mechanism**:
    - When a user logs out or the `JWT` is revoked, add the token to a blacklist database;
    - With each request, extract the `JWT` from the request header and check if it's in the blacklist;
    - If the token is in the blacklist, deny the request;
    - Its advantage lies in ease of implementation and maintenance, suitable for most cases; the disadvantage is the necessity to store all revoked tokens, which may lead to increased storage space.

2. **Whitelist Mechanism**:
    - Upon user login, add the generated `JWT` to a whitelist database;
    - With each request, extract the `JWT` from the request header and check if it's in the whitelist;
    - If the token is not in the whitelist, deny the request.
    - Its advantage lies in higher security, as only tokens on the whitelist are accepted, ensuring stricter access control. The downside is increased complexity, requiring tokens to be added to the whitelist upon login and removed at the appropriate time.

Typically, blacklist and whitelist data are stored in non-relational databases, such as `Redis`.
