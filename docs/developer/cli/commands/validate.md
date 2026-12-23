---
title: validate
sidebar_label: validate
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/validate.ts, src/lib/kinds.ts, src/lib/offline-checks.ts, src/lib/directory-validator.ts, src/lib/cross-reference-checker.ts, src/lib/validate-remote.ts, src/lib/write-access.ts, src/lib/token-access.ts, src/lib/write-check-notice.ts, src/lib/migration-diagnostics.ts, src/lib/survey-only-flags.ts, src/lib/survey-validator.ts, src/lib/yaml-discovery.ts, src/schemas/workflow.schema.ts, src/lib/script-src-pipe.ts, docs/commands/validate.md @ baf1d96d (2026-12-18) -->

`cotctl validate` checks your YAML *before* you deploy it. Getting into the habit of validating first is one of the highest-value things you can do as a partner: it catches mistakes on your machine, in seconds, instead of as a half-applied change in a customer's environment.

There are three things you might want to validate, and `validate` has a mode for each:

| Mode | Flag | Network | What it's for |
|---|---|---|---|
| File | `-f <file>` | Offline | Check a single YAML file of any supported kind |
| Directory | `--dir <path>` | Offline (online with `--remote`) | Cross-check a whole folder of resources before `apply --dir` |
| Workflow | `--workflow <nameCode>` | Online | Run the production-readiness checklist against a live workflow |

## File mode — one file, offline

The quickest check. It validates a single YAML file against the schema for its `kind`, with no API call:

```bash
cotctl validate -f my-survey.yaml
```

```
✓ my-survey.yaml is valid
```

If something's wrong, it tells you what and where:

```
✗ my-survey.yaml has validation errors:

  - code: code must start with a lowercase letter and contain only lowercase letters, numbers, and underscores
```

<a id="kinds"></a>

File mode isn't survey-only. It reads the `kind` field and runs the matching schema for the **twelve** kinds `apply` writes — `AccessRole`, `PropertyType`, `Property`, `JobTitle`, `Survey`, `Workflow`, `Routine`, `Sla`, `Schedule`, `User`, `Bot` and `Webhook`. (A document with no `kind`, or an empty one, is treated as a Survey, for backward compatibility; [directory mode](#directory-mode--a-whole-folder-offline) skips one with no `kind` and fails an empty one instead.) A `kind` `cotctl` does not know fails its document with exit `1`, naming the kind it most likely meant — or, when none is close, listing the twelve:

```
✗ my-survey.yaml: unrecognized kind "Surveys" — did you mean "Survey"?
```

<div className="alert alert--warning">

**Changed in 0.19.0 — `validate` takes the twelve kinds `apply` writes.** It used to recognise seven, and failed a `Routine`, `Sla`, `Schedule`, `Bot` or `Webhook` file as an **unrecognized kind**, exit `1` — so `validate --dir` followed by `apply --dir` stopped at the validation step on a directory `apply` deployed without complaint. Those five now get their schema (`S3`), the warnings on their bots (`S10`, `S11`, `S14`), a Schedule's `cron` (`S12`) and a Routine's `body.version` (`S15`), and pass when they are valid. No cross-reference check reads them, and of the remote checks only the write permission (`R9`). With `--json`, such a file's `kind` is its own (`"kind": "Sla"`), where it was `"Unknown"`. A pipeline that kept those kinds in a directory of their own, or checked them with each kind's `--dry-run` instead, can drop the workaround.

</div>

A single file can hold **several documents** separated by `---`. `validate` checks each one and **accumulates** the errors — it doesn't stop at the first bad document — then reports a per-kind tally like `2 Survey documents, 1 User document validated successfully`, so you can fix everything in one pass.

Under the hood, up to three layers of checking run — but only the first applies to every kind:

