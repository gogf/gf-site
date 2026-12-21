---
title: "Cron Job - Expressions"
url: "https://goframe.org/en/docs/components/os-gcron-pattern"
markdown_url: "https://goframe.org/en/docs/components/os-gcron-pattern.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 定时任务-gcron"
published: "2024-11-24"
updated: "2026-12-21"
description: "Detailed guide to cron expression syntax and best practices in the GoFrame gcron module, covering 6-field second-level patterns, the # ignore-seconds mode for 5-field Linux crontab compatibility, allowed values including short and full month/weekday names, special characters with step validation rules, predefined aliases, and @every intervals powered by gtime.ParseDuration."
keywords: ["GoFrame", "GoFrame Framework", "Scheduled Tasks", "gcron", "cron Expressions", "Linux Crontab", "Time Scheduling", "Special Characters", "Step Validation", "Predefined Formats", "Time Interval", "gtime.ParseDuration", "Full Month Names", "Expression Examples", "Second-Level Scheduling"]
---

# Cron Job - Expressions

## Introduction

A `cron` expression defines a schedule using `6` space-separated fields:

```text
Seconds Minutes Hours Day Month Week
```

> i.e., Seconds, Minutes, Hours, Day of Month, Month, Day of Week

The meaning, allowed values, and special characters of each field are listed below:

| Field Name | Position | Allowed Values | Allowed Special Characters |
| --- | --- | --- | --- |
| `Seconds` | 1st field | `0-59` | `* / , - #` |
| `Minutes` | 2nd field | `0-59` | `* / , -` |
| `Hours` | 3rd field | `0-23` | `* / , -` |
| `Day` | 4th field | `1-31` | `* / , - ?` |
| `Month` | 5th field | `1-12`, `JAN-DEC`, or `JANUARY-DECEMBER` | `* / , -` |
| `Week` | 6th field | `0-6`, `SUN-SAT`, or `SUNDAY-SATURDAY` (`0` = Sunday) | `* / , - ?` |

:::tip
Both the `Month` and `Week` fields accept short English names (`JAN`-`DEC`, `SUN`-`SAT`) as well as full English names (`JANUARY`-`DECEMBER`, `SUNDAY`-`SATURDAY`), and are case-insensitive. For example, `SUN`, `Sun`, `sun`, `Sunday`, and `SUNDAY` are all accepted as Sunday (`0`).
:::

## Special Characters

### Asterisk (`*`)

An asterisk matches all allowed values for that field. For example, using `*` in the 5th field (`Month`) matches every month.

### Slash (`/`)

A slash specifies step increments within a range. For example, using `3-59/15` in the 2nd field (`Minutes`) executes every `15` minutes from minute `3` through minute `59` of each hour; using `*/5` starts at the field's minimum value and steps by `5`.

:::warning
Step Validation Rule: The step value after `/` must be an integer greater than or equal to `1`. Passing an invalid step `< 1` (such as `*/0`, `1-30/0`, or `*/-1`) or a non-numeric step is immediately rejected with a `gcode.CodeInvalidParameter` error to prevent infinite parsing loops.
:::

### Comma (`,`)

A comma separates discrete items in a list. For example, using `MON,WED,FRI` (or `Monday,Wednesday,Friday`) in the 6th field (`Week`) executes on Monday, Wednesday, and Friday of each week.

### Hyphen (`-`)

A hyphen defines an inclusive continuous range. For example, using `9-17` in the 3rd field (`Hours`) matches every hour from `9` AM through `5` PM (inclusive) each day.

:::warning
Field Range Validation Rule (Since `v2.10.7`): All numeric values and ranges must stay within the allowed bounds for their field, and a range's start value must not exceed its end value. Out-of-range values (such as seconds/minutes beyond `0-59` or hours beyond `0-23`) and reversed ranges (such as `10-5`) are immediately rejected with a `gcode.CodeInvalidParameter` error, preventing jobs from being accepted silently yet never running.
:::

### Ignore Sign (`#`)

