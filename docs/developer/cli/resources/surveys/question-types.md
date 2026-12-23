---
title: Survey question types
sidebar_label: Question types
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/transformers/simplified.transformer.ts, src/schemas/survey.schema.ts, docs/surveys/question-types/*.md @ a9168d68 (2026-10-23) -->
<!-- the `table` section: repositories/cotctl/docs/surveys/question-types/table.md, src/lib/survey-validator.ts @ a9168d68 (2026-10-23) -->
<!-- a `table` text column's `max` and `min`: repositories/cotctl/src/transformers/simplified.transformer.ts, src/lib/survey-validator.ts, src/lib/constants.ts, docs/surveys/question-types/table.md @ acc260a9 (2026-11-14) -->
<!-- 0.19.0: removing and restoring a table's saved columns, a saved column's type in the server's words — repositories/cotctl/src/lib/table-column-removal.ts, src/lib/survey-validator.ts, src/lib/survey-remote-checks.ts, src/lib/apply-helpers.ts, docs/surveys/question-types/table.md @ a589a955 (2026-12-18) -->

Cotalker offers 14 question types. Every question shares the [common fields](../surveys.md#questions) — `type`, `identifier`, `label`, and the optional `help`, `required`, `isReadOnly`, `conditionalDisplay`, `exec`. This page covers what's *specific* to each type: the extra fields it needs and the gotchas worth knowing before you author one.

Each type sends only the keys it reads, so a key written on the wrong type, or in the wrong place, never reaches the server. Since 0.16.0 `validate` and every apply, `--dry-run` included, warn about each such key — on a question and on a `table` column alike — naming where it belongs or which types take it. It is a warning: no exit code changes.

All snippets use the **simplified** `cotctl` format — the `type:` form you write in a `questions[]` list. `cotctl` translates it to the platform's internal representation on apply.

## Text and input

### `text` — static text

Renders a block of content — a title, an instruction, a separator. It captures no answer.

```yaml
- type: text
  identifier: re_titulo
  label: "# Employee Registration"
```

The `label` is the visible content and is rendered as Markdown (GitHub-flavored, HTML allowed). Use it for headings and dividers. Don't reach for `display`: the simplified format builds a new question's `display` from its type, keeps the stored one on an update (see [Applying safely](../surveys.md#applying-safely)), and never sends the one you write — since 0.14.0 `validate` and every apply warn when a question or `table` column carries one.

### `subtype` — only the values the server takes

Four types take a `subtype`, and since 0.15.0 `validate` and every apply refuse any other value before anything is sent — in both formats, on a `table` column too, and `--skip-semantic-validation` does not turn the check off. The error lists the values the type takes:

| Type | `subtype` |
|---|---|
| `textinput` | `short_text` |
| `textnumber` | `number` (default), `integer`, `rating` |
| `listquestion` | `list` (default), `toggle` |
| `datetime` | `absolute`, `relative`, `createdAt` — each with numeric `min` and `max` (see [`datetime`](#datetime--date-andor-time)) |

Leaving `subtype` out is always valid. An export of a survey that stores a value outside this list — `short_text` on a `textnumber`, say — now fails `validate`: fix the value or remove the key before re-applying it.

### `textinput` — free text

```yaml
- type: textinput
  identifier: re_nombre
  label: "Full name"
  min: 0          # min length (default 0)
  max: 5000       # max length (default 5000)
```

The 5000 default is a standalone question's. A `textinput` **column** of a `table` defaults to 1000 since 0.17.0 — see [`table`](#table--a-grid-of-repeating-rows).

**Since 0.18.0, `min` and `max` must be lengths the server can check.** `validate` (exit `1`) and every apply, `--dry-run` included (exit `2`), refuse a `textinput` question or text column whose `max` is below 1, whose `min` is negative, or whose `min` or `max` is a fraction such as `10.5`, and a standalone question whose `min` is above its `max` — or above 5000 when `max` is left out. The server stored each of them, and the result refused every answer that held text. `--skip-semantic-validation` turns these checks off, except the one on a negative `min`. Write whole numbers, a `min` of 0 or more no higher than the `max`, and a `max` of 1 or more, or leave them out to take the default. An export of a survey that stores such a value fails `validate` until it is corrected.

**`min: null` and `max: null` are sent as null** (0.18.0+), on any question type and `table` column that takes them, where earlier versions sent the type's default. The webclient's survey builder saves an emptied field that way, and `surveys export` writes a stored `null` back, so re-applying that export is now a no-op. A key left out still takes the default, so a YAML that wrote `null` to get the default should leave the key out instead. On a `listquestion`, `property`, `person` or `api` question a `max: null` now allows any number of selections. A `survey` question's `max: null` is refused instead — see [`survey`](#survey--embed-a-sub-survey).

`long_text` is a legacy value older surveys store. It is still accepted, with a warning, and sent as `short_text` — what the webclient's survey builder does when it loads the question — so the first apply of an unchanged survey that stores it writes `short_text` (`Would UPDATE` in a dry run). Write `short_text`, or no `subtype`, to silence the warning. Since 0.17.0 the warning ends with the release-notes entry that explains it, `(cotctl release-notes 0.15.0-C6)`, and `--skip-semantic-validation` no longer silences it — see [Migration diagnostics](../../commands/validate.md#migration-diagnostics).

### `textnumber` — numbers

```yaml
- type: textnumber
  identifier: re_edad
  label: "Age"
  min: 18         # minimum accepted value
  max: 99         # maximum accepted value
```

`min`/`max` bound the entered *value* (not a length). Set `subtype: integer` for an integer field, or `subtype: rating` to render a star rating instead of a number field.

## Selection

### `listquestion` — single or multiple choice

```yaml
- type: listquestion
  identifier: re_cargo
  label: "Role"
  options:
    - label: "Analyst"
      value: "analista"
    - label: "Manager"
      value: "gerente"
```

`options` is required, with at least one `{label, value}` entry. By default it's single-choice (`min: 0`, `max: 1`); set `max` above 1 to allow multiple selections. Keep `value`s stable — they're what answers are stored as, and other questions may key conditional display off them.

### `property` — pick a Property

Lets the user choose from a Cotalker [Property](../../data-models.md#property) of a given type.

```yaml
- type: property
  identifier: re_area
  label: "Area"
  filters:
    - propertyType: area      # PropertyType code
      subfilter: "*"          # "*" = any property of that type
```

`filters` is required and has to be a **list** of 1 to 3 entries, each starting with `- `. A single filter written as a map — without that leading `- ` — fails validation with `filters must be a list`. To scope the options, replace `subfilter: "*"` with a real subfilter and set `subfilterValue`.

Two optional keys on a filter entry change the picker:

```yaml
  filters:
    - propertyType: area
      subfilter: "*"
      tree:
        target: parent_area   # required, non-empty
        filter: []            # a list; [] = every folder visible
      creation:
        permissions: []       # a list; [] = every user can create
```

- `tree` turns the picker into a hierarchical tree. `target` must not be empty, and `filter` must be a **list** — an empty list applies no narrowing, which is what the webclient saves for a tree with none.
- `creation` lets the user create a new property inline. `permissions` must be a **list** — an empty list opens creation to every user, which is what the webclient saves when no role is chosen.

These keys belong to each entry, never to the question: a `tree` or a `creation` written next to `filters` is ignored, and since 0.16.0 `validate` and every apply warn about it without failing.

Since 0.15.0 `validate` and every apply refuse a `tree.filter` or `creation.permissions` that is not a list — `filter: <value>` has to become `filter: [<value>]` — and accept an empty list, which `surveys export` writes back. It is a semantic check, so `--skip-semantic-validation` turns it off.

### `person` — pick a user

```yaml
- type: person
  identifier: re_supervisor
  label: "Supervisor"
  personFilter:
    allow: job          # everyone (any job)
```

`personFilter.allow` controls who's selectable:

| `allow` | Selectable users |
|---|---|
| `job` | Anyone |
| `jobTitle` | Only users holding one of `jobs: [ ... ]` (JobTitle codes), or any job title with `jobs: "*"` |
| `hierarchy.subordinates` | The responder's subordinates |
| `hierarchy.boss` | The responder's manager |
| `hierarchy.peers` | The responder's peers |

`personFilter` itself is required — a `person` question without it fails with `person requires personFilter`. The legacy `allow: no_filter` is still accepted and normalized to `job`, with a deprecation warning.

For `jobTitle`, add a `jobs` **list** of JobTitle codes, or the string `"*"` for every job title:

```yaml
  personFilter:
    allow: jobTitle
    jobs: ["supervisor_ventas"]
```

```yaml
  personFilter:
    allow: jobTitle
    jobs: "*"            # every job title
```

A list has to be a list even for a single code: `jobs: supervisor_ventas` fails with `jobs must be a list, or "*" for every job title`, and a missing `jobs` fails with `jobs is required when allow is "jobTitle": …`. Under any other `allow`, `jobs` is not read and not checked. `--skip-semantic-validation` does not get either through: the apply still refuses the question before writing anything, with exit `2`, and a `--dry-run` with that flag refuses it too.

Since 0.16.0 two shapes the webclient's survey builder saves pass with a **warning** instead of failing:

- **`jobs: []`** — what the builder saves once every job title is unselected. It passes, but the person picker lists no users.
- **A list holding `"*"`** (`jobs: ["*"]`, or `"*"` among codes) — the person picker reads it as every job title, but the builder compares the string strictly and does not show it as "all job titles". The apply sends it as the string `"*"`, without the list's other codes.

Remote validation verifies that every code in the list is an existing JobTitle. It looks up nothing for `"*"`, nor for a list holding `"*"` (earlier versions failed such a list with `JobTitle "*" not found`).

`surveys export` writes "all job titles" as `jobs: "*"`, and a legacy filter stored as a single code as the one-code list the webclient reads it as, which an apply writes back as stored; earlier versions left both out, and `validate` refused the export. A stored list holding `"*"` exports as `jobs: "*"`, with a warning that the next apply writes it back as the string. Any other stored value is named in a warning.

### `api` — options from an external endpoint

```yaml
- type: api
  identifier: re_ciudad
  label: "City"
  source: url                       # "url" or "cotalker"
  url: "https://api.example.com/cities"
  method: POST                      # GET or POST (default POST)
  identifiers: ["re_area"]          # other answers sent as filter params
```

`source` and `url` are both required and can't be empty. `identifiers` lists other questions in the same survey whose current answers are passed to the endpoint as filters — omit it (or use `[]`) to send none. Use `source: cotalker` for internal Cotalker endpoints.

## Date, location, media

### `datetime` — date and/or time

```yaml
- type: datetime
  identifier: re_ingreso
  label: "Start date"
  dateMode: date            # "date" (default) or "date_time"
  timezone: America/Santiago  # optional, IANA name
```

`dateMode: date` (or no `dateMode`) captures a date only; `date_time` adds the time of day. **There is no time-only mode**, and since 0.14.0 any other value — `time` and `datetime` included, or an empty `dateMode:` — is refused: `validate` exits `1` and an apply `2`, before anything is sent. Before, such a value was saved silently as a date only. The same applies to a `datetime` column of a `table`, where switching a saved column from `date` to `date_time` is a type change the apply refuses — capture the time in a new column. A `dateMode` on any type other than `datetime` is never sent, and draws a warning.

A `subtype` limits which dates are accepted — `absolute`, `relative` or `createdAt` — and needs numeric `min` and `max`, not dates: without them the webclient refuses every answer (`absolute`) or accepts a single day (`relative`, `createdAt`), and neither `validate` nor an apply catches it. On `relative` and `createdAt` the limits are **seconds** before and after the reference date; the safest way to get them right is to copy them from the export of a survey whose limits were set in the webclient. **Avoid `absolute`**: the webclient refuses every answer even with the limits its own builder saves. Use `relative` or `createdAt`, or leave `subtype` out.

The simplified format has no field for the labels of a `datetime`'s inputs. A new question gets `Fecha`, or `Fecha` and `Hora` with `date_time`; an update keeps the stored labels — `Date` and `Hour` from the English webclient, say — unless its `dateMode` adds or drops the time input.

### `gps` — a location

```yaml
- type: gps
  identifier: re_ubicacion
  label: "Location"
  locationType: currentLocation   # optional, default currentLocation
```

### `image` — photos

```yaml
- type: image
  identifier: re_foto
  label: "Evidence photo"
  min: 1      # minimum number of images (default 1)
  max: 100    # maximum (default 100)
```

### `file` — file attachments

```yaml
- type: file
  identifier: re_documento
  label: "Attached document"
  allowAllFileTypes: false
  allowedTypes: ["pdf", "ms/word"]   # backend allowlist codes, NOT MIME types
```

<div className="alert alert--secondary">

**File types are Cotalker allowlist codes, not MIME types.** Use `pdf`, `ms/word`, `ms/excel`, `ms/ppt`, `ms/*`, `text/plain`, `text/md`, `image/*`, `video/*`, `cot/notes`, or `*`. Writing `application/pdf` won't work — the code is `pdf`. Omit `allowedTypes` (or leave `allowAllFileTypes` at its default) to accept any file. Set `fileType: note` to attach a Cotalker note instead of a file.

</div>

### `signature` — a digital signature

```yaml
- type: signature
  identifier: re_firma
  label: "Approval signature"
  required: true
```

Renders a signature pad for a hand-drawn signature.

## Composition

### `survey` — embed a sub-survey

Nests another survey inside this one.

```yaml
- type: survey
  identifier: re_eval_sub
  label: "Supplier evaluation"
  surveyCode: eval_proveedor    # code of the survey to embed
  embedded: false               # true opens it inline
```

<div className="alert alert--primary">

**Apply the child first.** `surveyCode` has to be a non-empty string matching an existing survey's `code` exactly (case-insensitive) — a missing, empty or non-string value fails with *`survey requires a non-empty surveyCode`*.

If the referenced survey doesn't exist, the remote validation that runs before every apply — `--dry-run` included — stops the parent with *`Survey with code "..." not found`*. With `--skip-remote-validation` that check doesn't run, so a dry run reports nothing and the apply itself stops later, with *"Referenced survey ... not found. Apply the child survey first."* The lookup is by code, the same way `apply` resolves the reference, so an inactive survey counts.

`apply --dir` does **not** order surveys among themselves by reference: within the Survey kind, files go in path order and each file's documents in the order they're written. A child the server doesn't have yet has to sort first — an earlier file, or earlier in the same file.

`cotctl` resolves the code to an ID on apply and back to the code on export, so your YAML stays portable.

</div>

**A `survey` question's `max: null` is refused** (0.18.0+) by the dry run and the apply, with exit `2`, on a create or where the stored `max` is not already null, and `validate` warns. The simplified format used to send `1`; the webclient reads a null as a limit already reached, so it never shows the button that adds a sub-survey. Write a number, or leave `max` out — a create takes `1` and an update keeps the stored value.

### `table` — a grid of repeating rows

Each column is itself a question, and every row's answers are stored under the column identifiers.

```yaml
- type: table
  identifier: re_expenses
  label: "Expense detail"
  min: 1
  max: 20
  columns:
    - type: textinput
      identifier: description
      label: "Description"
    - type: textnumber
      identifier: amount
      label: "Amount"
    - type: listquestion
      identifier: status
      label: "Status"
      options:
        - { label: "Approved", value: "approved" }
        - { label: "Pending", value: "pending" }
```

`columns` is required, from 1 to 10, in render order. **On a table, `min` and `max` are row counts** — not characters, not selections; the backend caps every table at 50 rows. `min` goes from 0 to 50 and `max` from **1** to 50, with `min` not above `max`. On a column they keep that column's own meaning.

Since 0.14.0 a table `max` below 1 is refused — `max must be at least 1 row — remove it to keep the 50-row cap` — by `validate` (exit `1`) and by every apply (exit `2`, `--dry-run` included), also in a survey exported from a table saved with `max: 0`. Such a table only half worked anyway: the webclient refused to submit it. Remove the `max` and the table takes up to 50 rows; set one only to actually limit the rows.

Column identifiers are unique *within their own table*, not across the survey, so the same identifier may appear in two different tables. Their charset is `^[a-zA-Z0-9_]+$` — stricter than a question identifier, and with no dots, dashes or spaces, which would break the per-cell error paths. A header caps at 50 characters.

Seven types are allowed as a column: `textinput`, `textnumber`, `listquestion`, `datetime`, `person`, `property` and `api`. Plain `text` is not one of them, and a table cannot nest another table. **A selection column is single-select**: leave `max` unset and it becomes 1, and declaring `max: 3` is rejected — the webclient cannot fill a multi-select column inside a table.

**A text column's `max` defaults to 1000 characters** (0.17.0+), not the 5000 of a standalone `textinput`. In the simplified format, a `textinput` column that leaves out `max` is sent with `max: 1000`, where earlier versions sent 5000; the raw format sends a column as written. So the first apply of an unchanged YAML over a column stored with 5000 lowers it to 1000 — `Would UPDATE` in a dry run, with the column's `max` in the diff — and the applies after it change nothing. `surveys export` leaves out a text column's `max` only when it is 1000 and writes any other value, 5000 included, so re-applying an export made with 0.17.0, on a server without the 1000-character cap, keeps the column as stored. An export made with an earlier `cotctl` left out the 5000, so its first apply lowers the column to 1000; an export made with 0.17.0, applied with an earlier `cotctl`, writes 5000 again. Nothing to do for a column whose answers fit in 1000 characters; a longer text belongs in a standalone `textinput` question, which keeps its 5000.

**A text column's `min` may not exceed its `max`** (0.17.0+). `validate` fails such a column with exit `1`, and every apply, `--dry-run` included, refuses it with exit `2` before writing anything, with a message that names the column:

```
column "observaciones": min (1500) exceeds the max of 1000 a text column is sent with when it leaves max out — the webclient could not fill the cell with any text. Lower min to 1000 or below
```

In the simplified format a column that leaves out `max` is compared with the 1000 it is sent with, and a quoted `min` or `max` counts as the number it spells, as the server reads it; a raw-format column without `max` is sent without one and is not compared. `cotctl` used to send such a column and the server stored it, but its `min` is never usable as written: a webclient or server without the 1000-character cap refuses every non-empty cell, and only one that applies the cap lowers the `min` to the `max`. Fix it by lowering the `min` to the `max` or below — to 1000 when the column declares no `max` — or, for a `min` of 1000 or less, by raising the `max` to it. That includes a column exported as stored: neither the webclient's survey builder nor the server compares the two, so the export of a survey that stores one is refused whole, even when the change being applied does not touch the table. It is a semantic check, so `--skip-semantic-validation` turns it off.

<div className="alert alert--warning">

**Since 0.18.0, a text column's `min` or `max` above 1000 is refused**, in both formats, and `--skip-semantic-validation` does not turn it off. The server refuses to save such a column: earlier versions sent it and failed with the server's `500`, which names the column by its position. Now `validate` fails with exit `1`, and `surveys apply`, `apply -f` and `apply --dir`, `--dry-run` included, refuse it with exit `2` before writing anything, naming the column by its identifier. In the simplified format a quoted number counts as that number, as it does on the server: `"5000"` is refused and `"999"` passes. A `textnumber` column's `min` and `max` are a numeric range and keep it, and a standalone `textinput` question keeps its 5000.

**What to do:** lower the column's `max` to 1000 or less, or remove it — the simplified format then sends 1000 — and keep its `min` at 1000 or less; move a longer text to a standalone `textinput` question. An export of a survey that still stores a text column above 1000 writes that value, so it fails `validate` until the column is lowered. A webclient whose survey builder applies the same cap marks such a column invalid and limits its cells to 1000 characters; an answer already stored with a longer cell still shows, but editing it in the webclient needs that cell shortened.

</div>

**Reordering a stored table's saved columns has a cost** (0.18.0+). No answer is lost, but after a reorder the next edit of each answer with data in the table stores a full copy of the table in its history, and that copy is never deleted. So when an update moves the saved columns of a stored table, `surveys apply`, `apply -f` and `apply --dir` ask the server how many answers have data in it: below the server's limit they print a `warn` finding with the count and how much the copies can add up to, and from the limit — 500 answers with data — they refuse the survey before anything is sent, `--dry-run` included, with exit `2`. Adding or removing a column is not a reorder. Against a server without the count, the reorder is applied with a warning that the cost could not be checked. `validate` does not run the count. A reorder also makes the update write the whole survey rather than have the server merge it — see [Surveys → Applying safely](../surveys.md#applying-safely).

<div className="alert alert--warning">

**Three edits are refused once a table has been applied**, and they fail before anything is written — `apply --dry-run` refuses them exactly as `apply` does:

- removing the table, or changing its `identifier`;
- changing a saved column's type — including `date` → `date_time` and `number` → `rating`, which do not change the type name;
- reordering, renaming or removing a saved option of a `listquestion` column, or editing its label.

Up to 0.18.0 a fourth was refused too: removing a column, or changing its `identifier`. Since 0.19.0, on a backend that keeps removed columns (`release-5.13.8` or later), that removes the column after a count and, without `-y` and outside `apply --dir`, a question. An older backend still refuses it with exit `2`. See [Removing and restoring saved columns](#removing-and-restoring-saved-columns).

**Renaming is not among them.** The frozen field is the `identifier`, of the table as much as of a column — a `label` changes freely. The one exception is a saved *option*, whose label is frozen alongside its value, because the two are parallel by index and touching either re-labels answers already stored.

Still editable on a saved column: `label`, `help` and `min`/`max`. Adding a **new** column is fine, and so is **appending** options after the existing ones on a `listquestion` column — an append cannot re-label anything, because every saved option keeps its index.

`cotctl` enforces these, not the backend, which accepts them and loses the answers silently — except that a backend that keeps removed columns (`release-5.13.8` or later) refuses a new content type for a saved column itself. Since 0.19.0 `cotctl` words that refusal as the server does, whatever the backend, after what changed:

```
table "<table>": column "<column>" changes its type (<from> → <to>). The type of a saved column of this table cannot change; keep its type and options, or add a column with another identifier.
```

A new mode on a saved column (`date` → `date_time`, `number` → `rating`), which only `cotctl` refuses, keeps its own message. A number column stored with a `subtype` its type does not take, such as a legacy `short_text`, reads as `number`: since 0.19.0 a YAML that declares it as a `textnumber` applies again, where it was refused as a change of type.

</div>

#### Removing and restoring saved columns

**New in 0.19.0, on a backend that keeps removed columns — `release-5.13.8` or later.** A saved column the YAML leaves out is **removed**, and so is one whose `identifier` changes, which also adds a new column. Up to 0.18.0, `surveys apply`, `apply -f` and `apply --dir` refused both with exit `2`. Such a backend keeps the cells stored under a removed column, which no column shows, and a copy of the column, so the column can come back.

**Removing a column.** `surveys apply`, `apply -f` and `apply --dir`, `--dry-run` included, ask the server how many answers have data in each removed column, one request per table, and print a `DANGER` finding:

```
Table "<table>": column "<column>" is removed. <count> answers have data in it: the server keeps their cells, but no column shows them. "<column>" can only be declared again in this table with the same type, which restores the column.
```

Past the server's limit of 500 answers with data, the count reads `At least <count>`. The finding also names the other columns whose scripts read the removed one. An interactive apply asks `⚠ Remove the table columns above and proceed with the apply?` (`⚠ Remove and restore the table columns above and proceed with the apply?` when it also restores one); `-y` skips the question, `apply --dir` never asks it, and `surveys apply --dry-run --fail-on-destructive` exits `2`. A pipeline that relied on the old refusal to stop a removal now gates on `surveys apply --dry-run --fail-on-destructive`, or keeps the column in the YAML; under `-y` or `apply --dir` the column is removed.

- **Against an older backend the removal is still refused**, with exit `2`, under `-y` and `--skip-remote-validation` too, because every answer would lose the column's cells the next time it is edited: `Table "<table>": column "<column>" cannot be removed: this server does not keep the cells of a removed column, so each answer would lose them the next time it is edited. Keep it in the YAML.`
- **A count that fails refuses the survey with exit `1`**, sending nothing. When the server answers `500`, the message names the likeliest cause: the 3-second limit the server puts on the count, which a table with many answers can reach on every attempt.
- **Remove no column until the webclient shows a table's removed columns.** The survey builder of a webclient older than `release-23.11.7` does not list them, and a column added there with the identifier and type of a removed one restores it with the builder's values, `required` included.

**Restoring a column.** Declaring a removed column's `identifier` again restores it when its type is the stored one: the same type, the same mode (a date with or without time; a number's `subtype`) and, on a `listquestion` column, the saved options as an exact prefix, with new options only appended. The cells stored under it show again. The column comes back as the server kept it, under what the YAML declares: each key the YAML writes is sent as written, and each one it leaves out takes the stored value — its `help`, scripts, translations, `min` and `max`, and the fields the simplified format has no key for, such as `hideEmpty` — instead of the format's default. `required` is never taken from the stored copy, so the column comes back not required. On a selection column, a stored `max` comes back as 1, and so does a stored `min` above 1, since a cell takes one selection.

A restore is a `DANGER` finding too, with its count — `Table "<table>": column "<column>" is restored, after being removed on <date>. <count> answers have data in it, and their cells show under it again.` — followed by the keys the column takes from its stored copy with a value other than the default. An interactive apply asks `⚠ Restore the table columns above and proceed with the apply?`. A count that fails does not stop a restore: the finding says so, without a number. A stored copy the simplified format cannot read, such as one whose `code` is not valid JSON, draws a warning instead: each key the YAML leaves out then takes its default. Export the survey after the apply, so its YAML matches what is stored.

These restores are refused before anything is sent, with exit `2` by the apply and its dry run and with exit `1` by `validate --remote` (except on a `partial: true` survey, whose restores only the apply checks), which also warns of a restore; `--skip-remote-validation` does not skip them:

- **another content type** — `This identifier belonged to a deleted column of this table; restore it with its type or choose another identifier.`
- **another mode, or other saved options** — `The type of a saved column of this table cannot change; keep its type and options, or add a column with another identifier.`
- **`required: true`** — the rows added while the column was removed have no value in it, and the server refuses a table with an empty required cell. Restore it without `required`, as the webclient does, and mark it required once those cells have a value.
- **a text `min` or `max` the YAML leaves out** whose stored value breaks the rules of a declared one — above 1000, a `max` below 1 or a fraction, or a `min` above the `max`. The message names the bound; declare it in the YAML.

Declare a restored column between the columns it was between. A removed column keeps its place among the saved ones, so restoring it anywhere else is a reorder of the saved columns, with the cost described above: the finding says where the column goes, and in a table with 500 or more answers with data the survey is refused, with exit `2`. A `partial: true` document always puts a restored column last, so in such a table declare the survey in full.

Under `--legacy-replace` the answer count and the column's stored copy do not cover a table whose `_id` the YAML does not carry, which the simplified format never does: such an update is refused anyway when it changes something (see [Surveys → Replacing a survey whole](../surveys.md#replacing-a-survey-whole)). Where the YAML carries the table's `_id`, `--legacy-replace` sends a restored column as the YAML writes it, without its stored copy, and checks it that way, so it can refuse a restore `validate --remote` accepts, or accept one it refuses. Where the server merges the update, `cotctl` checks the columns the server reports it removed and restored against the ones it predicted, and reports any other as a `DANGER` finding. When the server itself refuses a removed column's identifier, a saved column's new type or a reorder as it saves the survey — the table changed after `cotctl` read it — the apply exits `2` with the server's message. `surveys export` never writes a removed column; it names each one on stderr instead:

```
Table "<table>" has a removed column the export does not write: "<column>" (removed on <date>). Declaring it again with its type restores it.
```

<div className="alert alert--warning">

**A column cannot carry a conditional display — rejected since 0.12.0.** `conditionalDisplay` (and `command`, its raw-format spelling) used to validate fine on a column, and then do nothing: the client always renders every cell of a table, so the condition was never evaluated. Since 0.15.0 the same goes for `dependsOn`, `showWhen` and `resetIdentifiers` written at the column's root, in both formats: they used to pass, and the apply dropped them without a word. Remove them — the apply never sent them, so the stored survey does not change.

**Move the condition up to the `table` question itself**, which is the level that is actually evaluated:

```yaml
# ❌ rejected — a column is always rendered
- type: table
  identifier: re_expenses
  columns:
    - type: textnumber
      identifier: amount
      conditionalDisplay: ...

# ✅ the whole table appears or does not
- type: table
  identifier: re_expenses
  conditionalDisplay: ...
  columns:
    - type: textnumber
      identifier: amount
```

Conditional display on a top-level question is unchanged. `surveys export` also stopped emitting either key inside a column, so an export produced by 0.12.0 re-applies cleanly where an older one would now be refused — **re-export before re-applying an old file**.

</div>

<div className="alert alert--primary">

**Not visible on mobile yet.** A table renders on web today; mobile support arrives with the next mobile release. `apply` prints a warning when it creates one.

</div>

## See also

- [Surveys](../surveys.md) — the survey landing and root fields
- [Logic & validation](./logic-and-validation.md) — conditional display keyed off `listquestion` answers
- [Complete example](./complete-example.md) — several types in one working survey
