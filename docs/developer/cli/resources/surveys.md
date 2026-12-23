---
title: Surveys (YAML)
sidebar_label: Surveys
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/surveys.ts, src/schemas/survey.schema.ts, docs/surveys/yaml-structure.md @ a9168d68 (2026-10-23) -->
<!-- 0.19.0: permissions and permissionsV2, the bot_command tag, raw-format refusals, --legacy-replace, partial surveys — repositories/cotctl/src/lib/survey-permissions.ts, src/lib/validate-remote.ts, src/lib/survey-tags.ts, src/lib/survey-property-subtype.ts, src/validators/remote.validator.ts, src/transformers/shared.ts, src/lib/apply-helpers.ts @ a589a955 (2026-12-18) -->

A **survey** is a form — the way Cotalker captures structured data from people. Surveys are usually the first resource partners learn to manage with `cotctl`, because they're self-contained and immediately useful. A survey is a `code`, a `name`, and a list of `questions`, and everything else — who can respond, conditional visibility, scoring, automation hooks — is layered on top of that spine.

This page is the map. It covers the minimal structure you'll write every day and the four commands you'll use to manage surveys; the subpages go deep on the parts that reward it.

## The shape of a survey

At its simplest, a survey is three things:

```yaml
kind: Survey
code: registro_empleado          # unique per company, immutable after creation
name: "Employee Registration"
questions:
  - type: textinput
    identifier: re_nombre         # company-wide unique, immutable after creation
    label: "Name"
  - type: listquestion
    identifier: re_cargo
    label: "Role"
    options:
      - label: "Analyst"
        value: "analista"
```

### Root fields

