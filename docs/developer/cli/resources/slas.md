---
title: SLAs (YAML)
sidebar_label: SLAs
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/slas.ts, src/schemas/sla.schema.ts, src/resources/sla.resource.ts, docs/slas/ @ a589a955 (2026-12-18); COTLang engines: backend-monorepo release-5.13.8 -->

An **SLA** (Service Level Agreement) is a timed escalation rule attached to one state machine inside a [workflow](./workflows.md). It defines a window that **opens** when a task enters certain states, **closes** when the task reaches certain other states, and — if the window **expires** before closing — **fires an automation** (`pb`) to escalate. "Notify the manager if a purchase order sits in review for more than 24 hours" is a textbook SLA.

## The shape of an SLA

```yaml
kind: Sla
code: sla_review_window            # upsert key, unique in the Company
display: "Review window SLA"
stateMachine: sm_po_main           # the SM code (or a 24-char ObjectId)
reset: true                        # restart the timer on state transitions
repeat: false                      # re-arm after firing

start:                             # the window opens here
  types: [new]                     # any of: new, in-progress, closed
  states: []                       # optional: specific state codes
end:                               # ...and closes here
  types: [closed]
  states: []

data:                              # the time window
  timeType: static                 # static | dynamic
  time: "HOURS|24"                 # <UNIT>|<value>
  baseDate: default                # default | startDate | endDate | resolutionDate

pb:                                # runs when the window expires
  start: send_alert
  stages:
    - key: send_alert
      name: PBMessage
      version: "2.2.0"             # pinned: the default version never takes ERROR
      data:
        content: "Review deadline reached"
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
        content: "The review-window SLA could not send its alert"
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
| `kind` | Yes | Always `Sla` |
| `code` | Yes | Upsert key, unique in the Company. Lowercase/underscores. **Immutable** |
| `display` | Yes | Human-readable label |
| `stateMachine` | Yes | The owning SM's `code` or ObjectId. **Immutable**: an SLA never moves to another state machine |
| `isActive` | No | No default. `false` deactivates the SLA, `true` reactivates a deactivated one (0.18.0+) — see [Activating and deactivating](#activating-and-deactivating) |
| `reset` | No | Defaults to `true` — restart the timer on transitions |
| `repeat` | No | Defaults to `false` — re-arm after firing |
| `start` | Yes | The opening condition (needs at least one `types` or `states` entry) |
| `end` | Yes | The closing condition (same shape as `start`) |
| `data` | Yes | The time window (see below) |
| `pb` | Yes | The automation that fires on expiry — same shape as bots in [workflows](./workflows.md) |
| `pb.version` | No | The COTLang engine the automation runs on. Defaults to `v3` on create — see [`pb.version`: the COTLang engine](#pbversion-the-cotlang-engine) |
| `description` | No | Written on create, and on update where the backend supports it — see [Updating an SLA](#updating-an-sla) |

## `pb.version`: the COTLang engine

An SLA's automation runs on one of two COTLang engines, and `pb.version` selects it: `"v3"`, `"3"` or `3` runs COTLang v3, and any other value — or none — runs COTLang v2, the default engine. `"v1"`, `"1"` or `1` also makes the runner read `pb` in an older format, a `config` map, so a `pb` with only `stages` stops with `Body not found`. It is the engine's version, not a bot type's: each stage's own `version` is the version of its bot type.

```yaml
pb:
  version: "v3"          # the engine: "v3" or 3 runs COTLang v3; any other value, or none, COTLang v2
  start: send_alert
  stages:
    - key: send_alert
      name: PBMessage
      version: "2.2.0"   # the bot type's version, not the engine's
      # data, next…
```

**On create**, `cotctl` defaults `pb.version` to `v3` when you omit it. **On update, it leaves the server's value alone.** A YAML that omits the key — or carries it as `null` or an empty string — does not change the engine the SLA is already running on.

The two engines differ in what they resolve in a stage's `data` and in which characters break a plain text there. Pick the engine your stages need; [COTLang](./workflows/cotlang.md) has the full rules.

| In a stage's `data` | COTLang v2 | COTLang v3 |
|---|---|---|
| `$VALUE#<key>` | Resolved. In an SLA it reads only `taskGroupId`, `taskId` and `channelId`: the ids, not the Task, its TaskGroup or its Channel | Resolved, from the same three ids |
| `$INPUT#…` | Not a command: the text stays as written | Always throws in an SLA, so the stage fails unless the expression is wrapped in `$IFNULL` |
| `=` | Plain text | Outside a `[fn=>k=v]` function, a parse error, which fails the stage: `a=b`, `?a=b`. Inside one, a single `=` separates the key from the value |
| `#` | Separates a command's arguments; plain text anywhere else | Separates a command's arguments; anywhere else a parse error, as in `Issue #5` |
| <code>&#124;</code> | In a value that is not a command, a <code>&#124;</code> outside parentheses or brackets reads the value as a path: <code>a&#124;b</code> resolves to `undefined` | The pipe operator: <code>a&#124;b</code> resolves to `undefined` |
| `)` and `]` | One that closes nothing crashes the engine (`Hola :)`), and the run fails without any per-stage result; a closed pair stays as written (`see [x]`) | A parse error: `Hola :)`, `see [x]` |
| Escaping | None | A backslash before the character, or a raw literal between triple backticks |

