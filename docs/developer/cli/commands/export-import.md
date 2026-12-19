---
title: Exporting & importing
sidebar_label: Export & import
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/{surveys,roles,property-types,properties,workflows,users,jobtitles,bots,bot-types,routines,schedules,slas}.ts @ 18d0110b (2026-11-04) -->
<!-- 0.17.0: a table text column's max and taskExportPermissions on export — repositories/cotctl/src/transformers/simplified.transformer.ts, src/resources/workflow.resource.ts @ acc260a9 (2026-11-14) -->
<!-- 0.19.0: the two workflows export warnings (literal text, `Warning: ` on stderr, exit 0, a target written by its id) — repositories/cotctl/src/resources/workflow.resource.ts, src/commands/workflows.ts, src/lib/warn.ts, src/lib/workflow-task-group.ts @ a589a955 (2026-12-18) -->
<!-- 0.19.0: help '' on a simplified re-apply, integers past ±2^53, removed table columns, the workflows export warnings — repositories/cotctl/src/transformers/simplified.transformer.ts, src/lib/yaml-parse.ts, src/lib/table-column-removal.ts, src/resources/workflow.resource.ts @ a589a955 (2026-12-18) -->
<!-- 0.19.0: a stored state reactivated on a deactivated Property is refused before the first write, the dry run included — repositories/cotctl/src/lib/apply-helpers.ts, src/lib/validate-remote.ts @ baf1d96d (2026-12-18); the export warning's text is unchanged there (src/resources/workflow.resource.ts) -->

So far we've talked about pushing YAML *to* an environment. Just as often, you'll want to pull existing configuration *out* of one — to bring a customer's existing setup under version control, to copy a resource between environments, or simply to see how something is built. That round-trip — **export → edit → apply** — is one of the most useful patterns in `cotctl`.

This page uses surveys as the worked example, because they have the richest export options. The same `list` / `get` / `export` / `apply` shape repeats across the other entity groups: `roles`, `property-types`, `properties`, `users`, `jobtitles`, `workflows`, and the newer `bots`, `bot-types`, `routines`, `schedules` and `slas`.

<div className="alert alert--info">

**Not every group has all four verbs.** The shape is a pattern, not a guarantee — a few groups differ:

- **`bot-types` is read-only.** It exposes only `list` and `versions <BotType>` (the live catalog of ParametrizedBot types). There's no `bot-types apply`; you author bots with `cotctl bots`.
- **`slas` find an SLA by its code alone** (0.18.0+), since an SLA code is unique in the Company: `slas get <code>` and `slas export <code>` look it up among the workflows' state machines. Before 0.18.0 they required `--state-machine <smCode>`, which still names the state machine.
- **Some groups add verbs.** `routines` has `test <code>` (run a routine immediately — real side effects); `schedules` has `activate` / `deactivate` / `logs`.

</div>

<div className="alert alert--info">

**Naming note.** The old `cotctl get surveys` and `cotctl export survey` commands were removed. Use the entity-scoped forms — `cotctl surveys list`, `cotctl surveys export`, and so on.

</div>

## Finding what's there: `list`

Before exporting, you usually need to find the resource. `list` shows what exists, with search and paging:

```bash
cotctl surveys list -c acme
```

```
ID                         NAME                  CODE             VER   ACTIVE   MODIFIED
-------------------------------------------------------------------------------------------
507f1f77bcf86cd799439011   Order Request Form    order_request    3     true     2024-03-15
507f1f77bcf86cd799439012   Approval Survey       approval_srv      1     true     2024-02-20
```

Useful options: `-s/--search <text>` to filter, `--all` to include inactive resources, `-l/--limit` and `-p/--page` for paging, and `--json` for machine-readable output.

What `--search` matches depends on the resource — `<resource> list --help` describes it — and `bot-types` and `slas` have no `--search` at all. `surveys list --search` matches the **name** only — to find a survey by its code, use `surveys list --code <code>`, an exact lookup.

## Looking at one: `get`

To inspect a single resource without writing a file:

```bash
cotctl surveys get order_request -c acme
```

