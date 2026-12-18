---
title: 'Workflow bots: flow control'
sidebar_label: Flow control
displayed_sidebar: developer
---

<!-- source: adapted from repositories/cotctl/docs/workflows/bots/fc-*.md @ 18d0110b (2026-11-04), whose examples use Mustache placeholders; S14: src/lib/routine-static-checks.ts, src/lib/offline-checks.ts @ a589a955 (2026-12-18) -->

Flow-control bots (`FC*`) do not touch tasks or channels — they shape how the workflow itself runs: looping over arrays, branching on a value, and pausing. Use them instead of custom JavaScript whenever you can; the engine understands them natively and they generate proper subcontexts.

A note on **subcontexts**: `FCEach`, `FCEachBulk` and `FCSwitchAll` each spawn a fresh child context per iteration/match. Inside a subcontext, the loop variable is available and results are merged back into the parent when the loop finishes.

The examples below read the run's input with `$VALUE#<key>`. Which keys that input holds depends on what runs the bot, so a comment beside each says which one it assumes — see [What each engine resolves](../resources/workflows/cotlang.md#what-each-engine-resolves). A `{{…}}` placeholder is not COTLang: it reaches the bot as literal text, on both engines.

## A container's body ends with an empty `next`

The **body** of `FCEach`, `FCEachBulk` and `FCSwitchAll` is every stage their body branch leads to: `STEP` for `FCEach`, `BATCH` for `FCEachBulk`, and each `CASE_A`…`CASE_E` and `DEFAULT` for `FCSwitchAll`. End the body with an empty `next` (`""`), and continue the workflow from the container's `DONE`. No stage of the body should name the container in its `next`: that leads the body back to it.

**New in 0.19.0:** `cotctl validate` warns of a container whose body leads back to it, as `S14`, on the bots of a Workflow, a Routine, an SLA, a Schedule and a Bot, with `-f` and with `--dir`. The document stays valid. `cotctl routines test` warns of it too, before it launches the Routine.

## FCEach

Iterates an array and runs the `STEP` branch once per item, each in its own subcontext where the loop variable resolves to the current item. `DONE` runs once at the end, in the parent context.

Key parameters: `control` (the array), `target` (the variable name; inside each subcontext `$VALUE#<target>` resolves to the current item).

```yaml
- key: s1
  name: FCEach
  version: "4.1.0"
  data:
    control:
      - "5d23a26435513c1230fc671d"
      - "5d23a26435513c1230fc671e"
    target: recipient
  next:
    STEP: s_send      # runs once per item
    DONE: ""          # runs once, after all items
```

Gotchas:

- Iterations run **serially** (`async.eachOfSeries`). For parallel batches use `FCEachBulk`.
- The subcontext inherits the parent's `externalData` and adds `target → currentItem`.
- End the `STEP` branch with an empty `next`, never with this stage — see [A container's body ends with an empty `next`](#a-containers-body-ends-with-an-empty-next).

## FCEachBulk

Splits `sourceArray` into batches and runs the `BATCH` branch once per batch (not per item). Designed to feed bulk bots like `PBBulkTaskUpdate` → `PBBulkMessage`.

Key parameters: `sourceArray`, `targetVariable` (inside the subcontext resolves to the batch array), `batchSize` (1–100, default 10), `concurrency` (1–10, default 1), `interBatchDelay` (ms between batches, default 300).

```yaml
- key: s_each
  name: FCEachBulk
  data:
    sourceArray: "$VALUE#tasks"    # in a Routine whose dataType declares tasks
    targetVariable: "tasks"
    batchSize: 20
    interBatchDelay: 500
  next:
    BATCH: s_update   # runs once per batch
    DONE: ""
    ERROR: notify_failure   # a stage that tells a channel the team watches
```

Gotchas:

- **Item-level** errors (a row failing inside the batch bot) do **not** trigger `ERROR`. Only a **workflow-level** failure (a batch subcontext that could not execute) does.
- `batchSize` is auto-clamped to ≤ 100 and `concurrency` to ≤ 10. The current implementation processes batches sequentially even when `concurrency > 1`.
- Batch metrics are written to `externalData.bulkMetrics`.
- End the `BATCH` branch with an empty `next`, never with this stage — see [A container's body ends with an empty `next`](#a-containers-body-ends-with-an-empty-next).

## FCIfElse

Compares `left` and `right` with `operator` and routes to `IF` (true) or `ELSE` (false). Values are auto-cast (string/number/date coercion).

Key parameters: `left`, `right`, `operator` (`eq` default, `neq`, `gt`, `lt`, `gte`, `lte`).

```yaml
- key: s1
  name: FCIfElse
  data:
    left: "$VALUE#amount"          # in a Routine whose dataType declares amount
    right: 100000
    operator: "gte"
  next:
    IF: s_high_value
    ELSE: s_normal
```

Gotchas:

- Coercion behavior for mixed types depends on the internal `compare` helper — test edge cases.
- For more than two branches, use `FCSwitchOne` or `FCSwitchAll`.

## FCSleep

Pauses for `milliseconds` (default 1000), then continues to `DEFAULT`. It has no `ERROR` branch, and needs none: it has nothing to fail on.

```yaml
- key: s1
  name: FCSleep
  data:
    milliseconds: 2000
  next:
    DEFAULT: ""
```

Gotchas:

- The pause is a real `setTimeout` that **blocks the worker** for that duration. Avoid long sleeps inside high-throughput pipelines.
- Prefer this over a `CCJS setTimeout`.

## FCSwitchAll

Evaluates each case `rcaseA…rcaseE` against `lexpression` and runs **every** matching case, each in its own subcontext. After all matches, `DONE` runs. If nothing matched, `DEFAULT` runs (also as a subcontext).

Key parameters: `lexpression`, `rcaseA`…`rcaseE`, `operator` (`eq` default, `neq`, `gt`, `lt`).

```yaml
- key: s1
  name: FCSwitchAll
  data:
    lexpression: "$VALUE#tag"      # in a Routine whose dataType declares tag
    rcaseA: "billing"
    rcaseB: "legal"
    rcaseC: "ops"
    operator: "eq"
  next:
    CASE_A: s_billing
    CASE_B: s_legal
    CASE_C: s_ops
    DEFAULT: s_default
    DONE: s_audit
```

Gotchas:

- Matching cases run **in series**, one subcontext at a time.
- Only cases present in `next` are evaluated — always declare `DEFAULT`.
- End each case's branch, and `DEFAULT`'s, with an empty `next`, never with this stage — see [A container's body ends with an empty `next`](#a-containers-body-ends-with-an-empty-next).

## FCSwitchOne

Like `FCSwitchAll`, but runs only the **first** matching case and does **not** generate subcontexts or a `DONE` step. Falls back to `DEFAULT`.

Key parameters: `lexpression`, `rcaseA`…`rcaseE`, `operator` (`eq` default, `neq`, `gt`, `lt`).

```yaml
- key: s1
  name: FCSwitchOne
  data:
    lexpression: "$VALUE#priority" # in a Routine whose dataType declares priority
    rcaseA: "high"
    rcaseB: "medium"
    rcaseC: "low"
    operator: "eq"
  next:
    CASE_A: s_high
    CASE_B: s_medium
    CASE_C: s_low
    DEFAULT: s_unknown
```

Gotchas:

- Cases are evaluated A → B → C → D → E; the first match wins.
- Only cases present in `next` are considered — declare every case you want evaluated.