| Layer | What it checks | Applies to | How to skip |
|---|---|---|---|
| Structure (Zod) | Types, required fields, enums | **All kinds** | Always on |
| Migration | **New in 0.17.0.** A form written under a name `cotctl` has replaced — `hint`, `api`, `translations.hint`, `personFilter.allow: no_filter`, `subtype: long_text` — warns (`M1`); a form a later version no longer accepts fails the document (`M2`). See [Migration diagnostics](#migration-diagnostics) | **Survey only** | Always on |
| Semantic | Per-type rules (a `property` question's `filters`, each filter's `tree.filter` and `creation.permissions` must be lists, a jobTitle `jobs` must be a list or `"*"`, a `survey` question needs a non-empty `surveyCode`, a table text column's `min` not above its `max`), `function run()` in exec hooks, the JavaScript of a simplified `exec.onChange`, `exec.presave` and `exec.filter`, buttons in the wrong stage | **Survey only** | `--skip-semantic-validation` |
| Per kind | The [schema checks](#schema-checks) `S6` to `S16`, read from the document alone: warnings about a Property `code`, a schema node `key` or bound, a missing `display`, a bot's script `src` or `maxIterations`, a container that leads back to itself, a PropertyType tag, a Routine's `body.version` and a transition that clears its Survey, and a Schedule's `cron` (`S12`), which fails | PropertyType, Property, JobTitle, Workflow, Routine, Sla, Schedule, Bot | Always on |
| Remote | Identifier uniqueness across the company, and that the referenced PropertyTypes, JobTitles, Properties and `survey`-question surveys exist (with a warning for an inactive embedded survey); since 0.19.0, that a Survey's `permissions` and `permissionsV2` hold what the apply accepts (`R10`); on a **Workflow**, the `data` entries each bot stage's type requires — warnings only — and, since 0.16.0, that the Surveys it names exist; since 0.18.0, that each of its permission codes is granted by an AccessRole (`R8`), and for a `partial: true` Workflow, that the Workflow it edits is stored (`R6`); since 0.19.0, that the Properties its States name exist and can hold a new State, or a stored one the YAML reactivates (`R5`); on a Property, a `COTProperty` naming a Property an earlier document of the file deactivates (`R7`), and since 0.19.0 a `COTProperty` code that names no active Property (`R11`) and a list outside its node's bounds (`R12`); and, since 0.19.0, on **every** document, that the token can write it (`R9`) | **Survey**, Workflow and Property; the write permission on **every kind** | Needs `--remote` and a [credential that works](#remote-credential) |

<a id="survey-only-flag"></a>

**`--skip-semantic-validation` is Survey-only**, as in `apply` (0.17.0+). A file holding a document of another kind `apply` knows is refused once the file loads, before any document is checked, with exit `1` and nothing on stdout, `--json` included:

```
Error: --skip-semantic-validation / --skip-remote-validation are Survey-only.
The file <path> has kind: <kind>. Remove the flag or use a Survey YAML.
```

Before 0.17.0, `validate -f` accepted the flag on any kind and ignored it. Remove the flag, or validate the Surveys on their own. Directory mode refuses a directory the same way, with `Directory <path> contains <kind> documents. Remove the flag or use Survey files only.` The flag skips only the semantic checks: the schema and the [migration diagnostics](#migration-diagnostics) still run.

Non-Survey kinds get the structural (Zod) layer and their [per-kind checks](#schema-checks) — which file mode prints as warnings, and as an error for a Schedule's `cron` — plus, under `--remote`, the remote checks below. Remote checks reach the API, so they require a profile:

```bash
cotctl validate -f my-survey.yaml --remote -c acme
```

<a id="remote-credential"></a>

**`--remote` needs a credential that works** (0.19.0+). A rejected or expired token, a `-c` profile that does not exist, an invalid `COTCTL_TOKEN`, or one of `COTCTL_TOKEN` and `COTCTL_API_URL` without the other stops the run with its error and exit `1`, `--json` included. The exception is a file holding only Webhooks and Schedules: they need no write permission, so nothing is sent, and a rejected or expired token or a `-c` profile that does not exist goes unnoticed — an invalid `COTCTL_TOKEN`, or one of `COTCTL_TOKEN` and `COTCTL_API_URL` without the other, still stops it with exit `1`. Before, a file with nothing to look up — an AccessRole, a JobTitle, a User — sent no request, read `is valid` and exited `0`. With none of `-c`, `COTCTL_TOKEN` and `COTCTL_API_URL`, such a file still passes without a request, while a document that has something to look up on the server stops the run with the error that asks for a profile, as before.

<a id="write-permission-check"></a>

**`--remote` checks the write permission too (`R9`, new in 0.19.0).** Each document that passed its schema (in directory mode, every offline check), of every kind and `partial: true` fragments included, must be one the token can write: one it cannot fails with exit `1`, in the words the dry run and the apply refuse it with before anything is written (`the token lacks admin-surveys-write, which this write needs. …`). When `cotctl` cannot read what the token may write, the run goes on with one warning tagged `[write-check: …]`. With no credential at all, `R9` checks nothing. A Webhook needs no write permission, and a Schedule needs one only to be updated, which `validate` cannot tell from a create, so neither is refused here. The permission each kind needs is in [apply → Write permission](./apply.md#write-permission).

**Some checks run whatever the flags say.** Since 0.15.0, `validate` refuses — in both survey formats, and with `--skip-semantic-validation` too — a `subtype` the server does not accept on a `textinput`, `textnumber`, `listquestion` or `datetime` question or table column, and `dependsOn`, `showWhen` or `resetIdentifiers` at the root of a table column. It also refuses an `id` that is not a 24-character hex ObjectId — `id: ""` included — on an AccessRole, Property, PropertyType, Survey, User or Workflow, `partial: true` fragments too. See [Question types](../resources/surveys/question-types.md) and [Logic & validation](../resources/surveys/logic-and-validation.md) for the survey rules.

**Warnings never change the exit code.** A survey also gets warnings that do not refuse the file: a `showWhen` the webclient cannot honour (empty, or with more than one entry), an `exec.onChange`, `exec.presave` or `exec.filter` stage, which the webclient never runs, `subtype: long_text` on a `textinput`, and a table column's `context` or hooks that a cell cannot use. Since 0.16.0 it also warns about:

- **A `gte` or `lte` condition on a question that is neither a `textnumber` nor a `datetime`**, in both formats. The webclient compares those operators only on a number or a date, so the condition never matches and the question is never shown. Before 0.16.0 the raw format refused it and the simplified format accepted it silently.
- **`jobs: []` under `allow: jobTitle`**, which leaves the person picker with no users, and a list holding `"*"` (`jobs: ["*"]`, or `"*"` among codes), which the apply sends as the string `"*"`. `jobs: "*"` — what the webclient saves for every job title — passes with no message. A single code (`jobs: mgr`) still fails, now with `jobs must be a list, or "*" for every job title`; a missing `jobs` fails with `jobs is required when allow is "jobTitle": …`.
- **Every key a Question does not take.** Each question type sends only the keys it reads, so a `tree` or `creation` written next to a `property` question's `filters` instead of inside one of them, a `jobs` outside `personFilter`, a `min` on a `gps` question, a raw-format key such as `isActive`, or a typo used to vanish from the write without a word. One warning per key says where it belongs or which types take it; a table column gets the same.
- **A `responses#<column>` context on a question outside the table** that holds the column: the context does not see the table's rows, so it resolves empty. (It used to warn that the identifier did not exist.)

A raw `exec.onPlay.button` may leave out any of `label`, `type`, `theme` and `debounceTime`, or be `null`, as the server allows; before 0.16.0 the raw format required all four.

**Simplified exec stages are checked since 0.16.0.** The simplified format now sends a question's `exec.onChange`, `exec.presave` and `exec.filter` (see [Logic & validation](../resources/surveys/logic-and-validation.md)), so `validate` refuses one that is not an object — write `src` and `context`, plus `filter` on the `filter` stage — and, on a question, one whose JavaScript does not parse (each stage's `src` and the `filter` stage's `filter`): the server parses it when it saves the question. On a table column it only warns, since the server never parses a column's exec, and the same holds for a column's `exec.onDisplay`, `exec.onPlay`, `exec.postsave` and `exec.onSubmitSuccess`; a column's `preload` and `validate` still fail. The syntax check is semantic, so `--skip-semantic-validation` turns it off.

**A table's text column whose `min` is above its `max` fails** (new in 0.17.0), with exit `1`, naming the column. In the simplified format a column that leaves out `max` is compared with the 1000 it is sent with, and a quoted `min` or `max` counts as the number it spells; a raw-format column without `max` is not compared. Every apply refuses the same column, `--dry-run` included. It is a semantic check, so `--skip-semantic-validation` turns it off. See [Question types → `table`](../resources/surveys/question-types.md#table--a-grid-of-repeating-rows).

**Property codes and schema-node keys warn, they do not fail.** The API refuses a Property `code` shorter than 3 or longer than 50 characters, or outside `^[a-z][_a-z0-9]*$`, when it **creates** a Property, but many stored codes do not match it, a PATCH cannot change a stored code, and `validate` cannot tell a create from an update. Since 0.16.0 `validate -f` and `validate --dir` warn and exit `0` on such a code, where they used to exit `1`; an empty `code` still fails. The same goes for a PropertyType schema node `key` shorter than 3 or longer than 50 characters or outside `^[a-z][a-z0-9_]*$`, and for a `key` longer than 62 minus the length of the type's `code`. The stop has moved to the apply: its `--dry-run` refuses such a code or key whenever the apply would create it (see [apply](./apply.md#properties-and-propertytypes)). Depending on the server's configuration, an update that sends a change to a Property stored with such a code can also fail.

**Since 0.12.0 the semantic layer also runs in directory mode**, which it did not before. See the warning under *Directory mode* below: a folder that passed clean can start failing, and the failure was always there.

**The Workflow bot-stage check only warns** (new in 0.14.0). The live bot catalog marks some `data` entries as required for each bot type and version, and every apply refuses a stage that would be written without one (see [Required `data` entries](../workflow-bots/index.md#required-data-entries)). `validate -f --remote` has no stored stage to compare with, so it warns and exits `0`; the apply's `--dry-run` is where the refusal shows. It reads a stage that omits `version` on the default version and skips a `partial: true` document. Without `--remote`, and with `--dir`, it reads no catalog.

**The Surveys a Workflow names are looked up with `--remote`** (new in 0.16.0), except in a `partial: true` document. Each one — a StartForm's `requiredSurvey.surveyCode`, a transition's `requiredSurvey`, a state's `surveyTriggers[].survey` — is matched on the server whatever its case, as the apply's dry run does before its first write. One the server does not have fails the document with exit `1`, naming where the Workflow names it:

```
✗ workflow.yaml has remote validation errors:

  - Workflow "<nameCode>" SM "<sm>" state "<state>" next[target="<target>"] requiredSurvey → Survey "<code>" not found on the server
```

File mode counts only the server: a Survey declared by another document of the same file, or in a sibling file, does not count, so validate such a Workflow with `--dir`, next to its Surveys, or apply them first. A missing profile now stops such a run with its error and exit `1`, as it already stopped a Survey's check; pass `-c <profile>`, or set `COTCTL_TOKEN` and `COTCTL_API_URL`.

**The Properties a Workflow's States name are looked up with `--remote` too** (new in 0.19.0), except in a `partial: true` document. Each Property a State or an `initialState` names must be on the server, and a State the apply would create must sit on an active Property of its state machine's `propertyType`, the only one the server creates a State on: one the server lacks, one of another PropertyType and a deactivated one fail the document with exit `1` (`R5`), as the dry run refuses them. Before, file mode looked none of them up. A State the server already holds on such a Property passes, as the dry run keeps it, unless it is a deactivated State the YAML reactivates with `isActive: true` on a deactivated Property: that one fails (`R5`), as the dry run and the apply refuse it with exit `1`, before the prompt and before the Workflow's first write. One left active on a deactivated Property gets a warning from the dry run and the apply, and none from `validate`. An apply that changes such a State through the older update route, which it takes on a backend before `release-5.13.6`, under `COTCTL_LEGACY_PATCH`, or for an update it announces the newer route cannot carry, still fails on the server. File mode counts only the server here too, so a Property another document of the file declares does not count: validate such a Workflow with `--dir`, or apply the Property first.

**A Property list outside its node's `arrayMin` or `arrayMax` fails** (new in 0.19.0), on a node of any `basicType`, as the dry run refuses it. Offline it is measured against a PropertyType the file declares — so only in a file that mixes kinds (`X9`); with `--remote`, against what the server stores (`R12`), which also tells a stored list the apply leaves unchanged, a warning, from one it writes. With `--remote` a `COTProperty` code that names no active Property fails too (`R11`). Both are described under [directory mode](#directory-mode--a-whole-folder-offline).

**Question identifiers are looked up as written** (fixed in 0.16.0). Under `--skip-semantic-validation` an identifier can reach the remote uniqueness check with a `/`, `?`, `#` or `%` in it, and the lookup used to send it unescaped, judging another identifier. The verdict now follows the whole identifier, and can turn either way: rename one that another Survey of the company already uses. Without the flag, the semantic check refuses such an identifier first.

A `partial: true` document — a PropertyType, a Workflow, since 0.18.0 a Survey, and since 0.19.0 a Bot, a Routine, an SLA or a Schedule — is checked on its own fields only, with what the schema otherwise requires left optional: `validate` reads nothing stored, so the merged document is validated by `apply`; a Survey fragment skips the semantic checks and the remote checks of its questions too. With `--remote`, a Workflow fragment is looked up since 0.18.0 (`R6`, `R3`), and fails where the dry run would; since 0.19.0 every fragment gets the write-permission check (`R9`), and a Survey fragment the check of the permission lists it writes (`R10`). Any other `partial` value, or the key on another kind, fails. See [Partial documents](./apply.md#partial-documents-partial-true).

### Migration diagnostics

**New in 0.17.0.** A Survey form `cotctl` still accepts under an older name gets a warning, read from the YAML as written — before its `file://` references and its schema, so a document either of them refuses still gets it — and no flag skips it. Each warning names the Question or the `+table` column and ends with the [release-notes](./release-notes.md) entry that explains the form and what to write instead:

```
  ⚠ questions[identifier=plate].hint: "hint" is deprecated: write "help" (cotctl release-notes 0.10.0-C19)
```

| Legacy form | Write instead | Entry |
|---|---|---|
| `hint` | `help` | `0.10.0-C19` |
| `api` (question field) | `source` | `0.10.0-C20` |
| `translations.hint` | `translations.help` | `0.10.0-C21` |
| `personFilter.allow: no_filter` | `personFilter.allow: job` | `0.10.0-C22` |
| `subtype: long_text` on a `textinput` | `subtype: short_text` | `0.15.0-C6` |

The first four are checked in the simplified format; `subtype: long_text` in both.

`cotctl release-notes 0.10.0-C19` prints that entry, with the YAML before and after. When a Question also sets the current key, the warning says the old one is ignored: `"hint" is deprecated and ignored, since "help" is also set: remove "hint"`.

- **A warning (`M1`) leaves the document valid** and never changes the exit code. `validate -f` prints it on stderr — after the document's header, such as `document 2 (kind: Survey): `, in a file of several documents; with `--json` it is an issue of the report instead.
- **A form a later version no longer accepts (`M2`)** fails the document as a schema error does, with the same pointer. No form is removed yet.
- **Every apply runs the same diagnostics**, its dry run included, and prints them as `⚠ Survey "<code>": <line>`. An apply's `-q` silences them; `--skip-semantic-validation` does not.

<div className="alert alert--warning">

**Changed in 0.17.0 — a script that searches stderr for `[cotctl deprecation]` stops matching.** These warnings used to start with that prefix; every one now contains `(cotctl release-notes ` instead. `--skip-semantic-validation` no longer silences any of them — it used to silence the `subtype: long_text` warning and the advice to drop `hint` or `api` when `help` or `source` is also set — and in an apply, `-q` now does.

</div>

### JSON output

**New in 0.17.0**, `validate -f <file> --json` prints its result as one JSON document on stdout, in the shape [directory mode](#directory-mode--a-whole-folder-offline) gives each file. Before, the flag was accepted and ignored:

```json
{
  "file": "my-survey.yaml",
  "fileResults": [
    {
      "file": "my-survey.yaml",
      "kind": "Survey",
      "docCount": 1,
      "kindCounts": [{ "kind": "Survey", "count": 1 }],
      "severity": "warn",
      "issues": [
        {
          "id": "M1",
          "severity": "warn",
          "message": "my-survey.yaml: questions[identifier=plate].hint: \"hint\" is deprecated: write \"help\" (cotctl release-notes 0.10.0-C19)",
          "note": "0.10.0-C19"
        }
      ]
    }
  ],
  "summary": { "pass": 0, "warn": 1, "fail": 0 }
}
```

- **`fileResults` holds the file's one entry**, with the issue ids of directory mode: `S1` for a file that cannot be read or parsed or holds no document (a FAIL here, exit `1`), `S2` for an unrecognized `kind`, `S3` for a schema error, `S4` for the Survey semantic checks, `S5` to `S16` for the per-kind checks — warnings, but for `S12` —, `X8` and, offline, `X9` for the file's Properties, and `M1` and `M2` with their `note`. A document without `kind` is checked as a Survey, as file mode does without `--json`.
- **With `--remote`, `remoteResults`** lists the remote checks as directory mode does: `R1` to `R3` and `R5` to `R12`, while `R4` looks across the files of a directory. An `R9` FAIL also carries the missing `permission` and `limitedBy`. There is no `crossRefResults`: the cross-reference checks look across the files of a directory.
- **Only the report goes to stdout**, and `M1` and `M2` appear in it, not on stderr. An error that stops the run — a missing profile or a [credential that does not work](#remote-credential) with `--remote`, or the [Survey-only](#survey-only-flag) refusal — prints nothing on stdout and exits `1`.

### `file://` references

A script can live in its own file, referenced as `file://<path>`. Since **0.14.0**, `validate` and every apply read those references in the **script fields of every kind** — not only a survey's — and nowhere else:

- **Which fields:** the `data.src` of a `CCJS` or `ESMCode` stage — in a Bot, a Routine, an SLA, a Schedule or a Workflow's bot slots — and a Survey's `src`, `editable.src`, `hidden.src` and the `src` of an `exec` hook on a question or a table column. A reference that can be read is sent as the file's content; before 0.14.0 a `CCJS` stage's `data.src: "file://script.js"` reached the server as that literal path.
- **Anywhere else**, a `file://` keeps its text and is sent as written. When the field is a `src` — a Property's `schemaInstance.src`, a `src` deeper in a survey — `validate` and the apply print a warning that `-q` does not silence. (0.13.0 read a survey's references in any `src` key, at any depth.)
- **It must stay inside the YAML file's directory.** `file://../…`, an absolute path elsewhere, or a symlink that leads outside the directory is refused even when the file exists; a symlink whose target stays inside is followed. The limit is the directory of **each file**, not the root of `--dir`, so a project with one folder per kind and a shared scripts folder beside them runs into it: move the scripts under each YAML file's directory.
- **A reference that cannot be read fails, exit `1`** — a missing file, one you can't read, or something that is not a regular file. `validate -f` reports each document that fails under its own header and still checks the rest. A file that is not `.js`, `.mjs` or `.cjs` is read with a warning.
- **In a `partial: true` document**, a `file://` in the `data.src` of a stage written without its `name` is refused: the stage keeps the bot type of the stored stage, which the document alone cannot tell. Write the stage's `name` (`CCJS` or `ESMCode`).

A pipeline whose `validate -f` passed a reference that `validate --dir` refused now fails at that first step — they read the same references the same way.

## Directory mode — a whole folder, offline

This is the one you'll use most when working with scaffolded workflows. It validates the YAML files below a folder **and** checks that they reference each other correctly — all offline. Run it right before `apply --dir`:

```bash
cotctl validate --dir ordenes-compra/
```

It reads the files `apply --dir` reads: every `.yaml` and `.yml` file below the directory, at any depth. **From 0.17.0, hidden files and folders and `node_modules` below it are skipped** without a message — a name that starts with `.`, such as `.git/`, `.claude/` or `.gitlab-ci.yml`. Before, a repository with the [Skills](../skills.md) installed locally had the example YAMLs under `.claude/skills/` validated too. The directory you pass is read even when its own name starts with `.`; to validate YAML kept in a hidden folder, pass that folder, or each file to `-f`. Symbolic links below the directory are not followed.

<a id="schema-checks"></a>

It runs two families of checks. **Schema checks**, per file — `validate -f` makes the same ones, and shows their ids only under `--json`:

| ID | Check |
|---|---|
| S1 | File parses as valid YAML |
| S2 | `kind` is one of the twelve `apply` writes, and a top-level `partial` key, if any, is `true` on a kind that reads it. A `kind` `cotctl` does not know fails, an empty one included (which `validate -f` reads as a Survey), naming the kind it most likely meant (`unrecognized kind "Surveys" — did you mean "Survey"?`). Since 0.19.0 a document with no `kind` is a WARN and is skipped (`no "kind" field: not a cotctl resource, skipped`), as `apply --dir` skips it; it used to fail the run with `missing "kind" field` |
| S3 | Document validates against the schema for its `kind`. Since 0.19.0 that includes a Workflow's transitions, as the webclient's state editor saves them: each `next[].target` must be a State its state machine declares and does not deactivate, and a `canChange: survey` transition must name its `requiredSurvey` — every dry run and the apply refuse both with exit `1`. A `partial: true` fragment is checked alone, so only a `survey` gate cleared with `requiredSurvey: null` fails it; the dry run and the apply check it merged with the stored Workflow, and refuse a transition the merge still breaks with exit `2`. See [Transitions](../resources/workflows.md#transitions) |
| S4 | **New in 0.12.0.** A survey's semantic rules — repeated identifiers, reserved identifiers, a `dependsOn` pointing at an identifier that does not exist. FAIL for errors, WARN for warnings. Since 0.17.0 `--skip-semantic-validation` skips it, as `apply --dir` does; before, it accepted the flag and ran the checks anyway |
| S5 | **New in 0.14.0.** A `partial: true` document passed against its own fields only (WARN) — a PropertyType or a Workflow, since 0.18.0 a Survey, and since 0.19.0 a Bot, Routine, SLA or Schedule. It is left out of the cross-reference checks: the merged document is validated by `apply` |
| S6 | **New in 0.16.0.** A Property `code` the API refuses when it creates a Property — shorter than 3 or longer than 50 characters, or outside `^[a-z][_a-z0-9]*$` (WARN). The apply refuses it only on a create, in a dry run too |
| M1 | **New in 0.17.0.** A Survey form written under a name `cotctl` still accepts but has replaced, on a Question or a `+table` column, as in [file mode](#migration-diagnostics) (WARN). It runs ahead of S3 and S4, on the file as written |
| M2 | **New in 0.17.0.** A Survey form a later version no longer accepts, with the same pointer (FAIL). No form is removed yet |
| S7 | **New in 0.16.0.** A PropertyType schema node `key` the backend refuses when it creates the node — shorter than 3 or longer than 50 characters, or outside `^[a-z][a-z0-9_]*$` — and a `key` longer than 62 minus the length of the type's `code`, which the backend refuses on every write of the type (WARN). The apply refuses them before sending anything; see [apply](./apply.md#properties-and-propertytypes) |
| S8 | **New in 0.18.0.** A PropertyType `arrayMin` or `arrayMax` the backend refuses when it creates the node — on a node without `isArray: true`, or an `arrayMax` of 1 or less — and an `arrayMin` above its `arrayMax` (WARN). `validate` cannot tell a new node from a stored one; the apply refuses such a bound on a node it creates and on a stored node whose bound the update changes. A bound that is not a whole number, or is negative, fails `S3` |
| S9 | **New in 0.18.0.** A PropertyType, Property or JobTitle without `display` (WARN). The backend requires it to create one, and an update that leaves it out keeps the stored one; `validate` cannot tell the two apart, and the apply refuses only a create without it. It used to fail `S3` |
| S10 | **New in 0.18.0.** A `CCJS` or `ESMCode` stage whose `data.src` contains a <code>&#124;</code> (WARN) — in a Workflow's bots, and since 0.19.0 in a Routine's, an SLA's, a Schedule's and a Bot's — unless the bot's `version` selects COTLang v3 (`"v3"`, `"3"` or `3`). A bot that leaves `version` out is warned of: `validate` does not read the stored one. COTLang v2 reads that `src` through COTLang, and a <code>&#124;</code> outside parentheses or brackets empties it; the check fires on any <code>&#124;</code>. Skipping v3 does not make a v3 bot safe: v3 leaves the `src` of a `CCJS` or `ESMCode` stage as written, and still parses the `src` of any other stage, which this check does not look at. See [Network & code](../workflow-bots/network-and-code.md#esmcode) |
| S11 | **New in 0.18.0.** A bot whose `maxIterations` is above 10000, the most the webclient's bot builder saves (WARN) — on a Workflow, and since 0.19.0 on a Routine, an SLA, a Schedule or a Bot too. The apply refuses it unless the bot already stores that value |
| S12 | **New in 0.19.0.** A Schedule whose `cron` is not a UNIX cron of 5 fields — a Quartz expression of 6 or 7 fields included — or does not parse in its `cronTimeZone` (FAIL). The dry run and the apply refuse it with the same check. See [Schedules](../resources/schedules.md#cron-and-timezone) |
| S13 | **New in 0.19.0.** A PropertyType tag the server stores in another form — lowercase snake_case without accents, so `Ventas 2024` is stored as `ventas_2024` — or keeps once because it repeats an earlier one (WARN). A tag list the server would refuse fails `S3`. Tags are stored on a backend `release-5.13.8` or later; see [PropertyTypes](../resources/property-types.md) |
| S14 | **New in 0.19.0.** A bot's `FCEach`, `FCEachBulk` or `FCSwitchAll` stage whose body leads back to it, so each return runs it again nested in its own body until a pass takes another outcome or `maxIterations` stops the run (WARN) — on a Workflow, a Routine, an SLA, a Schedule or a Bot. The dry run and the apply do not make this check |
| S15 | **New in 0.19.0.** A Routine whose `body.version` is not `"v1"`, `"v2"` or `"v3"` — `"3"`, `3` and `"2"` included (WARN). The Routine API refuses such a value on a create and on an update that introduces it, and the dry run and the apply refuse it then with exit `2`; a Routine that already stores it keeps it. `validate` reads nothing stored, so it only warns, with `--remote` too, naming the value to write instead. See [Routines](../resources/routines.md) |
| S16 | **New in 0.19.0.** A Workflow transition that writes `requiredSurvey: null` and leaves `canChange` out, in a `partial: true` fragment too (WARN). The update keeps the stored `canChange`, which `validate` does not read: over a stored `survey` gate that has a Survey, every dry run and the apply refuse it before anything is written. Write `canChange` beside it — `manual` or `none` |

And **cross-reference checks**, across files — this is what catches a property pointing at a property type that doesn't exist:

| ID | Severity | Check |
|---|---|---|
| X1 | warn | Each permission code with a `:` that an AccessRole grants has an AccessRole of its own in the directory, one that grants it alone, as `workflows scaffold` writes them. Since 0.18.0 it finds that AccessRole by what it grants, not by its name |
| X2 | warn | `Property.propertyType` references a PropertyType the directory declares (FAIL before 0.18.0) |
| X3 | warn | Workflow state machine PropertyType references are declared in the directory — `propertyType`, `asset.propertyType`, and since 0.12.0 each `cardLabels` slot and every entry of `allowedExtensions` (FAIL before 0.18.0) |
| X4 | warn / fail | Workflow `states[].property` references a Property the directory declares (FAIL before 0.18.0). Since 0.19.0 a State on a Property the directory declares under another PropertyType than its state machine's `propertyType`, or with `isActive: false`, **fails**, as the dry run of `apply --dir` refuses it when it would create the State. This check reads nothing stored, so it also fails a State the server already holds on such a Property: validate that Workflow with `--remote`, where `R5` takes both checks over and `X4` stays a warn or a pass |
| X5 | warn | The state machine `initialState` references a Property the directory declares (FAIL before 0.18.0) |
| X6 | warn | Each Workflow permission code is granted by an AccessRole of the directory. Since 0.18.0 it compares the codes the AccessRoles grant, not their names; an AccessRole on the server may still grant it, which `--remote` checks (`R8`) |
| X7 | warn | **New in 0.14.0.** Each Survey a Workflow names — a StartForm's `requiredSurvey.surveyCode`, a transition's `requiredSurvey`, a state's `surveyTriggers[].survey` — is among the directory's Surveys. A WARN, not a FAIL, because it may already exist on the server; the apply's `--dry-run` looks it up there and refuses the workflow before its first write when it's missing, and so does `--remote` (R3) |
| X8 | fail | **New in 0.18.0.** A reference to a Property that an earlier file or document of the directory sets `isActive: false` — a `COTProperty` in a later Property, or a JobTitle's `elements` — which `apply --dir` and its dry run refuse. It matches by `code`, under a node a PropertyType of the directory declares; `--remote` reads the rest (`R7`) |
| X9 | fail | **New in 0.19.0.** Each list a Property writes under an active node of a PropertyType the directory declares, of any `basicType`, holds at least the node's `arrayMin` items and at most its `arrayMax`, as the server and the dry run of `apply --dir` require. Offline, `validate` cannot tell a create from an update, so it reads every Property as a write that sends its `schemaInstance`: an exported `[]` under `arrayMin` fails too, which the dry run of its re-apply only warns about. With `--remote`, `R12` replaces it |

<div className="alert alert--warning">

**Changed in 0.12.0 — a directory that exits `0` today can start exiting `1`.** Two classes of problem now surface here that used to wait until `apply`:

- **A survey's semantic errors** (check `S4` above). Those rules used to live inside the apply, so `validate --dir` passed a survey that the deploy would then refuse.
- **A `file://` reference that does not resolve** in a script field, in any kind — not just surveys. (Since 0.14.0 `validate -f` and every apply read the same fields; see [`file://` references](#file-references).)

**Nothing new is wrong with your files.** Run it once before you upgrade a CI gate and fix what it reports; the same failure was already waiting on the next `apply`.

Related, in the same release: `validate --dir` now resolves `file://` references **before** validating a survey's JavaScript, so an external `exec` hook is no longer reported as a syntax error in the literal string `file://...`.

</div>

<div className="alert alert--warning">

**Changed in 0.18.0 — a reference the server holds is a WARN, and a reference to a deactivated Property fails.** A PropertyType or a Property the directory names and no file of it declares (X2 to X5) is a WARN where it was a FAIL: `apply --dir` looks each one up on the server, and applied the document while `validate --dir` exited `1`. Add `--remote -c <profile>` to still fail one the company lacks (R4, R5). In the other direction, a new **X8** fails a reference to a Property that an earlier file or document of the directory sets `isActive: false` — a `COTProperty` in a later Property, or a JobTitle's `elements` — as `apply --dir` and its dry run refuse it. A script that read X2 to X5 under `summary.fail` finds them under `summary.warn`.

Under `--json`, a few files that passed can now be a WARN: a Survey that writes a key `filters[]`, a `personFilter` or `options[]` does not take, a simplified `button` on a stage other than `onPlay`, or a raw `button` on `exec.filter`; an `exec` stage `cotctl` does not know, such as `onplay`; a Survey whose `exec` draws one of the 0.18.0 warnings (`S4`); and a Workflow whose bots draw **S10** — a `|` in a `CCJS` or `ESMCode` stage's `src`, see [Network & code](../workflow-bots/network-and-code.md#esmcode) — or **S11**, a `maxIterations` above `10000`. No exit code changes for them.

**Changed in 0.17.0 — a file that passed can now be a WARN.** A Survey that writes a legacy form gets an `M1` issue per form, so `summary` counts the file under `warn` where it counted a `pass`. The exit code does not change. Under `--json`, the `subtype: long_text` warning and the advice to drop `hint` or `api` when `help` or `source` is also set come as `M1` issues with a `note`, where they were `S4` issues.

</div>

<div className="alert alert--warning">

<a id="changed-in-0190"></a>

**Changed in 0.19.0 — what fails and what only warns in a directory.**

- **A `Routine`, `Sla`, `Schedule`, `Bot` or `Webhook` file passes when it is valid**, where it failed as an unrecognized kind with exit `1`. A Schedule whose `cron` is not a 5-field UNIX cron fails `S12`, as the dry run refuses it.
- **A document with no `kind` is a WARN, skipped**, as `apply --dir` skips it, where it failed the run. A `kind` `cotctl` does not know still fails, now naming the kind it most likely meant.
- **A Workflow transition the webclient's state editor does not save fails `S3`** — in a complete Workflow, a `target` that is not an active State of its state machine, or a `canChange: survey` with no `requiredSurvey`; in a `partial: true` fragment, only `canChange: survey` beside `requiredSurvey: null` — where `validate` passed it with exit `0`. See [Transitions](../resources/workflows.md#transitions).
- **`X4` can fail, and `X9` fails a list outside its node's bounds** — a State on a Property the directory declares under another PropertyType or with `isActive: false`, and a Property list longer than `arrayMax` or shorter than `arrayMin`. Both exited `0` before, and the apply refused them.
- **Under `--json`, a file that passed can be a WARN** for `S13`, `S14`, `S15` or `S16`, which changes `summary`, never the exit code. A script that matched `"kind": "Unknown"` for one of the five kinds, or `missing "kind" field`, reads the kind's own name and `no "kind" field`.

</div>

A clean run ends with a clear verdict:

```
Results: 11 PASS, 0 WARN, 0 FAIL — ready to apply
```

Add `--json` if you want to consume the result in a script. Each issue of `fileResults[].issues` carries its `id`, `severity` and `message`, and an `M1` or `M2` issue also carries `note`, the id of its release-notes entry (`"note": "0.10.0-C19"`).

### Adding the remote checks: `--dir --remote`

Since **0.15.0**, `--dir` takes `--remote` (with `-c <profile>`), which used to exit `1`. After the offline checks, it runs the same remote checks `validate -f --remote` runs on every Survey and Workflow that passed them. Since 0.18.0 a `partial: true` Workflow fragment is checked too — its stored Workflow (`R6`) and the Surveys it names (`R3`). Since 0.19.0 every document that passed is checked for the write permission (`R9`), a Survey — a `partial: true` one included, on the lists it writes — for its permission lists (`R10`), and a Property for its `COTProperty` codes (`R11`) and list lengths (`R12`); a `partial: true` Survey's questions are still not looked up.

```bash
cotctl validate --dir ordenes-compra/ --remote -c acme
```

| ID | Severity | Check |
|---|---|---|
| R1 | fail / warn / pass | A Survey's remote checks, as in file mode |
| R2 | warn / pass | A Workflow's bot stages against the `data` the live bot catalog requires |
| R3 | fail / pass | **New in 0.16.0.** Each Survey a Workflow names (the ones X7 lists) is on the server or declared by a Survey of the directory, matched whatever its case. A Survey the directory declares counts wherever its file sorts, since `apply --dir` creates every Survey before any Workflow |
| R4 | fail / pass | **New in 0.18.0.** Each PropertyType a Property or a Workflow names that the directory does not declare is on the server, active or not |
| R5 | fail / pass | **New in 0.18.0.** Each Property a Workflow's States or `initialState` name that the directory does not declare is on the server. Since 0.19.0 a State the apply would create must also sit on an active Property of its state machine's `propertyType`, whether the server holds the Property or the directory declares it: one of another PropertyType, or deactivated — on the server, or `isActive: false` in the directory — fails, as the dry run refuses it. Only for such a State, the stored state machine is read, so a State the server already holds passes, as the dry run keeps it — without the warning the dry run and the apply give one left active on a deactivated Property — unless it is a deactivated State the YAML reactivates with `isActive: true` on a deactivated Property, which fails, as the dry run and the apply refuse it. A Property the directory declares without `isActive` is not looked up, so such a State on it passes here, while the apply refuses it when the server stores that Property deactivated. `validate -f --remote` runs it too since 0.19.0, against the server alone |
| R6 | fail / pass | **New in 0.18.0.** The stored Workflow a `partial: true` Workflow edits exists, under its `nameCode` or the `id` it pins — one entry per fragment |
| R7 | fail / pass | **New in 0.18.0.** A `COTProperty` that names a Property an earlier file or document sets `isActive: false`, where X8 cannot read it offline — under a node of a PropertyType only the server holds, or written as an `_id` |
| R8 | fail / pass | **New in 0.18.0.** Each code of a Workflow's six permission lists is granted by an AccessRole of the company, inactive ones included, or of the directory. It fails in the dry run's words, which refuses the same code with exit `2`; the profile must be able to read the AccessRoles' permission catalog |
| R9 | fail / warn | **New in 0.19.0.** Each document, of every kind and `partial: true` ones included, is one the token can write — see [Write permission](./apply.md#write-permission). One it cannot fails in the words the dry run and the apply refuse it with; a document it can write gets no line. When what the token may write cannot be read, one WARN for the run, tagged `[write-check: …]`. With none of `-c`, `COTCTL_TOKEN` and `COTCTL_API_URL` it checks nothing. A Webhook and a Schedule are never refused here |
| R10 | fail / warn / pass | **New in 0.19.0.** A Survey's `permissions` each name an active AccessRole, and each code of its `permissionsV2` is granted by an active AccessRole whenever the apply writes the list, as the server checks the whole list each time it writes it and the dry run and the apply refuse it before their first write. A code no active AccessRole grants, in a list equal to the stored Survey's, is a WARN that names the updates that still refuse it. The directory's AccessRoles count as `apply --dir` leaves them: one it creates passes, one it leaves inactive fails. AccessRoles, a catalog or a stored Survey that cannot be read fail the Survey |
| R11 | fail / pass | **New in 0.19.0.** Each `COTProperty` code a Property's `schemaInstance` writes that no earlier document declares names an active Property on the server, as the dry run and the apply refuse it with `Unknown COTProperty code(s) in schemaInstance`. One FAIL per such Property, or one PASS listing the codes looked up. An `_id`, and a value under an inactive node, are not looked up |
| R12 | fail / warn / pass | **New in 0.19.0.** `X9` with what the server knows, in its place: each list a Property writes or stores is measured on the stored Property patched with the YAML, against its PropertyType's stored nodes merged with the declared ones, as the dry run measures it. A stored list in a `schemaInstance` the apply leaves unchanged — as re-applying an export does — only warns; any other list outside its bounds fails, a stored list the YAML leaves out included. One PASS names the Properties measured when none fails or warns |

Its results are reported in a `Remote` section and count in the verdict: a remote FAIL exits `1`. An API error on one Survey is reported as that Survey's FAIL, and the documents after it are still checked; an API error while looking up a Workflow's Surveys is that Workflow's R3 FAIL. A missing profile stops the run once, before anything is looked up, whenever the directory has something to look up on the server — a Survey that is not a fragment, a Workflow fragment or a Workflow's permission codes, a Survey, PropertyType or Property the directory names without declaring, the PropertyType of a Property that writes a `schemaInstance` (`R11`, `R12`), or the stored States behind a State on a Property the directory declares under another PropertyType or with `isActive: false` (`R5`). A [credential that does not work](#remote-credential) stops it too, unless the directory holds only Webhooks and Schedules: they need no write permission, so nothing is sent, and a rejected or expired token or a `-c` profile that does not exist goes unnoticed — an invalid `COTCTL_TOKEN`, or one of `COTCTL_TOKEN` and `COTCTL_API_URL` without the other, still stops it with exit `1`. When no document was checked remotely, the `Remote` section says why. Under `--json` the results arrive in a `remoteResults` key, present only with `--remote`, and count in `summary`.

<div className="alert alert--warning">

**Changed in 0.16.0 — `validate --dir --remote` can now fail on a Workflow.** A directory whose Workflow names a Survey that exists nowhere used to end `ready to apply` with exit `0`, while `apply --dir --dry-run` refused it. It now fails R3 with exit `1`. Correct the code, add the Survey to the directory, or apply it first. The dry run still checks more — a bot stage that lacks required `data` is only a warning here, for one — so it stays the last check before an apply. (A Survey's `permissions` and `permissionsV2`, which the dry run alone checked, are checked here since 0.19.0, as `R10`.)

</div>

<div className="alert alert--warning">

<a id="remote-changed-in-0190"></a>

**Changed in 0.19.0 — `--remote` fails what only the dry run and the apply refused**, with exit `1`, in file mode and directory mode alike: a document the token cannot write (`R9`), a Survey whose permission lists the apply refuses (`R10`), a `COTProperty` code that names no active Property (`R11`), a Property list outside its node's bounds (`R12`), and a State the apply would create on a Property of another PropertyType or a deactivated one (`R5`). `R5` also fails a stored State the YAML reactivates on a deactivated Property, which the dry run and the apply refuse since 0.19.0 too, except under `--dir` on a Property the directory declares without `isActive`, which `R5` does not look up. A credential that does not work now stops the run with exit `1`, where a file with nothing to look up passed — unless the file or directory holds only Webhooks and Schedules, which need no write permission: nothing is sent, so a rejected or expired token or a `-c` profile that does not exist goes unnoticed, while an invalid `COTCTL_TOKEN`, or one of `COTCTL_TOKEN` and `COTCTL_API_URL` without the other, still stops it with exit `1`. A pipeline that runs `validate --remote` with a read-only token needs one that holds the write permission of each kind it validates — or can drop `--remote` to check the YAML alone, which needs no token. Under `--json`, `remoteResults` gains the new ids, and `summary` counts them.

</div>

## Workflow mode — production readiness, online

Once a workflow is live, this mode runs the **Marcha Blanca** (go-live) checklist against it. It's an online check, so it needs a profile:

```bash
cotctl validate --workflow ordenes_compra -c prod
```

The checklist is organized in three sections, and you can run just one with `--section`:

- **Nomenclature** (`nomenclature`) — naming conventions for codes, forms, properties, and permissions.
- **Permissions** (`permissions`) — that a Manager role exists with all flow permissions, wired into the linked forms. The flow permissions are the codes of the Workflow's permission lists, `taskExportPermissions` included since 0.17.0.
- **Configuration** (`configuration`) — technical rules, like control fields being read-only and an error state existing.

Two checks are new in 0.18.0, and `--json` lists them under their sections, so the totals in `summary` count two more:

- **P4** (permissions) — when a `JPProperty` or `PBUpdateProperty` stage of the Workflow's own bots writes Properties, the bot User the bots run as must hold `admin-properties-write`, or a permission that grants it, through its AccessRoles or its JobTitle's; otherwise those stages get a 403 when they run. A WARN names the stages, the bot User's email, and the `cotctl users export` and `cotctl users apply` that grant the permission. A TaskGroup with no bot User yet is checked against the Company's `bot-default` AccessRole. It reads with GETs only, and does not see a `PBCreateProperty` stage, a script or `NWRequest` stage that writes through the API, an SLA's bots or a routine's stages. Only `validate --workflow` runs it.
- **T5** (configuration) — a list `file` field of the asset's PropertyType, or of one in a state machine's `allowedExtensions`, that stores `validators.arrayMax: null` is a WARN naming the field: the webclient's Task detail reads it as a limit already reached and hides the upload button. Set a maximum with `property-types apply`.

Since 0.18.0 the naming checks N5 and N6 skip the `unique-<task id>` Properties the platform creates for each Task, and say how many they skipped, and `validate --workflow` reads a workflow whose TaskGroup is deactivated — the state `--rollback` leaves it in — where it stopped with exit `1`.

```bash
# only the naming checks
cotctl validate --workflow ordenes_compra --section nomenclature -c prod
```

```
Results: 13 PASS, 1 WARN, 0 FAIL — production ready
```

**Which forms are checked.** A form is linked to the Workflow when the Workflow references it — a StartForm's `requiredSurvey`, a transition's `requiredSurvey`, a State's `surveyTriggers` — or when its `permissionsV2` grant one of the flow's TaskGroup permissions; a form linked both ways counts once. Since **0.15.0** both kinds count (before, only the second did, so a Workflow wired through its States reported `No forms linked to this workflow`), and the PASS of `Form codes follow {flow}_{type}_{desc}` names the forms it checked. A new check, `Referenced forms exist and are active` (T4), warns about every referenced form the active surveys do not include. Since **0.16.0** it reads each one: an inactive form is named by its code and marked `(inactive)`, and a reference no Survey of the company answers to is shown as the Workflow stores it — its id, or its code — marked `(not found)`. A reference whose read finds it active no longer warns.

**The flow code.** The naming checks on the flow code prefix, form codes, PropertyType codes and Property codes read the flow code from the state machine's `{code}_estados` PropertyType, so a flow fresh out of `workflows scaffold --name ordenes-compra --code oc` is checked against `oc`. When that PropertyType carries no such code — a flow built in the webclient names it `wf_<hex>_…` — they fall back to the segment of the `nameCode` before its first underscore. `Flow code prefix (2-8 chars)` applies the [`--code` rule](./scaffolding.md) of `workflows scaffold`: 2 to 8 characters, a lowercase letter, then lowercase letters or digits.

Checks are graded **WARN** (a recommendation) or **FAIL** (a real problem). The command exits `0` when everything passes or only warns, and `1` when at least one check fails — which is exactly what you want as a gate in a pipeline.

<div className="alert alert--warning">

**Since 0.15.0, a Workflow that used to pass can fail.** Checking the referenced forms means `Manager in access roles of all forms` and `_ctrl fields hidden in forms` can fail on a form they never saw — a new FAIL there is a finding the command used to miss. And a survey listing that fails no longer reads as no linked forms: every check that reads the forms FAILs with `Not checked — survey listing failed: …`, which is about the listing, not the Workflow — re-run once the listing answers. Both reach the exit code, with or without `--json`. Also: in `--json`, N1 is now named `Flow code prefix (2-8 chars)` instead of `(2-4 chars)`, so a script should pick a check by its `id`, which does not change.

</div>

A `--workflow` code that names a Group that is not configured as a Workflow says so, with the message `workflows get` gives, instead of a raw `API Error 404`; it still exits `1`.

<div className="alert alert--info">

**`validate` exits `1` on a failure, not `2`.** Several other commands reserve `2` for a validation refusal, so this one surprises people wiring up their first gate. It holds for all three modes. [CI/CD](../ci-cd.md#exit-codes) has the full map.

</div>

<div className="alert alert--info">

**A couple of known limits.** Deep JavaScript code-quality checks on exec hooks aren't implemented, and the error-state check (T3) looks for the `_estado_error` naming convention — if your implementation names its error state differently, expect a warning even when an error state exists.

</div>

## See also

- [apply](./apply.md) — deploy your resources once validation passes
- [scaffolding](./scaffolding.md) — generate a workflow skeleton to validate and apply