Add `--populate` to include the full question list (output switches to YAML automatically, since a table can't show nested questions), or `-o json` to get JSON.

## Pulling it out: `export`

`export` is what brings a resource down as a YAML file you can version and re-apply:

```bash
cotctl surveys export order_request -c acme -o ./order_request.yaml
```

<div className="alert alert--secondary">

**`-o` is a path, not a format.** A common first mistake is `-o yaml`. The `-o`/`--output` flag is the *file path* to write to; use `--format` to choose the format. Passing a format keyword to `-o` is a hard error with a message telling you exactly this — for `-o json` or `-o yaml`, that the export is always YAML.

</div>

Two export formats are available, and since 0.14.0 `--format` takes only these two values, in lower case — anything else (`json`, `yaml`, `RAW`) exits `1` before anything is read, where it used to export the simplified format silently:

| `--format` | Description |
|---|---|
| `simplified` (default) | Human-readable, with a clean `questions[]` array — what you want for version control |
| `raw` | The raw API representation — **and the supported escape hatch for a survey the simplified format cannot express** |

```bash
# Default simplified YAML, printed to stdout
cotctl surveys export order_request -c acme

# Raw format, written to a file
cotctl surveys export order_request -c acme --format raw -o ./order_request_raw.yaml
```

<div className="alert alert--info">

**`--format raw` is not just for debugging.** The simplified format is a model of a survey, and an older or hand-built survey does not always fit it. When it does not, `export` refuses and **exits `2`**, naming the question that cannot be expressed and pointing you here. `--format raw` exports that survey as stored, with two clean-ups so `validate` accepts the file: a reset identifier that names no question of the export is left out with a warning, and the empty `[""]` reset the webclient's builder stores is written as `[]`. `apply` takes it back, so it is the answer, not a workaround. Expect one update on the way back: the first apply of a raw export over a survey built in the webclient usually still sends one (`Would UPDATE` in a dry run), because what the webclient stored differs from what a raw apply writes. From the second apply on, the raw round trip changes nothing.

A script wrapping `surveys export` can branch on exit `2` and retry with `--format raw` without reading the message — it has exactly one meaning in this command. See [CI/CD](../ci-cd.md#exit-codes). **In 0.12.0 this refusal changed from exit `1` to exit `2`.**

</div>

<div className="alert alert--warning">

**A simplified export can also succeed and leave something out**, which is the worse case: the YAML looks fine, gets committed, and the next `apply` is what removes the missing questions. Since 0.12.0 `cotctl` warns on stderr whenever it drops content — an unexpected chat bubble, a legacy bubble packing several questions into one, or a standalone text question absorbed as another question's label. **Read stderr on an export you are about to commit.** `stdout` stays clean, so piping and `-o` are unaffected.

Since 0.14.0 the export also folds a title named `labelQuestion<identifier>` (as some solution presets name them) into its question, instead of exporting it as a `text` question and leaving the real question out — and the dry run of a survey update flags the questions it would deactivate as `⚠ DANGER`. An export made with 0.13.0 or earlier can carry exactly that gap: re-export before re-applying it.

Since 0.15.0 any two-entry chat bubble — a text followed by a question that takes a title — is read as that title and its question, **whatever the text is called** (`kilometrajeLabel`, a timestamp, …), and an apply rebuilds the stored title in place, keeping its identifier and its `_id`. A title's own condition, help text and `required` are not kept by the simplified format: the export warns about each and points to `--format raw`, and the dry run warns about the condition.

Three more cases now warn instead of failing silently or failing late:

- **A chat bubble whose questions were all deactivated or deleted** is skipped with a `SKIPPED` warning, and the export exits `0` (it used to exit `2`). The warning names the SurveyChat an apply of the export deactivates.
- **A condition operator the simplified format does not accept**, such as the `=` older webclients stored, is written as stored with a warning pointing to `--format raw` — `validate` and `apply` still refuse that file.
- **A reset identifier that names no question of the export** is left out with a warning, in both formats. The raw format also writes the empty `[""]` reset the webclient's builder stores as `[]`, so `validate` accepts the file it just exported.

Since 0.16.0, a few more surveys export to a file their own `validate` accepts:

- **A raw `exec.onPlay.button`** may lack any of `label`, `type`, `theme` and `debounceTime`, or be `null`, as the server allows. A button saved without `debounceTime` used to fail the raw export's own `validate`.
- **A chat bubble of a type the update does not accept back**, such as `text/system`, is skipped by `--format raw` with a warning, as the simplified format already did: applying the export deactivates that SurveyChat, and the dry run says so in a `warn` line that `--fail-on-destructive` lets through. The simplified export no longer points to `--format raw` for it.
- **A jobTitle filter stored as `"*"` or as a single code** is exported: "all job titles" as `jobs: "*"`, and a legacy single code as a one-code list, which the apply writes back as stored. A stored list holding `"*"` exports as `jobs: "*"`, without the list's other codes, with a warning that the next apply writes it back as the string. A stored value that is neither is named in a warning.
- **The simplified format keeps a question's `exec.onChange`, `exec.presave` and `exec.filter`.** It used to leave them out, so re-applying a simplified export erased them from every question and table column that stored them. Both formats now export and send them, with a warning that the webclient never runs them.

</div>

### Exports write only what is stored

Since **0.14.0**, an export writes the keys the resource actually stores and nothing else. Earlier versions filled in, with its default, every key the resource lacked — and re-applying that export sent those defaults as changes. Now **re-applying an unchanged export sends nothing**, which matters most for a running schedule, whose cron any update stops.

Two consequences to plan for:

- **A script that reads keys from an exported YAML has to accept their absence** — `isActive`, `accessRoles`, `extraData`, a schedule's `cronTimeZone` or `timeoutMinutes`, and so on. Read an absent key as the default the export used to write.
- **Re-export a YAML exported with 0.13.0 or earlier before re-applying it.** Those files carry defaults the resource may not store. The costly case is a schedule stored without `cronTimeZone`: the old export wrote `America/Santiago`, so re-applying it moves the cron from the scheduler's own zone to Santiago — three or four hours away — and the `isActive: true` it wrote relaunches it there right away. `apply` warns when an update sets a zone on such a cron.

**`properties export` writes Property references by code** (0.16.0). In a `COTProperty` node of `schemaInstance` it writes the `code` of the Property referenced, where it used to write its `_id`, so the export round-trips by code. An `_id` it cannot name — a deleted or deactivated Property's — stays, with a warning, and so does every reference under a node whose PropertyType is not active or cannot be found (an inactive one included, when the profile lacks `admin-properties-read`). Apply such an export with 0.16.0 or later: an older `cotctl` sends the code as written and the backend refuses it. An export taken before 0.16.0 still applies, and a script that reads ids out of an export now reads codes.

**`workflows export`** writes `taskPaginationLimit` and `defaultSortBy` when the Workflow stores them (0.16.0), and `taskExportPermissions` (0.17.0); see [Workflows](../resources/workflows.md#who-may-export-tasks-taskexportpermissions). An export that carries `taskExportPermissions` is refused by `cotctl` 0.14.0 through 0.16.0 as an unrecognized root key, with exit `1`; earlier versions drop the key without a word. Since 0.19.0 it also warns of two kinds of transition that a re-apply would not take as written. The export still succeeds: it writes the YAML, to stdout or to the `-o` file, and exits `0`. Each warning goes to stderr, prefixed `Warning: `, one per transition and case. In both, `<sm>` is the state machine's code, `<state>` the Property code of the state that holds the transition, and `<target>` the target as the YAML writes it. See [Workflows → Transitions](../resources/workflows.md#transitions) for the rules a transition is held to.

**A transition to a state the export does not list.** The export writes the active states only, so the target of a transition to a deactivated state, or to one that is gone, has no code to be written by: it is written as the state's id, and `<target>` shows that id.

```
Warning: state machine "<sm>" state "<state>" next[target="<target>"] names no state this export lists — deactivated, or gone — so applying this YAML again is refused: remove the transition, or write that state's Property code and declare it with isActive: true.
```

`validate` and the apply refuse that YAML with exit `1`, before anything of the Workflow is written. Before you re-apply the export, remove the transition, or write the target state's Property code as its `target` and declare that state in the same state machine with `isActive: true` — which works only while that Property is active. A stored state the YAML reactivates with `isActive: true` on a deactivated Property is refused with exit `1`, before the Workflow's first write, and the dry run reports the same refusal: reactivate the Property first. See [Workflows → Applying safely](../resources/workflows.md#applying-safely).

**A survey gate stored without its Survey.** A transition whose stored `canChange` is `survey` alone and whose stored `requiredSurvey` is empty is written without `canChange`, since `canChange: survey` without a `requiredSurvey` is refused.

```
Warning: state machine "<sm>" state "<state>" next[target="<target>"] has canChange "survey" and no requiredSurvey, which the webclient's state editor asks for once survey is picked: the export leaves canChange out, so applying this YAML again keeps the gate as stored, except where it creates the state or the transition, or runs under --legacy-replace-workflows, which both write canChange manual; write requiredSurvey to give it its Survey.
```

A `canChange` the YAML leaves out keeps the stored one, so re-applying the export keeps the gate as stored, still without its Survey. Where the apply creates the state or the transition, or runs under `--legacy-replace-workflows`, it writes `canChange: manual` instead. To give the gate its Survey, write the transition's `requiredSurvey` before you re-apply.

**`surveys export` writes a table text column's `max` unless it is 1000** (0.17.0), the default such a column is now sent with — 5000 included, which earlier versions left out. Re-applying an export made with 0.17.0, on a server without the 1000-character cap, keeps the column as stored; an export made with an earlier `cotctl`, applied with 0.17.0, lowers a column stored with 5000 to 1000 on its first apply. See [Question types → `table`](../resources/surveys/question-types.md#table--a-grid-of-repeating-rows).

**Re-applying a survey export keeps what the survey stores** (0.18.0). An update now keeps the fields a question leaves out, in either format, and writes no default the stored survey lacks — see [Surveys → Applying safely](../resources/surveys.md#applying-safely). So re-applying an export no longer erases a stored `hideEmpty: false` or empty `exec.filter.filter`, a raw export of a survey created in the simplified format re-applies with `No changes` where the server merges the update, and `surveys export` writes a `min` or `max` the survey does not store as `null` in the simplified format, which an update now sends as null. Before 0.18.0, re-applying a simplified export erased the `hideEmpty`, `skipCodeValidation`, `symbolizes` and `textAlign` a survey stores — the loss behind the data-loss advisory `COTCTL-2026-002`; an export taken before 0.18.0 still erases an empty `exec.filter.filter` when it is re-applied, so export the survey again.

**A stored `help: ''` is kept since 0.19.0.** The raw format kept it from 0.18.0, but a simplified export leaves the key out, as it leaves out no help, and its re-apply replaced it with `null` or dropped it — in a question, its title and a `table` column. Since 0.19.0 the update keeps it, and the dry run of an unchanged simplified export of such a survey reads `No changes`. `help: ''` reads as no help, as `null` does, so nothing needs doing about a value an earlier re-apply turned into `null`.

**`surveys export` names a table's removed columns** (0.19.0) on stderr, and never writes them — `Table "<table>" has a removed column the export does not write: "<column>" (removed on <date>). Declaring it again with its type restores it.` See [Question types → Removing and restoring saved columns](../resources/surveys/question-types.md#removing-and-restoring-saved-columns).

**`surveys export` writes the tags a survey stores**, and since 0.19.0 a YAML that writes `bot_command` is refused, so the export of a survey that stores it needs that tag removed before it is applied again — see [Surveys → Tags](../resources/surveys.md#tags).

**A raw survey export can fail its own `validate`.** The server stores a `table` column's `exec` without parsing it, and the raw format refuses one that does not parse in any stage — and, since 0.18.0, a raw `exec.filter.filter` that does not parse, a text column above 1000 characters, or a `min` or `max` the server refuses. Fix the value the error names, or export the survey in the simplified format, which refuses a column's script only in `preload` and `validate`.

A few exports still send an update on their first re-apply: `users export` leaves out an inactive access role (with a warning), so the re-apply removes it from the user; `routines export` writes the routine's `code` as its `display` when it stores none; the first re-apply of a survey built in the web app can still send an update that brings it to `cotctl`'s shape, and its dry run names each field it changes; and the first re-apply of a survey that stores the legacy `subtype: long_text` sends `short_text` in its place. Since 0.19.0 a simplified re-apply no longer sends an update for an `exec` stage stored without a `src`, such as an `onPlay` with only its button: the export writes `src: ''` for it, which read as a change.

### Integers a number cannot hold exactly

A number in a YAML file holds every integer within ±9007199254740992 (2^53) exactly, and beyond that only some. Since 0.19.0 every command that reads a YAML file — `validate -f`, `validate --dir`, `apply -f`, `apply --dir` and each kind's `apply`, `--dry-run` included — refuses one that holds an unquoted integer it cannot hold exactly, with exit `1`, before any request; under `apply --dir --continue-on-error` that file is skipped and the other files still apply. Under `-f` and each kind's `apply` the message reads:

```
YAML parse error in <file>: line N: 9007199254740993 is an integer a number cannot hold exactly — it would load as 9007199254740992, so cotctl refuses the file rather than send another number. Write an integer within ±9007199254740991, or quote it where the field takes text
```

`validate --dir` prints the same message as `YAML parse error: line N: …`, without the file, and `apply --dir` prints it from `line N: …` under the file's entry.

Earlier versions loaded such an integer as its neighbour without a word: a survey's `max: 9007199254740993` became `9007199254740992`, and a number in any other field was sent as another number.

In turn, every YAML export, and `surveys get -o yaml`, writes an integer past that range with the digits of the number it holds — `1152921504606846976` for 2^60 — so the file loads back exactly; earlier versions wrote the shortest decimal that reads back as the number, `1152921504606847000`, which the check above refuses. A YAML exported before 0.19.0 that holds such an integer is refused until you write its digits as the new export does. The `--json` export of `jobtitles`, `roles`, `routines`, `schedules`, `slas`, `users` and `webhooks` still writes the shortest decimal, so applying that JSON is refused at load: export as YAML to re-apply.

### Keeping scripts out of YAML

Surveys can carry inline JavaScript (exec hooks). For cleaner version control, `--extract-scripts <dir>` pulls those scripts out into separate files and replaces them with `file://` references in the YAML:

```bash
cotctl surveys export order_request -c acme \
  -o ./order_request.yaml \
  --extract-scripts ./scripts/
```

Now the JavaScript lives in real `.js` files your editor and Git can handle properly. Without `-o`, since 0.18.0 only the YAML goes to stdout and the `Scripts extracted to …` line goes to stderr, so `> survey.yaml` writes a file that is YAML from its first line.

## The round-trip in full

Putting it together, the export–edit–apply loop looks like this:

```bash
# 1. Export the live resource
cotctl surveys export order_request -c acme -o order_request.yaml

# 2. Edit order_request.yaml in your editor, commit it to Git

# 3. Validate, then apply the change back
cotctl validate -f order_request.yaml
cotctl apply -f order_request.yaml -c acme
```

This is also how you **promote between environments** — export from staging, apply to production (with the matching `-c` profile). One check behaves differently there: the [required bot `data` entries](../workflow-bots/index.md#required-data-entries) are compared with the stages stored in the *target* company, so a stage that doesn't exist there yet is new, and every required entry it lacks is refused — even when the same export re-applies cleanly where it came from.

## Deactivating instead of deleting

Cotalker favors deactivation over hard deletion. To take a survey out of use without losing it:

```bash
cotctl surveys deactivate order_request -c acme
```

It sets `isActive: false` after a confirmation prompt (`-y` skips the prompt in scripts).

## See also

- [apply](./apply.md) — the other half of the round-trip
- [validate](./validate.md) — check exported YAML before re-applying
- [Resource YAML reference](../resources/surveys.md) — what the exported files contain
