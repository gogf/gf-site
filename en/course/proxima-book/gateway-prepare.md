---
title: "4.1 Prerequisites"
url: "https://goframe.org/en/course/proxima-book/gateway-prepare"
markdown_url: "https://goframe.org/en/course/proxima-book/gateway-prepare.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第四章-业务网关"
published: "2024-12-17"
updated: "2024-12-17"
description: "A guide on initializing the API Gateway, including creating the gateway service using GoFrame CLI and setting up the project structure."
keywords: ["GoFrame", "gateway initialization", "API Gateway setup", "microservices gateway", "project structure"]
---

# 4.1 Prerequisites

The API Gateway is similar to a monolithic web service, with the main difference being that the concrete business logic is now implemented through microservice calls.

## Code Initialization
---
Execute the following command to create a service named `gateway` in the `app` directory.

```bash
$ gf init app/gateway -a
initializing...
initialization done! 
you can now run "cd app/gateway && gf run main.go" to start your journey, enjoy!
```

Remove the following files to start with a clean environment:
```text
app/word/api/*
app/word/internal/controller/*
app/word/internal/cmd/cmd.go
```

Navigate to the repository to begin development:
```bash
$ cd app/gateway
