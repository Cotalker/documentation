---
title: Tutorials
sidebar_label: Tutorials
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/docs/{bots,routines,schedules,slas,property-types,properties}/, repositories/cotctl/src/commands/{bots,routines,schedules,slas,property-types,properties,surveys,workflows,validate,apply}.ts, repositories/cotctl/examples/{bots,routines,properties}/ @ 18d0110b (2026-11-04); validate kinds and routines test: src/commands/{validate,routines}.ts, src/lib/offline-checks.ts @ d49bd6bf (2026-12-17); Bot create without parametrizedBot: src/resources/bot.resource.ts, examples/bots/bot-minimal.yaml @ a589a955 (2026-12-18); backend: repositories/backend-monorepo/packages/svc-core/server/api/api.register.ts, repositories/backend-monorepo/packages/svc-core/server/api/v1/bot/{validation-schemas/bot-validators.ts,comm/bot.v3.ts}, repositories/backend-monorepo/packages/svc-core/server/api/v1/message/message.bot.controller.ts @ 5e8eca2ea3 (release-5.13.8) -->

The reference pages tell you *what* each command does. This page shows you *how* they fit together, with complete, follow-along recipes for the things you'll actually do on a project. Each recipe lists what you need before you start and what success looks like, so you can tell when it worked.

If you haven't installed and authenticated yet, start with [Installation](./installation.md) and [Authentication](./authentication.md) — every recipe below assumes you have a working profile.

## Recipe 1 — Log in and confirm your setup

**What you'll need:** `cotctl` installed, and admin access to an environment.

```bash
# Log in (browser flow by default)
cotctl login --url https://web.cotalker.com --subdomain acme

# Confirm the profile was saved
cotctl profile list
```

**What success looks like:** `cotctl profile list` shows an `acme` row with your URL and user. You're ready to run any command with `-c acme`.

## Recipe 2 — Create a new survey from scratch

**What you'll need:** a working profile, and an idea of the form you want to build.

```bash
# 1. Write the YAML (see the Surveys reference for structure)
vim my-survey.yaml

# 2. Validate it offline — catch mistakes before touching the environment
cotctl validate -f my-survey.yaml

# 3. Preview what would be sent, changing nothing
cotctl apply -f my-survey.yaml -c acme --dry-run

# 4. Apply for real
cotctl apply -f my-survey.yaml -c acme
```

**What success looks like:**

```
Survey "my_survey" created successfully
```

<div className="alert alert--info">

This validate → dry-run → apply sequence is the safe default for *every* resource, not just surveys. Build the habit now.

</div>

## Recipe 3 — Modify an existing survey

**What you'll need:** the `code` of a survey that already exists.

```bash
# 1. Export it as your starting point
cotctl surveys export existing_survey -c acme -o survey.yaml

# 2. Edit the YAML
vim survey.yaml

# 3. Validate, then apply — it updates automatically because the code exists
cotctl validate -f survey.yaml
cotctl apply -f survey.yaml -c acme
```

**What success looks like:** `Survey "existing_survey" updated successfully` — or, when your edit changes nothing the server doesn't already hold, `Survey "existing_survey" unchanged — nothing to send`. You can add, remove, edit, and reorder questions freely — `cotctl` matches them by `identifier` and preserves their IDs.

## Recipe 4 — Promote a survey between environments

**What you'll need:** profiles for both the source and the target environment.

```bash
# 1. Export from the source
cotctl surveys export my_survey -c acme-prod -o survey.yaml

# 2. Apply to the target
cotctl apply -f survey.yaml -c devteam
```

**What success looks like:** the survey is created in the target environment. The exported YAML contains IDs from the source, but those are ignored on creation — the target generates its own.

## Recipe 5 — Build and deploy a workflow from a scaffold

This is the big one — the full loop from nothing to a live workflow.

**What you'll need:** a working profile and a name + short code for your flow.