`data.time`, the SLA's time window, is not COTLang on either engine: its `|` separates the unit from the value.

<div className="alert alert--warning">

**Changed in 0.11.0: an update no longer moves an SLA to v3.** `slas apply` used to force `v3` on every update, which quietly moved SLAs created outside `cotctl` — in the webclient or by an older tool — onto COTLang v3. It no longer does: those SLAs stay on whatever engine they have, commonly v2.

**Corrected in 0.19.0:** this page used to say that COTLang v2 leaves a `$VALUE#…` in a stage's `data` unresolved. Both engines resolve it; what they differ in is the table above. Moving an SLA to v3 for `$VALUE#…` buys nothing, and a stage whose plain text holds an `=`, a `#` or a parenthesis can start failing on v3.

**To choose the engine**, write `version` explicitly in the `pb` block. An explicit value was never overwritten by `apply`, on create or on update, and still is not.

</div>

## The time window: `data`

`data` defines how long the window lasts. `time` follows a `<UNIT>|<value>` envelope, where the unit is one of `HOURS`, `DAYS`, `WEEKS`, `MONTHS`, `YEARS`, `MINUTES`, `SECONDS`, `MS`, or `DATE`:

```yaml
data:
  timeType: static     # a fixed duration
  time: "HOURS|24"     # 24 hours from baseDate
  baseDate: default    # what the clock is measured from
```

`baseDate` anchors the clock — `default`, `startDate`, `endDate`, or `resolutionDate`. `timeType: dynamic` uses the same `<UNIT>|<value>` envelope but lets the value reference runtime data rather than a fixed number.

<div className="alert alert--info">

**`start.states` / `end.states` are state codes on the way in, Property IDs on the way out.** You write state codes (or ObjectIds); `cotctl` resolves them, and the backend stores them as the linked Property `_id`s. That's why an exported SLA's `states` may look different from what you wrote — the export reverse-maps them back to codes for you.

</div>

## Updating an SLA

An update writes `display`, `reset`, `repeat`, `start`, `end`, `data` and `pb` — and, since 0.18.0, `description`, where the backend supports it. `code` and `stateMachine` are the SLA's identity: `cotctl` never sends them on an update, so an apply can never rename or move an SLA. `isActive` is not part of the update either: it goes through an activation or a deactivation of its own — see [Activating and deactivating](#activating-and-deactivating).

