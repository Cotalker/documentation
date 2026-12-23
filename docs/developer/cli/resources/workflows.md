---
title: Workflows (YAML)
sidebar_label: Workflows
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/workflows.ts, src/schemas/workflow.schema.ts, src/resources/workflow.resource.ts (~208-221), docs/workflows/yaml-structure.md @ a9168d68 (2026-10-23) -->
<!-- taskExportPermissions: repositories/cotctl/src/schemas/workflow.schema.ts, src/lib/apply-helpers.ts, src/lib/update-plan.ts, src/lib/dry-run-destructive.ts, docs/workflows/yaml-structure.md @ acc260a9 (2026-11-14) -->
<!-- transitions and a new state's Property (0.19.0): repositories/cotctl/src/schemas/workflow.schema.ts, src/lib/offline-checks.ts, src/lib/apply-helpers.ts, src/lib/directory-validator.ts, src/resources/workflow.resource.ts @ a589a955 (2026-12-18); a stored state reactivated (refused) or left active (warned) on a deactivated Property: src/lib/apply-helpers.ts, src/lib/validate-remote.ts, src/commands/validate.ts @ baf1d96d (2026-12-18); 0.18.0: src/resources/state-machine.resource.ts, src/lib/workflow-activation.ts @ release-0.18.0; server: backend-monorepo packages/svc-core/server/api/v1/task/validation/sm-state-machine.validate.ts @ 5e8eca2ea3 -->

A **workflow** models a process: a task that moves through a series of states, from creation to closure. Workflows are the most powerful — and the most structured — resource in Cotalker. You rarely write one from scratch: [`cotctl workflows scaffold`](../commands/scaffolding.md) generates a correct skeleton, and this page explains what that skeleton contains so you can customize it with confidence.

This is the map. It covers the hierarchy, the real root fields, and the commands; the subpages cover the parts subtle enough to bite you — merge semantics, immutability, COTLang expressions.

## The hierarchy

A single workflow YAML document manages a nested structure:

```
Workflow                 (the process: name, permissions, settings)
└── stateMachines[]      (one or more independent flows)
    └── states[]         (the steps a task moves through)
        └── next[]       (the allowed transitions between states)
```

## The workflow level

The top of the file describes the workflow itself:

```yaml
kind: Workflow
nameCode: purchase_orders        # immutable after creation
nameDisplay: Purchase Orders
isActive: true
hideClosedAfterDays: 30
readPermissions:
  - purchase_orders:view         # literal permission codes (see below)
writePermissions:
  - purchase_orders:start-form
stateMachines:
  - # ...
```

### Root fields

The schema defines these top-level fields:

