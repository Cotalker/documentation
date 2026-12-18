---
title: Schedules (YAML)
sidebar_label: Schedules
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/schedules.ts, src/schemas/schedule.schema.ts, src/resources/schedule.resource.ts, src/lib/validate-cron.ts, src/lib/offline-checks.ts, src/lib/kinds.ts, src/lib/write-permissions.ts, src/lib/apply-helpers.ts, docs/schedules/ @ a589a955 (2026-12-18) -->

A **schedule** runs an automation at a time you choose — once, or on a recurring cron. It pairs a *when* (a one-shot `time`, or a `cron` expression with a timezone) with a *what* (`body`, an embedded automation graph). The `body` is the same ParametrizedBot shape used everywhere else, so a schedule can post a message, run a report, or invoke a standalone [routine](./routines.md) on a cadence.

`cotctl schedules` manages the schedules operators own (`owner: AdminSchedules`). Schedules created by SLAs, hooks, or internal bots show up in listings but are backend-managed — don't apply those through `cotctl`.

## The shape of a schedule

```yaml
kind: Schedule
code: sched_daily_digest           # upsert key — lowercase, immutable

time: "2026-06-15T10:00:00Z"       # first fire / one-shot trigger (ISO 8601)
cron: "0 9 * * *"                  # UNIX 5-field cron — omit for a one-shot
cronTimeZone: America/Santiago     # IANA zone; defaults to America/Santiago

isActive: true
priority: 4                        # 1 (real-time) .. 6 (idle); default 4
timeoutMinutes: 60                 # 1..240

body:
  start: enqueue
  stages:
    - key: enqueue
      name: PBMessage
      version: "2.2.0"             # pinned: the default version never takes ERROR
      data:
        content: "Daily digest is ready"
        contentType: "text/plain"
        sentBy: "6a000000000000000000beef"   # the user shown as the sender
        channelIds:
          - "6a000000000000000000abcd"
      next:
        SUCCESS: ""
        ERROR: notify_failure
    - key: notify_failure          # the error path of the stage above
      name: PBMessage
      version: "2.2.0"
      data:
        content: "The daily digest Schedule could not post its message"
        contentType: "text/plain"
        sentBy: "6a000000000000000000beef"
        channelIds:
          - "6a000000000000000000fa11"       # a channel the team watches
      next:
        SUCCESS: ""
        ERROR: ""                  # the handling stage ends the run either way
```

