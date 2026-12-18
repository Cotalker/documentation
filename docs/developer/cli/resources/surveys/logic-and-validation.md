---
title: Survey logic and validation
sidebar_label: Logic & validation
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/docs/surveys/conditional-display.md, scoring.md, bounds.md, validations.md, src/lib/survey-validator.ts, src/validators/remote.validator.ts @ a9168d68 (2026-10-23) -->
<!-- migration diagnostics and the table text column check: repositories/cotctl/src/lib/migration-diagnostics.ts, src/lib/survey-validator.ts, docs/surveys/validations.md @ acc260a9 (2026-11-14) -->
<!-- 0.19.0: what --remote checks on a Survey — repositories/cotctl/src/commands/validate.ts, src/lib/validate-remote.ts, src/lib/survey-remote-checks.ts, src/lib/survey-property-subtype.ts, src/validators/remote.validator.ts @ a589a955 (2026-12-18) -->

Beyond capturing answers, a survey can react to them: hide questions that don't apply, compute a score, push answers onto the task it belongs to. This page covers the three declarative mechanisms for that — conditional display, scoring, and bounds — and the three-layer validation `cotctl` runs before any of it reaches the server.

## Conditional display

Show or hide a question based on another question's answer.

```yaml
- type: textinput
  identifier: re_motivo_rechazo
  label: "Reason for rejection"
  conditionalDisplay:
    dependsOn: re_decision       # the controlling question's identifier
    showWhen:
      - op: eq
        value: "rechazado"
```