| Field | Required | Notes |
|---|---|---|
| `kind` | Yes | Always `Workflow` |
| `nameCode` | Yes | Unique per company. **Immutable after creation.** Min 3 chars, `^[a-z][_a-z0-9]*$` |
| `nameDisplay` | No | Display name. If omitted, apply runs in "SM-only mode" (see below) |
| `nameTranslations` | No | `es` / `en` / `pt` / `fr` |
| `color`, `icon` | No | Display appearance |
| `weight` | No | Display order (default `0`) |
| `isActive` | No | Defaults to `true` on create; an update that omits it keeps the stored value |
| `hideClosedAfterDays` | No | Days before closed tasks are hidden (0–1825). **Defaults to 7 on create, which is often too short** — consider 30 |
| `readPermissions` | No | Permission codes — who can read tasks |
| `writePermissions` | No | Permission codes — who can create tasks |
| `taskImportPermissions` | No | Permission codes — who can import tasks |
| `taskExportPermissions` | No | Permission codes — who can export tasks (0.17.0+). See [below](#who-may-export-tasks-taskexportpermissions) |
| `taskFollowerPermissions` | No | Permission codes — who can be added as followers |
| `taskEditorPermissions` | No | Permission codes — who can edit tasks |
| `availableViews`, `defaultView` | No | Which UI views (e.g. kanban, list) are available |
| `taskPaginationLimit` | No | Tasks per page in the task list, an integer from 10 to 100 (0.16.0+). Takes precedence over the Company's limit. Omit it to keep the stored value; `null` clears it, back to the Company's limit |
| `defaultSortBy` | No | Order of the task list's default view: `modifiedAt` or `createdAt` (0.16.0+). See below |
| `stateMachines` | No | The list of state machines |

#### Task list paging and order

**New in 0.16.0.** Two root fields configure the workflow's task list:

```yaml
taskPaginationLimit: 50          # 10–100, or null for the Company's limit
defaultSortBy: createdAt         # modifiedAt | createdAt
```

**`taskPaginationLimit`** — how many Tasks the task list loads per page. `validate` and every apply refuse a value outside 10–100, a fraction or a string. Omitting the key keeps the stored value, and a workflow that never set one uses the Company's limit; `taskPaginationLimit: null` — or the key written with no value, which YAML reads as `null` — clears it, back to the Company's limit. `workflows get` prints it as `Tasks per page` when the workflow has its own limit.

**`defaultSortBy`** — which date orders the default view. Tasks are always listed newest first; `modifiedAt` (the default of a workflow that never set it) sorts by last modification, `createdAt` by creation. Any other value is refused before a request is sent, **`null` included** — and so is the key written with no value: to go back to the default, write `modifiedAt`.

For both, `--dry-run` shows the change in the workflow's diff, and `workflows export` writes the key only when the workflow stores a value.

<div className="alert alert--warning">

**Both fields need a backend that stores them.** An older backend accepts the request and drops the key, so the apply reports success and the next `--dry-run` lists the same change again.

</div>

#### Who may export Tasks: `taskExportPermissions`

**New in 0.17.0.** A list of permission codes, like the other five permission lists, that says who may export the Workflow's Tasks:

```yaml
taskImportPermissions:
  - purchase_orders:admin
taskExportPermissions:
  - purchase_orders:admin
  - purchase_orders:view-all
```

The webclient offers the export only in the Table view (`grid`), and only to a user holding one of the codes, so an empty list offers it to nobody. **It only hides the export in the webclient: the API does not restrict it.**

- **Leaving it out keeps what the workflow has.** A new workflow gets `[]`, as one created in the webclient does. A workflow stored before the field existed has none, which reads as empty: its export leaves the key out, and writing `taskExportPermissions: []` over it sends nothing.
- **The dry run checks it with the other lists.** A `--dry-run` and the apply refuse a code no AccessRole grants (exit `2` since 0.18.0), report a `danger` finding when the YAML empties the list — which `--fail-on-destructive` turns into exit `2` — and a `warning` when it drops some of its codes. `validate --dir` and the `validate --workflow` checklist read it with the other lists.
- **`workflows export` writes it** when the workflow stores it, and `workflows get` prints it as `Task export permissions`.

<div className="alert alert--warning">

**It needs a backend that stores the field.** An older one accepts the request and drops the key, so the apply reports success and the next `--dry-run` lists the same change again.

**An export written by 0.17.0 carries the key**, and an older `cotctl` cannot apply it as is: 0.14.0 through 0.16.0 refuse it as an unrecognized root key (exit `1`), and earlier versions drop the key without a word.

**Under `--legacy-replace-workflows`, leaving it out empties it.** A Workflow YAML that declares a root field besides `kind`, `id`, `nameCode` and `stateMachines` — such as `nameDisplay` or `readPermissions` — but leaves `taskExportPermissions` out empties the stored list, as it empties the other five lists the YAML leaves out; a YAML with no root field besides those four does not write the Workflow's lists. Every Workflow YAML written for an earlier `cotctl` leaves it out, so `workflows apply --dry-run --fail-on-destructive` with that flag exits `2` over a workflow that stores codes, such as ones set in the webclient. Declare the list, or apply without the flag. See [The escape hatch](./workflows/merge-semantics.md#the-escape-hatch).

</div>

Since 0.14.0 a key the root doesn't declare is **refused**, by `validate` and every apply (exit `1`), instead of dropped without a word. The usual cause is a state-machine field written one level too high — `cardLabels` at the root — and the message says where it goes (`stateMachines[].cardLabels`); a root `code` or `name` is pointed at `nameCode` or `nameDisplay`.

<div className="alert alert--danger">

**Permission fields are literal permission codes — not AccessRole names.** The six permission arrays (`readPermissions`, `writePermissions`, `taskImportPermissions`, `taskExportPermissions`, `taskFollowerPermissions`, `taskEditorPermissions`) hold **permission code strings** like `web-admin-write` or `purchase_orders:view`, and `cotctl` sends them to the server **verbatim** — it does *not* resolve them to AccessRole IDs. This is different from surveys, whose `permissions` field *does* take AccessRole names. Put the permission code itself here, exactly as it appears on the role that grants it. (Older workflows may still carry raw ObjectIds in these fields from a previous `cotctl` version; export surfaces those with a legacy marker so you can replace them.)

**Since 0.18.0, a code no AccessRole grants is refused**, in any of the six lists, as invalid input: exit `2`, in the `--dry-run` and in the apply, `-y` included, before anything is sent for the workflow. The `--dry-run` used to exit `1`, and an apply under `-y` sent the code as written, where it matched no user. A code an AccessRole of the same `apply --dir` grants still counts. When the AccessRole catalog cannot be read, the `--dry-run` stops with exit `1`, and the apply warns and goes on. `validate --remote` fails the same code (`R8`).

</div>

A StartForm's and a transition's `permissions` take permission **codes** too. Since 0.14.0, `workflows apply`, `apply -f` and `apply --dir` warn about a code that **no active AccessRole grants** — a typo, an AccessRole id written where a code belongs, or a code only an inactive role grants. No user holds such a code, so a list made only of them keeps the StartForm or the transition from everyone. The warning doesn't stop the apply.

## State machines, states, and transitions

Each `stateMachines[]` entry is an independent flow. It declares which data drives it and where it starts:

```yaml
stateMachines:
  - code: sm_po_main
    name: PO Main Flow
    propertyType: pt_po_states     # immutable after creation
    asset:
      type: unique                 # "unique" or "generic" — immutable
      propertyType: pt_po_assets
    initialState: po_draft
    states:
      - property: po_draft         # a Property code that must already exist
        type: new                  # "new" | "in-progress" | "closed" — immutable
        next:
          - target: po_approved
            canChange: manual
          - target: po_rejected
            canChange: survey
            requiredSurvey: survey_rejection_reason
      - property: po_approved      # every target is a state of this state machine
        type: closed
      - property: po_rejected
        type: closed
```

**The asset.** `asset.type` is `unique` or `generic`. A `generic` asset **must name its Property** in `asset.property` — one Property code, written as a one-entry list as `workflows export` writes it:

```yaml
    asset:
      type: generic
      propertyType: pt_po_assets
      property: [po_asset_main]
```

Since 0.14.0 a generic asset without `asset.property`, or with `property: []`, is refused by `validate` and every apply (exit `1`) — the server refuses to save it, and before, that surfaced mid-apply as a server error. `asset.property` takes **one** code on any asset; a list of two or more is refused too. On a `unique` asset it stays optional, and `property: []` clears it.

Each state corresponds to a [Property](./properties.md); a state the apply creates needs an active Property of its state machine's `propertyType` (0.19.0+, see [The Property of a new state](./workflows/immutability-and-versioning.md#the-property-of-a-new-state)). Its `type` is one of `new`, `in-progress`, `closed`. A state also takes `isActive` (0.18.0+, no default): `false` deactivates it after the update, and `true` reactivates a deactivated one, whose Property must be active (0.19.0+, [refused otherwise](./workflows/immutability-and-versioning.md#the-property-of-a-new-state)) — see [Immutability & versioning](./workflows/immutability-and-versioning.md#states-are-permanent). An `initialState` that names none of its state machine's states is refused before any write since 0.18.0 — it used to be skipped without a word. A transition's `canChange` controls how it fires:

| `canChange` | Meaning |
|---|---|
| `manual` (default for a new transition) | A user triggers it from the task UI |
| `survey` | The user must complete a survey first — set `requiredSurvey` to its code, which is required since 0.19.0 (see [Transitions](#transitions)) |
| `none` | Only automation/system can trigger it (e.g. auto-closure) |

State machines also support a `requiredSurvey` (a StartForm that gates task creation), and states support `subtask` and `surveyTriggers` slots — all of which can carry automation **bots**. Those slots have preserve/replace/delete rules you must understand before editing a live workflow; the [Merge semantics](./workflows/merge-semantics.md) page covers them — including `partial: true` (0.14.0+), which edits one state, transition or bot stage without restating the rest.

### Transitions

**New in 0.19.0.** A transition is held to what the webclient's state editor lets you save:

- **Its `target` is a state of the same state machine** — the `property` of one of the states that state machine declares. A code no Property has, or a Property none of its states holds, is refused with `Transition target "<code>" is not a state of its state machine: write one of its states[].property`, and the message adds that a deactivated state must be declared with `isActive: true` to be a target. A state the same YAML declares `isActive: false` is no target either: `Transition target "<code>" is a state this YAML deactivates (…), and a transition must reach an active state`. To deactivate a state, remove the transitions to it in the same document.
- **`canChange: survey` names its Survey.** A survey gate whose `requiredSurvey` is left out, empty or `null` is refused with `Transition to "<code>" has canChange "survey" and no requiredSurvey: write the code of the Survey that gates it`.

`validate -f` and `validate --dir` fail both (`S3` under `--json`), and `workflows apply`, `apply -f` and `apply --dir` refuse them, `--dry-run` included, with exit `1` before anything of the Workflow is written — see [validate](../commands/validate.md#schema-checks). Earlier versions passed both with exit `0` in `validate`. The apply sent such a target as written, which the server refused after the writes before it — with `next smStates not found` when the target was a State's id — and stored a survey gate with no Survey. A transition to a deactivated state the YAML left out exited `2`, and one to a state the YAML deactivated exited `1`, as a state in use; both now exit `1` from the check above. All of this holds for a complete document. A `partial: true` fragment may target a stored state it does not list and keep a stored Survey it does not write, so `validate` refuses only a `canChange: survey` written beside `requiredSurvey: null`, and the apply refuses what the merged document still breaks with exit `2` — see [When the merged document is refused](./workflows/merge-semantics.md#when-the-merged-document-is-refused).

**Clearing a transition's Survey.** `requiredSurvey: null` clears the stored Survey, while a `canChange` the YAML leaves out keeps the stored one. Over a stored survey gate that has a Survey, the two together would store the gate without it, so since 0.19.0 every dry run and the apply of a document without `partial: true` refuse that transition, with exit `1` before anything of the Workflow is written. A `partial: true` fragment is refused with exit `2`, as its merged document (see [When the merged document is refused](./workflows/merge-semantics.md#when-the-merged-document-is-refused)). The message of a complete document reads `State machine "<sm>", state "<state>": Transition to "<code>" has canChange "survey" and no requiredSurvey: …`. Write `canChange` beside the `null`: `manual` or `none` drops the gate with its Survey. (`canChange: manual` alone keeps the stored Survey on the transition, since an omitted `requiredSurvey` keeps it.)

- When the stored states cannot be read, such a transition is refused too, with exit `1`: `State machine "<sm>": could not check that the transitions that clear requiredSurvey leave no survey gate without one: …`.
- A stored gate that already has no Survey is sent unchanged and exits `0`, and so does an apply under `--legacy-replace-workflows`, which sends the omitted `canChange` as `manual`.
- `validate` does not read the stored gate: it warns of every such transition under `S16`, and the file still passes. Under `--json` each is a `warn` entry in the file's `issues`, and a file that otherwise passes counts as `warn` in `summary`.

**Under `partial: true`**, `validate` checks the fragment alone, so it refuses only `canChange: survey` with `requiredSurvey: null`: a fragment's `target` may be a stored state it does not list, and its gate may keep the stored Survey. Every dry run and the apply check the fragment merged with the stored workflow, and refuse what the merge still lacks with exit `2` — see [When the merged document is refused](./workflows/merge-semantics.md#when-the-merged-document-is-refused).

**What `workflows export` writes for them.** It lists the active states only, so it names on stderr each stored transition whose target is not among the states it writes — a deactivated state, or one that is gone — since applying that YAML again is refused. It leaves `canChange` out of a stored survey gate that has no Survey, with a warning, so re-applying the export keeps the gate as stored — except where the apply creates the state or the transition, or runs under `--legacy-replace-workflows`, which both write `canChange: manual`. Write the Survey's code in `requiredSurvey` to give the gate one.

### Card labels, task extensions and the default tab

**New in 0.12.0.** Three settings that could only be configured from the webclient are now declarable from YAML. Before this release `cotctl` could not see any of them — and worse, **every `workflows apply` silently erased the first two**, so an apply meant to rename a transition also wiped configuration somebody had set in the UI. Both halves are fixed: they are preserved when your YAML omits them, and declarable when it does not.

```yaml
stateMachines:
  - code: sm_po_main
    cardLabels:
      status1: pt_po_priority
      status3: pt_po_supplier
    allowedExtensions:
      - pt_po_photo
      - pt_po_signature
defaultSelectedTaskTab: task     # a root field, not a state-machine one
```

**`cardLabels`** — which PropertyType values a task card shows. The map takes a slot (`status1` through `status5`) to a PropertyType **code**, so declaring a slot is what activates it. Slots may be sparse, and the card renders them in ascending slot order, which the YAML cannot change. An unknown slot key such as `status6` is a validation error, not a key that gets quietly dropped.

**`allowedExtensions`** — the PropertyTypes a task may carry as an extension, by code. The list is replaced wholesale rather than merged, so an entry you leave out stops being an accepted extension.

**`defaultSelectedTaskTab`** — the tab a task opens on, set at the workflow root. One of `notes`, `channel`, `task`, `documents`, or `null` to clear it. **There is no `detail` tab**; it has been reported as one, and that value is rejected rather than sent.

#### Omitting a key is not the same as emptying it

This is the distinction to get right, and it is the same one [Merge semantics](./workflows/merge-semantics.md) draws for the rest of the document:

| You write | What happens |
|---|---|
| The key is **absent** | The server's value is preserved. Nothing changes |
| `cardLabels: {}` | **Every** label slot is deactivated |
| A `cardLabels` map with some slots | The slots you name are activated; every slot you omit is deactivated |
| `allowedExtensions: []` | **Every** accepted extension is removed |
| `defaultSelectedTaskTab: null` | The setting is cleared |

A `--dry-run` reports the destructive half of this: which labels the card stops showing, and how many extensions the apply would lose — from `workflows apply` and, since 0.14.0, from the unified `apply` as well. Since 0.15.0 it also lists a declared `cardLabels` equal to the stored one as `preserved`, so the diff alone shows that the labels survive the apply; the entry counts in the headline's `preserved` and reaches `--json` as a `diff[]` entry with `field: "dynamicPropertyTypes"` and `kind: "preserved"`, while the state machine still reads `no-op`.

The text output names the labels `cardLabels`, the key the YAML uses (0.16.0+): `~ cardLabels: …` when they change, `= cardLabels (preserved)` when they don't. Earlier versions printed the API's name, `dynamicPropertyTypes`; `--json` keeps that name in its `diff[]` entry. And since 0.16.0, `--diff verbose` lists a state machine's `preserved` entries even when it changes nothing else — under its `No changes` or `[NO-OP]` line — where before they reached only `--json`.

#### What `validate --dir` checks, and what `export` warns about

Every `cardLabels` slot and every `allowedExtensions` entry is resolved against the PropertyTypes declared in the directory (check `X3`), so a typo is caught offline rather than becoming a backend error.

A code that resolves to nothing **aborts the whole workflow apply** with `PropertyType "<code>" not found`. Since 0.16.0 the dry run reports the same error and exits `1` — for a workflow the server has and for one it doesn't have yet — where it used to show the code as a planned change with exit `0`. The same holds for the state machine's `propertyType`, its asset's `propertyType`, a generic asset's `property` (`Property "<code>" not found`) and a state's `property`. Under `apply --dir --dry-run`, a PropertyType or Property the same directory declares counts as present, since the apply creates it first. When the dry run cannot read the Properties a state machine references, it says so in a warning naming the state machine and leaves the verdict to the apply. On the way out, `workflows export` warns on stderr when it cannot resolve a stored id back to a code and emits the raw id — re-applying that YAML would abort, naming a PropertyType nobody wrote. The usual cause is a slot left pointing at a PropertyType that was deleted, deactivated, or is invisible to the profile doing the export.

<div className="alert alert--info">

**`workflows export` output changed shape in 0.12.0.** `cardLabels` and `allowedExtensions` are now emitted when they are configured. A workflow that uses neither exports exactly as before, but if you keep exports under version control, expect the two keys to appear in your next diff.

</div>

### SM-only mode

If your YAML declares **none** of the workflow's root fields — no Group field (`nameDisplay`, `color`, …) and no TaskGroup field (the permission lists, `hideClosedAfterDays`, …) — apply runs in **SM-only mode**: it touches only the state machines and states, leaving the workflow's display settings and permissions untouched, and the workflow must already exist. This is exactly what you want when adding a second state machine to a workflow that already exists, without resetting anything.

Since 0.14.0 the two root levels are also applied separately: a YAML that declares only TaskGroup fields (say, `readPermissions`) patches the TaskGroup and leaves the Group alone, and the reverse. And because an omitted field keeps its stored value on every level, the defaults in the table above apply only when the workflow is created.

## What the subpages cover

- **[Merge semantics](./workflows/merge-semantics.md)** — the GET-merge-PUT contract (0.7.0+): why an omitted field is preserved but an explicit `[]` deletes, which fields it applies to, and the silent errors it prevents. **Read this before editing a live workflow.**
- **[COTLang](./workflows/cotlang.md)** — the expression language for bot `data`, and the reserved characters that break it.
- **[Immutability & versioning](./workflows/immutability-and-versioning.md)** — what can't change after creation, why states are permanent, and the bot-version rules `cotctl` enforces.
- **[Complete example](./workflows/complete-example.md)** — a full purchase-order workflow, annotated.

## Managing workflows with `cotctl`

| Command | What it does |
|---|---|
| `cotctl workflows list` | List workflows (active by default; `--all` includes inactive). Since 0.18.0 it reads every page of Groups, so a Company whose workflows fell past the first 200 Groups no longer loses them, and `--all` really lists the inactive ones |
| `cotctl workflows get <nameCode>` | Show one workflow with its state machines and states |
| `cotctl workflows export <nameCode>` | Export a workflow as YAML |
| `cotctl workflows apply -f <file>` | Create or update a workflow from YAML |
| `cotctl workflows scaffold` | Generate a correct workflow skeleton |
| `cotctl workflows deactivate <nameCode>` | Deactivate the workflow (its state machines stay active) |

### Applying safely

```bash
# Preview against the server, showing a verbose diff
cotctl workflows apply -f workflow.yaml -c acme --dry-run --diff verbose

# In CI: fail on any destructive change the dry-run detects
cotctl workflows apply -f workflow.yaml -c acme --dry-run --fail-on-destructive
```

- `--dry-run` validates and shows what would happen without applying.
- `--diff <off|compact|verbose>` sets the before/after verbosity (default `compact`). `verbose` also lists what a state machine with nothing to change keeps — `= cardLabels (preserved)`, say — under its `No changes` line.
- `--fail-on-destructive` exits with code `2` when the dry-run finds a danger-severity change (requires `--dry-run`).
- `--rollback` deactivates anything created during a partial apply if it fails partway. It leaves the workflow's TaskGroup deactivated: re-apply the workflow with `isActive: true` at its root to reactivate it.
- Since 0.18.0, a state that names a Property that does not exist — or a state machine whose `propertyType`, or its asset's Property, does not resolve — is refused before the prompt and before the first write, with exit `1`, as its dry run does. It used to be refused after the Group and TaskGroup were written: a partial apply, exit `3`. Since 0.19.0 the same holds for a state the apply would create on a deactivated Property or on a Property of another PropertyType — see [The Property of a new state](./workflows/immutability-and-versioning.md#the-property-of-a-new-state).
- Since 0.19.0, a stored state the YAML reactivates with `isActive: true` on a deactivated Property is refused before the prompt and before the workflow's first write, with exit `1`, since the webclient cannot edit a state on a deactivated Property. The dry run reports the same refusal, and `validate --remote` fails it under `R5` in a complete workflow. Reactivate the Property first, or declare `isActive: false` to leave the state deactivated. A stored state that was already active and stays so on a deactivated Property only draws a warning from the dry run and the apply, which `--quiet` drops — see [The Property of a new state](./workflows/immutability-and-versioning.md#the-property-of-a-new-state).
- `--yes` skips confirmations; `--json` emits one result object per line.

## A dependency note

A transition's `requiredSurvey` — like a StartForm's `requiredSurvey.surveyCode` and a state's `surveyTriggers[].survey` — references a survey by code. Since 0.14.0 a workflow that names a survey the server doesn't have is **refused before its first write**, `--dry-run` included, with exit `1` and the reference named in the error. Before, the apply stopped halfway — after creating the Group, the TaskGroup, the state machine and its states — while the dry run passed.

**Under `apply --dir` this is handled for you:** surveys are applied *before* workflows, so a survey the same directory applies counts as present (and `validate --dir` checks it offline, as `X7`). It matters when you run the two commands **separately** — then the order is yours to get right:

```bash
cotctl surveys apply -f surveys.yaml -c acme
cotctl workflows apply -f workflow.yaml -c acme
```

Since 0.16.0 `validate --remote` reaches the same verdict on those Surveys. `validate --dir --remote` and `validate -f --remote` look each one up as the dry run does (not for a `partial: true` document) and fail with exit `1` on one the server doesn't have, naming where the workflow names it (`--dir --json` lists it under `remoteResults` with the `id` `R3`). With `--dir`, a Survey the directory declares counts as present, wherever its file sorts; with `-f`, only the server counts — so validate a workflow whose Surveys sit in sibling files with `--dir`, next to them. Codes match whatever their case, and `--remote` needs a credential: `-c <profile>`, or `COTCTL_TOKEN` and `COTCTL_API_URL`. The dry run still checks more — a Survey's permissions, and a bot stage missing the `data` its type requires, which `validate --remote` only warns about — so it stays the last check before an apply.

## See also

- [Scaffolding](../commands/scaffolding.md) — generate the workflow skeleton
- [Properties](./properties.md) and [Roles](./roles.md) — the resources a workflow references
- [validate](../commands/validate.md) — the production-readiness checklist for live workflows
- [Data models](../data-models.md) — Task and TaskGroup, the entities a workflow produces