| Field | Required | Notes |
|---|---|---|
| `kind` | Yes | Always `Schedule` |
| `code` | Yes | Upsert key. Lowercase/underscores/digits. **Immutable** |
| `time` | Yes | ISO 8601. The one-shot fire time, or the first occurrence of a recurring schedule |
| `cron` | No | UNIX 5-field cron. Omit for a one-shot schedule |
| `cronTimeZone` | No | IANA timezone. Defaults to `America/Santiago` on create. A schedule stored without one fires in the scheduler's own zone, and `apply` warns when an update sets a zone on such a cron |
| `endDate` | No | ISO 8601 or `null`. **Only valid with `cron`** — set `null` to clear an existing end date |
| `isActive` | No | Defaults to `true` on create. On an update, only a written `isActive` changes the status — see [Activation and status](#activation-and-status) |
| `priority` | No | `1`–`6` (1 = real-time, 6 = idle). Defaults to `4` |
| `timeoutMinutes` | No | `1`–`240`. Defaults to `60` |
| `body` | Yes | The automation graph — same shape as bots in [workflows](./workflows.md) |
| `owner`, `execPath` | No | Leave at their defaults; `cotctl` warns if you change them |
| `hooks` | No | Calls the scheduler makes on an event of a run: each takes `event` (`on-start`, `on-success`, `on-error` or `on-finish`), `api` (`cotalker` or `url`) and `url` — see [Hooks](#hooks) |
| `tags`, `exponentialBackoff`, `runVersion` | No | Metadata, retry policy, and `runVersion` (`v1` or `v2`, default `v2`) — not the COTLang engine, which `body.version` selects: see [COTLang](./workflows/cotlang.md#which-engine-runs-a-bot) |

On an update, a key you omit keeps its stored value, and the declared `body` is completed from the stored one: each stage is paired with the stored stage of the same `key`, and a stage that omits `version` keeps the stored one. A stage with no stored match is sent with `isCritical: false` and `version: null` — the bot type's default — when it omits them. **`version: null` now unpins a stage** (before 0.14.0 a schedule kept the stored version either way), so remove a `version: null` that should keep it. How the scheduler stores the stages depends on the backend — see [Updates where the backend supports it](#updates-where-the-backend-supports-it): an older one updates `body.stages` by position, not by key, so a new stage, or one you move, keeps the keys it omits from the stored stage it lands on, and `apply` warns which. `owner` and `runVersion` are set on create only — an update never changes them, and `apply` warns when your YAML's value differs. To change one stage without restating the `body`, use a `partial: true` document (0.14.0+), which may leave out `time` and `body` — see [Partial documents](../commands/apply.md#partial-documents-partial-true).

## Cron and timezone

Cotalker uses **UNIX 5-field cron** — `minute hour day-of-month month day-of-week`. `cotctl` validates the expression before applying:

```yaml
cron: "0 9 * * *"        # every day at 09:00
cronTimeZone: America/Santiago
```

<div className="alert alert--warning">

**The webclient pre-fills Quartz-style cron — don't paste it verbatim.** Quartz expressions have 6 or 7 fields (they add seconds, and sometimes a year). `cotctl` rejects anything with 6 or 7 fields with a message telling you to drop the extra fields. A 5-field expression is then parsed for real, and an invalid one (bad ranges, unparseable) is rejected with the parser's error. The timezone is passed straight through — any IANA zone works — and an invalid zone surfaces as part of the same cron error. Since 0.19.0 `cotctl validate` fails such a `cron` too, as check `S12`, with `-f` and with `--dir`.

</div>

An `endDate` only makes sense for a recurring schedule, so setting it without `cron` is an error. A blank/absent `cron` means "one-shot", driven purely by `time`. Cron validation is best-effort — the backend's scheduler has the final word — but it catches the common mistakes before you write.

## Hooks

A hook is a call the scheduler makes when a run starts, succeeds, fails or finishes. Its `api` decides where the call goes, and what `url` must hold:

```yaml
hooks:
  - event: on-success
    api: cotalker                  # the Cotalker API, with the Schedule user's credentials
    url: /api/tasks/6a000000000000000000abcd/sla/executed
  - event: on-error
    api: url                       # any host, called as written
    url: https://hooks.example.com/schedule-failed
```

- **`api: cotalker` takes a path**, such as `/api/...`. The scheduler calls it on the Cotalker API with the credentials of the Schedule's user. The path starts with a single `/` and holds no `@`, `\`, whitespace or control character.
- **`api: url` takes an absolute URL**, such as `https://example.com/hook`, and the scheduler calls it as written, without those credentials.

<div className="alert alert--warning">

**Changed in 0.18.0: an absolute URL with `api: cotalker` is refused.** `schedules apply` and `apply --dir` refuse it with exit `2` before the Schedule is written, `--dry-run` included, where earlier versions applied it and exited `0`: older scheduler releases append the `url` to their own base address, so such a URL was never called as written, and newer ones refuse it on an update. The re-apply of a Schedule exported with such a hook is refused the same way, and a `partial: true` document that leaves `hooks` out keeps the stored hook, with a warning. Nothing else is written either, unless `apply --dir` runs with `-y`, which skips its preview, so what it applied before reaching the Schedule stays applied, or with `--continue-on-error`, which goes on past it. The message names the path to write when it can read one — from a URL on `cotalker.com` or one of its subdomains — and for a URL on any other host points to `api: url`.

**What to do:** for a URL on `cotalker.com` or a subdomain, write its path — `/api/tasks/<id>/sla/executed` for `https://www.cotalker.com/api/tasks/<id>/sla/executed`. For a URL on any other host, set `api: url` to call it as written. In the other direction, a path with `api: cotalker` — the form the backend itself gives the hooks of an SLA's Schedules — used to be refused with `hooks[].url must be a valid URL` and now applies.

</div>

Since 0.19.0 `cotctl validate` reads Schedule files, with `-f` and with `--dir`, and fails such a hook as a schema error, with exit `1`. Every apply — `schedules apply`, `apply -f` and `apply --dir`, `--dry-run` included — refuses it with exit `2` before the Schedule is written; what `apply --dir -y` or `--continue-on-error` writes around it is in the box above.

## Working with schedules

```bash
# Read
cotctl schedules list                        # active, admin-owned (default)
cotctl schedules list --all                  # include canceled
cotctl schedules list --has-cron             # only recurring
cotctl schedules list --no-cron              # only one-shot (0.16.0+)
cotctl schedules list -s digest              # code, or bot name/description, contains "digest"
cotctl schedules list --type all             # include SLA/internal-owned (read-only)
cotctl schedules get sched_daily_digest
cotctl schedules export sched_daily_digest -o sched.yaml

# Write
cotctl schedules apply -f sched.yaml --dry-run
cotctl schedules apply -f sched.yaml -y

# State + logs
cotctl schedules activate sched_daily_digest
cotctl schedules deactivate sched_daily_digest
cotctl schedules logs sched_daily_digest --limit 50
```

`apply` takes `-f/--file` (required), `--dry-run`, `-y/--yes`, `-q/--quiet`, `--allow-script-bots` (for a `PBScript`, `CCJS` or `ESMCode` stage) and — new in 0.14.0 — `--json`, which prints one JSON object per result with `statusCall` when the apply relaunches or stops a cron. It checks each stage's bot `version` against the live catalog and refuses a bad one with exit `2`, `--dry-run` included, before anything is written (since 0.14.0; it used to fail only when the schedule ran). `list` defaults to active, admin-owned schedules, newest first (0.16.0+); `-l, --limit` defaults to 100 and, since 0.18.0, takes a positive integer: any other value exits `2` before any request is sent, with `--limit takes a positive integer, got "<value>".` (before, `0`, a negative value or a non-number was replaced by 100 without a word, and `10.5` was cut to 10). `logs` shows recent executions and takes `--op` to filter by operation (`executed`, `failed`, `started`, …); its `-l, --limit` takes an integer from 1 to 100 (default 50), and since 0.16.0 any other value — `0`, a negative number, a non-number, or more than 100 — exits `2` before any request is sent, with `--limit takes an integer from 1 to 100, got "<value>".` (Before, a negative value lifted the log reader's cap, a value above 100 was cut to 100 without a word, and `0` or a non-number fell back to the backend's 10 rows.) `logs` — and, since 0.18.0, `list` — also exit `2`, instead of `1`, when `COTCTL_COMPANY_ID` doesn't match the company of `COTCTL_TOKEN` on a run without `-c` — see [Authentication](../authentication.md). To download what a run actually did — its context, each stage's result, its error — as JSON files, or to filter runs by bot, workflow, State, SLA or routine, use [`cotctl logs`](../commands/logs.md).

`get`, `export`, `activate`, `deactivate` and `logs` find a schedule whose code contains `#` — as the codes the platform gives the schedules of SLAs and State changes do. (Before 0.15.0 the part after the `#` never reached the server, so they answered `Schedule "…" not found` for a schedule that exists.)

**Since 0.19.0 `cotctl apply -f` applies a Schedule file too**, sending what `apply --dir` sends for it, and `cotctl validate` checks one with `-f` and with `--dir` — its schema, its `cron` (`S12`) and the stages of its bot (`S10`, `S11`, `S14`). Before, both refused it as an unknown kind.

### Reading a failed run

**Add `-v, --verbose`, new in 0.12.0.** Without it a failed stage prints its date and `executed` and nothing else, while the backend's error text sits unread in the response. `-v` prints the full stage output alongside the error:

```bash
cotctl schedules logs sched_daily_digest -c acme -v
```

The error line now also appears without `-v` whenever there is one; `-v` is what gets you the whole `output` payload.

<div className="alert alert--warning">

**`--op failed` cannot find a stage that failed inside the bot.** The scheduler marks the *run* as failed only when the run itself fails. A schedule whose PBScript throws every night still records its runs as `executed`, so a health check built on `--op failed` reports green through a schedule that has not worked in weeks.

Until that changes, read the runs rather than filtering them: `cotctl schedules logs <code> -c <profile> -v` and look for the error text, consume `--json` and filter on the error field yourself, or download the runs' errors with `cotctl logs pull --schedule <code> --parts error`. The gap is in the backend, not in `cotctl`.

</div>

<div className="alert alert--info">

**How `list` reads the server (0.16.0+).** The backend answers at most 100 schedules per request, so `list` reads page after page, newest first, dropping canceled schedules (unless `--all`) and those that don't match `-s`, until it has `-l` schedules to show, a page comes back short, or it has read **10 pages** — the newest 1000. A `-l` above 100 therefore works, within those 1000. When it stops at the 10 pages and the server holds more, it says so on stderr with the server's total; to reach older schedules, narrow the query with `--code-prefix` or `--type`. stdout and `--json` keep their shape.

`-s, --search` keeps the schedules whose code, or the name or description of the bot they run, contains the text, case-insensitively; the backend ignores the search it used to be sent, so before 0.16.0 `-s` returned the unfiltered listing. `--no-cron` lists only the one-shot schedules — before 0.16.0 it was parsed and then dropped. Given together with `--has-cron`, `list` warns and keeps `--has-cron`, which tests for the *presence* of a `cron` field, not its value.

</div>

## Updates where the backend supports it

**New in 0.18.0.** On a backend that supports it — `release-5.13.6` or later — `schedules apply` and `apply --dir` (and, since 0.19.0, `apply -f`) send a Schedule update the way the server writes it, and the server reports what it changed. On an older backend an update behaves as before. What changes where the backend supports it:

- **`body.stages` is stored exactly as sent.** A `data` or `next` that a stage writes replaces the stored one whole, so a key the YAML leaves out of it is removed, and a stage written where another one was stored keeps nothing of it. The same YAML can therefore change a schedule it used to leave as stored. A stage whose `data` would lose an entry its bot type requires, and that the stored stage holds, is refused with exit `2` before anything is written. Before re-applying an older YAML, run it with `--dry-run --json`, whose line carries the `ops` the server would apply, or re-export the schedule and make the change on that YAML, which holds every key the stored stages carry.
- **`--dry-run` asks the server to validate the update**, and writes nothing; otherwise it shows `cotctl`'s own preview. Without `-y`, `schedules apply` asks each update as a dry run before its prompt, so the prompt lists what the server would do.
- **`--json` carries the server's answer.** `ops` lists the changes the server reported, and is empty when nothing was saved; on an error the line carries the `code` and `data` of the server's answer. An update the server answers with no operation is reported `unchanged`, and a cron is relaunched only after an update that wrote the schedule.
- **An update needs `admin-schedules-write`** where the backend enforces it: a profile without it fails with exit `1`, naming the permission, and so does its `--dry-run`, which used to exit `0` (`would-error` under `--json`, where it read `would-update`). Grant the permission to the user of every profile that applies or dry-runs Schedule updates, or use an ApiToken without its own list of permissions, whose User holds it. Since 0.19.0 `-y` asks the server first too, when `cotctl` can read that the token lacks the permission: `schedules apply -y`, `apply -f -y` and `apply --dir -y` then write no Schedule of a file when the server refuses one of its updates, where `schedules apply -y` and `apply --dir -y` used to write the ones before it in the file. Creating a Schedule needs no permission, so `validate --remote` never refuses one for it. See [Write permission](../commands/apply.md#write-permission).
- **A write that finds the schedule changed since `cotctl` read it saves nothing**, once an answer of the run has announced the check: the apply exits `1` with `VERSION_MISMATCH`, and a re-run reads the schedule again. Only a write through the API counts as a change, not the state the scheduler moves as it runs the schedule. An update sent before any such answer — usually the first of a `-y` run — is not checked, nor is one of a schedule that stores no date of its last write.
- **A code several schedules share stops the update**, with exit `1`, when several live schedules hold it or the server picks another schedule than the one `cotctl` read — where it used to update the first one stored. `schedules list --type all --all --code-prefix <code>` lists them; leave one schedule with the code.
- **`partial: true` removes and empties inside a stage**: a key a named stage writes as `null` is removed, and a `data` or `next` written as `{}` is emptied, as on the other kinds. On an older backend such a document is still refused before anything is written, and the message says why.

## Activation and status

**`activate` and `deactivate` name the schedule's owner** in their confirmation. When the owner is not `AdminSchedules` — the schedules the platform creates for SLAs, State changes and bots — a warning also goes to stderr before the command acts, even with `-y`: those schedules are managed by the backend, so make sure relaunching or canceling one is intentional. Nothing is refused, and the exit codes don't change.

<div className="alert alert--primary">

**`isActive` in the YAML isn't sent in the apply body — it's carried out with a second call.** A schedule's live state can only be flipped through the dedicated `activate` / `deactivate` endpoints, not through create/update. So `cotctl` applies your schedule, then, if the YAML asks for a different state than what's live, it makes a follow-up `activate` or `deactivate` call.

</div>

Since **0.14.0** an update never changes the status by itself — read this before you re-apply a running schedule:

- **Only a written `isActive` moves the status.** `isActive: true` activates a canceled schedule, `isActive: false` deactivates any other, and an omitted `isActive` does neither. The live state is read from the status alone: anything but `canceled` counts as active — `done`, `error` and `incomplete` included. (Before 0.14.0 every update left the schedule `pending`, which reactivated a canceled one, and a YAML without `isActive` counted as active.)
- **An update stops a running cron.** The scheduler stops the cron of a schedule in `running`, `tick` or `idle` when it updates it, and the status doesn't show it. With **`isActive: true`** in the YAML, `apply` relaunches the cron right after the update — the call `cotctl schedules activate` makes — and shows it as `+ activate` after the code in the dry run, the prompt and the result line (`"statusCall": "activate"` under `--json`). The cron starts again with the new configuration once its `time` has passed, staying `pending` until then. With `isActive` **omitted**, the cron stays stopped: `apply` warns on stderr and exits `0`, and you relaunch it with `cotctl schedules activate <code>`.
- **A schedule that runs once is never relaunched** — with its `time` in the past it would run again right away — and neither is a running one whose YAML empties its cron (`cron: ''`), which turns it into a one-shot. `apply` warns in both cases; `cotctl schedules activate <code>` runs it.
- **If the relaunch fails**, the update is already stored, so a re-apply would send nothing: `schedules apply` and `apply --dir` exit `3`, and `cotctl schedules activate <code>` is the fix.
- **Re-applying a YAML that changes nothing sends nothing**, so it leaves the cron as it is.

<div className="alert alert--warning">

**Write `isActive: true` in the YAML of every schedule whose cron must keep running** — `cotctl schedules export` writes it for you. And re-export before re-applying an export made with 0.13.0 or earlier: those wrote `cronTimeZone: America/Santiago` for a schedule stored without a zone, so re-applying one moves its cron from the scheduler's zone to Santiago — three or four hours away — and relaunches it there.

</div>

<div className="alert alert--warning">

**Creating a new schedule as `isActive: false` can leave it active — retry to fix.** The backend's create call returns an empty response (no `_id`), so to deactivate a just-created schedule `cotctl` has to read the new record back by code and call `deactivate` on it. On a lagging read replica that read-back can fail, in which case `cotctl` **warns and leaves the schedule active** rather than erroring. The create always succeeds; only the auto-deactivation is skipped. If you see that warning, just re-run `apply` (the update path will find it and deactivate) or run `cotctl schedules deactivate <code>`. This only affects the create-then-deactivate case — updates already have the record in hand.

</div>

## Invoking a routine

Like other automations, a schedule's `body` can invoke a standalone [routine](./routines.md) via a `PBScript` stage:

```yaml
body:
  start: run_report
  stages:
    - key: run_report
      name: PBScript
      data:
        code: rutina_reporte_diario   # must be a real routine code
        data: {}                      # the routine's input — {} when it takes none
      next:
        SUCCESS: ""
        ERROR: ""
```

`cotctl` validates the routine code exists before applying — which is why routines are applied before schedules in a directory apply. `data.data` carries the routine's input and is required, `{}` when there is none (see [Required `data` entries](../workflow-bots/index.md#required-data-entries)).

## Apply order

In a directory apply, schedules come **after routines and SLAs**, and before users, bots and webhooks — so any routine a schedule references already exists in the catalog when its dry-run validation runs. `cotctl apply --dir` enforces the order: AccessRole, PropertyType, Property, JobTitle, Survey, Workflow, Routine, Sla, Schedule, User, Bot, Webhook.

## See also

- [Routines](./routines.md) — the PBScripts a schedule's `PBScript` stage invokes
- [Bot types](./bot-types.md) — the catalog of stage types, and checking versions before pinning
- [Workflows](./workflows.md) — the full ParametrizedBot reference
- [apply](../commands/apply.md) — the order `apply --dir` follows: AccessRole, PropertyType, Property, JobTitle, Survey, Workflow, Routine, Sla, Schedule, User, Bot, Webhook
