---
title: Workflow immutability and bot versioning
sidebar_label: Immutability & versioning
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/docs/workflows/immutability.md, src/lib/validate-bot-versions.ts @ 82e613d (2026-10-10) -->
<!-- 0.19.0 states, transitions and bot.version: repositories/cotctl/src/lib/apply-helpers.ts, src/lib/partial-workflow.ts, src/lib/workflow-activation.ts, src/schemas/workflow.schema.ts, src/lib/script-src-pipe.ts, src/lib/validate-bot-versions.ts @ a589a955 (2026-12-18); a stored state reactivated (refused) or left active (warned) on a deactivated Property, an apply --dir Property written without isActive, and the message for a deactivated state named without isActive: src/lib/apply-helpers.ts (stateReactivatedOnDeactivatedProperty, stateLeftOnDeactivatedProperty, missingStateProperty, destructiveAwareSink), src/lib/workflow-activation.ts, src/lib/directory-applier.ts, src/lib/validate-remote.ts (createdStateTypeRefusal, directoryPropertyReferences, declaredStateRefusals), src/commands/validate.ts @ baf1d96d (2026-12-18); 0.18.0: src/lib/workflow-activation.ts @ release-0.18.0; server: backend-monorepo svc-scheduler-process pb.controller.ts, bot.v1.v2.adapter.ts, IterationContext.ts and svc-core sm-state.model.ts @ 5e8eca2ea3 -->

Some parts of a workflow are structural: change them after tasks exist and you'd corrupt data, so Cotalker won't let you. This page lists what's frozen after creation, why states can never be removed, which Property a new state may take, and the bot-version rules `cotctl` checks before an apply.

## What's immutable after creation

| Field | Scope | Frozen when | If you change it |
|---|---|---|---|
| `nameCode` | Workflow | Always | Apply errors |
| `code` | State machine | Always | Treated as a **new** state machine |
| `propertyType` | State machine | Always | Apply errors |
| `asset.type` | State machine | Always | Apply errors |
| `asset.propertyType` | State machine | When active tasks exist | Apply errors |
| `asset.property` | State machine | When active tasks exist | Apply errors |
| `type` | State | Always | Apply errors |

The rule of thumb: anything that defines the *shape* of the data a workflow produces is fixed once real tasks depend on it. Plan `nameCode`, the state machine's `propertyType`, and the asset model up front.

## States are permanent

A state can't be deleted once it exists. If your YAML leaves out a state the server holds active, apply stops with:

```
Cannot remove states: po_draft. States are permanent in Cotalker.
```

No flag bypasses this — you must keep every existing active state in your YAML. **Adding** states is always safe; only removal is blocked. Always `export` before editing so you start from the complete set.

**A state can be deactivated** (0.18.0+, where the backend supports it): declare `isActive: false` on it, and the apply deactivates it after every state of its state machine and its initial state are written. A deactivated state may then be left out of the YAML. Before 0.18.0 the Workflow schema dropped `isActive` on a state without a word, so a YAML could carry `isActive: false` and apply as if it did not — remove it from every state that should stay active. What is refused, since 0.18.0 unless an item says otherwise:

