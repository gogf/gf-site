---
title: "Cron Job"
url: "https://goframe.org/en/docs/components/os-gcron-differ-with-gtimer"
markdown_url: "https://goframe.org/en/docs/components/os-gcron-differ-with-gtimer.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 定时任务-gcron"
published: "2024-11-24"
updated: "2024-11-25"
description: "The difference between the scheduled task module gcron and the timer module gtimer in the GoFrame framework. gtimer is a high-performance module suitable for various scheduling scenarios, including TCP communication and game development. gcron supports crontab syntax, built on gtimer, providing users with a convenient way to manage scheduled tasks."
keywords: ["GoFrame", "GoFrame Framework", "Scheduled Task", "gcron", "gtimer", "Performance Module", "crontab", "Time Interval", "TCP Communication", "Game Development"]
---

# Cron Job

## Difference between `gcron` and `gtimer`

Differences between [Cron Job](https://goframe.org/en/docs/components/os-gcron) and [Timer](https://goframe.org/en/docs/components/os-gtimer):

- `gtimer` is a high-performance module, a core framework module, serving as the foundation for building any scheduled task, with method operation times measured in `nanoseconds`.
- `gtimer` is applicable in any scheduled task scenario, such as TCP communication, game development, etc.
- `gcron` supports the classic `crontab` syntax for scheduled tasks, with a minimum time setting interval of `seconds`.
- `gcron` is implemented based on `gtimer`.

| Similar Module | Description | Performance | Linux-like Crontab Pattern | Underlying Implementation |
| --- | --- | --- | --- | --- |
| [Cron Job](https://goframe.org/en/docs/components/os-gcron) | Scheduled task.<br />Higher-level encapsulation, time scale in natural seconds. | General | Supported | Based on `gtimer` |
| [Timer](https://goframe.org/en/docs/components/os-gtimer) | Timer.<br />Low-level component, time scale in terms of time slots (customizable). | Efficient | Not supported | Custom implementation based on `PriorityQueue` data structure |