```bash
# 1. Generate the skeleton
cotctl workflows scaffold --name ordenes-compra --code oc \
  --display "Órdenes de Compra"

# 2. Customize the generated files:
#    - states in data-model/states.yaml
#    - transitions in workflow.yaml
#    - roles/permissions in access/

# 3. Validate the whole folder offline
cotctl validate --dir ordenes-compra/

# 4. Apply — entities deploy in the right dependency order automatically
cotctl apply --dir ordenes-compra/ -c dev

# 5. Run the production-readiness checklist against the live workflow
cotctl validate --workflow ordenes_compra -c dev
```

**What success looks like:** step 4 reports `N created, 0 errors`, and step 5 ends with `production ready`. Steps 2–5 form a loop you can repeat safely — every apply is idempotent.

## Recipe 6 — Ship a slash-command bot

A **Bot admin** owns the `/<command>` shortcuts operators type in the chat. This recipe takes you from an empty file to a `/hola` command a Channel runs.

**What you'll need:** a working profile with Bot-admin access.

Start from `examples/bots/bot-minimal.yaml` in the cotctl repo, or write the file from scratch — the `name` is the upsert key (unique per company) and `commands[]` holds the slash-commands:

```yaml
kind: Bot
name: "Saludo Bot"
description: "Bot que saluda con /hola"
commands:
  - description: "Saluda al usuario"
    isSlash: true
    slashCmd: "hola"
    isActive: true
```

This example leaves out `parametrizedBot`, the Bot's stage graph, and not every company accepts that on a create. A company with `enableSecurity` on requires `parametrizedBot` to create a Bot: there `validate` and the dry run pass, and the apply fails with the backend's refusal (exit `1`), because neither checks what the company enforces. A company without it stores the Bot with an empty graph. To create it in any company, add a stage graph, as `examples/bots/bot-with-survey-command.yaml` does. An update never needs one.

```bash
# 1. Pre-flight offline: since 0.19.0 `cotctl validate` checks Bot files
#    against their schema, with no request.
cotctl validate -f bot.yaml

# 2. Dry-run: it also checks the file against the environment (the embedded
#    ParametrizedBot's bot versions, for one) and previews the change
#    without applying it.
cotctl bots apply -f bot.yaml -c acme --dry-run

# 3. Apply for real
cotctl bots apply -f bot.yaml -c acme -y

# 4. Test it: add the bot to a Channel, then type in that Channel
#    /hola
```

**What success looks like:** step 3 reports the bot created, and typing `/hola` in a Channel that holds the bot starts a run of its `parametrizedBot`. A bot that is not `global` answers only in the Channels whose bots include it, and `cotctl` has no command that adds a bot to a Channel; with `global: true` it answers in every Channel of its company instead. This minimal bot has no stages, so its run posts nothing in the chat: give it a stage graph, as `examples/bots/bot-with-survey-command.yaml` does, to see `/hola` answer. There is no `cotctl bots test` command — you exercise a bot by invoking its slash-command from the chat.

<div className="alert alert--info">

Since 0.19.0, `cotctl validate` — `-f` and `--dir` — checks **Bot**, **Routine**, **Schedule**, **SLA** and **Webhook** files against their schemas too, as it checks the other seven kinds; earlier versions failed them as an unknown kind, and `<family> apply --dry-run` was the only check before a write. `validate` makes no request without `--remote`, and with it checks only that the token can write these five kinds, so the dry run still checks what only the environment knows — the bot versions in its catalog, the Routines a `PBScript` stage names — before it writes anything.

</div>

To go further — a survey-command that fires a form, plus an embedded graph that calls a Routine — see `examples/bots/bot-with-survey-command.yaml`.

## Recipe 7 — Scheduled automation: a Routine on a cron

A **Routine** (PBScript) is a reusable script; a **Schedule** fires one on a cron. This recipe wires them together: write the routine, test it, then schedule it.

**What you'll need:** a working profile, the `_id` of a chat channel for the routine to post into, the `_id` of the user shown as the sender, and the `_id` of a channel the team watches for failures.

