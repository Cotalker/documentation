---
title: Workflow merge semantics
sidebar_label: Merge semantics
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/docs/workflows/merge-semantics.md, src/lib/apply-helpers.ts @ 82e613d (2026-10-10) -->
<!-- taskExportPermissions: repositories/cotctl/src/lib/apply-helpers.ts, src/lib/update-plan.ts @ acc260a9 (2026-11-14) -->
<!-- 0.19.0 partial states, transitions, refusal exit codes and --legacy-replace-workflows: repositories/cotctl/src/lib/partial-workflow.ts, src/lib/apply-helpers.ts, src/lib/update-plan.ts, src/lib/legacy-replace-workflows.ts, src/resources/state-machine.resource.ts, src/resources/workflow.resource.ts, docs/workflows/merge-semantics.md @ a589a955 (2026-12-18); the reactivation refused on a deactivated Property: src/lib/apply-helpers.ts, src/lib/validate-remote.ts, src/commands/validate.ts @ baf1d96d (2026-12-18); 0.18.0 exit codes: src/lib/workflow-activation.ts @ release-0.18.0; keyed state route and JSON Merge Patch null removal: backend-monorepo release-5.13.6 onward, read @ 5e8eca2ea3 -->

This is the most important page to read before you edit a workflow that's already live. It explains what `cotctl workflows apply` does with the fields you *didn't* write — and why an innocent-looking `bots: []` can silently wipe automation that someone built in the web builder.

## The contract, in one paragraph