The ignore sign tells `gcron` to ignore exact matching on that field. Currently only the 1st field (`Seconds`) supports `#`, seamlessly converting a `6`-field `cron pattern` into a standard `5`-field `Linux crontab pattern` (triggering at most once per minute, with at least `60` seconds between consecutive runs).

### Question Mark (`?`)

A question mark `?` can be used in place of `*` in the `Day` (4th field) or `Week` (6th field); in `gcron`, it is semantically equivalent to matching all allowed values for that field.

## Predefined Formats

You can use predefined aliases instead of full `cron` expressions (aliases are case-insensitive). To avoid second-level timer drift issues, all predefined aliases internally use the `#` ignore-seconds pattern:

| Entry | Description | Equivalent To |
| --- | --- | --- |
| `@yearly` (or `@annually`) | Run once a year, midnight on Jan. 1st | `# 0 0 1 1 *` |
| `@monthly` | Run once a month, midnight on the 1st of the month | `# 0 0 1 * *` |
| `@weekly` | Run once a week, midnight on Sunday | `# 0 0 * * 0` |
| `@daily` (or `@midnight`) | Run once a day at midnight | `# 0 0 * * *` |
| `@hourly` | Run once an hour at the beginning of the hour | `# 0 * * * *` |

## Intervals

You can also schedule a task to run at a fixed interval starting from the moment it is added, using the format:

```text
@every <duration>
```

Here `<duration>` is parsed by `gtime.ParseDuration` (compatible with Go's `time.ParseDuration` units `ns`, `us`/`µs`, `ms`, `s`, `m`, `h`, and additionally supporting day units `d`/`D`). `gcron` truncates the parsed duration to whole seconds (`int64(d.Seconds())`), so the minimum effective interval is `1s`.

For example:
- `@every 1h30m10s`: Runs every `1` hour, `30` minutes, and `10` seconds after the job is added.
- `@every 1d`: Runs every `1` day (`24` hours) after the job is added.
- `@every 2d12h`: Runs every `2` days and `12` hours after the job is added.

:::warning
Intervals do not include the task's own execution time. For example, if a task takes `3` minutes to finish and is scheduled every `5` minutes, there are only `2` minutes of idle time between runs.
:::

## Expression Examples

| Expression Example | Description |
| --- | --- |
| `* * * * * *` | Execute every second |
| `# * * * * *` | Execute every minute, with at least `60` seconds between executions |
| `2 * * * * *` | Execute at the `2nd` second of every minute |
| `*/5 * * * * *` | Execute every `5` seconds |
| `# */30 * * * *` | Execute every `30` minutes |
| `# 0 2 * * *` | Execute daily at `2` AM |
| `# */30 9-18 * * *` | Execute every `30` minutes from `9` AM to `6` PM daily |
| `# 0 9 * * MON,FRI` | Execute at `9` AM on `Monday` and `Friday` |
| `# 0 8 1 JANUARY,JULY *` | Execute at `8` AM on the `1st` of `January` and `July` each year |
| `@every 1d` | Execute every `1` day |

## Notes 🔥

In practice, all language-level `6`-field `cron pattern` designs have inherent limitations due to timer inaccuracy. Because a `6`-field `cron pattern` matches to the exact second, when **scheduling latency reaches the second level**, triggers may be missed; under heavy load when the `Go` runtime schedules goroutines slowly, such delays can easily reach one second and cause logic issues.

Since most business scenarios do not require exact second-level `cron` matching, starting from GoFrame `v2.7`, the `#` ignore-seconds symbol is supported for the seconds field to convert a `6`-field `cron pattern` into a more robust `5`-field `Linux crontab pattern` (predefined aliases `@yearly`, `@monthly`, `@weekly`, `@daily`, and `@hourly` also use `#` under the hood). For fixed-interval second- or millisecond-level scheduling, consider using `gtimer`; however, keep in mind that no software timer is perfectly exact and you should never rely strictly on underlying system clock precision.