```yaml
# rutina.yaml — see examples/routines/routine-minimal.yaml
kind: Routine
code: rutina_saludo_simple     # upsert key — immutable after creation
display: "Rutina de saludo"
body:
  start: send
  stages:
    - key: send
      name: PBMessage
      version: "2.2.0"          # pinned: the default version never takes ERROR
      data:
        content: "Hola desde una rutina"
        contentType: "text/plain"
        sentBy: "6a000000000000000000beef"   # the user shown as the sender
        channelIds:
          - "6a000000000000000000abcd"       # a real channel _id
      next:
        SUCCESS: ""
        ERROR: notify_failure
    - key: notify_failure
      name: PBMessage
      version: "2.2.0"
      data:
        content: "La rutina de saludo no pudo enviar su mensaje."
        contentType: "text/plain"
        sentBy: "6a000000000000000000beef"
        channelIds:
          - "6a000000000000000000fa11"       # a channel the team watches
      next:
        SUCCESS: ""
        ERROR: ""                            # the handling stage ends the run either way
```

A failed send goes to `notify_failure` instead of ending the run unnoticed — see [Give every stage that can fail an error path](./resources/routines.md#give-every-stage-that-can-fail-an-error-path).

```bash
# 1. Validate offline (0.19.0+), then dry-run and apply
cotctl validate -f rutina.yaml
cotctl routines apply -f rutina.yaml -c acme --dry-run
cotctl routines apply -f rutina.yaml -c acme -y

# 2. Fire it once to confirm it works. --dry-run prints the payload without
#    launching it; drop --dry-run to execute for real — this has REAL side
#    effects (it posts the message, and would create/transition tasks if the
#    routine did that). --wait (0.19.0+) waits for the run and exits 0 when
#    no stage's ERROR stopped it, 6 when it failed.
cotctl routines test rutina_saludo_simple -c acme --dry-run
cotctl routines test rutina_saludo_simple -c acme --wait
```

Since 0.19.0 you can also try the file before step 1 applies it: `cotctl routines test -f rutina.yaml -c acme --wait` runs it as written, without saving it — with the same real side effects. `--wait` needs backend `release-5.13.0` or later and the `admin-schedules-read` permission; on an older backend drop it, and read the run with `cotctl schedules logs` and the `TEST_` code the test printed. See [routines test](./commands/routines-test.md).

Now schedule it. The schedule's `body` invokes the routine through a `PBScript` stage:

```yaml
# sched.yaml
kind: Schedule
code: sched_saludo_diario
time: "2026-07-07T12:00:00Z"    # first occurrence
cron: "0 9 * * *"               # every day at 09:00 — UNIX 5-field, NOT Quartz
cronTimeZone: America/Santiago
body:
  start: run_routine
  stages:
    - key: run_routine
      name: PBScript
      data:
        code: rutina_saludo_simple   # must be a real Routine code
        data: {}                     # the routine's input — this one takes none
      next:
        SUCCESS: ""
        ERROR: notify_failure        # only when the routine returns no result
    - key: notify_failure
      name: PBMessage
      version: "2.2.0"
      data:
        content: "La rutina de saludo no devolvió resultados."
        contentType: "text/plain"
        sentBy: "6a000000000000000000beef"
        channelIds:
          - "6a000000000000000000fa11"       # a channel the team watches
      next:
        SUCCESS: ""
        ERROR: ""                            # the handling stage ends the run either way
```

The `PBScript` stage takes `ERROR` only when the routine returns no result. A failure inside the routine is handled by the routine's own error paths, as above; a crash inside it stops the run as `UNHANDLED_ERROR` without taking any branch.

```bash
# 3. Apply the schedule — it's active by default, so it starts firing on cron.
#    The PBScript stage runs code, so the apply needs --allow-script-bots
#    (without it the schedule is refused before any request, --dry-run included).
cotctl schedules apply -f sched.yaml -c acme --dry-run --allow-script-bots
cotctl schedules apply -f sched.yaml -c acme -y --allow-script-bots

# 4. After it has fired, inspect the runs
cotctl schedules logs sched_saludo_diario -c acme -l 25 --op executed
```

**What success looks like:** the routine `test` exits `0` and posts the message, the schedule applies clean, and after the first cron tick `schedules logs` shows an `executed` entry.

<div className="alert alert--warning">

Apply the **routine before the schedule**. The schedule's `--dry-run` checks that `data.code` points at a routine that already exists in the profile — apply the schedule first and that check fails. Under `cotctl apply --dir`, cotctl orders Routine before Schedule automatically, so keeping both files in one folder side-steps the problem — pass `--allow-script-bots` there too, since the schedule's `PBScript` stage needs it on every apply path.

</div>

Three details worth knowing:

- **When you edit the schedule later, write `isActive: true` in the YAML.** Updating a schedule stops its running cron. Since 0.14.0, `apply` relaunches it only when the YAML writes `isActive: true`; with the key left out, the cron stays stopped until `cotctl schedules activate`. See [Schedules](./resources/schedules.md#activation-and-status).
- **Cron is UNIX 5-field.** cotctl validates it as standard cron. The admin webclient's Advanced tab pre-fills Quartz (6/7-field) examples like `0 15 10 L-2 * ?` — those are rejected. Use `0 9 * * *`.
- **Pause without editing the YAML** using the dedicated endpoints:

  ```bash
  cotctl schedules deactivate sched_saludo_diario -c acme -y
  cotctl schedules activate   sched_saludo_diario -c acme -y
  ```

## Recipe 8 — Define an SLA (and what "immutable" means)

An **SLA** is a timer attached to a workflow's state machine: it opens when a task enters certain states and fires a ParametrizedBot if the task hasn't left them in time.

**What you'll need:** an existing workflow whose state-machine code you know, plus the same channel and user `_id`s as in Recipe 7.

```yaml
# sla.yaml
kind: Sla
code: sla_review_window
display: "Review window SLA"
stateMachine: sm_po_main        # SM code or 24-hex ObjectId
start:
  types: [in-progress]
  states: [po_review]
end:
  types: [closed]
  states: []
data:
  timeType: static
  time: "HOURS|24"              # fire 24h after the window opens
  baseDate: default
pb:
  start: alert
  stages:
    - key: alert
      name: PBMessage
      version: "2.2.0"          # pinned: the default version never takes ERROR
      data:
        content: "Review deadline reached"
        contentType: "text/plain"
        sentBy: "6a000000000000000000beef"
        channelIds:
          - "6a000000000000000000abcd"
      next:
        SUCCESS: ""
        ERROR: notify_failure
    - key: notify_failure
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
        ERROR: ""                            # the handling stage ends the run either way
```

```bash
cotctl slas apply -f sla.yaml -c acme --dry-run
cotctl slas apply -f sla.yaml -c acme -y

# Disambiguate if the same SM code lives in more than one workflow:
cotctl slas apply -f sla.yaml -c acme --task-group wf_po
```

**What success looks like:** the SLA applies clean and arms whenever a task enters `po_review`.

**What "immutable" means in practice.** An update writes `display`, `reset`, `repeat`, `pb`, `start`, `end`, `data` and — since 0.18.0, where the backend supports it — `description`. The rest is fixed after creation:

- **`code` and `stateMachine` are identity.** An SLA code is unique in the Company, so since 0.18.0, where the backend supports it, a YAML that names an existing SLA under another state machine is refused with exit `2` before any write — it used to be taken for a new SLA, which the server refused as a duplicate, with exit `1`. To move an SLA, create it under the new state machine with another `code` and deactivate the old one.
- **To turn an SLA off, declare `isActive: false`** (0.18.0+, where the backend supports it). There is no `cotctl slas deactivate`: the YAML's `isActive` is the way, and deactivating an SLA cancels its live Schedules. Once deactivated, its YAML must keep `isActive: false` — or say `isActive: true` to reactivate it — since a deactivated SLA named without `isActive` is refused. See [Activating and deactivating](./resources/slas.md#activating-and-deactivating).

So "changing an SLA" means editing the fields an update writes, or its `isActive`; renaming or moving one means creating a new SLA.

## Recipe 9 — Define a property type and populate it

A **PropertyType** is a schema (a set of typed fields); a **Property** is one row that fills it in. This recipe defines a `location` type and adds two cities.

**What you'll need:** a working profile.

```yaml
# location-type.yaml
kind: PropertyType
code: location                  # immutable after creation
display: Location
schemaNodes:
  - key: address
    display: Address
    basicType: string
  - key: city
    display: City
    basicType: string
    isIndexable: true
    validators:
      required: true
```

```bash
# PropertyType IS covered by `cotctl validate` — use the full ladder.
cotctl validate -f location-type.yaml
cotctl apply -f location-type.yaml -c acme --dry-run
cotctl apply -f location-type.yaml -c acme
```

Now populate it. Each property's `schemaInstance` keys map to the type's `schemaNodes[].key`:

```yaml
# cities.yaml — two properties in one batch
kind: Property
code: santiago
display: Santiago
propertyType: location          # immutable; the type must exist first
schemaInstance:
  address: Av. Providencia 1234
  city: Santiago
---
kind: Property
code: buenos_aires
display: Buenos Aires
propertyType: location
schemaInstance:
  address: Av. Corrientes 1500
  city: Buenos Aires
```

```bash
cotctl validate -f cities.yaml
cotctl apply -f cities.yaml -c acme --dry-run
cotctl apply -f cities.yaml -c acme
```

**What success looks like:** the type applies first, then both properties. `cotctl apply --dir` orders PropertyType before Property automatically, so you can keep both files in one folder and apply the folder in one shot.

Two things to know:

- **You can't delete a schemaNode by removing it from YAML.** cotctl merges server-side nodes back into the update to prevent accidental data loss — deactivate a node with `isActive: false` on the node instead.
- **`schemaInstance` keys are not checked against the type.** `cotctl` prints no warning for a key the type does not define: the value is sent as written, so a typo goes through silently. Check the type's keys with `cotctl property-types get` before writing them.

## Recipe 10 — Gate a CI pipeline on a safe diff

For CI you want a preview that **fails the build** when an apply would destroy something, plus machine-readable output to log. The scoped `surveys`, `properties`, and `workflows` apply commands support exactly that.

**What you'll need:** a CI profile and the YAML under version control.

```bash
cotctl surveys apply -f survey.yaml -c ci \
  --dry-run \
  --diff compact \
  --fail-on-destructive \
  --json
```

- `--dry-run` — validate and preview, mutate nothing.
- `--diff compact` — field-level changes (`off`, `compact`, or `verbose`).
- `--fail-on-destructive` — exit **2** if the diff contains any danger-severity finding (requires `--dry-run`).
- `--json` — one JSON object per line on stdout, for your CI logs.

**Exit codes** — branch your pipeline on them:

| Code | Meaning |
|------|---------|
| `0` | Clean — no errors, no destructive findings |
| `1` | Runtime error (network, backend 4xx/5xx, or errors during a real apply) |
| `2` | Validation failed, **or** `--fail-on-destructive` caught a danger finding |

<div className="alert alert--warning">

`--fail-on-destructive` lives **only** on the scoped `surveys`, `properties`, and `workflows` apply commands — and on `properties apply` it never fires, since every finding a property can raise is a warning. Since 0.14.0 the unified `cotctl apply` takes `--diff` (and `--json` with `--dir`) and prints the destructive findings in a dry run, but it has no gate. Point your CI gate at the scoped command for the resource you're deploying.

</div>

**What success looks like:** a benign change exits `0` and the pipeline proceeds; a change that would drop a question or empty a permission list exits `2` and the build stops before anything is applied. (Dropping a question counts since 0.14.0; before, the dry run did not report it at all. An export made with 0.13.0 or earlier can trip it unmodified — re-export first.)

## Where to go next

- [Resource YAML reference](./resources/surveys.md) — the schema behind each file you edit
- [Troubleshooting](./troubleshooting.md) — when a recipe doesn't go to plan
- [CI/CD](./ci-cd.md) — run these flows automatically on every merge
