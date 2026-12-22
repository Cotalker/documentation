---
title: Workflow bots
sidebar_label: Overview
displayed_sidebar: developer
---

<!-- adapted from: repositories/cotctl/docs/workflows/bots/README.md, data-context.md, company-specific.md @ a589a955 (2026-12-18); trigger inputs and COTLang examples: backend-monorepo release-5.13.8 (5e8eca2ea3) -->

A **bot** is a unit of automation that runs inside a workflow. When a task changes state, or a survey is answered, the workflow engine executes the bots you wired into that transition — one after another — and routes to the next stage based on the branch each bot returns. Bots are how a workflow *does* things: create a task, send a message, call an external API, branch on a value.

This section is the human-readable catalog. Every bot Cotalker supports is grouped here by family, with a one-line description, a minimal YAML example, and the parameters you actually need day to day. For the exhaustive parameter list of any single bot, use `cotctl bot-types versions <BotType>` (see [Checking versions](#checking-versions-and-the-live-catalog)) or search the RAG-backed reference.

## How a bot is declared in YAML

Bots live inside one of these slots of a workflow: `requiredSurvey.bots`, `state.subtask.bots`, `state.next[i].bots`, or `state.surveyTriggers[i].bots`. Each bot is a small state machine of its own — a list of `stages`, each naming a bot type and routing its outputs:

```yaml
bots:
  - name: my-bot                # workflow-level name for this bot
    start: s1                   # first stage to run
    stages:
      - key: s1
        name: PBUpdateTask      # the bot TYPE (technical key)
        version: "2.2.0"        # optional; see "Checking versions" below
        data:                   # type-specific parameters, written in COTLang
          _id: "$VALUE#_id"     # a bot on a transition: the saved Task is at the root
          taskGroup: "$VALUE#taskGroup"
          status1: "5d2fd97cb448357a12fe59ac"
        next:                   # where to go for each output branch
          SUCCESS: ""           # "" ends this bot
          ERROR: notify_failure # a stage that reports the failure (see "Error branches")
```

Two rules that trip people up:

- **cotctl does not resolve ObjectIds inside `stage.data`.** You must pass real ObjectIds. The only automatic resolutions are `surveyTriggers[].survey` (code → ObjectId) and AccessRole permissions by name. Inside `data`, a survey code in `surveyId` will *not* be resolved — pass the ObjectId.
- **Each bot declares its own output branches** (`SUCCESS`/`ERROR`, `IF`/`ELSE`, `FOUND`/`NOT-FOUND`, `DEFAULT`, …). Declare in `next` every branch the bot can return, or the engine may not find a downstream stage.

## Values in `data` are COTLang

When a bot runs, the strings in its stages' `data` are resolved as **COTLang**, on one of two engines. The bot's own `version`, beside its `name`, picks the engine — without one, as in the example above, it is COTLang v2 — and a stage's `version` does not: that one is its bot type's (see [Which engine runs a bot](../resources/workflows/cotlang.md#which-engine-runs-a-bot)). Every example in this catalog builds its dynamic values from three commands:

| You need | Write | Reads |
|---|---|---|
| A key of the run's input | `$VALUE#channel` | the `channel` of the input [the trigger builds](#what-data-a-bot-sees-value--data) |
| A key deeper in it | <code>$VALUE#sentAnswer&#124;_id</code> | the `_id` inside `sentAnswer` |
| A key of an earlier stage's result | <code>$OUTPUT#s_create#task&#124;_id</code> | the `task._id` of the result of stage `s_create` |
| A value inside a text | `$JOIN# #PO#($VALUE#name)` | `PO` and the Task's name, joined by a space |

- **A path goes deeper with `|`, never `.`.** `$VALUE#task._id` reads a key literally named `task._id`, finds none, and resolves to nothing.
- **A command inside another goes in parentheses**, as `($VALUE#name)` does in the `$JOIN` above. A text that merely contains a command — `"PO $VALUE#name"` — is not resolved: it stays as written on COTLang v2, and fails to parse on v3.
- **A `{{…}}` placeholder is not COTLang.** It reaches the bot as literal text, on both engines. The only place a `{{…}}` you write is rendered is the `htmlTemplate` of [`PBTemplate`](./actions-messaging-and-surveys.md#pbtemplate) `3.0.0` and [`PBEmail`](./actions-messaging-and-surveys.md#pbemail) `3.0.0`–`3.0.1`, with Mustache, against `img` and the stage's `content`. Without an `htmlTemplate`, those versions render a default template stored on the server.
- **A plain text is parsed too.** On COTLang v3, `=`, `#`, `|`, `(`, `)`, `[` and `]` are reserved in it, so `"Acme (renamed)"` fails the stage unless escaped; v2 has no escape at all, and a `)` that closes nothing crashes its run. See [What each engine resolves](../resources/workflows/cotlang.md#what-each-engine-resolves) and [Escaping on COTLang v3](../resources/workflows/cotlang.md#escaping-on-cotlang-v3).

## Error branches

A stage that can fail points `ERROR` at a stage someone will see: a failure that takes `ERROR: ""` ends the run unnoticed, and the run is still logged as executed. So the examples in this catalog point it at a `notify_failure` stage — a pinned `PBMessage` to a channel the team watches. A bot whose failures no `ERROR` branch catches says so in its section, with what to do instead.

Four facts decide whether an `ERROR` branch fires when the stage fails:

- **The default version of many types does not report on `ERROR`.** The default `PBEmail` and `PBMessage` return `DEFAULT` whether the send worked or not; the default `PBCreateTask` sends a task it did not create to `NOT-CREATED` and throws on a refusal; the default `PBChangeState` declares only `DEFAULT` and throws on a refusal. Pin `PBEmail` `3.0.1`, `PBMessage` `2.2.0`, `PBCreateTask` `2.0.1` and `PBChangeState` `2.1.0`. `cotctl bot-types versions` does not show the branches, so a forced run is the check.
- **Pinning an existing stage renames its `next` keys.** The pinned versions accept only `SUCCESS` and `ERROR`, and the engine checks the keys before the bot runs (an empty `next` passes): a stage that keeps `DEFAULT`, `CREATED` or `NOT-CREATED` never runs its bot — it takes `ERROR` on every run or, with no `ERROR` key, ends the run silently. `cotctl validate` does not flag it, so rename `DEFAULT` and `CREATED` to `SUCCESS` and `NOT-CREATED` to `ERROR` when you pin. A `PBCreateTask` stage holding both `NOT-CREATED` and `ERROR` can keep only one of the two handlers.
- **Pinning can also break an existing stage's `data`.** Every pinned version validates `data` before the bot runs and refuses any key it does not list, where the default checks little more than that `data` is there: `PBEmail` `3.0.1` needs `targets` as email addresses, `PBMessage` `2.2.0` a `sentBy` ObjectId and a non-empty `channelIds`, the 2.x `PBCreateTask` `name` as a non-empty list of strings and `taskGroup` as an ObjectId, the 2.x `PBChangeState` `tid`, `smState` and `taskGroup` as ObjectIds.
- **A failure the bot throws takes no branch.** The branches a version declares do not decide it — the engine follows whatever key the stage's `next` holds — the way the bot fails does: one it reports takes `ERROR`, one it throws stops the run as `UNHANDLED_ERROR`. So `PBCalendar` `2.0.0` declares only `DEFAULT` and still reports on `ERROR`, while `PBGiphy`, the `ST*` bots and `CBCheckOTsched` throw, and `PBWhatsApp` reports a failed send on `DEFAULT`. A bot type or version the scheduler does not register fails the whole run before its first stage runs.

The full rule, with a handling stage and how to test both branches, is in [Give every stage that can fail an error path](../resources/routines.md#give-every-stage-that-can-fail-an-error-path). It applies to every bot graph: a workflow bot, a Routine `body`, an SLA `pb`, a Schedule `body` and a Bot's `parametrizedBot`.

## Choosing the right bot

Reach for a first-party bot before writing custom JavaScript. The table below maps a need to the recommended bot; the "Instead of" column is the common anti-pattern to avoid.

| Need | Use | Instead of | Notes |
|------|-----|------------|-------|
| Create a task | `PBCreateTask` | `CCJS` + custom API call | Pin `2.0.1`: the default version takes `ERROR` only on a missing `name` or `taskGroup` |
| Update task fields (status, assignee, dates) | `PBUpdateTask` | `CCJS` | `2.2.0` adds performance tracking |
| Advance the state machine | `PBChangeState` | `PBUpdateTask` (does not record SM history) | Pin `2.1.0`: the default version throws on a refusal instead of taking `ERROR` |
| Duplicate a task | `PBDuplicateTask` | manual `PBCreateTask` | `ignoreChildren: true` skips children |
| Send a channel message | `PBMessage` | `PBSendCustomNotification` (that one is for push) | Pin `2.2.0`: the default never takes `ERROR` ([error paths](../resources/routines.md#give-every-stage-that-can-fail-an-error-path)) |
| Message many channels | `PBBulkMessage` | `FCEach` + `PBMessage` loop | ~90% fewer network calls |
| Send a survey | `PBSendSurvey` | `PBMessage` | `editMode: true` for drafts |
| Reopen a sent survey | `PBEditableSurvey` | `PBSendSurvey` with `editMode` | |
| Copy a survey to another channel | `PBCopySurvey` | `PBSendSurvey` | |
| Send an email | `PBEmail` | `NWRequest` to SES/SMTP | Pin `3.0.1`: the default never takes `ERROR` ([error paths](../resources/routines.md#give-every-stage-that-can-fail-an-error-path)) |
| Push notification + channel message | `PBSendCustomNotification` | `PBMessage` | |
| WhatsApp template | `PBWhatsApp` | `NWRequest` to a BSP | needs a valid `contractCode` |
| Generate a PDF | `PBPdf` (4.0.0) | `PBTemplate` (HTML only) | |
| Extract data from a PDF | `PBPDFExtractor` | `CCJS` | Adobe Extract API (gated) |
| Render HTML from a template | `PBTemplate` | `CCJS` string concatenation | |
| Generate a QR code | `PBQRCode` | `NWRequest` | |
| Create a channel | `PBCreateChannel` | `JPChannel` | |
| Patch a channel | `PBUpdateChannel` | `JPChannel` (RFC 6902) | |
| Hide all channel messages | `PBCleanChannel` | `PBHideMessages` (specific ids) | |
| Add a user to a channel | `PBChannelAddUser` | `JPChannel` | |
| Create / update a user | `PBCreateUser` / `PBUpdateUser` | `NWRequest` to `/users` | |
| Patch a property granularly | `PBUpdateProperty` (3.0.0) or `JPProperty` | `CCJS` | JP* is raw JSON Patch |
| Add editor/follower to a task | `PBTaskAddEditor` | `PBUpdateTask` with `editors[]` | additive; supports `operation: remove` |
| Iterate over an array | `FCEach` (4.1.0) | `CCJS` `forEach` | one subcontext per item |
| Iterate large arrays in batches | `FCEachBulk` | plain `FCEach` | configurable `batchSize`/`concurrency` |
| Conditional branch | `FCIfElse` | `CCJS` | `eq`/`neq`/`gt`/`lt`/`gte`/`lte` |
| Switch (first / all matches) | `FCSwitchOne` / `FCSwitchAll` | nested `FCIfElse` | |
| Switch by a survey list answer | `PBSwitchList` | `FCSwitchOne` | next-keys match the question's `code[]` |
| Inline boolean gate | `PBConditional` | `FCIfElse` | returns `TRUE`/`FALSE` |
| Pause the workflow | `FCSleep` | `CCJS setTimeout` | |
| HTTP to an external system | `NWRequest` (2.0.0) | `CCJS` with `fetch` | supports `simulation` mode |
| Check if an answer exists | `PBAnswerChecker` | `NWRequest` to `/answers` | |
| LLM query with MCP tools | `PBLLMRunner` | `NWRequest` to Vertex | |

If nothing fits, the escape hatches are the script-executing bots — see [Network & code](./network-and-code.md). They run arbitrary JavaScript and are blocked unless you apply with `--allow-script-bots`.

## The bot families

| Family | Page | What lives there |
|--------|------|------------------|
| Flow control (`FC*`) | [Flow control](./flow-control.md) | Loops, branches, switches, sleep |
| Data extraction (`JP*`, `ST*`) | [Data extraction & patching](./data-extraction.md) | Raw JSON Patch and survey-answer string tools |
| Network & code (`NW*`, script bots) | [Network & code](./network-and-code.md) | HTTP requests and the gated JS escape hatches |
| Tasks & channels (`PB*`) | [Actions: tasks & channels](./actions-tasks-and-channels.md) | Create/patch tasks, channels, editors, messages hiding |
| Messaging & surveys (`PB*`) | [Actions: messaging & surveys](./actions-messaging-and-surveys.md) | Messages, email, WhatsApp, surveys, buttons |
| Data & integrations (`PB*`) | [Actions: data & integrations](./actions-data-and-integrations.md) | Properties, users, PDF, sheets, payments, LLM, calendars |

## What data a bot sees (`$VALUE` / `data`)

A bot that looks identical in YAML behaves differently depending on **which slot triggered it**. The engine builds the run's input from the trigger, and `$VALUE#<key>` reads it, on both COTLang engines. A key that input does not hold resolves to nothing, so check which slot your bot lives in before you reference one.

| Slot | What the input holds |
|---|---|
| `state.next[i].bots` | The Task that went through the transition, as saved after the change, **at the root**: `$VALUE#_id`, `$VALUE#channel`, `$VALUE#taskGroup`, `$VALUE#smState`, `$VALUE#status1`, `$VALUE#assignee`, … |
| `state.subtask.bots` | The subtask being created, as saved, at the root |
| `state.surveyTriggers[i].bots` | The Task at the root, plus the answer that fired the bot under `sentAnswer` |
| `requiredSurvey.bots` (the StartForm) | `answer`, `task` and `meta` — see below |

The other kinds that run bots fill it their own way: an SLA with only `taskGroupId`, `taskId` and `channelId`; a Routine run by a `PBScript` stage with that stage's `data.data`, and one an API call runs with that call's `data`, plus a `source` key; a Schedule with its `body.data`; a Bot with `channel`, `message` and `cmdArgs` when its slash command fires it — the whole Channel and Message, not their ids — or with the body of the API call that runs it, plus a `source` key. No Workflow trigger provides keys such as `tasks`, `amount` or `csv`: they exist only where the run's caller passes them — a `PBScript` stage's `data.data`, a Schedule's `body.data`, or the body of an API run. See [What each engine resolves](../resources/workflows/cotlang.md#what-each-engine-resolves).

**`requiredSurvey.bots` — the StartForm.** These bots run only when the StateMachine's `taskChannelType` is `bound`, the backend's default. The Workflow YAML does not set it, so a StateMachine `cotctl` creates is `bound`, and an update keeps the stored value: on one switched to `unbound` or `unbound-hierarchy` the server refuses to open a new StartForm (`Initial state machine must be configured with channel type bound to work with required surveys`); a StartForm opened before the switch is saved when submitted, but its bots never run and nothing reports it. When the StartForm is submitted, the input is:

| Field | What it holds |
|-------|--------|
| `answer` | the submitted answer document: its `_id`, `uuid`, `user`, `survey`, `channel` and `data`, among others |
| `task` | the Task the StartForm created, when `requiredSurvey.autoCreateTask` is `true` and the answer is not a sub-survey's; otherwise `null` |
| `meta.parentTask` | the parent Task's id, if any |
| `meta.taskGroup` | the TaskGroup's id |

```yaml
data:
  responderId: "$VALUE#answer|user"     # the user who submitted the StartForm
  taskGroupId: "$VALUE#meta|taskGroup"
  taskId: "$VALUE#task|_id"             # only with autoCreateTask: true
```

**`state.surveyTriggers[i].bots` — a survey answered inside a running state.** Here the engine spreads the **Task at the root** and puts the answer under `sentAnswer`:

| Field | Origin |
|-------|--------|
| `_id`, `channel`, `taskGroup`, `smState`, … | the Task's fields, spread at the root |
| `sentAnswer` | the answer that triggered the bot |

```yaml
data:
  taskId: "$VALUE#_id"                  # the Task itself, at the root
  taskChannel: "$VALUE#channel"
  answerId: "$VALUE#sentAnswer|_id"
```

Common mistakes in a `surveyTriggers` bot:

- Reading `$VALUE#task|_id` — the Task's fields are at the root, so it is `$VALUE#_id`.
- Reading `$VALUE#answer|…` — the key is `sentAnswer` there.
- Reading `$VALUE#meta|taskGroup` — there is no `meta`; read the Task's own `$VALUE#taskGroup`.

**Reading one question's answer.** An answer's `data` is a list with one entry per question, and an entry keeps the values in `process`. Pick the entry by its identifier with `[find=>identifier=<identifier>]`: `$VALUE#sentAnswer|data|[find=>identifier=due_date]|process|0` reads the first value of the `due_date` question. In a StartForm, start from `$VALUE#answer|data` instead.

## Company-specific bots (`CB*`)

A handful of bots (`CB*`) are loaded **only for specific tenants** and will fail anywhere else. Do not use them in cross-company workflows unless you have confirmed the bot is registered in the target environment.

| Bot | Purpose |
|-----|---------|
| `CBCheckOTsched` | Trigger the `checkOT` scheduler once (testing utility) |
| `CBCoronelCreateMtNotification` | Push maintenance notifications to SAP via WS1 SOAP |
| `CBGruas` | Pull crane registers into a PostgreSQL DB, split by shift |
| `CBRocketReachIOGetContact` | Despite the name, sets `smState` on a task (`patchTask`) |
| `CBRocketReachIOSearch` | **Stub** — always returns `SEARCH_ERROR` (real call commented out) |
| `CBErrorMessages` | Return channel messages whose content matches substrings |
| `CBGetDeadTimeAnswer` | Look up a dead-time / delay answer by composite id |
| `CBValidateAssignation` | Validate a dead-time assignation equals the actual duration |
| `CBValidateClose` | Validate no dead time ends after the shift's real end |
| `CBValidateStart` | Validate the real start falls inside the planned window |
| `CBValidateTM` | Validate a new dead time fits inside the planned shift |

`CBCheckOTsched` throws its failures instead of reporting them, so no `ERROR` branch catches them: read its log entry after each test run.

These bots depend on tenant-specific env vars, hard-coded survey ids and external services (SAP, PostgreSQL, SOAP). Treat them as internal integrations, not reusable building blocks, and confirm behavior with the owning team before designing a workflow around them.

## Checking versions and the live catalog

Most bots ship several versions, and the recommended one changes over time. The catalog is served by the backend, so query it live rather than trusting a static list:

```bash
cotctl bot-types list                    # full catalog: every type, its versions, and whether it has a default
cotctl bot-types versions PBUpdateTask   # versions + default for one type
```

Notes:

- `cotctl bots versions <BotType>` still works as a **deprecated alias** of `cotctl bot-types versions`. `cotctl bots list` is not an alias: it lists your Bot entities, not the catalog.
- A `stage.name` that is not a known bot type produces a **warning** at apply time (typo detection), not a hard error — double-check the exact key when you see one.
- A few bots have **no `default` version** and require an explicit `version:` — `PBCalendar` (`2.0.0`) and `PBReport` (`1.0.0`) are the notable ones.
- **On an update, an omitted `version` keeps the stored one** (since 0.14.0 — it used to mean the type's default). Write `version: null` to send a stage back to its type's default. So an update may leave out the `version` of a type with no default when the stored stage pins one, and a kept version the catalog no longer registers only draws a warning.

## Required `data` entries

The live catalog also says which `data` entries each bot type and version **requires** — the ones the webclient won't save a stage without. Since **0.14.0**, every apply checks each stage it writes — in a Workflow's bot slots, a Bot, a Routine, an SLA and a Schedule, with or without `partial: true` — and **refuses with exit `2`**, `--dry-run` included, a stage that would be written without one:

```
… would be written without data.<key>, which its bot type requires; …
```

- **Empty means** absent, `null`, `""` or `[]` — an empty object `{}` counts as a value — and every element of a list must hold a value too: `user: ["", "u1"]` is refused as `data.user[0]`.
- **It compares with the stored stage**, paired by `key`. A stage is refused when the stored stage has the entry and the update drops it, and when nothing is stored — a new stage, one that moves to another bot type or version, or a list element the stored list lacks. A stage written over a stored one that **already lacks** the entry only draws a warning, so an export re-applies as it is over the stages it came from — except a Routine exported with 0.13.0 or earlier, which dropped every empty object: re-export it, or its `PBScript` stage is refused where the stored one holds `data.data: {}`.
- **Promoting between companies:** an export applied to another company (QA → production) is checked against the stages stored *there*, so a stage that doesn't exist there yet is new, and every entry it lacks is refused.
- **`PBScript` needs `data.data`** — the routine's input, and the only part of the stage's `data` that `PBScript` passes to the routine. Write `data: {}` when the routine takes no input. Every `PBScript` example `cotctl` shipped before 0.14.0 left it out, and an input written beside `code` never reached the routine.
- A catalog that cannot be read skips the check, with one warning. `cotctl validate -f --remote` runs the same check on a Workflow's stages but only warns, since it has no stored stage to compare with.