Since `cotctl` 0.7.0, updating an existing workflow uses **GET-merge-PUT**: `cotctl` fetches the current state from the server, merges your YAML on top of it, and sends the result. The consequence is the rule you must internalize — **a field you omit is preserved from the server; it is not wiped.** Your YAML is a patch, not a replacement. (Since 0.14.0 the same rule holds for every kind, not only workflows — see [What an update sends](../../commands/apply.md#what-an-update-sends).)

And since 0.14.0, each request carries only what differs from the server: the Group, the TaskGroup, each state machine and each state is skipped on its own when it would change nothing, so **re-applying a YAML that changes nothing sends no request at all** and the workflow is reported `unchanged`. Since 0.19.0 that includes a YAML whose transition clears its Survey with `requiredSurvey: null`, or whose state declares a `subtask` that has no `target`: on a backend with the keyed update route (release-5.13.6 onward), the server stores such a `null` as a missing key, so earlier versions announced an update with nothing in its diff on every dry run, and sent the state again on every apply.

## Three intents, three shapes

For any mergeable field, the *shape* you write encodes your intent:

| What you write | What happens |
|---|---|
| **Field omitted** (no key) | **Preserve** — the server's current value is kept |
| **`fieldName: []`** (empty) | **Delete** — the server's value is replaced with empty. Destructive. |
| **`fieldName: [ ... ]`** (values) | **Replace** — the server's value becomes your list |
| **A sub-object with some keys** | The keys you write replace; the keys you omit keep their server value |

The empty array is the trap. Omitting a field and setting it to `[]` look almost the same in YAML, but they mean opposite things: one says "leave it alone," the other says "clear it."

### Before / after

Say the server has a transition with a bot configured in the web builder, and you apply this YAML to change the transition's `canChange`:

```yaml
- target: po_approved
  canChange: survey
  requiredSurvey: survey_po_approval
  # bots: not mentioned
```

**Result:** the bot is preserved. You only changed what you declared.

Now say you apply this instead:

```yaml
- target: po_approved
  canChange: manual
  bots: []
```

**Result:** the bot is deleted. The empty array is an explicit instruction to clear the slot.

## Which fields this applies to

- **Workflow (Group):** `nameDisplay`, `nameTranslations` (a declared object keeps the languages it omits), `color`, `icon`, `weight`, `isActive`.
- **TaskGroup:** the six permission arrays (`taskExportPermissions` among them since 0.17.0), `hideClosedAfterDays`, `availableViews`, `defaultView`, `taskPaginationLimit`, `defaultSelectedTaskTab`, `defaultSortBy`. A declared permission list replaces the stored one, and when it leaves out entries the TaskGroup has, `apply` names them on stderr, list by list.
- **Each level is applied by presence.** The Group is patched only when your YAML declares one of its fields, and the TaskGroup only when it declares one of its own — so a YAML that sets only `nameDisplay` sends no TaskGroup update, and the reverse. A YAML that declares **no** root field at all runs in [SM-only mode](../workflows.md#sm-only-mode).
- **State machine:** `name`, `description`, `isActive` (since 0.18.0, `true` reactivates a deactivated state machine before its update, where the backend supports it, and `false` deactivates it after its states are written); a declared `asset` is completed from the stored one (its `property` only while the asset keeps its `propertyType`); `cardLabels` and `allowedExtensions` as described on the [Workflows](../workflows.md#card-labels-task-extensions-and-the-default-tab) page.
- **State machine — `requiredSurvey`:** when you omit the whole block, the server's StartForm (survey, bots, permissions) is left fully intact. If you write a partial block, each sub-field follows YAML-wins-else-preserve.
- **State — `isActive`** (0.18.0+): no default; `false` deactivates the state after the update and `true` reactivates a deactivated one, where the backend supports it and its Property is active (0.19.0+, [refused otherwise](./immutability-and-versioning.md#the-property-of-a-new-state)) — see [Immutability & versioning](./immutability-and-versioning.md#states-are-permanent).
- **State — `subtask`:** its `bots` and `target` preserve unless you declare them.
- **State — `surveyTriggers[]`:** omitting the key preserves the whole list and `[]` deletes it. A declared list replaces the stored one — a stored trigger it leaves out is removed — but each entry you declare is **paired with the stored trigger for the same survey** and completed from it: an entry that omits `bots` keeps the bots stored for that survey (before 0.14.0 it wiped them). Write `bots: []` to empty them on purpose.
- **Transitions — `next[]`:** each transition is matched to the server by its resolved `target`. For a matched transition, its `bots`, `requiredSurvey`, `permissions` and — since 0.14.0 — `canChange` preserve unless declared; `requiredSurvey: null` clears the stored Survey, and since 0.19.0 needs `canChange` beside it over a stored survey gate that has one — see [Transitions](../workflows.md#transitions). A transition whose `target` doesn't match any existing one is new, and starts as `manual`. Since 0.19.0 a `target` must be one of the states its state machine declares, and not one the YAML deactivates. **`next: []` deletes every transition of the state** — since 0.14.0; it used to be ignored — and a transition a declared `next` leaves out is removed. Since 0.18.0, where the backend supports it, each transition travels by its `target` with only what changes in it, and the server reports the changes the update made. Such an update keeps the stored order of `next` and appends new transitions, so a YAML that reorders `next`, or lists a `target` twice, has that state written as on older backends, with a warning saying so. The dry run, the warnings and the errors of a state's update name the states of a transition, and the state itself, by their codes.
- **Bots**, in every slot above, follow the omit/`[]`/list rule. A declared bot is **completed from the stored one** when the slot holds one bot: the keys it omits keep their stored value, and each stage is paired with the stored stage of the same `key` while it keeps its bot type (its `data` and `next` travel as written, and an omitted `version` keeps the stored one). When the slot stores **several** bots there is nothing to pair with, so the declared bot replaces all of them and `apply` warns which stored keys it loses; `workflows export` leaves such a slot's `bots` out, so re-applying the export keeps them.

## Editing one element: `partial: true`

Without a marker, a declared list is the complete list — a declared `states` must name every stored state, and a declared `next` or `surveyTriggers` replaces the stored one. Since **0.14.0**, a document with `partial: true` names only what it edits. To change one transition, name the workflow, its state machine, the state and that transition:

```yaml
kind: Workflow
nameCode: purchase_orders
partial: true
stateMachines:
  - code: po_flow
    states:
      - property: po_draft
        next:
          - target: po_approved
            canChange: survey
            requiredSurvey: survey_po_approval
```

- State machines are matched by `code`, states by `property`, transitions by `target`, survey triggers by `survey`, and the stages of a slot's bot by `key`. What you leave out stays as stored — **states you omit are kept instead of refused** — and a named element may leave out what the schema otherwise requires (a state machine's `name`, `propertyType` and `asset`, a state's `type`).
- A named stage's `data` and `next` merge key by key: `next: { ERROR: notify }` reroutes one branch and keeps the others.
- `next: []` and `surveyTriggers: []` name no element, so under the marker they remove nothing. **`bots: []` is the exception: it still empties a slot**, deleting the bot stored there with its stages, and the dry run and the apply warn about it. Leave `bots` out to keep it.
- A slot whose stored slot holds **several** bots is refused when the document declares its bot — bots carry no key to pair by.
- A deactivated state machine the document names without `isActive` is refused with exit `2`, as without the marker; with `isActive: true` it is reactivated (0.18.0+).
- **A deactivated state the document names is completed from the stored one** (0.19.0+), as an active one is, so it may leave out its `type`. With `isActive: true` it is reactivated, with `isActive: false` it is left as stored — both exit `0`, where without the `type` they exited `2` as a new state — and without `isActive` it is refused with exit `2`, as without the marker: `State "<code>" of StateMachine "<sm>" is deactivated, and an update does not reactivate it`. This holds when the state's Property is deactivated too — the merge finds that Property by its code — except `isActive: true`: the webclient cannot edit a state on a deactivated Property, so reactivating the state there is refused before the prompt and before the Workflow's first write, with exit `1`, `--dry-run` included: `State "<code>" of StateMachine "<sm>" is reactivated on its Property, which is deactivated, …`. Reactivate the Property first, or declare `isActive: false` to leave the state deactivated. `validate --remote` does not catch it in a fragment, since `R5` reads only a complete Workflow (see [Immutability & versioning](./immutability-and-versioning.md#the-property-of-a-new-state)).
- **Deactivating a state a stored transition still targets** exits `2` (0.19.0+), where it exited `1`. The marker keeps the stored transitions a declared `next` leaves out, and those of every state the document does not list, so the merged document still holds that transition and is refused before the Workflow's first write: `partial: true — merged with the stored Workflow, the document is not valid: … Transition target "<code>" is a state this YAML deactivates …`. Remove the transition with a complete document, which a `partial: true` one cannot do, and deactivate the state in the same document or after it.

### When the merged document is refused

The merge happens before anything is written, `--dry-run` included, and the merged workflow is validated in full. Since **0.16.0**, `workflows apply`, `apply -f` and `apply --dir` refuse with exit **`2`** — the code a `partial: true` Bot, Routine, SLA or Schedule gets for the same refusal — when the merged document is not valid: a state, transition or state machine it names that is not stored and leaves out what a new one needs, a key it names twice, a key the stored list repeats, or a slot whose stored bots are several. Earlier versions exited `1`. Since **0.18.0** every other refusal of a `partial: true` Workflow exits `2` as well — a `nameCode` or `id` that is not stored, a value the schema rejects, `--legacy-replace-workflows`, a stored state machine pointing at a `propertyType` that no longer exists — and `validate --remote` fails a fragment whose workflow is not stored, or that names a Survey the server does not have (`R6`, `R3`), as the dry run does.

A misspelled `property`, `target`, `code` or stage `key` reads as a new element, since no stored one answers to it. The refusal now says so first — `State "<x>" is not stored in <list>, so partial: true would add it as a new state, and nothing stored completes what it leaves out:` — rather than naming only the missing field, which sent you looking for a `type`.

A stored state machine pointing at a `propertyType` or an `asset.propertyType` that no longer exists is a fault in what is stored, so leaving that state machine out of the document applies the rest. Not every refusal is of the document, though: a state the apply would create on a Property that does not exist, on a deactivated one, or on one of another PropertyType, and a stored state it would reactivate on a deactivated Property, exit `1` under the marker too ([The Property of a new state](./immutability-and-versioning.md#the-property-of-a-new-state)). `validate` checks the fragment alone, before any merge, and fails what the schema rejects with exit `1`, as it does for every kind.

Since 0.19.0 the merged document is also held to the transition rules of [Transitions](../workflows.md#transitions): a transition the merge keeps must reach a state of its state machine that stays active, and a `survey` gate must keep a Survey — a `requiredSurvey: null` written beside it, or over a stored gate whose `canChange` the fragment leaves out, is refused with exit `2`. `validate` refuses only `canChange: survey` with `requiredSurvey: null` written together, since it cannot see the stored workflow.

The marker never creates the workflow, and `--legacy-replace-workflows` refuses it. The rules it shares with the other kinds are in [apply → Partial documents](../../commands/apply.md#partial-documents-partial-true).

## The silent errors it prevents (and the ones to still watch)

The merge exists because pre-0.7.0 `cotctl` emitted near-complete bodies with hardcoded `[]` defaults, which silently wiped UI-managed config. That class of bug is gone for `cotctl`. Two things still deserve care:

1. **A stray `[]`.** `bots: []` and `next: []` are the destructive shapes you can still type by accident. When in doubt, `cotctl workflows export <nameCode>` first and see what the slot actually holds before you touch it.
2. **`canChange` values the YAML can't express.** The schema only allows `manual`, `survey`, `none`, but the backend also accepts the legacy `task-ui` and `*`. A YAML that *declares* `canChange` on such a transition replaces it. Omit `canChange` there to keep it — which is what `workflows export` writes for those transitions since 0.14.0.

<div className="alert alert--secondary">

**The merge is `cotctl`-side only.** It protects `cotctl` applies. A PATCH sent directly (webclient, MCP, curl) still hits the backend's wholesale-replace behavior. The merge is a `cotctl` feature, not a change to the API.

</div>

## The escape hatch

If you genuinely want the old destructive behavior — what a create fills in, written over what the server holds — there's a flag:

```bash
cotctl workflows apply -f workflow.yaml --legacy-replace-workflows
```

It builds each level the YAML lists without the server's existing state: a field the YAML omits that a create fills in is sent with that default, which replaces the stored value. What it replaces when the YAML leaves it out:

- **The Workflow**, written only when the YAML declares a root field besides `kind`, `id`, `nameCode` and `stateMachines`; the Group and the TaskGroup are then both patched. The six permission lists are emptied, `hideClosedAfterDays` goes back to `7`, `weight` to `0` and the Group's `isActive` to `true`.
- **Each state machine the YAML lists.** Its `requiredSurvey` is removed — the StartForm's Survey, its bots and its permissions — and a declared one loses the `bots` and `permissions` it omits, with `autoCreateTask` back to `false`. Every card-label slot the YAML does not declare is cleared, `allowedExtensions` is emptied, and a `unique` asset that leaves `property` out loses the stored one.
- **Each state the YAML lists.** Its `surveyTriggers` and its `subtask` bots are emptied and its `subtask` target is cleared; a survey trigger it lists loses the bots it omits. A state that declares `next` writes it whole: each transition it lists loses the `requiredSurvey`, the `permissions` and the bots it omits, and goes back to `manual` when it omits `canChange`. A state that leaves `next` out keeps its stored transitions.

The rest of what the YAML omits is kept, as without the flag: the Workflow's `nameDisplay`, `nameTranslations`, `color`, `icon`, `availableViews`, `defaultView`, `taskPaginationLimit`, `defaultSelectedTaskTab` and `defaultSortBy`, a state machine's `description`, and every state machine and state the YAML leaves out. A write that would change nothing is still not sent.

Since 0.14.0 its `--dry-run` shows that write: a permission list it would empty is a `DANGER` finding, so `--fail-on-destructive` exits `2` on it. Since 0.16.0 it names every `cardLabels` slot of a state machine it updates, `null` where the YAML declares none, so a backend that protects stored labels from an empty body doesn't refuse it; the labels end up cleared as before. Since 0.17.0 that includes `taskExportPermissions`: a YAML that declares a root field besides `kind`, `id`, `nameCode` and `stateMachines` but leaves it out empties the stored list — and every YAML written for an earlier `cotctl` leaves it out. It prints a warning and applies only to workflows. It was announced for removal in 0.8.0, which did not happen, and no removal version is announced now — treat it as deprecated and declare the fields you want to keep instead. You almost never want it.

## See also

- [Workflows](../workflows.md) — the landing page and root fields
- [Immutability & versioning](./immutability-and-versioning.md) — the *other* class of apply surprises
- [apply](../../commands/apply.md) — the shared apply pipeline