| Field | Required | Description |
|---|---|---|
| `kind` | Yes | Always `Survey` |
| `code` | Yes | Unique per company. Must match `^[a-z][a-z0-9_]*$`. **Immutable after creation** |
| `id` | No | The survey's `_id`, as `surveys export` writes it. It must be a 24-character hex ObjectId: `validate` and every apply, dry runs included, refuse any other value — `id: ""` too — and a malformed `id` no longer falls back to the `code`. With it, the survey is looked up by `_id`, and a `code` other than the stored one is refused |
| `name` | Yes | Display name |
| `isActive` | No | Defaults to `true` on create; an update that omits it keeps the stored value |
| `nameTranslations` | No | `es` / `en` / `pt` / `fr` display-name translations |
| `permissions` | No | AccessRole **names**, resolved to IDs on apply — who can respond. Each must name an active AccessRole (see [Permissions](#permissions)) |
| `permissionsV2` | No | Permission **codes** — the strings AccessRoles grant, not AccessRole names — for who can respond. A code no active AccessRole grants is refused where the update writes the list (see [Permissions](#permissions)) |
| `bounds` | No | Maps answers to task fields. **`cotctl` cannot set it** — the server's survey update doesn't store it, and `apply` warns (see [Logic & validation](./surveys/logic-and-validation.md#bounds-writing-answers-onto-the-task)) |
| `src` | No | Scoring script (see [Logic & validation](./surveys/logic-and-validation.md)) |

<div className="alert alert--primary">

**`code` is immutable, and so is every question `identifier`.** Once a survey is created these can't change — choose them carefully. To "rename" either, you create a new resource. This is why a clear naming convention from the start pays off.

</div>

Beyond these, surveys carry optional fields for channel visibility and post-submission editing; export a real survey to see them all. Five keys the platform knows are out of `cotctl`'s reach: the server's survey update stores none of `onlyChannelCreation`, `responders`, `representation`, `bounds` and `reassignable`, so a create gets their defaults whatever the YAML sets, and an update that is sent erases a value another client stored. Since 0.14.0 `apply` warns about both cases.

## Questions

`questions` is an array. Every question, regardless of type, shares a common set of fields:

| Field | Required | Description |
|---|---|---|
| `type` | Yes | The question type — one of 13 (see below) |
| `identifier` | Yes | Company-wide unique ID. Must match `^[a-zA-Z][a-zA-Z0-9_]*$` |
| `label` | Yes | The visible label |
| `help` | No | Secondary help text |
| `required` | No | Defaults to `false` |
| `isReadOnly` | No | Defaults to `false` |
| `twoColumns` | No | Two-column layout |
| `translations` | No | Per-language `label` and `help` |
| `conditionalDisplay` | No | Show/hide based on another answer |
| `exec` | No | Automation hooks |

### Identifiers: the one rule to internalize

A question's `identifier` must be **unique across the entire company**, not just within this survey. The convention that keeps you out of trouble is to **prefix every identifier with the survey code**:

```yaml
# GOOD — prefixed, won't collide
identifier: re_nombre

# BAD — generic, will collide with other surveys
identifier: nombre
```

A few words are reserved and can't be used as identifiers: `survey`, `user`, `channel`, `_id`, `UUID`, `target`, `properties`.

## What the subpages cover

The survey model has four areas deep enough to deserve their own page:

- **[Question types](./surveys/question-types.md)** — the catalog of 13 types, with the minimal YAML and the type-specific fields each one needs (`options` for lists, `filters` for properties, `source` for API-backed selectors, and so on).
- **[Exec scripting](./surveys/exec-scripting.md)** — the six lifecycle hooks that run JavaScript inside a survey, the contexts your script can read, the commands it returns, and how to make authenticated network requests.
- **[Logic & validation](./surveys/logic-and-validation.md)** — conditional display, scoring, binding answers to task fields (`bounds`), and the three-layer validation `cotctl` runs before anything reaches the server.
- **[Complete example](./surveys/complete-example.md)** — a full, annotated survey you can read end to end.

## Managing surveys with `cotctl`

Surveys have their own entity-scoped command group. Every command takes a profile via the global `-c <profile>` flag.

| Command | What it does |
|---|---|
| `cotctl surveys list` | List surveys (active by default; `--all` includes inactive; `--code <code>` looks up an exact code, paginating as needed and including inactive surveys; `-s, --search <text>` matches the **name**, not the code — on a backend whose search takes any character, the start of the name, ignoring case and accents, or the start of a tag; `--tags <tag>` keeps the surveys that carry a tag — see [Tags](#tags)) |
| `cotctl surveys get <code>` | Show one survey; `--populate` includes the full question list (and switches the default output to YAML); `--json` (0.18.0+) prints the same JSON as `-o json` |
| `cotctl surveys export <code>` | Export a survey as YAML (`--format simplified` or `raw`) |
| `cotctl surveys apply -f <file>` | Create or update a survey from a YAML file |
| `cotctl surveys deactivate <code>` | Soft-delete a survey (it's never hard-deleted) |

### Applying safely

`apply` matches questions by `identifier` rather than position, so you can add, edit, remove, and reorder questions freely — IDs are preserved. A question you remove is never hard-deleted: how it leaves the survey depends on how the update reaches the server (see below) — an update the server merges removes it from the survey and leaves it active, and an update that writes the whole survey deactivates it. An interactive apply asks first; `-y` skips the question and `apply --dir` never asks it, and a dry run flags it as `⚠ DANGER` (`survey.questions-deactivated`), whose message says which of the two happens. If you apply a survey YAML without its `questions` section, the existing questions are left untouched.

**How an update reaches the server (0.18.0+).** Where the backend supports it, the server **merges** a survey update over the stored survey: `cotctl` sends what differs, and the server keeps what a whole-survey write loses — `createdAt`, the stored `representation`, a root key `cotctl` does not model, and a question's `saveOnChange` or stored `label`. Otherwise the update **writes the whole survey**, as before. A create, an update under `--legacy-replace`, and an update that reorders a `table`'s columns, adds one between two, or holds a column without an identifier always write the whole survey. Where the server merges the update, `--dry-run` asks it to validate the update, `--json` carries the `ops` it reported (empty when nothing was saved) with its `warnings` and `effects`, and, once an answer of the run has announced the check, a survey changed by another client since `cotctl` read it — a question edited in the webclient while the prompt was open, say — saves nothing: the apply exits `1` and asks you to re-run it. The first update of a run under `-y` is not checked. An error the server answers is not retried as a whole-survey write.

**What an update keeps (0.18.0+).** At the survey level, a key you omit keeps its stored value, and `nameTranslations`, `editable`, `hidden` and `post` are completed from the stored ones; an update no longer writes a default — `isActive`, `onlySubSurvey`, `responders`, `permissionsV2`, … — that neither the YAML nor the stored survey holds. A question you declare keeps its ID, and since 0.18.0 the fields it leaves out are kept too, in either format, on either route:

- **In the raw (`chat`) format**, a question or `table` column that keeps its identifier keeps the stored `required`, `isReadOnly`, `exec`, `translations` and `help` it leaves out — and, while it keeps its type, `hideEmpty`, `skipCodeValidation`, `saveOnChange`, `symbolizes`, `textAlign` and `subtype`. So re-applying a raw export no longer erases a stored `hideEmpty: false` or `help: ''`. To clear one, write its empty value — `required: false`, `hideEmpty: false`, `help: ''`. Since 0.19.0 two exceptions follow what the webclient's survey builder saves: a `+property`'s `subtype` the YAML leaves out follows a `code` that asks for another selector than the stored one — it becomes `tree`, `creation` or none — while one that asks for the same selector keeps the stored `subtype`, unless the `code` changes and does not ask for it; and an `exec` stage the YAML writes keeps the stored `context` it leaves out (see [Exec scripting](./surveys/exec-scripting.md#a-stage-with-a-src-needs-a-context)).
- **In the default (simplified) format**, a question or column that keeps its identifier and type gets no default for a field it leaves out where the stored one holds no value. A new question, or one whose type changes, still gets every default. Since 0.19.0 a stored `help: ''` — in a question, its title or a `table` column — is kept too: the export leaves it out, as it leaves out no help, and the update used to replace it with `null`, so the dry run of an unchanged simplified export of such a survey now reads `No changes`.
- **What is still lost:** an update that writes the whole survey does not store `saveOnChange`, and warns when it erases a stored `saveOnChange: true`; a re-apply in either format erases a `table` column's `group`, which neither export writes.

Before 0.18.0 a declared question was written whole: a field it omitted took its default (`required: false`, …), not its stored value, and re-applying a simplified export erased the `hideEmpty`, `skipCodeValidation`, `symbolizes` and `textAlign` a survey stores — the loss behind the data-loss advisory `COTCTL-2026-002`, which stops `apply` and `surveys apply` on 0.16.0 and 0.17.0 (see [Data-loss advisories](../commands/update.md#data-loss-advisories)). A value a re-apply already erased is not restored: write it again in a raw-format YAML and re-apply it.

The one field kept before 0.18.0 too is `display`, which the simplified format has no key for: a question or `table` column that keeps its identifier and its type keeps its stored `display` — a placeholder, a `datetime`'s input labels — instead of its type's default. A `text` question's `label`, a `listquestion`'s option labels, and the `label` of a `gps`, `image`, `file` or `signature` question still replace the parts of `display` they stand for; a new question, a changed type, or a `dateMode` that adds or drops the time input gets the default. The dry run lists each `display` the update changes and counts as `preserved` each stored one it keeps. (Since 0.15.0 — before, every update sent the default. To put a `display` back to its default, edit it in the raw format or in the webclient.) Since 0.14.0 a YAML that changes nothing sends nothing and reads `unchanged`. (The first re-apply of an unmodified export of a survey built in the web app is the one exception: it is sent, and rewrites the survey in `cotctl`'s shape. Since 0.16.0 its dry run names what that update changes, one entry per question and field.)

Two flags make `apply` safe to run in anger:

```bash
# Preview without touching the server. --diff controls verbosity.
cotctl surveys apply -f survey.yaml -c acme --dry-run --diff verbose

# In CI: fail the build if the dry-run detects a destructive change.
cotctl surveys apply -f survey.yaml -c acme --dry-run --fail-on-destructive
```

- `--dry-run` validates and prints exactly what would be sent, without applying.
- `--diff <off|compact|verbose>` sets how much of the before/after the dry-run prints (default `compact`). Since 0.16.0 the diff of a survey update names each question and field it changes (`questions[identifier="…"].isReadOnly`), and each question it adds or removes (`questions[identifier="…"]`); the compact diff counts a change several questions share on one line (`+ questions[].isReadOnly ×7`, `+ questions[] ×3`), and `verbose` lists every entry. Since 0.19.0 a quote in the identifier of a question or a `table` column is escaped as `\"` in every `field`, `--json` included. A chat bubble added or removed whole is one entry per item, its title included; the same questions in another order are one `changed` entry on the `chat` list. Since 0.18.0, a title the update adds or removes is an entry on its question's `label` (`questions[identifier="q"].label`), carrying its text, rather than an entry of its own; a chat bubble added or removed whole also gets one entry per key of its own (`chat[2].order`, `chat[_id="…"].isActive`); and reordering the questions inside a bubble is one `changed` entry on its `contentArray`, where it read as questions deleted and added. Where the server merges the update, the dry run lists what that update sends, not what a whole-survey write would change. A note under the diff counts the stored keys at their default value that the update leaves out and that read back the same. In `--json` the entries are in `diff[]`, the notes are not, and a stored value the update removes — such as `required: false` — or a removed question is a `kind: "deleted"` entry: to stop a pipeline only on a real loss, check the entry's `field`, or rely on `destructiveChanges` and `--fail-on-destructive`.
- `--fail-on-destructive` exits with code `2` when the dry-run finds any danger-severity change — an emptied `permissions` list, since 0.14.0 questions the update would deactivate, and since 0.19.0 a saved `table` column it removes or restores (see [Question types → Removing and restoring saved columns](./surveys/question-types.md#removing-and-restoring-saved-columns)) — useful in a pipeline. (Requires `--dry-run`.) Two dry-run findings are only warnings and never exit `2`: a chat bubble the apply deactivates because the YAML cannot write it (one whose questions were all deactivated, or a bubble the export leaves out — a text bubble in the simplified format, or a bubble of a type the survey update does not accept back, such as `text/system`, which since 0.16.0 `--format raw` skips too, with a warning), and a title whose own condition the apply drops.
- `--yes` skips the confirmation prompts; `--json` emits one result object per line for scripting (the prompt and `Apply cancelled.` go to stderr).

### Changes an update refuses

Some changes to a stored question cannot be made in place. `cotctl` refuses them before anything is sent: the apply and its `--dry-run` with exit `2`, and `cotctl validate --remote` with exit `1`.

- **A new type for a stored question** — `Cannot change type of existing question "<identifier>" from "<old>" to "<new>"`. Remove the question and declare a new one, with another identifier, of the new type. Since 0.19.0 the raw (`chat`) format is refused the same way, as the simplified format already was, and so is a raw question that names a stored one by its `_id` under another `identifier`: remove the `_id` to create a new question instead. `--skip-remote-validation` skips this check and leaves the change to the server.
- **A `+property` selector its `code` does not ask for** (raw format, 0.19.0+). A `+property` question or `table` column whose `subtype` is `tree` or `creation` while its `code` asks for no such selector is something the webclient's survey builder never saves: a `code` asks for a `tree` with a `target`, and for a `creation` with `permissions`. It is refused on a new question, and on an update where the stored question holds another `subtype` or `code`; where it stores that same pair, the apply keeps it, with a warning, so an export still re-applies. `validate` without `--remote` does not read the stored survey, so it only warns. No `--skip-*` flag turns it off. Remove the `subtype`, or keep in the `code` the `tree` or `creation` it stands for.

The frozen parts of a saved `table` — its identifier, a column's type, the saved options of a `listquestion` column — have their own rules: see [Question types → `table`](./surveys/question-types.md#table--a-grid-of-repeating-rows).

### Replacing a survey whole

`surveys apply --legacy-replace` is a deprecated escape hatch, with no removal version announced. It builds the update without the stored survey, so a field the YAML leaves out is erased, and the update always writes the whole survey. That write pairs a question with a stored one **only by the `_id` the YAML writes**, and the simplified format writes none: a question without its stored `_id` would be created anew under an identifier the stored one still holds.

**Since 0.19.0 such a YAML is refused with exit `2` before anything is sent, `--dry-run` included**, when the update changes something: a simplified YAML whose questions the stored survey holds, and a raw one that leaves a question's `_id` out or writes one the company does not have, or another question's. The message starts `Identifier "<identifier>" cannot be reused under --legacy-replace` (`Identifiers "<a>" and "<b>" cannot be reused…` for two; `"<a>", "<b>" and "<c>"` for more, and past five, `… and <n> more`). Up to 0.18.0 the dry run read `Would UPDATE` with exit `0`, and the apply failed. Whether the update changes something is measured against what the overwrite sends, so a stored value the simplified format leaves out, such as a `help: ''`, counts as a change. Export the survey with `--format raw`, whose questions carry their `_id`, and apply that file, or apply the YAML without `--legacy-replace`.

### Relinking a removed question

Where the backend supports it and the server merges the update (0.18.0+), a question listed again after it was removed is **relinked**, keeping its `_id` and the answers that point at it, and a stored question no survey lists is adopted the same way — where `cotctl` used to refuse its identifier with exit `2`. Editing a question another survey also lists warns that the edit reaches that survey too; a question another survey lists is refused by the server, naming that survey, with exit `2`. When the update writes the whole survey, `cotctl` still refuses the first two before sending anything. Give the question another identifier where relinking it is not what you meant.

### Partial surveys

**New in 0.18.0.** A survey document with `partial: true` at its top level edits **only the questions it names**, matched with the stored ones by `identifier`: the stored questions it leaves out stay as they are, in their places, a named question may leave out `type` and `label`, and the document may leave out `name`.

```yaml
kind: Survey
code: inspection_form
partial: true
questions:
  - identifier: observaciones
    required: true
```

The merged survey is validated before anything is sent, on any backend. Since 0.19.0 a stored question the schema no longer takes, such as a `textnumber` stored with a legacy `short_text` subtype, goes on as stored, with a warning, where the apply used to fail with exit `1`; an update that writes the whole survey sends it again and warns that the server may refuse it. The marker never creates a survey, reads the simplified format only, and is refused together with `--legacy-replace`. `cotctl validate` checks the document alone; only `apply`, its `--dry-run` included, reads the stored survey it merges with. 0.14.0 to 0.17.0 refused the key on a survey with exit `2`, and **0.13.0 dropped it and applied the fragment as the whole survey**, deactivating every question it left out: check `cotctl --version` before applying a partial survey.

A deprecated key the fragment writes, such as `hint`, is read under its current name before the merge since 0.19.0, so it changes a question that stores `help`: before, the stored `help` won, and the apply read `unchanged`. `hint: null` is now refused with exit `2`, as `help: null` is.

### Permissions

A survey has two lists of who can respond, and `cotctl` checks both against the company's **active** AccessRoles:

- **`permissions` names AccessRoles.** The apply resolves each name to its ID among the active AccessRoles, and refuses one it does not find — misspelled, or an inactive role — with exit `2`, before anything is sent, `--dry-run` included. Names are case-sensitive. With `--skip-remote-validation` that early check is skipped, `--dry-run` included, but the apply still resolves each name and refuses one it does not find with exit `2` before the Survey is written.
- **`permissionsV2` holds permission codes** — the strings AccessRoles grant, not AccessRole names. The server checks the whole list each time it writes it, and refuses a code no active AccessRole grants. `apply` and `surveys apply` refuse a code missing from the permission catalog with exit `2`, before anything is sent, `--dry-run` included, and since 0.19.0 also a code that only inactive AccessRoles grant. Since 0.19.0 they refuse either only when the update writes the list: a create, a change to the list, or an update that writes the whole survey (see [Applying safely](#applying-safely)). An update that leaves the list as stored goes through and warns of each such code, since the server keeps the stored list. The webclient's Admin > Surveys saves a survey by writing it whole, so it cannot save that survey either until the code leaves the list or an active AccessRole grants it. `--skip-remote-validation` skips this check. When the permission catalog cannot be read, an update that writes the list fails with exit `1`, and one that keeps it only warns.
- **`cotctl validate --remote` checks both lists the same way** (0.19.0+), with `-f` and with `--dir`, and exits `1` where the apply would refuse them; a code kept as stored is a warning. With `--json` each result is a `remoteResults` entry with `"id": "R10"`. Under `--dir`, the directory's AccessRoles count as `apply --dir` leaves them: one it creates passes, one it leaves inactive fails, and a renamed one is found under its new name only. A `partial: true` survey is checked on the lists it writes. Without `--remote`, `validate` reads no AccessRole.

### Tags

**New in 0.18.0, on a backend that stores survey tags.** A survey YAML takes `tags`, the free labels the server stores on a survey — up to 20 distinct tags of 2 to 50 characters each:

```yaml
kind: Survey
code: inspection_form
name: Inspection
tags: [ventas_2024, control_de_calidad]
```

- **The server stores every tag in snake_case ASCII** — lowercase, without accents, words joined by `_` — and `cotctl` applies the same rule: `Ventas 2024` is stored as `ventas_2024`, `Colección` as `coleccion`. `validate`, the dry run and the apply accept a tag in another form and warn, naming the form that will be stored. A list the server would refuse fails before anything is sent — a tag with fewer than 2 letters or digits once normalized, too long, more than 20 distinct tags, or a tag the server computes — `trigger` and `start_form`, from the workflows that use the survey, and, since 0.19.0, `bot_command`, from the Bots that use it — in any spelling that stores as one of them, such as `StartForm` or `Bot Command`.
- **`bot_command` is refused whatever the backend** (0.19.0+): `validate -f` and `validate --dir` fail with exit `1`, and `surveys apply`, `apply -f` and `apply --dir` exit `2`, in the dry run and in the apply, before the Survey is sent — under `apply --dir -y`, after the directory's AccessRoles, PropertyTypes, Properties and JobTitles are already written. A backend that computes the tag — `release-5.13.8` or later — gives it to each survey that an active command with `isSurvey` of an active version-3 Bot names in `surveyIds`, and refuses to store it. `cotctl` checks only the tags a YAML writes: a survey that stores `bot_command` from before passes `validate` and the dry run while its YAML leaves `tags` out, and on such a backend the apply of any other change depends on the route: where the server merges the update, the change applies and the stored tag stays, with a warning from the server; an update that writes the whole survey — `--legacy-replace`, a change only the whole-survey write carries, or a server without the keyed route — is refused with a `400` (`surveyTag.reserved`). Write the survey's `tags` without it, or `tags: []` if it was the only one. `surveys export` writes the stored tags, so the export of such a survey needs the same edit before it is applied again.
- **An update that omits `tags` keeps the stored ones, and `tags: []` clears them.** `surveys export` writes `tags` when the survey stores some.
- **`cotctl surveys list --tags <tag>`** lists the surveys that carry a tag, sent in its stored form, so `--tags "Ventas 2024"` finds `ventas_2024`. Repeat the flag for several tags: a survey with any of them is listed. `--tags` beside `--code` is refused. A filter that names a computed tag — `trigger`, `start_form` or `bot_command` — lists the surveys the server answers even when they store no `tags`, since the server matches the tag it computes; up to 0.18.0, `--tags bot_command` printed nothing and exited `1`. Against a backend that predates tags, `--tags` lists nothing and exits `1`, except a filter that names a computed tag, which is not checked: it lists the server's answer, unfiltered.
- **An older backend drops the field without an error**: the apply reports the update and stores no tags, and its dry run keeps showing `+ tags`.

`surveys list -s` sends its text as written since 0.18.0 — it used to drop accents and most punctuation, so `-s "Revisión"` found nothing — and a text longer than 100 characters exits `1` before any request. It needs a backend whose search takes any character: an older one answers a text with a character such as `(` or `/` with an error.

### A practical tip

The fastest way to learn the full structure is to export a real survey and read it:

```bash
cotctl surveys export <some_survey> -c acme -o example.yaml
```

Add `--extract-scripts <dir>` to pull inline exec scripts out into separate `.js` files referenced with `file://` — much nicer to edit and diff.

## See also

- [apply](../commands/apply.md) — the shared apply pipeline and its ordering rules
- [Export & import](../commands/export-import.md) — export formats and `--extract-scripts`
- [Workflows](./workflows.md) — surveys are referenced by workflow transitions and StartForms
- [Data models](../data-models.md) — the entities a survey reads and writes
