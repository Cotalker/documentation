---
title: Workflow immutability and bot versioning
sidebar_label: Immutability & versioning
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/docs/workflows/immutability.md, src/lib/validate-bot-versions.ts @ 82e613d (2026-10-10) -->

Some parts of a workflow are structural: change them after tasks exist and you'd corrupt data, so Cotalker won't let you. This page lists what's frozen after creation, why states can never be removed, and the bot-version rules `cotctl` checks before an apply.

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

**A state can be deactivated** (0.18.0+, where the backend supports it): declare `isActive: false` on it, and the apply deactivates it after every state of its state machine and its initial state are written. A deactivated state may then be left out of the YAML. Before 0.18.0 the Workflow schema dropped `isActive` on a state without a word, so a YAML could carry `isActive: false` and apply as if it did not — remove it from every state that should stay active. What 0.18.0 refuses:

- **Deactivating a state still in use** stops the apply before any write, with exit `1`, naming each reference: a transition the YAML keeps, its state machine's `initialState`, an SLA that starts or ends in it, a public survey, or a Task in it. The transitions and `initialState` the same YAML removes do not count.
- **A state the YAML would create with `isActive: false`** is refused with exit `2`, and so is any change of the flag on an older backend, which cannot write it.
- **A deactivated state named without `isActive`** is refused by every apply, `--dry-run` included, with exit `2` before any write — earlier versions tried to create it again, which the server refused after the writes before it. Declare `isActive: true` to reactivate it, `isActive: false` to leave it as stored, or leave it out. A transition to a state that is deactivated and stays so is refused the same way.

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

The bot-level `version` selects the COTLang execution engine, not the bot type. Only `2`, `v2`, `3`, `v3` are recognized; **any other value is silently downgraded to COTLangV2 at runtime.** `cotctl` warns when it sees an unrecognized `bot.version` (a semver-shaped pin, junk, etc.) because the backend can't surface the downgrade. If you want V3, write `bot.version: "v3"`; otherwise omit the field.

## See also

- [Workflows](../workflows.md) — the landing page
- [Merge semantics](./merge-semantics.md) — the other class of apply surprises
- [Complete example](./complete-example.md) — a workflow with bots attached