- **Deactivating a state still in use** stops the apply before any write, with exit `1`, naming each reference: a transition, its state machine's `initialState`, an SLA that starts or ends in it, a public survey, or a Task in it. The transitions and `initialState` the same YAML removes do not count. Since 0.19.0 a transition the YAML writes to it is refused earlier, by the schema: see the last item. A state that leaves `next` out keeps its stored transitions, and one of them to the state still stops the apply here.
- **A state the YAML would create with `isActive: false`** is refused with exit `2`, and so is any change of the flag on an older backend, which cannot write it.
- **A deactivated state named without `isActive`** is refused by every apply, `--dry-run` included, with exit `2` before any write — earlier versions tried to create it again, which the server refused after the writes before it. Declare `isActive: true` to reactivate it, which needs its Property active (see [The Property of a new state](#the-property-of-a-new-state)), `isActive: false` to leave it as stored, or leave it out. Under `partial: true` such a state may leave out its `type` (0.19.0+): see [Editing one element](./merge-semantics.md#editing-one-element-partial-true).
- **A transition must reach an active state.** Since 0.19.0, in a complete document, a transition the YAML writes to a state it leaves out — a deactivated one included — or declares `isActive: false` is refused by `validate` and by every dry run and apply, with exit `1` before any write of the Workflow. A `partial: true` fragment may target a stored state it leaves out; a transition of its merged document that still reaches no active state is refused with exit `2`. Before, a transition to a deactivated state the YAML left out was refused with exit `2`, one to a state the YAML deactivated with exit `1`, as a state in use, and `validate` passed all of them. To deactivate a state, remove the transitions to it in the same document; to reach a deactivated one, declare it with `isActive: true`. See [Transitions](../workflows.md#transitions). A `partial: true` fragment that deactivates a state a stored transition still targets is refused with exit `2` — see [When the merged document is refused](./merge-semantics.md#when-the-merged-document-is-refused).

## The Property of a new state

**New in 0.19.0.** The server creates a State only on an **active** Property of its state machine's `propertyType`. `workflows apply`, `apply -f` and `apply --dir` refuse a state they would create on any other Property before the prompt and before the Workflow's first write, with exit `1`, and the dry run reports the same refusal:

- a Property of another PropertyType: `Property "<code>" is of PropertyType "<type>", not "<propertyType>", the PropertyType of StateMachine "<sm>": a State takes a Property of its state machine's PropertyType`;
- a deactivated Property: `Property "<code>" is deactivated: the server creates a State only on an active Property`.

Earlier versions passed both in the dry run with exit `0`, and the server refused the create once the apply had written what came before that state: exit `3` when the apply had created anything, `1` otherwise.

Under `apply --dir`, a Property the same directory writes counts with the PropertyType its YAML gives it, and as deactivated when its YAML sets `isActive: false` — or leaves `isActive` out while the server stores it deactivated, since its update keeps that status. The dry run refuses such a state, and the apply stops at its preview, before any write; with `--yes`, which skips the preview, the refusal comes once the directory's PropertyTypes and Properties are written, before the Workflow. `validate --dir` fails it under `X4` when the directory declares that Property of another PropertyType or with `isActive: false`, and `validate -f --remote` and `validate --dir --remote` under `R5` — see [validate](../../commands/validate.md#remote-changed-in-0190). `validate --dir` checks a Property the directory writes without `isActive` under neither, since only the dry run reads its stored status. Offline, `X4` cannot read the stored states, so it also fails a state the server already holds on such a Property, which the apply keeps (below): validate that Workflow with `--remote`.

**A state the server already holds keeps its Property**, of another PropertyType or deactivated, and is not refused for it, unless the YAML reactivates it on a deactivated Property (below). On a backend with the keyed update route (release-5.13.6 onward), an update of that state does not check its Property. The old route — taken on an older backend, under `COTCTL_LEGACY_PATCH`, or for an update the keyed route cannot carry, which the apply announces — checks it on every write of that state, so an apply that changes such a state fails there, after what it wrote before it: leave the state as it is.

**A stored state that ends active on a deactivated Property** is refused or warned of by `workflows apply`, `apply -f` and `apply --dir`, with or without `partial: true`, `--dry-run` included. Which one depends on what the apply would do with the state:

- **The YAML reactivates it** — `isActive: true` on a state stored deactivated. The webclient cannot edit a state on a deactivated Property, so the apply refuses it before the prompt and before the Workflow's first write, with exit `1`, and the dry run reports the same refusal:

  ```text
  State "<code>" of StateMachine "<sm>" is reactivated on its Property, which is deactivated, and the webclient cannot edit a State on a deactivated Property: reactivate the Property first, or declare `isActive: false` to leave the State deactivated
  ```

  Earlier versions wrote it and exited `0` — `2` for a `partial: true` fragment that left out the state's `type`. Reactivate the Property first — under `apply --dir`, a Property the directory writes with `isActive: true` counts as active, and one whose YAML leaves `isActive` out counts as the server stores it — or declare `isActive: false` on the state to leave it as stored. `validate -f --remote` and `validate --dir --remote` fail it under `R5` in a complete Workflow, with `… is deactivated, and the YAML reactivates its stored State on it: …`; under `--dir`, not on a Property the directory declares without `isActive`, which `R5` does not look up.

- **It was already active and stays so.** This one only draws a warning, which `--quiet` drops:

  ```text
  Workflow "<nameCode>": State "<code>" of StateMachine "<sm>" is left active on its Property "<code>", which is deactivated. The webclient cannot edit such a State until its Property is reactivated: reactivate the Property first.
  ```

  It is printed on stderr; the exit code, `--json` and what is written do not change, and `validate` does not print it. It is left out when the apply cannot read the stored states, which it reports instead.

## Deactivation guards

- Deactivating a **state machine** (`isActive: false`) is blocked while it has active (non-closed) tasks: `Cannot deactivate — it has active tasks.` Close or reassign them first.
- Deactivating the **workflow** (`cotctl workflows deactivate <nameCode>`) only flips the workflow's own `isActive`. It does **not** deactivate the state machines inside it.
- **A deactivated state machine keeps its `code`.** A YAML that declares it with `isActive: false` leaves it as stored, and nothing is sent for it — a YAML whose only difference is its `propertyType` reads `unchanged` too, with no warning, since the apply does not compare that key. Since 0.18.0, a YAML that declares it with `isActive: true` **reactivates it** before its update, where the backend supports it; an older backend refuses the YAML with exit `2`, and before 0.18.0 every version refused it. Any other YAML that names it is refused with exit `2` before anything is written, `--dry-run` included: `StateMachine "<code>" is deactivated, and an update does not reactivate it.` Remove it from the YAML, declare `isActive: false` or `true`, or give it another code.
- **A state machine's `isActive: false` deactivates it after its states are written** (0.18.0+), on any backend, rather than in its update, before them.
- **A workflow whose TaskGroup is deactivated** — the state `--rollback` leaves it in — is refused where the backend supports it, with exit `2` before any write, unless its root declares `isActive: true`, which reactivates the TaskGroup and the Group before the update. Since 0.18.0 `--rollback` also retires a new state that its new state machine still names together with that state machine, where the backend supports it, instead of failing that step. `workflows get`, `workflows export` and `validate --workflow` now read such a workflow and exit `0` — `workflows get` prints `Active: No (its TaskGroup is deactivated)` — and `workflows export` then leaves the root `isActive` out, with a note on stderr: add `isActive: true` to apply it.

## When you truly need to change a frozen field

- **`nameCode`** — not possible. Create a new workflow and migrate tasks.
- **`propertyType` or `asset.type`** — create a new state machine with a different `code`; deactivate the old one once it has no active tasks.
- **`state.type`** — not possible (states are permanent).
- **`asset.propertyType` with active tasks** — close or move every active task first, then apply.

## Bot versioning

Bots carry two independent "version" numbers, and `cotctl` checks both against the **live** bot catalog on the server during a dry-run. (If the catalog can't be fetched, `cotctl` skips this check with a warning rather than validate against stale data.)

### `stage.version` — the bot type version

Every stage names a bot type (`PBCreateTask`, `PBReport`, …), and each type has registered versions on the server. `cotctl` enforces:

- **Unknown bot type** → a **warning** (the catalog may not list a brand-new type yet). Check the name with `cotctl bot-types list`.
- **A pinned `version` that isn't registered** → an **error**, listing the available versions so you can fix it in one shot.
- **No `version` and the type has no default** (e.g. `PBReport`, `PBCalendar`) → an **error**: the runtime has no fallback, so you must pin one — on a new stage. Since 0.14.0, a stage that omits `version` on an update **keeps the stored stage's version**, so it passes when the stored stage pins one; a kept version the catalog no longer registers only warns. Write `version: null` to go back to the type's default.

The catalog also lists the **`data` entries** each type and version requires, and every apply refuses a stage that would be written without one — see [Required `data` entries](../../workflow-bots/index.md#required-data-entries).

### `bot.version` — the COTLang engine

The bot-level `version` selects the COTLang execution engine, not the bot type. `"v3"`, `"3"` or `3` runs COTLang v3; any other value — `"v1"` included — or none runs COTLang v2, without a word from the backend. **Even so, `"v1"`, `"1"` or `1` runs no stage at all:** the bot runner also reads such a bot in an older format, a `config` map, so a bot with only `stages` stops with `Body not found` before its first stage. See [What each engine resolves](./cotlang.md#what-each-engine-resolves).

The dry run and the apply warn of a `bot.version` other than `2`, `v2`, `3` or `v3`: of `v1` or `1` that no stage runs, and of any other value — a semver-shaped pin, say — that it falls back to COTLang v2. The warning does not stop the apply. To run a bot on v3, write `version: "v3"`, under which the stages of a `v1` bot start running; otherwise omit the field.

## See also

- [Workflows](../workflows.md) — the landing page
- [Merge semantics](./merge-semantics.md) — the other class of apply surprises
- [Complete example](./complete-example.md) — a workflow with bots attached