`dependsOn` names the controlling question; the question is shown when the **first** entry of `showWhen` matches (see [Only the first entry counts](#only-the-first-showwhen-entry-counts)). An entry is an `op` and a `value` (always written as a **string**, even for numeric comparisons):

| `op` | Matches when | Use with |
|---|---|---|
| `eq` | Exact equality | `listquestion`, `textinput` |
| `regex` | Regex match | `listquestion`, `textinput` |
| `gte` | Controlling value ≥ `value` | `textnumber`, `datetime` |
| `lte` | Controlling value ≤ `value` | `textnumber`, `datetime` |

`gte` and `lte` only match a `textnumber` or a `datetime` answer, which the webclient compares as a number or a date. On any other type it reads the answer as text, which only `eq` and `regex` match, so the condition never matches and the question is never shown. The webclient's survey builder offers the four operators whatever the type, so since 0.16.0 `validate` and every apply accept a `gte` or `lte` on another type, in both formats, with a **warning** that says so (earlier, the raw format refused it unless the question was a `textnumber`, and the simplified format accepted it silently). On a `datetime` question it passes with no message.

`dependsOn` and `showWhen` go together or not at all — one without the other is refused, naming the missing key. Conditional display goes on a question, never on a `table` column: put it on the `table` question itself (see [Question types](./question-types.md#table--a-grid-of-repeating-rows)).

### Only the first `showWhen` entry counts

The webclient compares only the first entry of `showWhen`; the others never decide whether the question shows. A list of entries is therefore **neither an AND nor an OR** — two `eq` entries only ever match the first value, and a range written as a `gte` entry and an `lte` one is only the `gte`.

For an OR on a `textinput` or a `listquestion`, write **one** `op: regex` entry with `|`:

```yaml
  conditionalDisplay:
    dependsOn: re_evaluacion
    showWhen:
      - op: regex
        value: "alto|excelente"   # shown for either value
```

`regex` never matches the answer of a `textnumber` or a `datetime`, so an OR cannot be written on those.

**An empty `showWhen` hides the question for good**: the webclient starts every question with a condition hidden, and with no entry to compare it never shows it. The server stores both shapes, so neither is refused — since 0.15.0 `validate` and every survey apply, dry run included, **warn** about a `showWhen` that is empty or holds more than one entry (and about the same shapes of a raw `command.values`). The warning never changes the exit code, and `-q` silences it on an apply.

### Clearing answers: `resetIdentifiers`

`resetIdentifiers: [...]` lists questions whose answers are cleared when this question's own answer changes, or when its condition shows or hides it. Since 0.14.0 it can also stand **alone**, with no `dependsOn` / `showWhen`, on a question no other question commands — typically the root of a chain, so changing the main option empties the answers nested under it:

```yaml
- type: listquestion
  identifier: sol_tipo
  label: "Request type"
  options:
    - { label: "Invoice", value: "invoice" }
    - { label: "Credit note", value: "credit" }
  conditionalDisplay:
    resetIdentifiers: [sol_detalle, sol_subdetalle]   # cleared when sol_tipo changes
```

Each identifier must be a question of the survey. `surveys export` writes such a reset back in this form (earlier versions dropped it, and refuse a YAML that uses it), and leaves out — with a warning — an identifier that names no question of the export. Since 0.15.0 `--format raw` does the same, and writes the `[""]` the webclient's builder stores for an empty reset as `resetIdentifiers: []`, so `validate` no longer refuses the raw file it just exported; the first apply of such an export erases the identifiers it left out from the stored reset. An apply that is about to erase a reset stored on a question that your YAML doesn't declare says so first, dry run included: declare the list to keep it, or `resetIdentifiers: []` to clear it.

<div className="alert alert--warning">

**`resetOnHide` has no effect.** The schema accepts it, but the server stores no such key, so it clears no answer when the question hides — earlier versions of this page said otherwise. Since 0.14.0 `validate` and every apply warn about a question that sets `resetOnHide: true`, and refuse it on a question with no condition. Use `resetIdentifiers` to clear answers.

</div>

## Scoring

A survey can compute a score from its answers with a `src` script (the scoring language, run server-side).

```yaml
kind: Survey
code: evaluacion_riesgo
name: "Risk assessment"
src: |
  function run() {
    const impact = Number(data['er_impacto']);
    const likelihood = Number(data['er_probabilidad']);
    return { main: impact * likelihood };
  }
questions:
  # ...
```

The script must be wrapped in `function run()` and **return an object with at least a `main` property** (the computed score). It reads answers by identifier through `data['<identifier>']`. Because it's compiled with `vm.Script`, a top-level `return` is a syntax error — always use the `run()` wrapper. Like exec scripts, `src` supports a `file://` reference so you can keep the logic in a real `.js` file.

## Bounds: writing answers onto the task

`bounds` maps survey answers onto fields of the task the survey belongs to. When the survey is submitted (or edited), those fields update automatically.

<div className="alert alert--warning">

**`cotctl` cannot set `bounds`.** The server's survey update does not store the key: a survey created by `cotctl` gets no bounds whatever the YAML says, and an update that is sent erases bounds another client stored. Since 0.14.0 `apply` warns on stderr when the YAML sets `bounds`, and before an update that would erase stored ones. The same holds for `onlyChannelCreation`, `responders`, `representation` and `reassignable`. The shape below is what the platform stores; configure it outside `cotctl`, and avoid re-applying a survey that holds it unless the YAML changes nothing.

</div>

```yaml
bounds:
  status:
    identifier: re_resultado
    action: replace
  assignee:
    identifier: re_responsable
    action: replace
  status1:
    identifier: re_prioridad
    action: increment
```

Each entry names a task field, the `identifier` of the question that feeds it, and an `action`:

- **Fields you can bind:** `status`, `status1`–`status5`, `assignee`, `startDate`, `endDate`, `validators`, `editors`, `followers`, `visibility`, `resolutionDate`.
- **`action`:** `replace` (overwrite), `increment`, or `decrement`.

The `identifier` must point at a real question in the survey. See [Task](../../data-models.md#task) for what each of these fields means.

## The three layers of validation

Before `cotctl` sends a survey to the server it validates it in three layers. Each finding is an **error** (blocks the apply) or a **warning** (informational, non-blocking).

**Before the layers — migration diagnostics** (0.17.0+). A legacy form `cotctl` still accepts — `hint`, `api`, `translations.hint`, `personFilter.allow: no_filter`, or `subtype: long_text` — gets a warning on each question or `table` column that writes it, read from the YAML as written, before any layer below. The first four are checked in the simplified format; `subtype: long_text` in both. Each warning ends with the release-notes entry that explains the form, such as `(cotctl release-notes 0.10.0-C19)`, which [`cotctl release-notes`](../../commands/release-notes.md) prints with the YAML before and after. No flag skips it: `--skip-semantic-validation` leaves it on, and only an apply's `-q` silences it. A form a later version no longer accepts is an error instead. See [Migration diagnostics](../../commands/validate.md#migration-diagnostics).

**Layer 1 — Structure.** Schema checks: `kind` is `Survey`, `code` matches `^[a-z][a-z0-9_]*$`, `name` is present, each `type` is one of the 13, enum fields (button `type`/`theme` — in the raw format too since 0.18.0 —, `editable.mode`, responder `filter`) hold valid values. Since 0.18.0 this layer also refuses, `--skip-semantic-validation` included, a malformed `options` or `property` filter (`options: 'a,b'`, a `null` option, an option `value` YAML reads as a number or a boolean), a `listquestion` without `options`, a `property` question whose `filters` is missing or not a list, a `person` question whose `personFilter` is missing, `null` or not a mapping, an option without a `label`, and a `min` or `max` the server refuses to save — one that is not a number, a `textinput` column's above 1000 (see [Question types → `table`](./question-types.md#table--a-grid-of-repeating-rows)), or a negative `min` on a `textinput`.

**Layer 2 — Semantic.** Cross-field rules: `listquestion` needs `options` with no duplicate values; `property` needs `filters`, as a **list** of at least one entry; `person` needs `personFilter`, and under `allow: jobTitle` a `jobs` that is a **list** of codes or the string `"*"` (see [Question types](./question-types.md#person--pick-a-user)); a `survey` question needs a non-empty string `surveyCode`; `propertiesChannel`/`propertiesLimit` must have matching lengths; every `exec` `src` must be valid JavaScript (on a simplified `table` column, only in `preload` and `validate` — see [Exec on a table column](./exec-scripting.md#exec-on-a-table-column)); identifiers must match `^[a-zA-Z][a-zA-Z0-9_]*$` and avoid the reserved words. Warnings flag things like a missing `function run()` or a `button` on a non-`onPlay` hook; a deprecated field (`hint`→`help`, `api`→`source`) is warned about by the migration diagnostics above since 0.17.0, and by this layer before. Since 0.14.0 the layers also refuse a `dateMode` other than `date` / `date_time`, a table `max` below 1, and a `dependsOn` without `showWhen` (or the reverse), and warn about a `display` on a simplified question, `resetOnHide: true`, a `dateMode` on a non-`datetime` question, and a `resetIdentifiers` with no condition on a `text` question. Since 0.15.0 they also refuse a `subtype` the server does not accept (a structural check that `--skip-semantic-validation` leaves on — see [Question types](./question-types.md#subtype--only-the-values-the-server-takes)), a `tree.filter` or `creation.permissions` that is not a list, and `dependsOn`, `showWhen` or `resetIdentifiers` at the root of a `table` column; and they warn about a `showWhen` that is empty or has more than one entry, an `exec.onChange`, `exec.presave` or `exec.filter` stage (see [Exec scripting](./exec-scripting.md#the-six-lifecycle-hooks)), a column `context` that names something outside its row, and `subtype: long_text`. Since 0.16.0 they also refuse a simplified `exec.onChange`, `exec.presave` or `exec.filter` that is not an object, or whose JavaScript does not parse on a question; and they warn about a `gte` or `lte` on a question that is neither a `textnumber` nor a `datetime`, a `jobs: []` or a `jobs` list holding `"*"`, a `responses#<column>` context on a question outside the column's table (it resolves empty there: a question's context sees the table as one question, never its rows), and **every key a question does not take** — a `tree` or `creation` next to a `property` question's `filters` instead of inside an entry, a `jobs` outside `personFilter`, a `min` on a `gps` question, a raw-format key such as `isActive`, or a typo — one warning per key, naming where it belongs or which types take it, on a question and on a `table` column alike. Since 0.17.0 they also refuse a `table`'s `textinput` column whose `min` is above its `max` — the 1000 it is sent with, in the simplified format, when it leaves out `max` (see [Question types](./question-types.md#table--a-grid-of-repeating-rows)) — and the `subtype: long_text` warning comes from the migration diagnostics. Since 0.18.0 they also refuse, in the raw format, an `exec.filter.filter` whose JavaScript does not parse (the server refused the survey), and a `textinput` question or column whose `max` is below 1, whose `min` or `max` is a fraction, or — on a standalone question — whose `min` is above its `max`, or above 5000 when `max` is left out (see [Question types → `textinput`](./question-types.md#textinput--free-text)); and they warn about a key an entry of `filters[]`, a `personFilter` or an entry of `options[]` does not take, naming its path, a `property` filter with `propertyType: null` (which used to fail, and now applies as stored), a `button` on any `exec` stage other than `onPlay` in both formats, an `exec.validate` that writes a question its own context reads (the webclient cuts that cycle, so the value may never reach the question), and a list written to a `textnumber` question with `SET_RESPONSES`, which writes nothing in the webclient. In the simplified format they check that an `onPlay` button's `debounceTime` is at least 1000; the raw format and the server take any number. No warning changes the exit code.

**Layer 3 — Remote.** Only with `--remote` and a credential — see [validate](../../commands/validate.md#remote-credential) for the credentials it takes and what a credential that does not work does. It calls the server to check what local validation can't: identifiers are unique across the company's surveys, existing identifiers aren't being renamed (they're immutable), referenced `propertyType`s, JobTitle codes and the `propertiesChannel` / `propertiesLimit` codes actually exist (nothing is looked up for `jobs: "*"`, nor for a `jobs` list holding `"*"`), and a `survey`-type question's `surveyCode` resolves — looked up by code the way `apply` resolves it, so an inactive survey counts. Since 0.16.0 an identifier is looked up exactly as written, a `/`, `?`, `#` or `%` included; only a run with `--skip-semantic-validation` reaches this check with such an identifier, since the semantic layer refuses it first.

**Since 0.19.0 the remote layer refuses more of what the apply refuses**, with exit `1`, under `-f` and `--dir` alike (see [validate → what changed in 0.19.0](../../commands/validate.md#remote-changed-in-0190)):

- **The survey's AccessRoles (`R10`).** Each `permissions` name must be an active AccessRole, and each `permissionsV2` code must be granted by an active one. A `permissionsV2` code that fails is only a warning when that list equals the stored survey's, since an update that keeps the list does not send it, while one that writes the whole survey is still refused. See [Surveys → Permissions](../surveys.md#permissions).
- **Write permission (`R9`).** A survey the token cannot write fails, as the dry run and the apply refuse it. See [validate → write permission](../../commands/validate.md#write-permission-check).
- **A new type in the raw format.** A raw (`chat`) question whose type is not the stored one, or that names a stored question by its `_id` under another `identifier`, fails, as a simplified question with a new type already did. See [Surveys → Changes an update refuses](../surveys.md#changes-an-update-refuses).
- **A `+property` selector its `code` does not ask for** (raw format). A `subtype` of `tree` or `creation` that the question's `code` does not ask for fails on a new question, and where the stored one holds another `subtype` or `code`. The same pair already stored is a warning, and `validate` without `--remote`, which reads no stored survey, only warns.
- **A removed `table` column declared again.** On a backend that keeps removed columns — `release-5.13.8` or later — declaring one of them with another type, with `required: true`, or leaving out a text `min` or `max` the column's stored copy keeps outside the rules fails; a restore that passes is a warning naming the keys the column takes from its stored copy. See [Question types → Removing and restoring saved columns](./question-types.md#removing-and-restoring-saved-columns).

With `--json`, `R9` and `R10` are their own `remoteResults` entries, and the other survey checks report as `R1` and stop a survey at the first one that fails. A `partial: true` survey gets `R9` and `R10` alone: its other remote checks run in the apply, over the merged survey.

```bash
# Layers 1 + 2
cotctl validate -f survey.yaml

# All three layers
cotctl validate -f survey.yaml --remote -c acme

# Also runs as part of apply
cotctl surveys apply -f survey.yaml -c acme --dry-run
```

## See also

- [Question types](./question-types.md) — the types you build conditions and bounds around
- [Exec scripting](./exec-scripting.md) — the imperative counterpart to these declarative tools
- [validate](../../commands/validate.md) — the full validation command