Within those fields, an update since 0.14.0 sends only what your YAML changes. The backend replaces `start`, `end`, `data` and `pb` whole, so `cotctl` completes a declared one from the stored one — `start: { states: [x] }` keeps the stored `start.types` — and in `pb` each stage is paired with the stored stage of the same `key`. A declared `pb.stages` is still the complete list: a stage it leaves out is removed. The defaults in the table above (`reset: true`, `repeat: false`, …) apply only on create. To change one `pb` stage without restating the others, use a `partial: true` document (0.14.0+), which may leave out `display`, `start`, `end`, `data` and `pb` — see [Partial documents](../commands/apply.md#partial-documents-partial-true).

What changed in 0.18.0:

- **`description` is written on update**, where the backend supports it. The warning that the change was dropped is gone; on an older backend, which still drops it, the apply says so. To keep the stored `description`, write it in the YAML as stored.
- **The SLA is found by its `code`, a deactivated one too**, where the backend supports it. An SLA code is unique in the Company, so a YAML that names an SLA under another state machine than its own is refused, with exit `2` before any write — it used to be taken for a new SLA, which the server then refused as a duplicate, with exit `1` after the writes before it. Point `stateMachine` back at the state machine that holds the SLA. To move it, create it under the new state machine with another `code`, and deactivate the old one.
- **Where the backend supports it, the server reports the changes an update made**, with its warnings and side effects, in the result and in `--json`; `--dry-run` asks the server to validate the update, and otherwise shows `cotctl`'s own preview.
- **Where the backend supports it, an update that finds the SLA changed since `cotctl` read it is refused and writes nothing** (`VERSION_MISMATCH`, exit `1`), once an answer of the run has announced the check; what the apply wrote before it stays. The first SLA update of a `slas apply` run is not checked, nor is an update that reorders `pb.stages`.
- **A YAML that reorders `pb.stages` is still written as on older backends**, the only way that writes an order, with a warning saying so — moving a stage, or putting a new one before a stored one, reorders; removing a stage or adding one at the end does not. Such an update carries no server-reported changes, its `--dry-run` is `cotctl`'s own preview, and the write is not checked against the SLA `cotctl` read.

Since 0.19.0, on an SLA the YAML reactivates, the `VERSION_MISMATCH` check usually refuses before the reactivation, and otherwise after it: the SLA then stays reactivated, and the error ends with `Before that, the SLA was reactivated.`

## Activating and deactivating

**New in 0.18.0, where the backend supports it.** Before, an SLA could not be deactivated at all — not through `cotctl`, the API or the admin webclient. Now an SLA's YAML declares `isActive`, which has no default, and `cotctl` makes the activation or deactivation call apart from the update. There is still no `cotctl slas deactivate`: the YAML is the way.

| Stored | YAML `isActive` | What the apply does |
|---|---|---|
| active | `false` | Writes the update, then deactivates the SLA |
| active | `true` or omitted | Writes the update |
| deactivated | `true` | Reactivates it, then writes the update |
| deactivated | `false` | Sends none of its changes, and says so |
| deactivated | omitted | Refuses the document with exit `2`: an update does not reactivate anything |
| none | `false` | Creates it, then deactivates it |

- **Deactivating an SLA cancels its live Schedules.** The server announces how many, and the apply prints it as a warning; a dry run only counts them. Re-applying a deactivated SLA with `isActive: false` finishes a cancellation that was cut short.
- **It takes two permissions**, `admin-slas-write` and `admin-schedules-write`, since the server cancels the Schedules as the user who deactivates the SLA.
- **An older backend refuses the document** before anything is sent, with exit `2`, and the message says what the server lacks. On such a backend, leave `isActive` out of your SLAs.

<div className="alert alert--warning">

**A deactivated SLA named without `isActive` is refused (0.18.0+)** — by every apply, `--dry-run` included, with exit `2` before any write. Before, the apply took it for a new SLA and tried to create it again, which the server refused for its duplicate `code`, with exit `1` after the writes before it. Declare `isActive: true` to reactivate it and write the YAML's changes, or `isActive: false` to leave it as stored. To create a new SLA instead, give it another `code`.

</div>

## Working with SLAs

```bash
# Read
cotctl slas list                                   # across the active workflows
cotctl slas list --state-machine sm_po_main        # one SM
cotctl slas list --state-machine sm_po_main --all  # include deactivated SLAs, where the server lists them
cotctl slas list --task-group wf_po                # one workflow (0.18.0+)
cotctl slas get sla_review_window                  # by code alone (0.18.0+)
cotctl slas export sla_review_window -o sla.yaml

# Write
cotctl slas apply -f sla.yaml --dry-run
cotctl slas apply -f sla.yaml -y
cotctl slas apply -f sla.yaml -y --json            # one JSON object per SLA (0.18.0+)
```

`get` and `export` find the SLA **by its code alone** (0.18.0+): without `--state-machine` they look it up among the state machines of the workflows, the active workflows first, then the inactive ones. Before 0.18.0 they required `--state-machine <smCode>`, which still names the state machine. `apply` reads the SM from each document's `stateMachine` field and takes `-f/--file` (required), `--dry-run`, `-y/--yes`, `--allow-script-bots` (for a `PBScript`, `CCJS` or `ESMCode` stage) and, new in 0.18.0, `--json`, which prints one JSON object per SLA on stdout, errors included, as `schedules apply --json` does; it handles multi-document files. When the same SM code exists in more than one workflow, add `--task-group <workflow>` to disambiguate — `cotctl` will tell you when it's needed.

`--task-group <workflow>` also narrows the lookup of `get` and `export` to that workflow. On `slas list` without `--state-machine` it used to be ignored; since 0.18.0 it lists only the SLAs of the workflow it names — none, still with exit `0`, when it names no active workflow. Since 0.19.0 that empty list comes with a line on stderr: that the workflow is inactive, and `--state-machine <smCode>` lists the SLAs of one of its state machines, or that no workflow has that code. The exit code is still `0`, and `--json` still prints `[]`. `slas list --all`, `get` and `export` find a deactivated SLA where the server lists them, and the export writes it with `isActive: false`, so its YAML applies again.

<div className="alert alert--warning">

**Fixed in 0.16.0: every SLA apply reported a failure that wasn't one.** From 0.12.0 through 0.15.x, each SLA create and update ended in `the backend accepted the write but answered with no Sla document, so nothing was written`, with exit `1`, although the write had happened. `slas apply` and `apply --dir` now report `created` or `updated` and exit `0`.

The side effect worth checking: in those versions `apply --dir` stopped after the first file holding an SLA, unless `--continue-on-error` was passed, so the files after it — the rest of the SLA files, then the schedule, user, bot and webhook ones — were never applied. With 0.16.0 they are. Review those files first, or run the same `apply --dir` with `--dry-run`. A script that read that exit `1` as "nothing was written" now gets `0` for the same write.

</div>

There's no `cron` in an SLA — it's driven by state transitions and its time window, not a schedule. If you want a cron cadence, that's a [schedule](./schedules.md).

### SLAs of an inactive workflow

Since 0.18.0, `slas get`, `slas export`, `slas list --state-machine` and `slas apply` look for the state machine in the active workflows first, and in the inactive ones when no active workflow holds it. Before, they named the inactive workflow (0.16.0+) and stopped: the reads exited `1` and `apply` exited `2`. Now:

| The inactive workflow | Read | Update, activate, deactivate | Create |
|---|---|---|---|
| Only its Group is inactive, as `cotctl workflows deactivate` leaves it | Yes | Yes | Yes |
| Its TaskGroup is deactivated too, as `workflows apply --rollback` can leave it | Yes, on a backend that lists what is under a deactivated TaskGroup | Yes, where the backend supports it | No: refused with exit `2` before anything is sent |

Under a deactivated TaskGroup, an update that would take the old route — with `COTCTL_LEGACY_PATCH` set, on a server without the routes that accept a deactivated TaskGroup, or when it changes what only the old route writes, such as a new order of `pb.stages` — is refused the same way, with exit `2` before anything is sent, since the server answers the old route there with a `500`; the reactivation the YAML asks before it is not sent either.

Finding a deactivated TaskGroup takes a profile whose AccessRole grants `web-admin-read` or `web-admin-write`, named exactly — a wildcard such as `admin-*-read` does not count. For any other profile that TaskGroup answers 404, and its state machines read as not found; the not-found error then adds a line naming the inactive Groups whose TaskGroup did. In an `apply --dir` that also applies the workflow with `isActive: true`, the workflow is written first, so its SLAs are created and updated as in an active one, and `--dry-run` previews them that way.

A pipeline that relied on the refusal to leave an inactive workflow's SLAs untouched must now leave those documents out of what it applies. `slas list` without `--state-machine` still lists the SLAs of the active workflows only.

### When a workflow cannot be read

Since 0.18.0, a 401, or an expired session, while reading a workflow's state machines or SLAs ends `slas list`, `slas get` and `slas export` with exit `1`, and fails each SLA of `slas apply` and `apply --dir` the same way. Before, `slas list` passed over that workflow and exited `0`, and `slas apply` said the state machine was not found, with exit `2`. Run `cotctl login` again and re-run the command.

Any other failure to read a workflow — a refused permission, a rate limit, a server error — no longer reads as a workflow without the state machine: the not-found error of `get`, `export`, `list --state-machine` and `apply` adds a line naming the workflows that could not be read, with their error, and `slas list` without `--state-machine` warns on stderr about each one it had to leave out. It still exits `0`, and `--json` prints what it read.

## Invoking a routine

Like other automations, an SLA's `pb` can invoke a standalone [routine](./routines.md) via a `PBScript` stage — `cotctl` validates the routine code exists before applying, and validates each stage's bot type and version against the live catalog.

## Apply order

In a directory apply, SLAs come after workflows and routines (so the SM they attach to, and any routine they invoke, already exist) and before schedules. `cotctl apply --dir` enforces the order.

## See also

- [Workflows](./workflows.md) — SLAs attach to a workflow's state machines; also the full ParametrizedBot reference
- [Routines](./routines.md) — the PBScripts an SLA's `PBScript` stage invokes
- [Bot types](./bot-types.md) — the stage catalog and version checks
- [Schedules](./schedules.md) — for cron-driven automation (SLAs are event/time-window driven)
