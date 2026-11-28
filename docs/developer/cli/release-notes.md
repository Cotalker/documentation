---
title: Release notes
sidebar_label: Release notes
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/CHANGELOG.md @ 181697b (2026-11-28) -->

What changed in each published release of `cotctl`, newest first — with the migration steps you need when something breaks.

Check which version you're on:

```bash
cotctl --version
```

And upgrade to the latest one:

```bash
npm install -g @cotctl/cli@latest
```

<div className="alert alert--info">

**Read the breaking changes before upgrading.** Every release lists them first, and each one tells you exactly what to change in your YAML or in your pipeline. Releases with no breaking-changes section are safe to take as-is.

</div>

<!-- releases:start — the cotctl release job inserts each new release right below this line. Newest first. -->

<!-- DRAFT - copied verbatim from the cotctl CHANGELOG for release-0.18.0.
    Before merging, rewrite it for implementation partners: give every
    breaking change a "What to do", drop the internal detail (file paths,
    PR numbers, contributor-only notes) and translate anything left in
    Spanish. Then delete this comment. -->

## 0.18.0 — 2026-11-28

### ⚠ Breaking changes

- **A Schedule hook with `api: cotalker` takes a path, such as `/api/...`,
  and an absolute URL there is now refused with exit `2`.** `schedules apply`
  and `apply --dir` refuse it before the Schedule is written, `--dry-run`
  included, where they applied it and exited `0`. Nothing else is written
  either, unless `apply --dir` runs with `-y`, which skips its preview, so
  what it applied before reaching the Schedule stays applied, or with
  `--continue-on-error`, which goes on past it. The scheduler calls a
  `cotalker` hook on the Cotalker API, with the credentials of the Schedule's
  user, at the path its `url` gives: older scheduler releases append the `url`
  to their own base address, so an absolute URL there was never called as
  written, and the releases that check the rule refuse it on an update. The
  path starts with a single `/` and holds no `@`, `\`, whitespace or control
  character. The re-apply of a Schedule exported with such a hook is refused
  the same way, and a `partial: true` document that leaves `hooks` out keeps
  it, with a warning. The message names the path to write when it can read
  one exactly as the `url` writes it — from a URL, only when it is on
  `cotalker.com` or one of its subdomains; for an `http` or `https` URL on any
  other host it names no path and points to `api: url` alone, and where it
  reads no path otherwise it states the rule: write the endpoint's path, which
  keeps the Schedule user's credentials.

  Migration: for a URL on `cotalker.com` or one of its subdomains, write its
  path — `/api/tasks/<id>/sla/executed` for
  `https://www.cotalker.com/api/tasks/<id>/sla/executed` — to call the
  endpoint on the Cotalker API; for a URL on any host, set `api: url` to call
  it as written, without the Schedule user's credentials.

- **A Schedule hook with `api: cotalker` whose `url` is a path now applies**,
  where `schedules apply` and `apply --dir` refused it with exit `2` and
  `hooks[].url must be a valid URL`. It is the form the backend itself gives
  the hooks of an SLA's Schedules.

  Migration: nothing to do; a script that expected exit `2` for such a hook
  now gets `0`.

- **A Survey update now writes back the stored value of the fields an export
  leaves out, where it erased them.** In the `chat` (raw) format, a question or
  `+table` column whose YAML leaves out `help`, or, while keeping its type,
  `hideEmpty`, `skipCodeValidation`, `saveOnChange`, `symbolizes`, a
  `textAlign` the server takes (`left`, `right` or `center`) or a `subtype`
  the server takes on its type (`null` included, which the web app saves on a
  `datetime` whose minimum and maximum are disabled), keeps the stored one, as
  it already kept `required`, `isReadOnly`, `exec` and `translations`. In the
  `questions` format, which has no key for
  `hideEmpty`, `skipCodeValidation`, `saveOnChange`, `symbolizes` or
  `textAlign`, a question, its title or a column that keeps its type keeps the
  stored ones. So re-applying an export no longer erases a
  stored `hideEmpty: false` or `help: ''`, its dry run no longer lists them as
  deleted, and an update the server merges no longer sends them as `null` in a
  `+table` column. An update that writes the whole survey still loses
  `saveOnChange`, which it does not store, and now says so when it erases a
  stored `true` (see *Added* below). A stored `subtype` the server refuses on
  its type — `''`, or a legacy `short_text` on a `textnumber` — is left out and
  reads as absent in the dry run: an update that writes the whole survey erases
  it, and one the server merges leaves it stored. A `+table` column keeps only
  `hideEmpty`, `skipCodeValidation`, `saveOnChange`, `symbolizes` and
  `textAlign` of the stored fields the `questions` format has no key for, and
  a re-apply in either format still erases a column's `group`, which neither
  export writes and neither update keeps: an update that writes the whole
  survey leaves it out, and one the server merges sends it as `null`. The
  `chat` format keeps the other fields its export writes, such as
  `twoColumns`.

  Migration: to clear one in the `chat` format, write its empty value —
  `hideEmpty: false`, `help: ''`, `textAlign: left` — or `saveOnChange: false`,
  which only an update the server merges stores; the `questions` format cannot
  clear them, so write them in the `chat` format, the one
  `cotctl surveys export --format raw` writes. A pipeline that relied on a
  re-apply to erase them must now write them.

- **0.16.0 and 0.17.0 stop `apply` and `surveys apply` under the data-loss
  advisory `COTCTL-2026-002`, which this release publishes.** From 0.1.0 to
  0.17.x, re-applying a Survey in the default (simplified) format erased the
  `hideEmpty`, `skipCodeValidation`, `symbolizes` and `textAlign` a Survey
  stores on its Questions, and wrote an exported `min` or `max` of `null` as the
  type's default: the losses the Survey re-apply entry above and the `null`
  entry below fix. On those two versions both commands stop before running,
  `apply -f` and `apply --dir` of every kind included, since the check runs
  before the YAML is read. With `-y`, or without a terminal, they exit `5` and
  print the command that updates cotctl; in a terminal without `-y`, cotctl
  first offers to update, which installs 0.18.0 or later and runs the command
  again, and cancelling exits `5` too. Versions older than 0.16.0 do not read
  advisories.

  Migration: update cotctl (`cotctl update`) and run the command again. To run
  an affected version anyway, set `COTCTL_ACCEPT_ADVISORY` to the id the message
  names; the command then runs with a warning on stderr, and the re-apply erases
  those values as before. A value a re-apply already erased is not restored:
  write the values again in a raw-format YAML, the format
  `cotctl surveys export --format raw` writes, and re-apply it with
  `cotctl surveys apply -f` or `cotctl apply -f`, which read the format from the
  YAML itself; or re-apply a raw export taken before the loss. The webclient's
  Survey editor has no control for any of the four.

- **`apply` and its dry run no longer refuse, with exit `2`, a raw `+table`
  `textnumber` column that leaves out `subtype` as changing its type**: the
  update keeps the stored `subtype`, or sends none where the server refuses
  the stored one on that type.

  Migration: nothing to do; a script that expected exit `2` for such a column
  now gets `0`.

- **A `questions` update adds no stage, `src`, `context` or language inside a
  stored `exec` or `translations` that lacks it**, where it wrote the format's
  empty default: re-applying the export of a question whose `exec` holds one
  stage, or whose `translations` hold one language, now sends nothing for
  them, on either route, and its dry run reads `No changes`. A stage or a
  language the stored one holds and the YAML leaves out still takes the
  default, which clears it. A stage the YAML gives a new, non-empty `src` still
  gets `context: ''`, which the web app needs to open it.

  Migration: a pipeline that relied on the update to fill them in must declare
  them.

- **An update that writes the whole survey no longer compares a Question's
  `saveOnChange`**, which it does not store: a `chat` YAML that sets one the
  survey does not hold now reads `no-op` (`unchanged`) instead of
  `would-update` on every run, and says so on stderr (see *Added* below). An
  update the server merges still stores it. A `+table` column's
  `saveOnChange` is still compared there, so one the column does not hold
  still reads `would-update` on every such run, with the same warning.

  Migration: a script that read that `would-update` as a pending change now
  gets `no-op`; nothing to do otherwise.

- **`slas list` and `slas apply`, an SLA under `apply --dir` included, now
  exit `1` when a Workflow's state machines or SLAs answer 401, or the session
  has expired**, instead of passing over that Workflow: `slas list` exited `0`
  with what it could read, and `slas apply` said the state machine was not
  found, with exit `2`. `slas get` and `slas export` still exit `1`, now with
  that error instead of the not-found one.

  Migration: run `cotctl login` again and re-run the command; a script that
  read exit `0` or `2` there now gets `1`.

- **`slas get` and `slas export` — by code alone or with `--state-machine` —
  and `slas list --state-machine` now read the SLAs of an inactive Workflow and
  exit `0`**, instead of exiting `1` with
  `… reading the SLAs of an inactive Workflow is not supported yet`. The state
  machine is looked for in the inactive Workflows once no active one holds it.
  When the Workflow's TaskGroup is deactivated too, the reads need a backend
  that lists what is under a deactivated TaskGroup; an older one still answers
  that the state machine is not found. They also need a profile with
  `web-admin-read` or `web-admin-write`, named exactly — `admin-*-read` does
  not count: for any other profile that TaskGroup answers 404, and the
  not-found error adds a line naming the inactive Groups whose TaskGroup did.

  Migration: a script that read that exit `1` as "inactive" now gets the SLA;
  `cotctl workflows get <nameCode>` says on its `Active:` line whether the
  Workflow is active.

- **`slas apply` and `apply --dir` now write the SLA of an inactive Workflow**
  instead of refusing it with exit `2` (`… an SLA is applied only to the state
  machine of an active Workflow`), `--dry-run` included. With only the Group
  inactive, as `cotctl workflows deactivate` leaves it, the SLA is created and
  updated as in an active Workflow. With the TaskGroup deactivated too, an
  existing SLA is updated, activated and deactivated, and a new one is refused
  before anything is sent, with exit `2`: the server creates no SLA under a
  deactivated TaskGroup. An update there that would take the old route — with
  `COTCTL_LEGACY_PATCH` set, on a server without the routes that accept a
  deactivated TaskGroup, or when it changes what only the old route writes,
  such as a new order of `pb.stages` — is refused the same way, since the
  server answers the old route there with a 500, and the reactivation the YAML
  asks before it is not sent either. The exception is a stored `pb.stages`
  with an element without a `key`, or a repeated one: that conflict stops the
  update itself, after the reactivation is sent, so the apply exits `1` with
  the SLA reactivated while `--dry-run` reports `would-update`. Applying the
  Workflow with `isActive: true` first reactivates it, and also re-enables it
  for the Company's Users.

  Migration: a pipeline that relied on the refusal to leave an inactive
  Workflow's SLAs untouched must leave those documents out of what it applies.

- **`apply --dir --dry-run` now previews an SLA of an inactive Workflow the
  batch reactivates as the apply writes it**: one already stored there reports
  `would-update` instead of `would-create`, and a `partial: true` document for
  it is previewed as that update and exits `0`, instead of exiting `2` as a
  create of a partial document. The apply itself is unchanged: it writes the
  Workflow before the SLAs, and updated them already.

  Migration: a pipeline that read that dry-run exit `2`, or that
  `would-create` in `--json`, as the document's real outcome now gets the
  update the apply makes; nothing to do otherwise.

- **A Workflow whose state names a Property that does not exist is refused
  before the prompt and before the first write, and exits `1`, as its dry run
  does.** The apply first wrote what the document changed of the Group, the
  TaskGroup, the state machine and the states before that one, and only then
  refused with `Property "<code>" not found`: on a Workflow it was creating, that was a
  partial apply, which exited `3` and, under `--rollback`, deactivated what it
  had created. A PropertyType code of a state machine, or its asset's Property,
  that does not resolve is refused the same way, before anything of the Workflow
  is written. It used to be refused only once the apply had written what the
  document changed of the Group and the TaskGroup — the first state machine's
  too — and, for a second state machine, of the ones before it and their
  states: on a Workflow it was creating, that was also a partial apply, which
  exited `3` and, under `--rollback`, deactivated what it had created. This
  holds for `workflows apply`, `apply -f` and `apply --dir`; without `-y`, the
  apply no longer asks before refusing.

  Migration: a pipeline that read exit `3` as this failure, or as a PropertyType
  or an asset's Property that does not resolve, now gets `1`, with nothing
  written to clean up: create the Property or the PropertyType first, or fix
  the code.

- **A state machine one of whose states the apply writes reads `updated`, as
  its dry run's `Would UPDATE` announced, even when its own document is not
  written.** It read `unchanged`. This changes the result line of
  `workflows apply` (`Updated StateMachine: <code>`), of `apply -f`
  (`StateMachine "<code>" updated successfully`) and of `apply --dir`
  (`[updated] … — StateMachine: <code>`), the `action` of that line in
  `--json`, and the `updated` and `unchanged` counts of the `apply --dir`
  summary. What a `partial: true` Workflow kept still rides that line.

  Migration: a script that read `"action": "unchanged"` on a state machine as
  "nothing of it was written" reads the lines of its states instead.

- **A `+text` title the update adds or removes before a Question is an entry
  on that Question's `label`, carrying its text, as the simplified YAML writes
  it: `questions[identifier="q"].label`.** It was an entry on the title itself,
  `questions[identifier="q_label"]`, carrying the whole `+text` item. The
  compact diff counts titles apart from Questions (`+ questions[].label ×3`),
  so `+ questions[] ×N` counts Questions only, after a type change that adds
  titles too. A `+text` before a Question that takes no title stays a Question
  of its own.
- **A SurveyChat the update adds or removes whole has one entry per key of its
  own, after the entries of its Questions** — `chat[2].order`,
  `chat[_id="…"].isActive`, and so on for `sender`, `contentType` and
  `content`. No entry carried them. The compact diff counts each key across
  SurveyChats on one line (`+ chat[].order ×3`), and folds the `order` entries
  of the SurveyChats a reorder moves the same way (`~ chat[].order ×2`).
- **A SurveyChat the update removes whole, holding an item with no identifier
  or two with the same one, is one entry named by its `_id`
  (`chat[_id="…"]`), not by its stored index**: `chat[1]` could name it while
  `chat[1].order` named another chat, the one the YAML holds at index 1. One
  the update adds keeps its index in the YAML (`chat[2]`).
- **The diff pairs a SurveyChat with its stored self by its `_id`, else by a
  Question they share, instead of by its first Question.** Reordering the
  Questions of a chat in a `chat[]` YAML, or removing its first one, read as a
  chat removed and another added, so the `diff` of `--json` listed as `deleted`
  Questions the update kept. A reorder is now one `changed` entry on the chat's
  `contentArray` (`chat[0].contentArray`), and a removed first Question its
  only entry.

  Migration: a script that reads the `diff` of a Survey's `--json` finds a
  title the update adds or removes by the `.label` its Question's `field` ends
  in, with the title's text as the value, and a SurveyChat removed whole by
  `chat[_id="…"]`; it also gets one entry per key of a SurveyChat added or
  removed whole, and reads a reorder of a chat's Questions as one `changed`
  entry on that chat's `contentArray`, not as `deleted` and `added` Questions.
  Verdicts, actions and exit codes do not change.

- **`surveys get` exits `2` for an `-o` it cannot print, before reading the
  survey.** An `-o` other than `table`, `json` or `yaml` printed `undefined`
  and exited `0`. `--json` beside `-o table` or `-o yaml` exits `2` too.

  Migration: pass `-o table`, `-o json`, `-o yaml` or `--json`. An exit `2`
  from `surveys get` means a format it does not have.

- **An update that gets a not-found page that is not JSON, after an earlier
  update of the same type of entity in the run — a state after a state, not
  after the TaskGroup of its Workflow — was answered by the server itself, now
  stops with an error instead of being sent another way**, as during a
  deployment or a rollback. So does the activation or deactivation of a
  TaskGroup, a state machine, a state or an SLA, after an earlier update of
  that type of entity, or an earlier call like it, was answered. What stops
  writes nothing, the apply exits `1`, and the error says to re-run; a
  `--dry-run` stops the same way instead of falling back to a preview of its
  own. Before, that update and every later update of the same type of entity
  in the run took a path without the server's version and stored-element
  checks, and the apply exited `0`.

  Migration: nothing to do: re-run the command once the server answers again.

- **An `initialState` that names none of its state machine's states is
  refused before any write, by the dry run and the apply as by `validate`.**
  The apply looked it up among the states and, finding none, skipped it
  without a word and exited `0`, leaving the initial state as it was — unset
  on a new state machine — and its dry run announced the same. When the state
  machine declares its `states`, the schema refuses it, so `validate -f`,
  `validate --dir` and every apply fail it with
  `initialState "<code>" names none of the state machine's states: write one of its states[].property`,
  exit `1` — `2` from the apply of a `partial: true` Workflow, whose merge
  refuses it. When it leaves its `states` out, the dry run and the apply check it
  against the stored states and refuse it with
  `State machine "<code>": initialState "<code>" names none of the state machine's states`,
  exit `1`, or `2` on a `partial: true` Workflow, as its merge's refusals;
  `validate` does not read the stored states, so it does not see that case.

  Migration: a Workflow YAML whose `initialState` names no state of its state
  machine now fails where it applied with exit `0`: name one of its states, or
  drop `initialState` to keep the stored one.

- **`validate -f --remote` fails a `COTProperty` that names a Property an
  earlier document of the file sets `isActive: false` (R7), where it passed,
  as `apply -f` and its dry run refuse it.** It reads the node's PropertyType
  on the server, and an `_id` too. Offline, `validate -f` reads only a node a
  PropertyType of the same file declares (X8): a file that mixes kinds, which
  `apply -f` refuses and `apply --dir` takes. A reference that comes before
  the deactivation still passes.
- **`validate --dir --remote` fails a `COTProperty` that names a Property an
  earlier file or document sets `isActive: false` when X8 cannot read it
  offline (R7), where it passed**, as `apply --dir` and its dry run refuse
  it: one under a node of a PropertyType the directory does not declare, read
  from the PropertyTypes R4 already looks up, and one written as an `_id`,
  looked up on the server only when a later document can name such a
  Property.

  Migration: a file or a directory that names a Property it deactivates from
  a later document now exits `1` from `validate`: name an active Property, or
  drop `isActive: false` from the one it deactivates.

- **An `exec` stage cotctl does not know, such as `onplay`, or a key that a
  stage or the `onPlay` button does not take is a WARN under `validate --dir`
  and `--json` where it was a PASS, in both formats.** The parse dropped it,
  and the code it held, without a word. `validate` and every apply,
  `--dry-run` included, now name it with its path, such as
  `questions[identifier=campo].exec.onplay`, and the name it meant when only
  its case differs. What the apply sends does not change, no exit code
  changes, and `--skip-semantic-validation` skips the warning.

  Migration: nothing to do for a script that reads the exit code. One that
  reads `severity` under `--json` sees `warn` for such a file: fix the key, or
  drop it.

- **The automatic re-login asks for the password only when stdin and stderr
  are terminals, as `logs pull` asks.** With stderr redirected it stops at
  once, exit `1`, naming `cotctl login`, where it waited for a password it
  asked where nobody saw the question. A redirected stdout still does not stop
  it, so `cotctl surveys export <code> > file` with an expired ApiToken still
  asks, and `CI` is still not read.

  Migration: a run that redirects stderr (`2> log`) and relied on the
  re-login runs `cotctl login` first, or leaves stderr on the terminal.

- **A permission code no AccessRole grants, in any of a Workflow's six
  permission lists, is refused as invalid input: exit `2`, in the `--dry-run`
  and in the apply, `-y` included, before anything is sent for the
  Workflow.** The `--dry-run` refused it with exit `1`, and an apply under
  `-y` sent it as written, where it matched no user. A code an AccessRole of
  the same `apply --dir` grants still counts: the dry run takes it as pending,
  and the apply writes the AccessRoles first. When the catalog cannot be read,
  the `--dry-run` still stops with exit `1`, and the apply warns and goes on.

  Migration: a script that expected `1` from the `--dry-run` tests for `2`, or
  for a non-zero exit; a pipeline that applied such a code with `-y` now stops
  there with `2`: write a code an AccessRole grants, or create that AccessRole
  first.

- **The dry run and the apply refuse a bot whose `maxIterations` is above what
  the webclient's bot builder saves, before anything is sent, and exit `2`.**
  That is `10000`, or the value the bot already stores when that one is higher,
  which the builder keeps, and lowers, but never raises. It holds for every kind
  with a bot — Workflows, Routines, SLAs, Schedules and Bots — through each
  kind's own `apply` and `apply --dir`, and `apply -f` for a Workflow. An
  earlier cotctl applied any whole number from `1`. `validate` reads nothing
  stored, so on a Workflow's bots it warns of a value above `10000` (`S11`) and
  passes.

  Migration: lower `maxIterations` to `10000` or less before the next apply. A
  bot that already stores a higher value can be applied with that value, or a
  lower one, as `workflows export`, `routines export` and the other exports
  write it.
- **Under `validate --dir` and `--json`, a Survey whose exec draws one of the
  two new warnings, or a Workflow whose bots draw `S10` or `S11`, is a WARN
  where it was a PASS.** The Survey's warnings come as `S4`, as the rest of its
  semantic pass. No exit code changes.

  Migration: nothing to do for a script that reads the exit code. One that
  reads `severity` under `--json` sees `warn` for such a file.

- **`validate --remote` fails a Workflow permission code that no AccessRole
  grants (R8), with `-f` and with `--dir`, as the dry run and the apply refuse
  it.** It checks each code of the six permission lists — `readPermissions`,
  `writePermissions`, `taskImportPermissions`, `taskExportPermissions`,
  `taskFollowerPermissions` and `taskEditorPermissions` — against the codes the
  company's AccessRoles grant, inactive ones included; with `--dir`, the codes
  the AccessRoles of the directory grant count too. `validate -f --remote`
  passed such a code and `validate --dir --remote` only warned of it (X6, which
  still warns offline), while the dry run and the apply refused it with `2`.
  `validate` now fails it in the dry run's words,
  `Workflow "<nameCode>": Permission code "<code>" not found in workflow.<list>. …`,
  with exit `1`, its code for every failure. A permission catalog that cannot
  be read stops `-f` with its error and fails the Workflow under `--dir`, exit
  `1` either way, and a Workflow that names a code now needs the profile, in
  directory mode as in file mode.

  Migration: a pipeline whose `validate --remote` passed a Workflow with such a
  code now stops there with `1`, where its dry run already stopped with `2`:
  write a code an AccessRole grants, or declare that AccessRole — in the
  directory, for `--dir`. The profile of `--remote` now has to read the
  AccessRoles' permission catalog, as the dry run of a Workflow already had to.

- **`routines test` interrupted with Ctrl-C at its confirmation exits `1`**,
  where it exited `0`, so a script read the interrupted run as a successful
  one. It still prints `Cancelled` on stderr and runs nothing, and `1` is what
  a Ctrl-C at the confirmation of `schedules activate` and `schedules
  deactivate` already gave.

  Migration: nothing to do for a script that passes `-y`, which never asks. One
  that runs `routines test` without it and reads `0` as success now gets `1`
  after a Ctrl-C: the routine did not run, before or after this change.

- **`property-types apply` refuses, naming it, a pinned `id` the backend does
  not hold, and goes on with the other PropertyTypes of the file, as
  `properties apply` does.** The type is refused with
  `PropertyType with id '<id>' was not found (the backend answered 404). Remove the id field to resolve by code, or fix the id.`,
  in the dry run as in the apply, through `apply -f` and `apply --dir` too,
  with exit `1` as before. It printed the server's raw `404` and stopped the
  file there: the dry run previewed no type after it, `-y` wrote none after it,
  and an apply without `-y` failed before its prompt, writing nothing.

  Migration: a file that pairs such an `id` with other PropertyTypes now writes
  the others, where it stopped at that one: fix or remove the `id` first when
  the file has to apply whole or not at all.

- **`users export` without an email leaves out the system Users — bots and the
  users of ApiTokens, every User whose `system` is set — and says how many on
  stderr**:
  `Skipped <n> system user(s), such as bots and the users of ApiTokens: a User YAML has no system, so it cannot describe them. 'cotctl users export <email>' exports one.`
  `users export <email>` still exports one, system or not. An `extra` a User
  stores as an empty list, as some bots do, is left out of its YAML: the
  update of a re-apply keeps the stored one, where `users apply` refused the
  list and, with it, the whole file, exit `2`. Those two shapes were the
  documents that kept a full export from re-applying.

  Migration: a pipeline that exported every User, bots included, now gets
  fewer documents: export a system User by its email, and read the count on
  stderr if it has to know how many were left out. A script that reads `extra`
  finds no key where the User stores an empty list: treat it as empty.

- **`users export -o` writes its file readable by its owner only (`0600`) on
  Linux and macOS, and narrows a file it replaces to `0600` too**: the file
  holds each exported User's email, name, phone and `extra`. It was written
  with the default mode, which the usual umask leaves readable by every user of
  the machine. A device or a pipe, such as `/dev/null` or a process
  substitution, is written as before; a file another user owns is refused
  before anything is written to it, and keeps what it holds:
  `Cannot make <file> readable by you alone: it belongs to another user. Remove it or choose another path.`

  Migration: a pipeline in which another user or a group reads the file runs
  `chmod` on it after the export, or reads the export from stdout.

- **`users apply` no longer writes `name.displayName` when it creates a User,
  and a rename empties a stored one**, as the webclient never writes it for a
  person and shows a stored one over `names` and `lastName`: a User created by
  cotctl and renamed in the webclient kept showing the name it was created
  with there. An
  update that changes `names` or `lastName` of a User that holds a
  `displayName` sends it empty, and the dry run and the apply say so on
  stderr:
  `User <email>: the rename empties its displayName "<old>", which the webclient shows over names and lastName, so the webclient no longer shows it.`
  One that holds none, or an update that renames nothing, does not send it.

  Migration: nothing to do, unless something reads `name.displayName`: a User
  cotctl creates holds it empty, and one it renames loses it. The webclient
  then shows that User by `names` and `lastName`, except in its notes list,
  which shows a User without a `displayName` by its email, as it shows one the
  webclient's own form creates. The User of an ApiToken holds only a
  `displayName`, so renaming one with cotctl makes it show by `names`.

- **`mcp install`, `mcp remove`, `skills install` and `skills uninstall`
  interrupted with Ctrl-C at a prompt exit `1`**, where they exited `0`, so a
  script read the interrupted run as a successful one, as `routines test` did.
  Nothing is written, except at the MCP question `skills install` and
  `skills uninstall --all` ask after the skills are installed or removed.

  Migration: nothing to do for a script that passes the flags that skip the
  questions; one that reads `0` after a Ctrl-C now gets `1`.

- **X6 compares a Workflow's permission codes with the codes the directory's
  AccessRoles grant, not with their names.** `validate --dir` warned of a code
  granted by an AccessRole named otherwise, which the dry run accepts, and
  passed one that only named an AccessRole. Its pass now reads
  `All Workflow permission codes are granted by an AccessRole of this directory`,
  and its warning
  `Workflow permission "<code>" is granted by no AccessRole of this directory (an AccessRole on the server may grant it)`.

  Migration: nothing to do, unless a pipeline counts the warnings of
  `validate --dir --json`: X6 can be `pass` where it was `warn`, and `warn`
  where it was `pass`.

- **X1 finds the AccessRole of a permission code by what it grants, not by its
  name.** It warns of a code containing `:` that an AccessRole grants and that
  has no AccessRole of its own in the directory, one that grants that code
  alone, as `cotctl workflows scaffold` writes them. It warned of every such code no
  AccessRole was named after, a role granting it alone under another name
  included, and passed one that only named an AccessRole. Its pass now reads
  `Every permission code in AccessRoles has an AccessRole of its own in this directory`,
  and its warning
  `Permission "<code>" (in AccessRole "<name>") has no AccessRole of its own in this directory, one that grants it alone (one may exist on the server)`.

  Migration: nothing to do, unless a pipeline counts the warnings of
  `validate --dir --json`: X1 can be `pass` where it was `warn`, and `warn`
  where it was `pass`.

- **`cotctl login --subdomain ""` fails before any request.** A blank subdomain
  never matches a company, so where the company could be read back the login
  already failed. Where it could not, `--allow-unverified-company`, or a `y` at
  the terminal, saved a profile with a blank company label and exited `0`. It now
  exits `1` with `--subdomain was given an empty or blank value`, before the API
  URL is discovered or the browser opens, and nothing is minted or saved.

  Migration: pass the subdomain of the company the profile is for. Where the
  company could not be read back, a blank one did give a working profile:
  `--subdomain "" --profile ci --allow-unverified-company` exited `0` and saved
  `ci`, which every command then used with `-c ci`, because only `profile list`
  and the re-login hints read the subdomain. That login now exits `1` and saves
  nothing.

- **A Ctrl-C or a Ctrl-D at `cotctl login`'s late *Profile "…" was created
  while this login ran. Overwrite?* exits `1` and names the ApiToken it leaves
  behind.** It exited `0` with nothing printed, leaving an active token that no
  profile referenced. It now cancels as an `n` does, with the same token lines
  as a login that cannot write its profile; `--token` and `--paste-token`
  minted nothing and name none.

  Migration: nothing to do for a script — the question is asked only when
  stdin, stdout and stderr are terminals and CI is unset, empty, 0, false or no.

- **When the server refuses the reorder as it saves the survey, the apply
  reports the same refusal and exits `2`.** The server answers
  `TABLE_COLUMN_REORDER_LOCKED` when the count reached its limit after cotctl
  read it, or could not be read; cotctl shows the server's message under the
  table it is about, where an earlier cotctl exits `1` with the raw error.

  Migration: a script that read exit `1` as this refusal tests for `2`, the
  code of every other refusal of the input.

- **A Routine update whose answer should list the changes it made, and does
  not, is refused.** An answer to a Routine update, or to its dry run, that
  carries no `ops` list where the backend reports one may come from a server
  that stored the body anyway, so cotctl refuses it: nothing else is sent for
  that routine, and the apply exits `1`. 0.16.0 and 0.17.0 printed a warning
  and went on.

  Migration: a pipeline that relied on the apply going on after that warning
  now stops with exit `1` for that routine; read the stored routine back
  (`routines get <code>`) before re-running.

- **A question the YAML leaves out stays active when the server merges the
  update,** which removes it from the survey, where a whole-Survey write
  deactivates it. The `DANGER` finding that names it — still `danger`, still
  `survey.questions-deactivated` — and the confirmation `surveys apply` and
  `apply -f` ask before going ahead say which of the two happens. A `-y` run
  that does not know yet which of the two the server takes names both, since
  it sends nothing to find out.

  Migration: a pipeline that relied on the update to deactivate an omitted
  question reads the `DANGER` finding, which says which of the two happens.
  `--legacy-replace`, deprecated, still writes the whole Survey and so
  deactivates it.

- **`partial: true` on a Survey document is now read, and edits only the
  questions the document names.** They are matched with the stored ones by
  `identifier`: the stored questions it leaves out stay as they are, in their
  places, a named question may leave out `type` and `label`, and the document
  may leave out `name`. The merged survey is validated whole before anything is
  sent, on any backend. `validate` checks the document alone, without the
  semantic pass and, with `--remote`, without the remote checks: only `apply`,
  its dry run included, reads the stored survey it merges with. The marker
  never creates a survey, reads the simplified format only, refuses a stored
  survey that does not read back through it, and is refused together with
  `--legacy-replace`. 0.14.0 to 0.17.0 refused the key on a Survey with exit
  `2` before anything was sent. 0.13.0 dropped it without a warning and applied
  the fragment as the whole survey, deactivating every question it left out:
  check `cotctl --version` before applying a partial survey.

  Migration: a Survey YAML with `partial: true`, which stopped with exit `2`,
  now applies as a fragment: remove the key from one that should still be
  applied whole, or that creates its survey.
- **A survey question removed and listed again, or a stored question no survey
  lists, is no longer refused where the backend supports relinking it.**
  `apply` relinks or adopts it, as the Survey entry under *Added* says, where
  it stopped with exit `2` before sending anything. `validate --remote` cannot
  know whether an apply will relink it, so it prints a removed question listed
  again as a warning and exits `0` if nothing else fails, where it exited `1`.
  A stored question no survey lists still fails `validate --remote`, which
  cannot tell it from one another survey lists and refuses it as such, while
  `apply` adopts it. On older backends, and for an update that writes the
  whole Survey, `apply` still refuses both.

  Migration: a pipeline that relied on `validate --remote` to stop a removed
  question listed again keeps that stop in `apply` on older backends and for
  an update that writes the whole Survey, `--dry-run` included. When the
  server merges the update, give the question another identifier
  where relinking it is not what you meant. Where `validate --remote` refuses
  an identifier as another survey's, `--dry-run` says whether the server
  adopts the question instead.

- **Where the backend supports it, a re-applied Schedule YAML can change what it
  used to leave as stored.** A key a stage's `data` or `next` leaves out is
  removed, and a stage written where another one was stored keeps nothing of it.
  Older backends keep both, except a left-out key whose name starts with `0` or
  ends in digits that are not all zeros, which they already removed.

  Migration: before re-applying an older YAML, run it with `--dry-run --json`,
  whose line carries the `ops` the server would apply, or re-export the
  schedule with `schedules export <code>` and make the change on that YAML,
  which holds every key the stored stages' `data` and `next` carry.
- **A profile without `admin-schedules-write` no longer updates Schedules
  where the backend enforces it.** `schedules apply` and `apply --dir` fail
  with exit `1`, naming the permission. Any `--dry-run` of such an update now
  errors too, and exits `1` instead of `0`; under `--json` its line reports
  `would-error` instead of `would-update`.

  Migration: grant `admin-schedules-write` to the user of every profile that
  applies or dry-runs Schedule updates; a check that must stay read-only fails
  on them.
- **New refusals where the backend supports it.** A YAML that would drop a
  required `data` entry the stored stage holds now exits `2`, and a code that
  several schedules share fails with exit `1` — several live schedules hold it,
  or the server picks a schedule other than the one cotctl read — where it used
  to update the first one stored.

  Migration: for the exit `2`, write the entry the message names in the
  stage's `data`, as `schedules export <code>` writes it. For a repeated code,
  leave one Schedule with it: `schedules list --type all --all --code-prefix
  <code>` lists them, and cotctl has no command that renames or deletes a
  Schedule.

- **With `COTCTL_LEGACY_PATCH=1`, a Schedule YAML that only leaves out a key
  that is not a list index, and whose name starts with `0` or ends in digits
  that are not all zeros — `param1`, `item10`, `01`, not `a0` or `item00` — no
  longer sends an update.** 0.17.0 sent it, and the update the variable forces
  removes such a key until the scheduler's check of list indices is corrected.
  A re-apply that changes nothing else sends nothing; when the update is sent
  for another change to the Schedule's `body`, a warning `-q` keeps names the
  key: write it to keep it, or apply without the variable to remove
  it. A required `data` entry left out that way is still refused with exit
  `2`, and the message says the stage *may* be written without it.

  Migration: a job that relied on `COTCTL_LEGACY_PATCH=1` to remove such a key
  applies without the variable; to keep the key, write it in the YAML. A
  pipeline that matched `would be written without` under the variable matches
  `may be written without` as well.

- **A deactivated state or SLA that a YAML names without `isActive` is
  refused**, by every apply, `--dry-run` included, with exit `2` before any
  write — as a deactivated state machine already was. It used to be taken for
  a new one: the apply tried to create it again, the server refused the
  duplicate — a state's Property is unique in its state machine, an SLA's
  `code` in the Company — and the apply exited `1`, after the writes before
  it. A transition to a state that is deactivated and stays so is refused the
  same way.

  Migration: declare `isActive: true` to reactivate it and write the YAML's
  changes, or `isActive: false` to leave it as stored — its changes are then
  listed and not sent. A deactivated state can also be left out of the YAML.
  To create a new SLA instead, give it another `code`.
- **`isActive` on a state is no longer ignored.** The Workflow schema dropped
  it without a word, so a YAML could carry `isActive: false` on a state and
  apply as if it did not. It now deactivates the state after the update. A
  state the YAML would create with `isActive: false` is refused with exit `2`,
  and so is any change of the flag on an older backend (see below).

  Migration: remove `isActive: false` from every state that should stay active
  and from every state the YAML creates; keep it only on a stored state you
  mean to deactivate.
- **Deactivating a state that is still in use stops the apply before any
  write**, with exit `1`: a transition the YAML keeps, its state machine's
  `initialState`, an SLA that starts or ends in it, a public survey, or a Task
  in it. The message names each one:
  `State "<code>" of StateMachine "<sm>" cannot be deactivated: … still use it, and the YAML does not detach it from them.`
  The transitions and `initialState` the same YAML removes do not count, since
  the deactivation runs after they are written. With the entry above, a YAML
  that applied with `isActive: false` on such a state, the flag ignored, now
  stops.

  Migration: point the transitions and the `initialState` that name the state
  at another state in the YAML, edit the SLAs that start or end in it, and move
  or close its Tasks, then re-run — or remove `isActive: false` to leave the
  state active.
- **An older backend refuses the activations it cannot write**, before anything
  is sent, with exit `2`: activating or deactivating a state or an SLA, and
  reactivating a state machine. The message says what the server lacks. Of
  these, only a state's flag could be in a YAML that applied before, since the
  Workflow schema dropped it; a state machine's reactivation was already
  refused, and an SLA's `isActive` did not validate. A state machine's
  deactivation and the TaskGroup's `isActive` are still written on any backend.

  Migration: on an older backend, leave `isActive` out of states and SLAs, or
  keep a state's at the value it already has, until the backend is updated.
- **An SLA that a YAML names under another state machine than its own is
  refused**, by every apply, `--dry-run` included, with exit `2` before any
  write:
  `Sla "<code>" belongs to StateMachine "<a>", and the YAML names "<b>": an SLA cannot move to another StateMachine, since no route writes its stateMachine.`
  It used to be taken for a new SLA under the named state machine, which the
  server refused for its duplicate `code`, with exit `1` after the writes
  before it.

  Migration: point `stateMachine` back at the state machine that holds the SLA.
  To move it, create it under the new state machine with another `code`, and
  deactivate the old one with a document that keeps its `code` and
  `stateMachine` and declares `isActive: false`.
- **A Workflow whose TaskGroup is deactivated — the state `--rollback` leaves it
  in — is refused where the backend supports it**, with exit `2` before any
  write, unless its root declares `isActive: true`. Such a YAML never applied:
  cotctl could not read a deactivated TaskGroup and stopped with a `404`, exit
  `1`, and no backend writes a state machine, a state or an SLA under one. On
  older backends the deactivated TaskGroup is not refused up front. A YAML that
  names state machines still stops before any write, exit `1`, when the server
  cannot list the deactivated ones under it, as an older backend cannot;
  otherwise the apply fails at its first state machine, exit `1`, after writing
  any change the YAML makes to the Group or to the TaskGroup itself.

  Migration: declare `isActive: true` at the workflow root, which reactivates
  the TaskGroup — and the Group — before its update.

- **A deactivated state machine declared with `isActive: true` is
  reactivated**, before its update, where the backend supports it; it used to
  be refused. Its refusal without `isActive` now reads
  `StateMachine "<code>" is deactivated, and an update does not reactivate it`
  and points at `isActive: true`.
- **An SLA's `description` is written on update.** The warning that it was
  ignored is gone; on older backends, which still drop it, the apply says so.
- **`--rollback` retires a new state that its new state machine still names
  together with that state machine**, where the backend supports it, instead
  of failing the step.

  Migration: to keep a deactivated state machine deactivated, declare it
  `isActive: false` or leave it out of the YAML instead of relying on the
  refusal; to keep an SLA's stored `description`, write it in the YAML as
  stored. A `--rollback` that failed at that step now completes it: nothing to
  do.

- **`validate` and every apply refuse a `min` or `max` above 1000 on a
  `textinput` column of a `+table`**, in both formats;
  `--skip-semantic-validation` does not turn it off. The server refuses to save
  such a column: the apply sent it and failed with the server's `500`, which
  names the column by its position. Now `validate` fails with exit `1`, and
  `surveys apply`, `apply -f` and `apply --dir`, `--dry-run` included, refuse
  it with exit `2` before writing anything, naming the column by its
  identifier. In the simplified format a quoted decimal number counts as that
  number, as it does on the server: `"5000"` is refused and `"999"` still
  passes. Anything else the server's check refuses, such as `"1000 chars"`,
  `""`, `"0x3E8"` or `true`, is refused too. A `textnumber` column's `min`
  and `max` are a numeric range and keep it, and a standalone `textinput`
  question keeps its 5000. An export of a survey that still stores a text
  column above 1000 writes that value, so it fails `validate` until the column
  is lowered.

  Migration: lower the column's `max` to 1000 or less, or remove it — the
  simplified format then sends 1000 — and keep its `min` at 1000 or less.

- **In the raw format, `validate` and every apply, `--dry-run` included,
  refuse an `exec.filter.filter` whose JavaScript does not parse**, as the
  simplified format already did. The server parses it when it saves a
  Question and refused the survey. Now `validate` fails with exit `1`, and the
  apply refuses it with exit `2` before sending anything, naming the path. A
  raw `+table` column is refused too, as the raw format already refused a
  syntax error in a column's other stages, although the server stores a
  column's exec without parsing it; the simplified format only warns there.
  It is a semantic check, so `--skip-semantic-validation` turns it off.
- **In the raw format, `validate` and every apply, `--dry-run` included,
  refuse an exec `button` whose `type` is not `flat`, `stroked` or `default`,
  or whose `theme` is not `basic`, `basic-light`, `primary`, `accent`, `warn`
  or `white`**: the only values the server accepts, which the simplified
  format already required. The survey PUT refused any other value, an empty
  string included, on the button of any stage and of a `+table` column. It is
  a schema check, so `--skip-semantic-validation` does not turn it off.

  Migration: the server already refused these values: the apply sent the
  survey and exited `1` on its refusal, and now exits `2` without sending
  anything, while `validate` and the dry run, which passed them, fail. Fix the
  value the error names. The exception is a raw `+table` column whose
  `exec.filter.filter` does not parse, which the server stored: re-applying
  that YAML, or an export of it with `--format raw`, is now refused until the
  filter parses or is removed; the default export, in the simplified format,
  is not refused, since there a syntax error in a column's filter only warns.

- **A key that an entry of `filters[]`, a `personFilter` or an entry of
  `options[]` does not take is a WARN under `validate --dir` and `--json`
  where it was a PASS.** `validate` and every apply, `--dry-run` included,
  name it with its path, such as
  `questions[identifier=equipo].filters[0].colour`, and say what the
  structure takes: `propertyType`, `subfilter`, `subfilterValue`, `tree` and
  `creation`; `allow` and `jobs`; `label` and `value`. Such a key vanished
  from the write without a word. No exit code changes, and
  `--skip-semantic-validation` skips the warning with the rest.
- **A `property` filter with `propertyType: null` passes `validate` and every
  apply with a warning, and the apply sends `value: null`.** It failed:
  `validate` exited `1`, every apply `2`, writing nothing. The backend
  accepts that `null`, the webclient's survey builder re-saves a stored one
  as is, and `surveys export` writes it back, so such an export now
  validates and re-applies as stored. A missing or empty `propertyType` still
  fails; `validate --remote` looks up no `null` code.
- **An `onPlay` button themed `basic` or `basic-light` is a PASS where it was
  a WARN:** the webclient offers both. `white` keeps the warning.
- **Malformed `options` and `property` filters are refused before anything
  is sent, `--skip-semantic-validation` included.** `options: 'a,b'`, a
  `null` option, a `value` YAML reads as a number or a boolean, and a
  `tree: null` or `creation: null` in a `property` filter stopped `validate`
  with a TypeError, exit `1` and no JSON under `--dir --json`, and every
  apply with exit `1`. Under `--skip-semantic-validation`, `validate` passed
  them all, and the apply sent such a `value` as a number or a boolean and a
  filter without its `tree: null` or `creation: null`, without a word. Now
  `validate` fails with the entry's path, exit `1`, counted under `fail`,
  and every apply exits `2` before any request. A non-string `label`, which
  passed `validate` and failed at the server, fails `validate`. The same
  check refuses a `property` filter that is not a mapping, a `propertyType`
  that is neither a code nor `null`, and any other `tree` or `creation` that
  is not a mapping: under `--skip-semantic-validation` the apply sent one as
  written.

  Migration: without `--skip-semantic-validation`, nothing to do for a Survey
  the server accepts. With it, `validate` passed such a file and the apply
  sent the cases above; both now refuse it. Quote an option `value` or a
  `propertyType` code the YAML reads as a number or a boolean, such as `1` or
  `true`, and remove a `tree` or `creation` that is not a mapping, or give it
  one: removing a `tree: null` or `creation: null` sends what
  `--skip-semantic-validation` sent before. A pipeline that fails on any WARN
  now passes the `basic` and `basic-light` themes, and fails on a key
  misplaced inside those structures: move or remove it. `propertyType: null`
  still stops it, as a WARN where it was a FAIL; a pipeline that fails only on
  FAIL now passes it, so one that relied on `validate` refusing
  `propertyType: null` must check for it itself.

- **`properties apply -f`, `apply -f` and `apply --dir` accept a `COTProperty`
  reference to a Property that an earlier document of the same file creates,
  and send the `_id` that Property gets.** They refused it with
  `Unknown COTProperty code(s) in schemaInstance` and exit `1`, in the dry run
  as in the apply, which still wrote the other Properties of the file. The dry
  run now previews it, with the reference as
  `<id of <code>, created by this batch>` in the diff, and an apply without
  `-y` plans it before its prompt; the write sends the `_id` the earlier create
  returned, never that marker. A Property that a later document of the file
  creates is still refused, in the dry run as in the apply, and so is one an
  earlier document creates with `isActive: false`, which the webclient cannot
  show.

  Migration: nothing to do. Such a file now exits `0` and writes every
  Property it holds; a pipeline that ran it a second time to write the
  Property the first run refused gets the same result from the first run,
  and the second one sends nothing.

- **`apply --dir --dry-run`, and the preview of `apply --dir` without `-y`,
  refuse a reference to a Property that an earlier file of the directory
  creates or updates with `isActive: false`, with the error the write gives.**
  A `COTProperty` naming it by code fails with
  `Unknown COTProperty code(s) in schemaInstance`, and one naming it by `_id`
  with `COTProperty _id(s) that name no active Property in schemaInstance`,
  exit `1` (`would-error` under `--json`), and a JobTitle whose `elements`
  name it with `Property code "<code>" not found.`, exit `2`. The dry run
  passed them all and exited `0`, while the write, which resolves them among
  active Properties only, refused them after writing the earlier files. So an
  `apply --dir` without `-y` and without `--continue-on-error` now stops at
  its preview, asks nothing and writes nothing, where it asked and then wrote
  the earlier files before failing. `-y` writes and fails as before.

  Migration: a pipeline that gates on `apply --dir --dry-run` now sees the
  failure the write would have hit; name an active Property, or drop
  `isActive: false` from the one the directory applies.

- **`apply` and its `--dry-run` refuse, on a schema node they create, an
  `arrayMin` or `arrayMax` the backend refuses there**: either bound on a node
  without `isArray: true`, or an `arrayMax` of 1 or less. A node is created
  with a new PropertyType, and when an update adds it. The dry run showed such
  a type as `Would CREATE` and exited `0`; it now names each bound and exits
  `1`. The apply refuses the document before sending anything, where the
  server's 400 also stopped the PropertyTypes after it in the file: those are
  now applied. Neither the apply nor the dry run checks this rule on a node
  already stored: if the server refuses its bound, the error that comes back
  is the server's. A bound that is not a whole number, or is negative, is
  refused on any node (see below). `validate` warns about these bounds and
  passes (new check `S8`, also under `--json`): it cannot tell a new node from
  a stored one.
- **An `arrayMin` greater than its `arrayMax` gets a warning** from
  `validate` (`S8`) and from every apply, `--dry-run` included, which go on:
  the backend saves such bounds, though no list fits both.

  Migration: give list bounds only to a node with `isArray: true`, with
  `arrayMax` greater than 1, before creating it; the create failed with any
  other anyway. A pipeline reading `validate --json` sees a file with such
  bounds as `warn` instead of `pass`; the exit code does not change.

- **`validate` and every apply, `--dry-run` included, refuse a list bound that
  is not a whole number, or is negative, on any node, stored ones included.**
  A fractional `arrayMin` or `arrayMax` on a list node, such as `1.5`, passed
  every check and was sent, and the backend saved it; every Property of the
  type then failed validation, since the backend checks a list only against
  whole bounds, 0 or more. A negative `arrayMin` only got the `S8` warning, and an update sent it
  on a stored node. Now `validate` fails either one (`S3`, exit `1`, `fail`
  under `--json`), naming the path, as in
  `schemaNodes.0.validators.arrayMax: Must be a whole number (it is 1.5)` or
  `schemaNodes.0.validators.arrayMin: Must be 0 or more (it is -1)`, and every
  apply refuses the document before sending anything, exit `1`. A
  `partial: true` YAML that does not write the bound still applies, with a
  warning that the stored type already fails validation.

  Migration: a list bound must be a whole number, 0 or more; a PropertyType
  with a fractional or negative `arrayMin` / `arrayMax` now fails `validate`
  (`S3`, exit `1`) and every apply. The backend saved such a bound — a
  fractional one on any write — but every Property of the type then failed;
  write a whole number in its place (greater than 1 for an `arrayMax`), which
  an update stores.

- **Without a terminal, a command that needs an answer fails at once instead
  of waiting for one.** Every cotctl command that asks — `cotctl apply -f`,
  `cotctl apply --dir` and every `cotctl <kind> apply`, every
  `cotctl <kind> deactivate`, `cotctl schedules activate` and `deactivate`,
  `cotctl routines test`, `cotctl profile delete`, `cotctl mcp install` and
  `remove`, `cotctl skills install` and `uninstall --all`, and `cotctl login`
  — asks only when stdin, stdout and stderr are terminals and `CI` is unset,
  empty, or set to `0`, `false` or `no`, the rule the update check already
  follows; `cotctl login` used to look at
  stdin alone. Anywhere else — an agent's shell, a CI step, a script that
  pipes or redirects the output — a run that reaches a question sends nothing
  for what it would have asked about, exits `1` (`2` when the same apply
  already refused a document as invalid input) and names what goes on without
  a terminal: `-y`, or `--dry-run` for an apply; `--indices` with `--scope`
  for `mcp install`; the name, `--scope` and `-y` for `mcp remove`;
  `--no-mcp` for `skills install`, whose MCP question `-y` does not answer,
  and for `skills uninstall --all`; `--token @<path>` or `--token -` for
  `login --no-browser` and `login --paste-token`. An answer piped into stdin
  (`echo y | cotctl …`) is no longer taken for one. Two questions have no
  unattended answer and fail the same way: a system JobTitle's code when the
  apply empties its `accessRoles`, and a Bot's name when `commands: []`
  replaces its commands in `cotctl bots apply`; under `apply --dir -y`, that
  JobTitle's file fails like a refused one, so `--continue-on-error` goes on.

  Migration: a script or pipeline that piped an answer into a question, or an
  interactive run whose output is piped or redirected (`| tee`, `> file`,
  `--json | jq`), passes the flag the error names. With stdin closed,
  `cotctl mcp install`, `cotctl skills install`, `cotctl routines test` and
  `cotctl profile delete` used to exit `0`, having done nothing or, for
  `skills install`, having installed the skills without the MCP connection.
  They now exit `1`, and `skills install` installs nothing: pass `--indices`
  with `--scope`, `--no-mcp` or `-y`. `cotctl skills uninstall --all` takes
  `--no-mcp` now, which keeps the MCP configuration without asking. Runs at a
  terminal, or with those flags, are unchanged.

- **`schedules list -l` takes a positive integer: any other value exits `2`
  before any request is sent**, with
  `--limit takes a positive integer, got "abc".`, as `webhooks list` and
  `schedules logs` already did. `-l 0`, a negative value or a non-number was
  replaced by the default 100 without a word, and `-l 10.5` was cut to 10. A
  `COTCTL_COMPANY_ID` that does not match the company of `COTCTL_TOKEN` exits
  `2` from `schedules list` too, instead of `1`.

  Migration: pass a positive integer, or leave `-l` out for the default 100. A
  pipeline that matched `1` for the `COTCTL_COMPANY_ID` refusal on
  `schedules list` matches `2`, or tests for a non-zero exit.

- **`validate --workflow` no longer counts the `unique-<task id>` Properties
  against N5 and N6**: the asset Property the platform creates for each Task,
  which no YAML declares and which takes the Task's name. N5 listed each of
  them and warned, and so did N6 for a Task whose name has `_`. Now each
  check's detail says how many it skipped, and a flow whose only findings were
  those passes N5 and N6, in text and in `--json`.

  Migration: nothing to do, unless a pipeline counts the warnings of
  `validate --workflow --json`: N5 and N6 can be `pass` where they were
  `warn`.

- **Under `validate --dir`, a PropertyType or a Property that the directory
  names and no file of it declares is a WARN (X2 to X5) where it was a
  FAIL:** a Property's `propertyType` (X2); a state machine's
  `propertyType`, `asset.propertyType`, `cardLabels` and `allowedExtensions`
  (X3); a State's `property` (X4); and an `initialState` (X5). `apply --dir`,
  its dry run included, looks each one up on the server and applied the
  document while `validate --dir` exited `1`. The warning names the
  PropertyType or the Property and says it is not in the directory; X5 now
  names its code as `initialState → Property "<code>"`. With `--remote` it is
  looked up too, a PropertyType under R4 and a Property under R5 (see
  *Added*).
- **`validate --dir` fails a reference to a Property that an earlier file or
  document of the directory sets `isActive: false` (X8), where it passed:** a
  `COTProperty` in a Property of a later file or of a later document of the
  same file, or a JobTitle's `elements` wherever it sits. `apply --dir` and
  its dry run refuse them: they resolve both among active Properties only.
  X8 matches by `code` and reads a `COTProperty` only under a node a
  PropertyType of the directory declares (`--remote` reads an `_id` and a
  node only the server holds, as R7), and passes a reference that comes
  before the document that sets the Property inactive, in the apply's order.

  Migration: a directory whose PropertyTypes or State Properties live on the
  server now passes `validate --dir`; add `--remote -c <profile>` to still
  fail one the company lacks. A script that read X2 to X5 under
  `summary.fail` finds them under `summary.warn`. A directory that sets a
  Property inactive and names it from a later file or document, or from a
  JobTitle, now fails `validate --dir`, as it fails the dry run: drop the
  reference, or leave the Property active.

- **`properties apply -f`, `apply -f` and `apply --dir` refuse a `COTProperty`
  that names, from a later document of the same file, a Property an earlier
  document deactivates, by code and by `_id`, in the dry run as in the apply,
  with or without `-y`.** The write resolved it as it stood before the update
  that deactivated it, so it sent the reference and exited `0`, storing a
  reference to an inactive Property, which the webclient cannot show. That
  document now fails with the error a later file gets —
  `Unknown COTProperty code(s) in schemaInstance` by code,
  `COTProperty _id(s) that name no active Property in schemaInstance` by
  `_id` — exit `1` (`would-error` under `--json`). The documents before it
  are still written, the deactivation included, and an `apply --dir` without
  `-y` and without `--continue-on-error` stops at its preview and writes
  nothing. A reference from a document before the deactivation is still
  written, since the apply resolves it while the Property is active.
  `validate --dir` fails it too, by code, when a PropertyType of the
  directory declares the node (X8), and `validate -f --remote` as
  `apply -f` does (R7).

  Migration: such a file now exits `1` on the document that names the
  Property: name an active Property, or drop `isActive: false` from the one
  the file deactivates.

- **In the simplified format, a `button` written on an `exec` stage other
  than `onPlay` is a WARN under `validate --dir` and `--json` where it was a
  PASS.** The simplified format sends a button only on `onPlay`; one on any
  other stage vanished from the write without a word. `validate` and every
  apply, `--dry-run` included, now name it with its path, such as
  `questions[identifier=campo].exec.preload.button`, on a Question or a
  `+table` column, whatever it holds. What the apply sends does not change, no
  exit code changes, and `--skip-semantic-validation` skips the warning.
- **A `listquestion` without `options`, a `property` Question whose `filters`
  is missing or not a list, and a `person` Question whose `personFilter` is
  missing, `null` or not a mapping fail `validate` and every apply,
  `--skip-semantic-validation` included.** With that flag `validate` passed
  them, exit `0`, and every apply stopped on a TypeError, exit `1`, except on
  a `personFilter` written as a single value or a list, which it sent, exit
  `0`, as a filter that names no `allow`. Now `validate` fails with the path,
  such as `questions.0.options`, exit `1`, and every apply exits `2` before
  any request, on a `+table` column too. Without the flag the verdict, the
  exit codes and the messages stay, but `--json` reports the refusal as `S3`
  instead of `S4`, the path names the Question by position, and that
  document's semantic and remote checks wait until it is fixed. A
  `personFilter` written as a value or a list gets
  `personFilter must be a mapping with allow, as in personFilter: { allow: job }`.
- **An option without a `label` fails `validate` and every apply, `--dry-run`
  and `--skip-semantic-validation` included.** The apply sent it as a `null`
  in `display`, which the survey PUT refuses. Now `validate` fails with
  `label is required: the text the option shows, as in label: "Open"`, exit
  `1`, and every apply exits `2` before any request.

  On a `partial: true` Survey, `validate` checks the fragment alone, without
  these checks: the apply, its dry run included, runs them on the survey it
  merges, once it has read the stored one, so a refusal still comes before
  any write.

  Migration: under `--skip-semantic-validation`, a `person` Question or
  `+table` column whose `personFilter` is a single value or a list, such as
  `personFilter: job`, was written, exit `0`, with a filter that names no
  `allow`, and is now refused with exit `2`: write `personFilter` as a
  mapping with its `allow`, as in `personFilter: { allow: job }`. Every other
  YAML these checks now refuse was never stored: cotctl's semantic check
  refused it, the apply crashed on it under the flag, or the server refused
  it, as it did an option without a `label`. Write the `options`, `filters`
  or `personFilter` its type requires, and a `label` for every option. A
  pipeline that fails on any WARN now fails on a simplified button written on
  a stage other than `onPlay`: move it under `exec.onPlay` or remove it.
  Scripts that read these refusals from `--json` find them under `S3`.

- **In the raw format, a `button` written on `exec.filter` is a WARN under
  `validate --dir` and `--json` where it was a PASS.** The server's exec
  filter takes no button, and the raw format dropped one when it read the
  file, without a word. `validate` and every apply, `--dry-run` included, now
  name it with its path, such as `chat[0].contentArray[0].exec.filter.button`,
  on a Question and on a `+table` column, with the warning every stage other
  than `onPlay` gets (see *Changed*). Whatever it holds, it is still left out
  of what the apply sends; no exit code changes, and
  `--skip-semantic-validation` skips the warning with the rest.

  Migration: nothing to do: what the apply sends does not change. A pipeline
  that fails on any WARN now fails on a button written on a raw `exec.filter`:
  remove it.

- **`validate --remote` checks a `partial: true` Workflow as the dry run
  does**, with `-f` and with `--dir`: it looks up the stored Workflow the
  fragment edits (new check `R6`) and each Survey it names (`R3`). A fragment
  whose Workflow is not stored, under its `nameCode` or the `id` it pins, fails
  with the dry run's own refusal
  (`partial: true edits a stored Workflow, and none is stored under this identifier …`
  for a `nameCode`,
  `partial: true edits the Workflow its id names, and none is stored under id "<id>" …`
  for a pinned `id`), and so does one that names a Survey the server does not
  have — with `--dir`, one no Survey of the directory declares either. Such a
  fragment passed with its `S5` warning and exit `0`; now it fails with exit
  `1`, and `--json` lists
  under `remoteResults` an `R6` entry for every fragment, `pass` or `fail`, and
  the `R3` entries of the Surveys it names. A fragment gets no other remote
  check: the `data` of its bot stages (`R2`) is left to the stored stage, and a
  `partial: true` Survey is still not looked up. When the only documents left
  to check are Survey fragments, the `Remote` section of `--dir` says so in new
  words.

  Migration: a pipeline that runs `validate --remote` now stops where the dry
  run stopped: apply the full Workflow or the Survey first, or fix the code
  the fragment names. A script that reads `remoteResults` gets one `R6` entry
  per fragment, and one that matched the line
  `a fragment is not checked remotely` must match
  `a Survey fragment is not checked remotely`.

- **A PropertyType, Property or JobTitle update may leave `display` out, and
  keeps the stored one**, in `validate`, the dry run and the apply alike —
  `property-types apply`, `properties apply`, `jobtitles apply`, `apply -f`
  and `apply --dir`. Every path refused it, sending nothing: a PropertyType or
  a Property with `display: Display name is required` and exit `1`, a JobTitle
  with `display: display is required` and exit `2`. Now `validate` passes it
  with a warning (new check `S9`, also under `--json`, where the file read as
  `fail` under `S3`), since it cannot tell a create from an update, and the
  update is sent without `display`. A create without it is still refused
  before anything is sent, in a dry run too, with the same exit code, now with
  `display: Display name is required to create a <kind> (an update may leave it out, keeping the stored one)`.
  A PropertyType or Property file applies its other documents, as with the
  other refusals of a create, where the old refusal stopped the whole file
  before any write; a JobTitle file is still refused whole. An empty
  `display` is still refused on every path.

  Migration: nothing to do for a file that writes `display`. A pipeline that
  relied on the refusal to catch a document without it now sees `validate`
  pass it as a WARN (`S9`) and the apply update the stored one; a create
  without it is refused as before, with the same exit code.

- **`apply` and its `--dry-run` refuse a list bound that an update changes on a
  schema node already stored, as a backend that enforces the rule does**: an
  `arrayMin` or `arrayMax` on a node stored without `isArray: true`, or an
  `arrayMax` of 1 or less. They refuse it before sending anything, exit `1`,
  whatever the backend, with the node's error — such as
  `schemaNodes[<key>].validators.arrayMax: Must be greater than 1 (it is <n>)` —
  since a backend that enforces the rule refuses such a change, and an older one
  would store the bound as written. They checked the list-bound rule only on a
  node the write creates, so the dry run passed such a change: a backend that
  enforces the rule then refused the update, and an older one stored the bound.
  A bound written as stored still passes, even one the rule refuses, so the
  export of a type stored with one still re-applies. `validate` keeps warning
  (`S8`), since it cannot tell a changed bound from a kept one, and its warning
  now says that the apply refuses an update which changes such a bound.

  Migration: on a list node, write an `arrayMax` greater than 1; on a node that
  is not a list, leave `arrayMin` and `arrayMax` out, or as stored. A pipeline
  that updated such a bound on an older backend now gets the refusal instead
  of the stored bound.

- **Re-applying a raw export no longer writes `isReadOnly: false` into a
  Question stored without it**, such as the title Question the simplified
  format creates. In the raw format, a Question that leaves `isReadOnly` out
  keeps the stored value, or the lack of one, when it pairs with a stored
  Question; only a new Question is written editable. So `surveys export
  --format raw` of a Survey created in the simplified format, then
  `surveys apply` of that file, changes nothing when the server merges the
  update: the dry run says `No changes`, and `onlyChannelCreation` and
  `responders` stay as stored. A raw YAML that left `isReadOnly` out of a
  stored read-only Question made it editable; now it stays read-only.

  Migration: write `isReadOnly: false` to make a stored read-only Question
  editable. An update that writes the whole Survey — on an older backend,
  under `--legacy-replace`, or with a `+table` `columns` edit the server
  cannot merge — still writes each Question whole and drops
  `onlyChannelCreation` and `responders`: under `--legacy-replace`, that round
  trip is still an update, and cotctl's own dry run shows it.

- **`surveys export` writes an `exec.filter` stage whose `filter` is empty**,
  as stored (`filter: ""`), so re-applying the export says `No changes`. The
  simplified export left the empty `filter` out — and the whole stage when it
  held nothing else — so the re-apply showed `exec.filter.filter: "" → (unset)`
  and the survey PUT erased it.

  Migration: nothing to do. An export taken before this version still erases
  the empty filter when it is re-applied: export the Survey again.

- **`workflows apply`, `property-types apply`, `apply -f` and `apply --dir`
  exit `2`, instead of `1`, for each refusal of a `partial: true` Workflow or
  PropertyType**, the code a `partial: true` Bot, Routine, SLA, Schedule or
  Survey already gets, and the one a `partial: true` Workflow already got when
  the merge refused it. That covers a Workflow whose `nameCode` or `id` is not
  stored and a PropertyType whose `code` is not stored; a value the schema
  rejects, among them a state the Workflow names twice, which exited `1` while
  a transition named twice exited `2`; a PropertyType that is not valid once
  merged with the stored one, or that names a key the stored `schemaNodes`
  repeat; a Workflow that comes with `--legacy-replace-workflows`; and a
  Workflow state machine stored pointing at a `propertyType` or an
  `asset.propertyType` that no longer exists. Each was already refused before
  anything was written, `--dry-run` included: only the code changes, with and
  without `--json`, and at a declined prompt that listed the refusal.

  Migration: a pipeline that matched `1` for one of these refusals matches `2`.
  A `partial: true` document still exits `1` for anything it would exit `1`
  for without the marker, and for a `file://` reference in a bot stage that
  leaves out its `name`, refused as the file loads.

- **`users apply`, `apply -f` and `apply --dir` no longer rewrite a User's
  `name.displayName` when its `names` and `lastName` stay as stored**, so a
  User re-applied from a fresh `users export` reads `No changes` in the dry run
  and `Unchanged` in the apply, instead of `Would UPDATE` and `Updated`. A
  stored `displayName` is often empty — the webclient never writes one, and no
  export carries it — and every update recomputed it from `names` and
  `lastName`, so an unchanged export wrote it. A YAML that changes `names` or
  `lastName` sends it empty instead, as the entry on `name.displayName` above
  says.

  Migration: nothing to do for a pipeline that applies Users. One that relied
  on a re-apply to fill an empty `displayName` no longer gets one written.

- **`slas get <code>` and `slas export <code>` find the SLA by its code
  alone**: an SLA code is unique per Company, which the backend enforces.
  Without `--state-machine` they look the SLA up among the active state
  machines of the Workflows, the active ones first — only those of the
  Workflow `--task-group` names, when it is given. They exited `1` with
  `required option '--state-machine <smCode>' not specified`.
  `--state-machine` still names the state machine, as before.

  Migration: nothing to do. A command that passes `--state-machine` does what
  it did. One without it, which exited `1`, now looks the SLA up: it exits `0`
  with the SLA when an active state machine of a Workflow, an inactive one
  too, holds the code — of the Workflow `--task-group` names, when given — and `1`
  otherwise, saying why.

- **`surveys apply`, `apply -f` and `apply --dir` no longer write a default
  into a Survey update where the stored Survey holds no value, and the raw
  format no longer erases the `required`, `exec` and `translations` a Question
  leaves out.** For the same YAML, an update now sends:
  - **at the root**, no default for a key that neither the YAML nor the stored
    Survey holds — `isActive`, `nameTranslations`, `onlySubSurvey`,
    `onlyChannelCreation`, `responders`, `permissionsV2`, `propertiesChannel`,
    `propertiesLimit`, `editable` or `hidden`; a create, and
    `--legacy-replace`, still write their defaults;
  - **in the raw format**, the stored `required`, `isReadOnly`, `exec` and
    `translations` that a Question or a `+table` column pairing with a stored
    one leaves out, or their absence — a Question already kept its
    `isReadOnly`; a stored `exec` or `translations` that is not an object,
    such as a legacy `exec: []`, is not sent, and an update that writes the
    whole survey erases it;
  - **in the default format**, no default for `help`, `required`,
    `isReadOnly`, `twoColumns`, `exec`, `translations`, `subtype`, `min` or
    `max` that a Question or a `+table` column leaves out where it keeps its
    identifier and type and the stored one holds no value for it — none,
    `null`, or an empty list such as a legacy `exec: []`; a new one, or one
    whose type changes, still gets every default;
  - **in either format**, for a Question that sets no condition, the stored
    `isCommanded` of `null` or `""`, or none where the stored one has none.

  So a raw export of a Survey created in the default format re-applies with
  `No changes`, where its survey PUT erased each `required: false`, empty
  `exec` and empty translations and wrote `isCommanded: null` into the titles;
  and the first raw re-apply of a Survey built in the web app no longer adds
  `nameTranslations` or `onlySubSurvey` where the Survey lacks them, nor
  erases its `required: false`.

  Migration: to change a field an update now keeps, write it: in the raw
  format, `required: false` makes a stored required Question optional, which
  leaving `required` out did before. The YAML cannot set `exec` or
  `translations` to `null`, and `exec: {}` or `translations: {}` empties the
  stored one only where the update writes the whole survey — an update the
  server merges sends nothing for an empty object — so removing one on every
  backend takes `--legacy-replace`. A pipeline that relied on an update to
  write a default into a Survey or a Question that lacks it writes that value
  in the YAML, or gets it from a create or under `--legacy-replace`.

- **The `--dry-run` of a Survey update the server merges lists what that
  update sends**, in its text and in the `diff` of `--json`: the diff comes
  from the body the server merges instead of from the survey PUT's comparison.
  It no longer lists what only the survey PUT would change, such as a stored
  Question field the YAML leaves out, which the server keeps; and it names
  what only the merge stores — `onlyChannelCreation`, `responders` and a
  Question's `label` — where it printed `Would UPDATE` without naming a field.
  The dry run of an update that writes the whole survey, and of a create,
  still comes from the survey PUT's comparison.

  Migration: a script that reads the `diff` of a merged update's dry run gets
  only the entries that update sends; nothing else to do.

- **`slas list --task-group <wfNameCode>` lists only the SLAs of the Workflow
  it names**, as `slas get` and `slas export` look only there. Without
  `--state-machine` the option was ignored, and the command listed the SLAs of
  every active Workflow, in the table and with `--json`. A `--task-group` that
  names no active Workflow now lists none: `No SLAs found`, or `[]` with
  `--json`, and the command still exits `0`. That includes an inactive
  Workflow, whose SLAs `slas get` and `slas export` do read. With
  `--state-machine`, `--task-group` does what it did.

  Migration: a script that passed `--task-group` to `slas list` without
  `--state-machine` and read every active Workflow's SLAs drops the option to
  keep doing so. One that meant the Workflow it names has nothing to change.

- **`validate` and every apply, `--dry-run` included, refuse a `min` or `max`
  the server refuses to save**, before any request and even with
  `--skip-semantic-validation`. The apply sent it and failed with the server's
  error; now `validate` fails with exit `1`, and `surveys apply`, `apply -f`
  and `apply --dir` refuse it with exit `2`. It covers:
  - a `min` or `max` that is not a number, on a simplified question of any type
    that sends them or on a simplified `+table` column of any type — a quoted
    decimal such as `"999"` or `"1e3"` still counts as that number;
  - in both formats, a number past ±9007199254740991, or one written with more
    digits than the server keeps, such as `"1e-999"` or
    `"0.30000000000000000001"` — except ±9007199254740992 on a `textnumber` or
    `datetime`, the server's own limits there, which surveys store as no limit:
    an update keeps a stored one, so their export still applies, and the server
    refuses a new or changed one; a create, and an update that changes the
    survey and takes the PUT — under `--legacy-replace`, one only the PUT
    carries such as a new order of a `+table`'s columns, under
    `COTCTL_LEGACY_PATCH`, or to a server without the keyed route — refuse them
    in the dry run and the apply, after reading the stored survey but before
    any write, as their PUT would — an update only the PUT carries failed with
    the server's error and exit `1`. Only `-y` lets one through, on the run's
    first update to a server without the keyed route, which finds the route
    missing by writing: the server refuses it there, with exit `1`. `validate`,
    which cannot tell a create from an update, warns, also under
    `--skip-semantic-validation`;
  - a negative `min` on a `textinput` question or `+table` text column.
- **They also refuse a `textinput` question or `+table` text column whose `max`
  is below 1, or whose `min` or `max` is a fraction, such as `10.5`, and a
  standalone `textinput` question whose `min` is above its `max` — or above
  `5000`, the `max` the server applies, when `max` is left out or null.** The
  server stores each: at a `max` of `0` it refuses any answer that holds
  text, and below `0` or as a fraction it cannot build the length check, so it
  refuses every answer — in a table, every row; neither the server nor the
  webclient lowers a standalone `min` above its `max`, so both refuse every
  answer that holds text; above `5000` with no `max`, the webclient refuses any
  shorter text and the server any longer than `5000`. A table's fractional `min` above
  a whole `max` is the exception: a newer server lowers it to the `max`, so it
  is refused as a `min` above its `max` instead. `validate` fails with exit `1`,
  and the apply refuses it with exit `2` before writing anything. It is a
  semantic check, so `--skip-semantic-validation` turns it off.

  Migration: write `min` and `max` as plain numbers in that range — on a
  `textinput`, whole numbers, a `min` of `0` or more and no higher than the
  `max`, and a `max` of `1` or more — or leave them out to take the default. An export of a survey that stores one of these
  values fails `validate` until the value is corrected. A negative `min` on a
  `textinput` is refused by the schema, so no flag lets that export through —
  `--skip-semantic-validation` included — although the keyed route, which an
  update takes, keeps a stored one it does not change. Correct it in the YAML
  before re-applying.

- **`surveys apply`, `apply -f` and `apply --dir` send a simplified question's
  or `+table` column's `min: null` or `max: null` as null**, where they sent
  the type's default (`0`, `1`, `100`, or a text's `1000` or `5000`) — except
  a `survey` question's `max: null`, now refused (below). The webclient's
  survey builder saves an emptied field as null on a `textinput`, `image` or
  `file` question and on a `+table` column, and `surveys export` writes a
  stored null back, so re-applying that export changed the survey; now it is a
  no-op. On a `listquestion`, `property`, `person` or `api` question, a
  `max: null` written by hand allowed a single selection and now allows any
  number — the server caps the first three at 9999. On a `+table` selection
  column a `max: null` is sent as null too, where it sent `1`, and
  `surveys export` writes one for a column stored without a `max`: the
  webclient still takes one selection per cell and its survey builder saves the
  column back with `max: 1`, while the server reads it as no `max` — up to 9999
  selections in a `listquestion` cell, one in a `person`, `property` or `api`
  cell. The
  server counts a `min: null` as `0`, or checks no minimum at all on an
  `image`, `file`, `api` or `survey` answer; in the webclient, a `required`
  question with `min: null` needs at least one answer, and one with `min: 0`
  does not, except inside a sub-survey's dialog, which refuses to save any
  empty `required` question — a `+table` needs a row either way. A key left
  out still takes the default.

  Migration: a YAML that writes `min: null` or `max: null` to get the default
  leaves the key out instead.
- **The dry run and the apply refuse a `max: null` on a simplified `survey`
  question, with exit `2`**, on a create or where the stored question's `max`
  is not null already — where it is, they warn —, and `validate` warns, also under
  `--skip-semantic-validation`. The simplified format sent `1` there; the
  webclient reads a null as a limit already reached, so it never shows the
  button that adds a sub-survey. The raw format's schema already refused a null
  `max` on every type.

  Migration: write a number, or leave `max` out — a create takes `1` and an
  update keeps the stored value.
- **`surveys export`, in the simplified format, writes a `min` or `max` the
  survey does not store as `null`**, on every type with a default but
  `survey`, where it left the key out. An update through the keyed route
  stores a null by removing the key, and a create or `--legacy-replace` from
  that export sent the type's default; now it sends null. An update re-applies
  either export unchanged.

  Migration: nothing to do, unless a script reads the export and expects the
  key absent: it now reads `null`.

- **`surveys list -s` with a text of more than 100 characters once trimmed
  exits `1` before any request.** A backend that caps the search at 100
  characters already refused it, and 0.17.0 exited `1` with its error; against
  a backend without that cap, 0.17.0 sent it and listed what matched, exit `0`.

  Migration: shorten the text to 100 characters.

- **`workflows get`, `workflows export` and `validate --workflow` read a
  workflow whose TaskGroup is deactivated, and exit `0`**, where they stopped
  with exit `1`. That is the state `--rollback` leaves a workflow in, and the
  message they stopped with, `Workflow "<code>" has no task group (GET
  /api/tasks/group/<id> returned 404)`, was not true. `workflows get` prints
  `Active:   No`, followed by `(its TaskGroup is deactivated)` when the Group
  itself is active. The state machines and states they read are the active
  ones, through the listings that include deactivated ones, asked with
  `isActive=all`; if those cannot be read — as on a server whose listings do
  not yet take it, which answers with a 500 `Internal Server Error` — they
  stop with `Workflow "<code>" is deactivated, and its state machines could
  not be read`, exit `1`, rather than exporting a workflow with none.

  Migration: a script that read exit `1` as a deactivated TaskGroup reads the
  `Active:` line of `workflows get` instead: `No (its TaskGroup is deactivated)`
  when only the TaskGroup is, and `No` when the Group is inactive too, which it
  prints whatever the TaskGroup holds.

### Added

- **`apply` warns when a `chat` YAML sets a Question's `label` or
  `saveOnChange` that a create, or an update that writes the whole survey, does
  not store**, naming up to five Questions for each field, in a dry run too
  (`-q` drops it). An update the server merges stores both, so a survey created
  with them, like one created with `onlyChannelCreation` or `responders`,
  holds them after the next apply, whose dry run names them.
- **An update that writes the whole survey warns when it erases a stored
  `saveOnChange: true` of a question or a `+table` column**, naming up to five
  of each, in a dry run too, before any prompt. Its diff cannot list them, and
  the warning is destructive, so `-q` keeps it.

- **`surveys get --json`** prints the same JSON as `-o json`, with the flag
  `workflows get` and `schedules get` take. `-o` stays.
- **A read, a dry run and the session refresh that get no response are sent
  again**, up to twice, after a short wait, and a line on stderr names the
  request and the cause before each retry. That includes the log reads of
  `cotctl logs`, which go out as a POST, and the dry run of activating or
  deactivating a State, a StateMachine, an SLA or a TaskGroup. Nothing else
  that writes is sent again — one that reached the server would be applied
  twice — except the session refresh: the server rotates the session on it,
  so a retry of a refresh that did reach the server at most ends in a request
  to log in again, as cotctl's single re-send of it already could.

- **Where the backend supports it, a Schedule update that finds the Schedule
  changed since cotctl read it saves nothing**: the apply exits `1` with
  `VERSION_MISMATCH`, and a re-run reads the Schedule again. Only a write
  through the API counts as a change: the state the scheduler moves as it runs
  the Schedule does not. An update sent before any answer of the run announced
  the check is not checked, nor is one of a Schedule that stores no date of its
  last write.

- **R7 in the `remoteResults` of `validate --remote`, with `-f` or `--dir`:**
  a `COTProperty` reference that names a Property an earlier document sets
  `isActive: false`, read with what only the server knows. File mode's
  `fileResults` also carry X8, which only directory mode ran.
- **`apply --dir --dry-run` says what a Routine update changes**, as
  `routines apply --dry-run` does: its text prints the fields under the
  Routine's line, and the preview an `apply --dir` without `-y` prints before
  its prompt too, where both said only that it would update. Its `--json`
  lines carry the same `diff` field the other kinds carry.

- **A Survey `exec.validate` that writes a question its own context reads now
  draws a warning**, in `validate`, `surveys apply` and `apply`, the dry run
  included. When the context lists `responses#<id>` and the `src` returns
  `SET_RESPONSES` with `target: '<id>'`, the webclient runs that validate again
  each time `<id>` changes, so the write comes back to it, and the webclient
  cuts the cycle (`Cyclic survey change cascade cut`): the value written may
  never reach the question. Only a command written as one object literal with
  a string `target` is read, wherever the script keeps it: a command that holds
  another object — an object `value`, a list of objects, an object passed to a
  call — is not read, and a target the script computes and a cycle through
  another question are not seen. A `+table` column is not checked, since a cell
  runs no such cascade.
- **A list written to a `textnumber` question draws a warning**, in the same
  commands: `SET_RESPONSES` with `value: [42]` on a `textnumber` — the question
  itself or the one `target` names — writes nothing in the webclient, while
  `value: 42` does. In every stage the webclient runs, on a question or a
  `+table` column, in both formats. The scan is the same, and a `target`
  assigned after the literal is not seen: the command reads as a write to the
  question that runs it.
- **A `|` in the `data.src` of a `CCJS` or `ESMCode` stage draws a warning.** On
  COTLang v2, the default engine, the bot engine reads `src` through COTLang and
  splits it on `|`, so a `||` empties it and the stage fails with `"src" is
  required`. `validate` warns of it on a Workflow's bots (`S10`), and the dry run
  and the apply of Workflows, Routines, SLAs, Schedules and Bots warn of it too. A
  bot on COTLang v3 (`version: "v3"` or `"3"`), which leaves the `src` as written,
  is not warned of; when an update leaves `version` out, the dry run and the apply
  read the stored bot's, which the update keeps (a Workflow's legacy replace
  writes its bots as written), and an SLA created without `version`, which
  cotctl sends on v3, is not warned of either. Where the stored engine is not
  read — in `validate`, or when a Workflow's dry run or apply cannot read the
  stored bot — the warning on a bot that leaves `version` out says it runs on
  v2 unless the stored bot being updated, which cotctl did not read, runs on v3.
- **`validate --workflow` checks that the Workflow's bot User can write Properties
  (`P4`).** When a `JPProperty` or `PBUpdateProperty` stage of the Workflow's bots
  writes Properties, the bot User the Workflow's bots run as must hold
  `admin-properties-write`, or a permission that grants it, through its
  AccessRoles or its JobTitle's, or those stages get a 403 when they run. A WARN
  names the stages, the bot User's email and the `users export` and `users apply`
  that grant it — the email in `users export`, and the run's `-c <profile>` in
  both when it has one, quoted where a shell needs it; a TaskGroup with no bot
  User yet is checked against the Company's `bot-default` AccessRole, the one
  the platform creates it with. It reads the bot User only when such a stage
  exists, with GETs only; a JobTitle it cannot read is named in the WARN. It
  checks those two stage types in the Workflow's own bots only — not a
  `PBCreateProperty` stage, a script or `NWRequest` stage that writes a
  Property through the API, the bots of the Workflow's SLAs or the stages of a
  Routine a `PBScript` stage invokes — and only `validate --workflow` runs it:
  `validate -f`, `validate --dir`, the dry run and the apply do not.
- **`validate --workflow` checks list file fields (`T5`).** A list `file`
  field of the asset's PropertyType, or of one in a state machine's
  `allowedExtensions`, that stores `validators.arrayMax: null` is a WARN naming
  the field: the webclient's Task detail reads it as a limit already reached
  and hides the upload button. Set a maximum with `property-types apply`. Each
  `allowedExtensions` PropertyType no other check reads costs one GET.
- `validate --workflow --json` lists `P4` in `sections.permissions` and `T5` in
  `sections.configuration`, so their totals in `summary` count two checks more.

- **R8 in the `remoteResults` of `validate --remote`, with `-f` or `--dir`:**
  each code of a Workflow's permission lists that no AccessRole grants, or one
  PASS when every code is granted. Its messages escape control characters as
  those of R1 to R7 do.

- **`apply` and `--dry-run` warn of what reordering a stored table's saved
  columns costs, and refuse the reorder where the server would.** No answer is
  lost, but after a reorder the next edit of each answer with data in the table
  stores a full copy of the table in its history, and that copy is never
  deleted. When an update moves the saved columns of a stored `+table`,
  `surveys apply`, `apply -f` and `apply --dir` ask the server how many answers
  have data in it (`GET /api/v2/questions/:id/table-answers`, one request per
  reordered table). Below the server's limit they print a `warn` finding with the
  count and how much the copies can add up to:
  `Table "<identifier>": <count> answers have data. The next time each one is edited, it will store a full copy of the table in its history, and that copy is never deleted: up to <size> in total.`
  From the limit — 500 answers with data, as the server reports it — they refuse
  the survey before anything is sent, `--dry-run` included, and exit `2`:
  `Table "<identifier>": This table has 500 or more answers with data, so its saved columns can no longer be reordered.`
  A reordered table without answers with data draws nothing, and adding or
  removing a column is not a reorder. The finding is a `warning`, so `--fail-on-destructive` lets
  it through and `-q` keeps it; under `--json` it is a `destructiveChanges`
  entry, and the refusal a `would-error` line. `--skip-remote-validation` does
  not skip the count, and `validate` does not run it.
- **`apply --dir` without `-y` announces the cost once, as its preview counted
  it.** The write reuses the count its preview took, so the line the prompt
  showed is the one the apply stands by, and it is not printed again when the
  count changes in between; a table that reaches the limit in between is still
  refused by the server as it saves the survey.
- **Against a server without the count route, the reorder is applied with a
  warning.** Such a server has no limit either: cotctl says the cost could not
  be checked, without numbers. A count that fails — a server error, a timeout,
  the network — draws the same kind of warning, naming the failure, and refuses
  nothing: a server with the route counts again when it saves the survey. A
  count that finds no Question (a 404 with `NOT_FOUND`) warns the same way,
  with no recount: the save does not find the Question either and stores it as
  a new one. A count refused with a 403 warns the same way, but saving the
  survey needs the same permission, so the save is refused too.

- **A Survey YAML takes `tags`**, the free labels the server stores on a
  survey: up to 20 distinct tags, of 2 to 50 characters each. **The server
  stores every tag in snake_case ASCII** — lowercase, without accents, its
  words joined by `_` — and cotctl applies the same rule: `Ventas 2024` is
  stored as `ventas_2024`, `Colección` as `coleccion` and `ControlDeCalidad`
  as `control_de_calidad`. Two tags stored in the same form are one tag, kept
  once. `validate`, the dry run and the apply accept a tag written in another
  form and warn of it, naming the form that will be stored, and warn of each
  tag that stores as an earlier one. A list the server would refuse fails
  `validate`, the dry run and the apply before anything is sent: a tag with
  fewer than 2 letters a-z or digits once normalized (`a`, `Ñ`, `!!!`), one
  longer than 50 characters once normalized or than 200 as written, more than 20
  distinct tags, more than 100 entries, or a tag stored as `trigger` or
  `start_form`, which the server computes from the Workflows that use the
  survey. It is refused like any other schema error: exit `2` from
  `surveys apply` and `apply`, `1` from `validate`.
- **An update that omits `tags` keeps the stored ones, and `tags: []` clears
  them.** The server keeps the tags of an update that carries none, so cotctl
  sends `tags` only when the YAML declares it, with `--legacy-replace` too.
  The dry run counts stored tags the YAML omits as `preserved`, shows
  `tags: []` over stored tags as a `deleted` entry, and reads `no-op` when the
  declared list is the one the survey stores. cotctl sends the list as the
  server stores it — each tag in its stored form, each form once — so the diff
  shows what will be stored, `Ventas` in the YAML over a stored `ventas` reads
  `no-op`, and a second apply of the same YAML sends nothing.
  `surveys export` writes `tags` when the survey stores some.
- **`surveys list --tags <tag>` lists the surveys that carry a tag.** cotctl
  sends each value in the form the server stores, so `--tags "Ventas 2024"`
  finds the surveys tagged `ventas_2024`. Repeat the flag for several tags: a
  survey with any of them is listed. A space or a comma inside one value
  separates the words of one tag — `--tags a,b` looks for `a_b` — rather than
  naming two. A value of one character once normalized, such as `--tags a`,
  is sent like any other and matches nothing, since no survey stores a tag
  that short; one with no letter a-z or digit fails with exit `1`. `--tags`
  beside `--code` is refused, and `--json` carries each survey's `tags` as the
  server answers them.
- **All of it needs a backend that stores survey tags.** An older backend drops
  the field without an error: an apply reports the update and stores no tags,
  and its dry run keeps showing `+ tags`. `surveys list --tags` does not print
  an unfiltered answer as a match: when the server answers a survey that
  carries no `tags`, it prints nothing and exits `1`. A filter that names
  `trigger` or `start_form` is not checked this way.
- **Only the stored tags are read and written.** The server computes
  `trigger` and `start_form` from the Workflows that use a survey and returns
  them, in `derivedTags`, only to a read that asks for them. cotctl never asks:
  `surveys get`, `surveys list --json` and `surveys export` carry the stored
  `tags` alone. `surveys list --tags trigger` still lists the surveys the
  server resolves for it.

- **A result carries the warnings and side effects the server reported for
  the update, where the backend reports them.** Next to `ops`, the line of
  `routines apply --json` and of `apply --dir --json` has `warnings` and
  `effects`, exactly as the server sent them, whenever it returned any. Each
  side effect is also an entry of `destructiveChanges`, of severity `warning`,
  so it never changes an exit code. Nothing changes on stderr: each still
  prints once, when the server answers.

- **`routines apply` and `apply --dir` no longer overwrite a Routine that
  changed after its preview, where the backend supports it.** Once an answer
  of the run announced the check, each write carries the version of the
  Routine as the preview before the prompt read it, and a write that finds the
  Routine changed since — while the prompt was open, say — saves nothing: the
  update is not retried another way, the message asks to re-run the command,
  and the run exits `1`. `apply --dir -y` previews nothing, so each of its
  writes is checked against the Routine it read itself.
- **A write the server did not check is reported.** When a write carried the
  version and the answer says the server did not check it — a deployment
  without the check, one mid-deploy or one after a rollback — the update
  stands, and a warning that `-q` does not silence says that a change made
  since cotctl read the Routine may have been overwritten. An answer that
  carries no version at all is not reported: a server that checks versions
  sends none for a Routine stored without one.
- **Nothing changes against a backend without the check**: the requests are
  the ones sent before. The same holds for a Routine stored without
  `modifiedAt`, for an update whose YAML reorders `body.stages`, which is
  written as on older backends, and for the first Routine update of
  `apply --dir -y`, sent before any answer of the run announced the check.

- **Where the backend supports it, the server merges a Survey update over the
  stored survey; otherwise the update writes the whole Survey, as before.**
  Such an update, from `surveys apply`, `apply -f` or `apply --dir`, carries
  what differs: a root key that differs and — when a question or a chat
  changes — every active chat of the survey, a stored one by its `_id`, with
  the questions of each chat whose questions change. A create, and an update
  under `--legacy-replace`, always write the whole Survey, and so does an
  update with a `+table` `columns` edit the server cannot merge, as the
  `columns` entry below says. An error the server
  answers to such an update is not retried as a whole-Survey write, and
  neither is an answer without an `ops` list, to an update or its dry run:
  nothing else is sent for that survey, and the apply exits `1`. Without `-y`,
  a run that does not know yet which of the two the server takes asks it with
  an empty dry run before its prompts, since what they say the update erases
  depends on it.
- **An update the server merges keeps what a whole-Survey write loses:**
  `createdAt`, the stored `representation`, `propagateSql` and
  `etls`, a root key cotctl does not model, and a question's `saveOnChange` or
  stored `label`. `onlyChannelCreation` and `responders` are stored that way,
  so a value the YAML declares is sent. The warnings that a whole-Survey write
  does not store those keys, or erases what another client stored, now appear
  only when the update writes the whole Survey; a `representation` the YAML
  changes is not applied by an update the server merges, which keeps the
  stored one, and a warning says so.
- **A question listed again after it was removed is relinked where the
  backend supports it**, keeping its `_id` and the answers that point at it,
  where cotctl used to refuse its identifier. A stored question no survey
  lists is adopted the same way, and editing one another survey also lists
  warns that the edit reaches that survey too. A question another survey lists
  is refused by the server, naming that survey; nothing is written, and the
  apply exits `2`, as it does for an identifier a whole-Survey write refuses.
  When the update writes the whole Survey, cotctl still refuses the first two
  before sending.
- **`--dry-run` asks the server to validate an update it merges, and shows
  cotctl's own preview of one that writes the whole Survey or names a child
  Survey the same run creates.** The server's dry
  run saves nothing, so the preview names a question the server relinks or
  adopts. A
  profile without write permission gets cotctl's own preview too. A question
  the server announces it removes from the survey, leaving it active, is
  checked against the ones cotctl predicted: one cotctl did not predict is a
  warning `-q` does not silence and, in a dry run, a `danger` finding, so
  `surveys apply --dry-run --fail-on-destructive` exits `2` on it.
- **`surveys apply --json`, `apply -f --json` and `apply --dir --json` carry
  what the server reported:** `ops`, which lists the changes the server
  reported, empty when nothing was saved, and `warnings` and `effects` when it
  returned any, exactly as the server sent them, and the `code` and `data` of
  an error it answers to an update it merges.
- **A real apply reports a question the server removed that cotctl did not
  predict on its `--json` line too,** in `destructiveChanges`, as the same
  `danger` finding a dry run reports. The update is written by then, so
  `--fail-on-destructive`, which acts only together with `--dry-run`, leaves the
  exit code at `0`.

- **A Survey update the server merges is checked against the survey as cotctl
  read it, its chats and questions included.** The version it
  checks covers the survey, its active chats and their active questions, so a
  question leaving the survey changes it too. Once an answer of the run
  announced the check, `surveys apply`, `apply -f` and `apply --dir` send the
  version of the survey as the read before the prompt showed it — the preview,
  for `apply --dir` without `-y` — so a change another client made since, a
  question edited or removed in the webclient while the prompt was open, say,
  saves nothing: the update is not retried as a whole-Survey write, the message
  asks to re-run the command, and the run exits `1`. `apply --dir -y` checks
  the survey each write read itself. Against a backend without the check, for
  the first update of a run under `-y`, and for an update that writes the
  whole Survey, the request is the one sent before.
- **When the server merges a Survey update, a `+table` question's `columns` pair
  by `identifier`.** When a column changes, every column of the table is sent by
  its identifier with only the fields that change, and a new one whole. A stored
  field a column no longer carries — one the YAML drops, or one cotctl does not
  model, such as a column's `group` — is sent as `null`, so the server erases
  it, as a whole-Survey write does, instead of keeping it; a field stored as
  `null`, or one the server puts back by itself, is not sent. Such an update
  keeps the stored order of the columns, so an update that reorders them, adds
  one between two, or holds a column without an identifier or two with the same
  one writes the whole Survey instead, with a warning that says why; there, a
  removed question listed again, or one no survey lists, is refused before
  sending, as on older backends.
- **`--dry-run` lists each change to a table's columns by identifier** — a
  field changed or erased (`questions[identifier="…"].columns[identifier="…"].help`),
  a column added or removed, and a new order — however the update is sent, and
  the server's warnings and errors name a column the same way.

- **Where the backend supports it, the server reports the changes a Schedule
  update made.** `schedules apply` and `apply --dir` alike; on a backend that
  does not report them, an update behaves as it did before. An error the
  server answers — a schedule it does not find, a code several live schedules
  share, a body it refuses — fails the update without retrying it another way,
  and so does a refusal that reads as the profile lacking permission or a
  valid credential. No update changes the Schedule's status.
- **Where the backend supports it, `body.stages` is stored exactly as sent.** A
  stage with no stored counterpart keeps nothing of the stage stored at its
  position, and a `data` or `next` a stage writes replaces the stored one whole,
  so a key the YAML leaves out of it is removed. cotctl plans each update the
  way the server will write it, so the same YAML can now change a schedule it
  used to leave as stored, and the warning naming what a stage keeps of the
  stored one at its position appears only on older backends. A stage whose
  `data` would lose an entry that its bot type requires and the stored stage
  holds is refused before anything is written, `--dry-run` included.
- **Where the backend supports it, `partial: true` removes and empties inside a
  Schedule's stages.** A key a named stage writes as `null` is removed, and a
  `data` or `next` written as `{}` is emptied, as on the other kinds. On older
  backends such a document is still refused before anything is written, and
  the message says why.
- **`--dry-run` asks the server to validate the update where the backend
  supports it, else shows cotctl's own preview;** nothing is written either
  way. A profile without the `admin-schedules-write` permission gets, where the
  backend enforces it, the refusal its write would get, with exit `1`. Without
  `-y`, `schedules apply` asks each update as a dry run before its prompt, so
  the prompt lists what the server would do, and an update reaches the server
  twice; with `-y`, only an update one kind of backend refuses and the other
  takes, or one of a schedule cotctl read as canceled, is asked first.
- **An answer with no operation wrote nothing.** Where the backend reports the
  changes it made, cotctl warns when the server announces an operation its
  diff did not predict, reports an update answered with none as `unchanged`
  (`no-op` in a dry run), and relaunches a cron only after an update that
  wrote the schedule.
- **`schedules apply --json` carries the server's answer**: `ops` lists the
  changes the server reported; empty means nothing was saved. On an error the
  line carries the `code` and `data` of the server's answer, when the answer
  carries them.
- **A code that several schedules share stops the update when the server
  picks another schedule than the one cotctl read**, naming both. Where the
  backend supports it, the server updates the one that is not canceled, so
  this happens when cotctl read a canceled one: that update is asked as a dry
  run first, `-y` and `apply --dir` included, and stopped before anything is
  written. Only when the dry run picks the schedule cotctl read and the write
  picks the other one — the schedules changed in between — is the update
  written to it: the error says so, and no status call is sent.

- **A workflow's Group, TaskGroup, state machines and states, and SLAs:
  where the backend supports it, the server reports the changes an update
  made,** as for Routines. The entity ends up the same on any backend: where
  older backends replace an object whole, cotctl sends the keys it no longer
  has as `null`. `--dry-run` asks the server to
  validate the update where the backend supports it, else shows cotctl's own
  preview (as it does, with a warning, for a profile without write permission,
  and for an update that names what the same apply creates, or that the apply
  reactivates first), and the server's operations, warnings
  and side effects — a
  TaskGroup losing task permissions, with the number of Tasks it recomputes;
  an SLA's cancelled Schedules — reach the result and `--json`. A YAML that
  reorders an SLA's `pb.stages`, or a state's `next`, is the exception: that
  update is still written as on older backends, the only way that writes an
  order, with a warning saying so: the result carries no `ops` for it, the
  write is not checked against the entity cotctl read, and `--dry-run` shows
  cotctl's own preview of it. So is a state whose `next` lists a `target`
  twice.
- **`isActive` on a state and on an SLA**, with no default, and on a state
  machine as before, is now written apart from the update. `false` deactivates
  the entity after its update — a state after every state of its state machine
  and its initial state are written, so the references the same YAML removes
  no longer count; `true` reactivates a deactivated one before its update. A
  state still in use — by a transition the YAML keeps, an SLA, a public survey
  or a Task — stops the apply before any write, naming each reference, and exits
  `1`. Deactivating an SLA cancels its live Schedules, announced with how many;
  re-applying a deactivated SLA with `isActive: false` finishes a cancellation
  cut short. Root `isActive: true` also reactivates the workflow's TaskGroup
  when it is deactivated, as `--rollback` leaves it; its state machines and
  states, deactivated ones included, are then read with `isActive=all`, which a
  server answers under a deactivated TaskGroup only once its listings take it.
  An older one answers them with a 500 `Internal Server Error` and an HTML error
  page, and the apply, `--dry-run` included, then stops before any write — the
  Group and the TaskGroup are not reactivated — with exit `1`:
  `The server could not list the deactivated StateMachines of Workflow "<code>", whose TaskGroup is deactivated: … Reactivating this Workflow needs a server whose v2 listings take isActive=all …`
  Under an active TaskGroup the same failure is only a warning. Each call ends
  its line with ` + activate` or ` + deactivate`, and is the result's
  `statusCall` in `--json`.
- **`slas apply --json`** prints one JSON object per SLA on stdout, as
  `schedules apply --json` does, errors included.
- **`slas list --all`, `slas get` and `slas export` find a deactivated SLA**
  where the server lists them, and the export writes it with `isActive: false`,
  so its YAML applies again.
- **Where the backend supports it, a state's transitions are paired by
  `target`.** Each one travels by its `target` with only what changes in it,
  and a key it no longer has — which older backends drop by replacing `next` whole — travels
  as `null`, so the state ends up the same on any backend; a key stored as
  `null` is never sent. Such an update keeps the stored order of `next` and
  appends new transitions, so a YAML that reorders `next`, or lists a `target`
  twice, has that state's update written as on older backends instead, with a
  warning saying so, and without the server's `ops`, version check or dry run,
  as the first entry of this block says.
- **In `apply --dir`, a TaskGroup update that follows a PropertyType write
  changing `schemaNodes` reads the TaskGroup's version again just before it is
  sent.** The server copies a PropertyType's `schemaNodes` to every TaskGroup
  using it, which changes the TaskGroup's version, so the version the update
  is checked against, where the backend supports it, is the one the TaskGroup
  has after that copy — or, in any apply, after that TaskGroup's own
  reactivation or an earlier write of it, such as the one that sets
  `initialStateMachine` after its state machines.

- **JobTitle, PropertyType and User updates: where the backend supports it,
  the server reports the changes it made,** as for Routines —
  `jobtitles apply`, `property-types apply`, `users apply`, `apply -f` and
  `apply --dir` alike. The entity ends up the same on any backend. An error
  the server answers is not retried another way, and an answer without an
  `ops` list, to an update or its dry run, where the backend reports one, is
  refused: nothing else is sent for that entity, and the apply exits `1`.
- **`--dry-run` asks the server to validate the update where the backend
  supports it, else shows cotctl's own preview**, for both writes of a User
  too: the server's dry run saves nothing, and an answer with no operation
  reads as `no-op`. A profile without write permission gets cotctl's own
  preview, as before, and so does an update that names an AccessRole, a
  JobTitle, a Property, a PropertyType or, in a hierarchy, a user the same
  apply creates, which reads `would-update`. `apply --dir` without `-y` previews this way before it
  writes, so there an update reaches the server twice. A preview the server
  refuses is that document's error, and the dry run goes on to the next
  document, for the three kinds alike.
- **A User's hierarchy write pairs `companies[]` by `companyId` where the
  backend supports it:** every other company of the user travels by its key
  alone and stays as it is, and the profile company's entry carries only the
  lists the YAML changes; on older backends the write sends the user's whole
  `companies[]`, as before. Such a write never adds or removes a company
  membership, so a user with no entry for the profile's company gets its
  `(hierarchy)` line refused.
- **A PropertyType's `schemaNodes` pair by `key`**, and a node field the YAML
  omits keeps its stored value on any backend. Where the backend supports it,
  stored nodes that repeat a `key` or lack one stop the update, naming the
  stored node and how to fix it; older backends still take such an update, as
  before. The warning that a node the YAML names repeats its key, in the stored
  list or the YAML's, prints only on older backends, the only ones that write
  what it says. Without `-y`, `property-types apply` and `apply -f` ask the
  server's dry run for such an update before their prompt, so that warning, or
  the refusal as the document's `not applied` line, shows before you confirm.
- **Where the backend supports it, the server announces what an update sets
  off.** Saving a PropertyType's `schemaNodes` reports how many TaskGroups'
  schema it overwrites, and removing a User's AccessRoles how many Tasks and
  TaskGroups it may unsubscribe the user from. Each prints once, as a warning
  `-q` does not silence, and is a `warning`-severity entry of
  `destructiveChanges` under `--json`, so it never changes an exit code.
- **Where the backend supports it, a field the server does not store prints a
  warning** with its YAML name.
- **`users apply --json`, `jobtitles apply --json` and
  `property-types apply --json`** print one JSON object per result on stdout,
  as `routines apply --json` does: the `action`, the `ops`, `warnings` and
  `effects` the server sent, and for a failure an `error` with the `code` and
  `data` of the server's answer, when it carries them. A refusal of the whole
  file is one line naming the file.
  The prompts — a system JobTitle's code included — and every other line go to
  stderr. A password the YAML writes shows as `[REDACTED]` in a User's `ops`,
  there and under `apply --dir --json`.
- **JobTitle, PropertyType and User writes check the version cotctl read,
  where the backend supports it**, as Routine writes do. Once an answer of the
  run announced the check, each update carries the version of the entity as
  read before the prompt — the read behind the prompt of `jobtitles apply`,
  `property-types apply`, `users apply` and `apply -f`, the preview of
  `apply --dir` without `-y`, or under `-y` the write's own read — and a write
  that finds the entity changed since saves nothing: re-run the command. A
  User's hierarchy write checks the version its fields' write left, since
  every save restamps `modifiedAt`. An update sent before any answer announced
  the check — the first of a run whose prompt asked the server nothing, such
  as `users apply` — is not checked, nor is the update of an entity stored
  without `modifiedAt`, and against a backend without the check the later of
  two concurrent writes wins, as before.

- **`cotctl skills uninstall --no-mcp` keeps the MCP configuration without
  asking.** `skills uninstall --all` asks whether to remove the Cotalker RAG
  MCP configuration too; `--no-mcp`, the flag `skills install` already takes,
  keeps it and skips the question, so the command also runs without a
  terminal.
- **`validate --dir --remote` looks up on the server each PropertyType a
  Property or a Workflow names (R4), and each Property a Workflow's States or
  `initialState` name (R5), that the directory does not declare.** When the
  server has every one, active or not, R4 and R5 each give one PASS listing
  them; otherwise each one it lacks is a FAIL naming its file and where it
  sits, and the ones it has get no line. They are listed under
  `remoteResults` with `--json`. A missing profile stops the run before the
  lookup, and an empty `Remote` section says there is no PropertyType to look
  up either.

- **`logs pull --json` tells a `stage:<key>` the log does not have from a stage
  of the log that never ran.** The manifest gains `unknownStages`: by log id,
  only the logs asked for a key that is not one of their stages, each key bare
  (`"send"`). `emptyParts` lists the same key as `"stage:send"`; a stage key
  only there is a stage of the log that never ran, or any key, a mistyped one
  too, of a log that is not judged — one whose output is not valid JSON, or
  that stored no response of its run. `logs get --json` prints the key empty,
  since it stops on such a key instead. The warning on stderr is unchanged.
- **`property-types export` warns on stderr about an `arrayMax` stored as
  `null` on a list of files**, once per type, naming its nodes. The export
  still leaves every bound stored as `null` out of the YAML, so re-applying it
  keeps the `null`, which the webclient reads as a limit already reached,
  hiding the list's upload button. Writing a whole number greater than 1 as
  the node's `arrayMax` replaces it. The YAML is unchanged.

### Changed

- **An update the server refuses for its size, its content type or a key name
  now says what to do.** The size refusal names the limit and the measured
  size and suggests splitting the change across several applies, or making a
  change to a list that passes the limit on its own in the webclient; the
  content-type refusal says that something between `cotctl` and the API, such
  as a proxy, changed the request; and the key-name refusal says where the key
  sits in the YAML, so it can be renamed. `--json` is unchanged.

- **`surveys list -s` sends the text as written.** It used to drop every
  character outside letters, digits, `_`, `-`, `.`, `*` and spaces — accents
  included — so `-s "Revisión"` looked for `Revisin` and found nothing. The
  server now takes any character as literal text, trimmed, and matches a name
  that starts with it ignoring case and accents, or a tag that starts with its
  stored snake_case form: `-s "C++"` matches every tag that starts with `c`. A
  text made only of spaces lists nothing instead of every survey, with a
  warning on stderr and `[]` under `--json`. Needs a
  backend whose search takes any character: an older one answers a text with a
  character such as `(` or `/` with an error.
- **Finding a survey by `code` works on either backend.** Every lookup by
  code — `surveys get`, `surveys list --code`, `validate --remote` and the
  apply of a survey or a Workflow — now searches for any code first. When an
  older backend refuses that search, as it does a code with an accent, `(`,
  `)` or `/`, the lookup lists the surveys instead, as it always did for such
  a code.

- **An update the server refuses with an error code prints that code and the
  server's message in the text output too,** with what it refers to, where it
  printed a generic `Not found (HTTP 404)`. It holds for every kind whose
  updates the backend answers this way, `routines apply` included, and for the
  `message` of the `--json` line's `error`, whose `code` and `data` do not
  change. Neither do the exit codes, nor the line of an error the server
  answers without a code.

- **A state machine's `isActive: false` deactivates it after its states are
  written**, on any backend, rather than in its update, before them.

- **When the server refuses to save a `+table` text column whose `min` or
  `max` is above 1000, `surveys apply`, `apply -f` and `apply --dir` say what
  to do.** It happens when the YAML declares no `questions`: the apply sends
  back the questions the survey stores, where an older client could leave a
  column above 1000, so neither `validate` nor the dry run sees it. The error
  now ends with a hint: lower that column in the webclient's survey builder,
  or declare `questions` in the YAML. The exit code (`1`) and the `--json`
  shape do not change.
- **The `cotctl-export` skill warns that a survey storing such a column does
  not re-apply unchanged**: both formats export the value as is, and
  `validate` and `apply` refuse it until it is lowered to 1000 or less.

- **A `button` on any `exec` stage other than `onPlay` gets the same warning
  in both formats, and it says why:**
  `"button" is ignored: the webclient shows a button only on exec.onPlay, not on exec.<stage>.`
  The raw format said `button configuration in exec.<stage> will be ignored —
  only onPlay supports buttons`. It fires where it did, and now on a raw
  `exec.filter` too (see *⚠ Breaking changes*). `validate` still passes, and
  what the apply sends does not change: the raw format still sends such a
  button, except on `exec.filter`, and the simplified format sends none. A
  script that matches the old text must match the new one.
- **Without a terminal, every refusal that offers `-y` or `--yes` as the answer
  to a confirmation says to pass it only once a person has confirmed:** an
  apply, a `deactivate`,
  `schedules activate`, `routines test`, `profile delete`, `mcp remove`, a
  `login` that would overwrite a profile and a `logs pull` of more than one
  page. An apply says
  `Re-run with --dry-run to see what would change, and with -y to apply it once a person has confirmed it.`
  and the others end the same way with their own verb, such as
  `Re-run with -y to deactivate it once a person has confirmed it.` An agent
  reads the refusal from its own shell, and it is no longer told to go on
  without asking. The `login` and `logs pull` refusals, already in 0.17.0,
  said `Re-run with --yes to overwrite it, or …` and
  `Re-run with --yes to download them without asking.`: a script that matches
  those texts must match the new ones. Exit codes are unchanged.

- **A dry run under `--skip-remote-validation` says which checks it skipped**,
  once, in a warning on stderr that `-q` silences: identifiers, references
  (Survey, PropertyType, JobTitle, Property) and permission names, and that
  the apply still refuses a sub-Survey or an AccessRole name it cannot find,
  with exit `2`. It does so on `surveys apply`, `apply -f` and `apply --dir`,
  and the flag's help says the same. The verdict does not change: the dry run
  still says `Would CREATE` for a Survey whose sub-Survey or AccessRole the
  server lacks, which the apply refuses.
- **`properties deactivate` marks an inactive Property among the dependencies
  that block it, and says why it blocks.** The server lists a Property that
  references the one being deactivated whether it is active or not, and the
  refusal read as if an active one did. It still refuses, exit `1`, as the
  webclient's deactivate dialog does; now the line of such a Property ends in
  `(inactive)`, and the refusal says that the Property still names the one
  being deactivated, and that reactivating it would leave it naming an
  inactive Property.

- **The error `surveys apply`, `apply -f` and `apply --dir` print when the
  server versions a Survey in a way this cotctl does not send now says what to
  do instead:** a re-run fails the same way until the server is updated, and
  meanwhile the change can be made in the webclient's Survey editor. The exit
  code, and the `code` and `data` of the `--json` error, do not change.

- **The embedded skills describe an update by what it does** — what it keeps,
  what it refuses, and what `--dry-run` and `--json` show — and say where that
  depends on the backend. `cotctl-apply` lists the codes the server answers
  an update with, each with what it means and what to do.
- **The embedded skills name the updates the server does not merge, even where
  the backend supports it.** A YAML that reorders an SLA's `pb.stages` or a
  state's `next`, or lists a `target` twice in `next`, is written as on older
  backends: the result carries no `ops`, the write is not checked against the
  entity cotctl read, and `--dry-run` shows cotctl's own preview. A Survey
  update under `--legacy-replace`, or with a `+table` `columns` edit the server
  cannot merge, writes the whole survey: it deactivates the questions the YAML
  leaves out, and cotctl refuses a removed question listed again before sending.
  `cotctl-apply` names every stored list behind `STORED_KEY_CONFLICT`.
- **The embedded skills say when `--dry-run` is cotctl's own preview and when
  a write goes unchecked.** A profile without write permission gets cotctl's
  own preview, with a warning, of an update and of an activation or a
  deactivation, except a Schedule update, whose dry run gets, where the
  backend enforces it, the refusal its write would get, with exit `1`. An
  update sent before any answer of the run announced the check is not
  checked against the version cotctl read — for example the first of
  `apply --dir -y`, of `slas apply`, of a run whose prompt asked the server
  nothing for a JobTitle, a PropertyType or a User, or of a run under `-y`
  for a Workflow or a Survey, unless a Survey's remote check refused an
  identifier, which asks the server first — nor is one of an entity other
  than a Survey or a Schedule stored without `modifiedAt`.
- **`cotctl release-notes 0.16.0` prints the corrected 0.16.0 note**, under a
  line dated 2026-11-23: it no longer says how an update reaches the server.
  What 0.16.0 does is unchanged.

- **`property-types apply`, `apply -f` and `apply --dir` warn when a
  PropertyType update writes `schemaNodes: []` over stored nodes**, in the dry
  run and the apply: `[]` removes no node, since an update keeps every stored
  node the YAML leaves out, and the warning says to retire a node by declaring
  it with `isActive: false` and `isHidden: true` — the webclient's task table
  still shows a node that is inactive but not hidden. Before, such a YAML
  answered `No changes` and nothing else, although a written `[]` empties every
  other list. Nothing new is refused, and the exit code does not change.

### Fixed

- **`--legacy-replace-workflows` no longer says it wipes every field the YAML
  omits.** Its `--help` in `workflows apply` and `apply`, the warning it prints
  on stderr, the refusal of a Workflow that comes with `partial: true`, and the
  `cotctl-apply` skill now say what the write does: a field the YAML omits that
  a create fills in is sent with that default instead of the stored value —
  permission lists, bots, survey triggers, card labels and `requiredSurvey`
  come out empty, among others — while the other fields it omits are kept, and
  so is every state machine and state it leaves out. What the flag writes is
  unchanged.
- **A run without a profile names `$COTCTL_TOKEN`, the credentials it used,
  where it said `undefined`:** in the `Profile:` line of `validate --workflow`
  and of the preview `apply --dir` prints before its prompt, in that prompt,
  `… — Apply 1 change to $COTCTL_TOKEN?`, and when there is nothing to send, in
  `No changes to apply to $COTCTL_TOKEN — nothing will be sent.` With `-c`,
  they name that profile, as before.
- **Five messages carry one line of the server's error.** In a Workflow
  apply, the warning `Could not check whether a state machine of Workflow … is
  deactivated` and the error `Could not read … to compare a bot stage with its
  stored one`; in a Workflow's dry run, the error `Permission code validation
  skipped: catalog unreachable (…)`; in a Workflow's dry run and apply, the
  warning `Could not check the permission codes of the StartForms and
  transitions of Workflow … against the catalog: …`; in the apply of a
  Workflow, an SLA, a Schedule, a Routine or a Bot, the error `Could not load
  PBScript catalog for stage validation: …`. They carry its first line, such as
  `API Error 500: Internal Server Error` or `API Error 504: Gateway Time-out`,
  where they carried all of it, an HTML error page included, in the middle of a
  sentence or of the `N errors:` list.
- **Seven commands cotctl suggests copy as printed into a POSIX shell, such as
  bash or zsh.** The `schedules logs` line of `routines test`, the
  `Use with: cotctl surveys list -c <profile>` of `login` and the
  `cotctl login --profile …` suggested for a profile with no recorded email
  quote the profile; the one in the notice for a profile still on a user JWT
  quotes the profile, its `--url` and its `--subdomain`; the
  `Run: cotctl login --url … --subdomain …` printed when a profile's session or
  ApiToken expires, or its session cannot be refreshed, quotes its `--url` and
  its `--subdomain`; and the `Company mismatch` error of `login` quotes the
  `--subdomain` of the `cotctl login --url <url> --subdomain … --no-browser` it
  suggests and of the `use --subdomain …` it offers instead. Each value is
  quoted when that shell would read it otherwise: `'qa prod'`, where they
  printed `qa prod`. Windows `cmd.exe` reads those quotes as part of the value.
  That error also writes a control character in the subdomain the server
  answers as its `\uXXXX` escape, such as `\u001b`, where it printed the
  character itself.
- **`validate --workflow` writes a control character in the Workflow name of
  its header and in the detail of a check as its `\uXXXX` escape**, such as
  `\u001b`, where it printed the character itself. The header prints the
  display name the server stores for the Workflow, and a detail quotes what the
  server stores — Survey and AccessRole names, Property and permission codes,
  the email of the Workflow's bot User, the message of an error — and an escape
  sequence in either reached the terminal. A line break is written `\u000a`
  too, so the header and a detail stay on their line.

- **`schedules apply` and `apply --dir` accept the path the scheduler calls
  for a `cotalker` hook, and refuse an absolute URL there** (see *⚠ Breaking
  changes*). A hook with `api: url` still takes an absolute URL; the message
  now says so, and points a path there to `api: cotalker`.

- **Re-applying a survey export no longer erases a stored falsy value or fills
  in a nested default** — see *⚠ Breaking changes*.
- **`slas list` without `--state-machine` now warns on stderr about a Workflow
  whose state machines, or a state machine whose SLAs, could not be read**,
  naming each with its error, instead of leaving it out of the list without a
  word. It still exits `0`, and `--json` prints what it read. A Group that is
  not a Workflow is not named: its listing answers the same 500 as a refused
  permission, so cotctl reads its TaskGroup, and a 404 there is taken to mean
  it is not a Workflow. An active Workflow whose TaskGroup that read finds
  deactivated is named as such (`The TaskGroup of the Workflow "…" is
  deactivated, so its state machines cannot be read and its SLAs are not
  listed.`), not with the 500 — for a profile with `web-admin-read` or
  `web-admin-write`. To any other profile that read answers a deactivated
  TaskGroup with a 404 as well, so the Workflow is not named at all, as
  *Finding a deactivated TaskGroup takes `web-admin-read`* in the SLA YAML
  reference explains.
- **The not-found error of `slas get`, `slas export`, `slas list
  --state-machine` and `slas apply` now names a Workflow whose state machines
  could not be read**, with its error, since the state machine may be there,
  instead of saying only that it was not found or is deactivated. The exit code
  is unchanged.
- **An error of `slas list`, `slas get`, `slas export` or `slas apply`, and the
  error `slas export` names when it cannot read the Properties of the states,
  now print each control character as `\uXXXX`**, such as one in a Workflow
  code the server holds, instead of passing it to the terminal.

- **`workflows list --all` now lists the inactive Workflows**, which it left
  out: it sent no `isActive`, and the server then lists active Groups only.
  It now reads every page, 100 Groups at a time, and matches `-s` once they
  are all read.
- **`workflows list` now lists every active Workflow**: it asked for a single
  page of 200 Groups, which counts every Group of the Company, channels
  included, so a Company whose Workflows fell past the first 200 Groups lost
  them, and a server that takes fewer per page refused the request. It now
  asks for pages of 100 Groups — 50, 25 or 10 on a server that refuses 100 —
  until a page comes back short, as `--all` does, so the request changes from
  one `limit=200` to as many pages as there are active Groups, and `-s` is
  matched once they are all read. With up to 200 active Groups, the same ones
  are listed.
- **`workflows list` counts the state machines of a Workflow whose TaskGroup is
  deactivated**, which read as `0`: the count is its active state machines, as
  `workflows get` shows them.
- **`slas get`, `slas export`, `slas list` and `slas apply` look for a state
  machine on a server that refuses 100 Groups per page**, asking for 50, 25 or
  10 as `workflows list` does, instead of failing on the refusal; a Group the
  listing repeats on the next page is read once.

- **The compact diff's `...N more` counts the entries it hides**, which
  `--diff verbose` lists, instead of its lines: a hidden `+ questions[] ×3`
  counted one.

- **A create the server refuses says why.** A create of an AccessRole, a
  PropertyType, a Property, a JobTitle, a User, a Routine or a Workflow's
  Group asks the server for the reason of a refusal, which reached the
  terminal as `API Error 400: Bad request` alone: the first line of the error
  now carries it, such as `"code" is required`. Wherever the server sends that reason in
  place of its generic text for the status, the first line shows it and the
  `Debug:` line no longer repeats it, and a 400 worded as
  `Bad request (HTTP 400): …` no longer repeats `API Error 400` after it.
- **A request that gets no response says which one, and why.**
  `Error: fetch failed` now reads
  `Network error: <METHOD> <url> got no response (<cause>)`, the cause carrying
  the system code — `ECONNREFUSED`, `ECONNRESET`, `ENOTFOUND` — and the error
  of a write adds that it may or may not have been applied.
- **A session refresh that gets no response no longer asks for a new login.**
  It is reported as the network error it is, not as
  `Failed to refresh token … Run: cotctl login …`.
- **`surveys export --extract-scripts` without `-o` writes only the YAML to
  stdout.** The `Scripts extracted to …` line goes to stderr, so
  `> survey.yaml` no longer starts with a line that is not YAML.
- **`surveys export --help` names the default of `--format` once.** It read
  `simplified (default) or raw (default: "simplified")`.
- **The `cotctl-apply` and `cotctl-export` skills say the same**: the
  `Scripts extracted to …` line on stderr, the messages of a 400 and of a
  read-only field's 403, and `surveys get --json`.

- **`routines test --dry-run` prints only the payload on stdout, so
  `| jq` reads it.** The warning about real side effects and the lines around
  the payload go to stderr, and so do the line `-y` prints before it runs and
  the `Cancelled` of a confirmation left unanswered. The summary of a real run
  stays on stdout.
- **Control characters a document or the server writes reach the terminal
  escaped from more of `validate` and `apply`.** `validate` escapes them — a
  line break as `\u000a`, an ESC as `\u001b` — in every message of its
  cross-reference checks and of the checks of `--remote` (R1 to R7), the line
  naming a Survey it did not find included; the error text of a lookup that
  fails keeps its own line breaks. The line each document gets from `apply`
  and from every `<kind> apply` — its result, or
  `Error: <identifier>: <error>` — escapes an ESC and every other control
  character but the line break, and so does the error of `apply` or `validate`
  for a file the YAML parser refuses, which quotes the file. A line break they
  escape only in the identifier they name, in the text of a server's error
  message — escaped where cotctl reads it, so `--json` carries it escaped too
  — and in a Workflow's permission code or `initialState` that a refusal
  quotes; any other value a message quotes keeps its line breaks. A line break
  forged a line of its own, such as a `✓ PASS`, and an ESC sequence recoloured
  the lines after it. An identifier or a `kind` was already escaped in
  `validate` and in the dry run of `surveys apply`.
- **The dry run names the key that changes in a map too long to show
  inline**, such as a slot of `cardLabels` or a node of a Property's
  `schemaInstance`: one line per key, under `--diff` `compact` and `verbose`
  alike, where it printed `{2 keys} → {2 keys}`. The `diff` field of `--json`
  does not change.
- **Two values the dry run would shorten alike show where they first
  differ**: whole when they fit on the line, and otherwise the same stretch of
  each around their first difference. Two `permissions` lists whose codes
  differ past their first 20 characters, which read
  `["<flow>:start-..."] → ["<flow>:start-..."]`, now show whole, since they
  fit on the line.

- **The errors of a State's update name the State by the codes of its state
  machine and its Property**, as `State {"stateMachine":"sm_po","property":"po_draft"}`,
  where they named it by the `_id`s of both. They are the error of a stored
  transition the update cannot pair (`STORED_KEY_CONFLICT`), whether the
  server refuses it or cotctl finds it before sending; of a version the server
  says changed since cotctl read it (`VERSION_MISMATCH`); of an
  `AMBIGUOUS_KEY`, whose list keeps each State's own `_id` beside its codes;
  and of an answer that does not say what the server did with the update. The
  `data` of `serverError` in `--json` stays as the server sent it.
- **So do the errors of a state machine's update and of a Workflow's
  TaskGroup**, naming the TaskGroup by the Workflow's `nameCode`, as
  `StateMachine {"taskGroup":"po_flow","code":"sm_po"}` and
  `TaskGroup {"group":"po_flow"}`, where they named it by its `_id` and the
  TaskGroup by its Group's: a version the server says changed since cotctl
  read it (`VERSION_MISMATCH`), an `AMBIGUOUS_KEY`, whose list keeps each
  match's own `_id`, and an answer that does not say what the server did with
  the update.

- **A `cotctl login` that the company check refuses or that you cancel no longer
  leaves an ApiToken behind.** The browser and `--no-browser` flows minted the
  token first and compared its company with `--subdomain` afterwards, so a
  company mismatch, a `n` to *Save the profile with an unverified company
  label?*, or a run with no terminal to ask on left an active token that no
  profile referenced — and could already have deactivated the token the same
  user had minted on the same machine, which an existing profile may still hold.
  Both flows now read the company back with the session they sign in with,
  before any ApiToken is looked up, deactivated or created: a refused or
  cancelled login mints nothing, leaves existing tokens as they were and has
  nothing to revoke. It still exits `1` with the same messages, and `--token` and
  `--paste-token` are checked as before, against the token they supply.

- **`workflows export` leaves the root `isActive` out when the Group is active
  and its TaskGroup deactivated**, and says so on stderr: the root writes both,
  so `true` would reactivate the TaskGroup when the export is applied, and
  `false` would deactivate the Group. Where the backend supports it, applying
  that export as is is refused before any write, with exit `2`: `The TaskGroup
  of Workflow "<code>" is deactivated, and while it is the server writes neither
  it nor its state machines and states. Declare isActive: true at the workflow
  root to reactivate it — the Group too.` Adding `isActive: true` at its root
  applies it, reactivating the TaskGroup.

- **`validate` and the dry run no longer approve a raw Survey whose
  `exec.filter.filter` does not parse, or whose exec button the server
  refuses** (see *⚠ Breaking changes*).
- **Keys misplaced inside `filters[]`, `personFilter` or `options[]` are
  warned about** instead of vanishing from the write (see *⚠ Breaking
  changes*).
- **A Survey exported with a `property` Question whose PropertyType was never
  chosen passes its own `validate`** (see *⚠ Breaking changes*).
- **The button-theme warning names only `white`**, the one theme the
  webclient does not offer (see *⚠ Breaking changes*).
- **`validate` and every apply no longer crash on malformed `options` or
  `property` filters** (see *⚠ Breaking changes*).
- **The dry run and the apply no longer refuse a `COTProperty` reference to a
  Property an earlier document of the same file creates** (see *⚠ Breaking
  changes*).
- **The dry run of `apply --dir` no longer passes a `COTProperty` or a
  JobTitle's `elements` naming a Property an earlier file sets to
  `isActive: false`** (see *⚠ Breaking changes*).
- **`validate` and the dry run no longer approve list bounds that a
  PropertyType create then fails on** (see *⚠ Breaking changes*).
- **`validate` and every apply no longer approve a list bound that is not a
  whole number, or is negative**, which every Property of the type then
  failed on (see *⚠ Breaking changes*).

- **No cotctl command hangs without a terminal any more.** With stdin open and
  no TTY — an agent, a piped script — an apply, a `deactivate`,
  `schedules activate` or `deactivate`, `routines test`, `profile delete`,
  `mcp install` or `remove`, `skills install` or `uninstall --all`, or a
  `login` that had to ask printed its question and waited forever; with stdin
  closed, an apply or a `deactivate` exited `1` right after its question with
  no message. Each now fails at once and names what to pass, and every
  refusal — `cotctl login`'s included — says what cotctl checks: stdin,
  stdout, stderr and `CI` (see *⚠ Breaking changes*).
- **`schedules list -l` no longer replaces an invalid limit without a word**
  (see *⚠ Breaking changes*).
- **Check P2 of `validate --workflow` says which field it reads and what it
  expects**: a failing form "holds none of the Manager role's `"<prefix>:"`
  permissions in permissionsV2", the prefix being the `nameCode` with `-` for
  `_`. It said `missing Manager permissions`, so a form naming the Manager
  AccessRole in `permissions`, which P2 does not read, failed with no hint.
  When the Manager role grants no permission with that prefix, P2 says so.
  Status and exit code are unchanged.
- **N5 and N6 of `validate --workflow` no longer list the Task asset
  Properties** (see *⚠ Breaking changes*).
- **The text dry run of `routines apply` names each field an update changes**,
  under its `Would UPDATE` line and as the YAML names it
  (`~ body.stages[key="s1"].data.data.limit: 10 → 20`), after a `(N changed)`
  line that replaces the ` with N change(s)` it printed. `--json` is
  unchanged.
- **A data-loss advisory that names a kind's own apply command, such as
  `workflows apply`, stops `apply` too**, with `-f` or `--dir`: the check runs
  before the YAML is read, so it stops `apply` whatever the file holds.
  `COTCTL-2026-001` names both, so nothing changes for it.
- **`validate --dir` no longer fails a Property or a Workflow whose
  PropertyType, or a Workflow whose States' Property, is only on the server**
  (see *⚠ Breaking changes*).
- **`validate --dir` no longer passes a later reference to a Property an
  earlier file or document deactivates**, which the dry run refuses (see
  *⚠ Breaking changes*).
- **The dry run and the apply no longer pass a `COTProperty` naming a Property
  an earlier document of the same file deactivates**, which the write stored
  (see *⚠ Breaking changes*).
- **A `button` on a stage other than `onPlay` is named instead of dropped**,
  in the simplified format and on a raw `exec.filter` (see *⚠ Breaking
  changes*).
- **`--skip-semantic-validation` no longer lets a missing or malformed
  `options`, `filters` or `personFilter` crash the apply, or send a
  `personFilter` that names no `allow`** (see *⚠ Breaking changes*).
- **`validate` no longer approves an option without a `label`** (see
  *⚠ Breaking changes*).

- **`validate --remote` no longer passes a `partial: true` Workflow the dry
  run refuses**: one whose Workflow is not stored, or that names a Survey the
  server does not have (see *⚠ Breaking changes*).
- **`validate` and every apply no longer refuse a PropertyType, Property or
  JobTitle update without `display`** (see *⚠ Breaking changes*).
- **The dry run no longer approves a list bound changed on a stored schema node
  that a backend enforcing the rule refuses**: a bound on a node that is not a
  list, or an `arrayMax` of 1 or less (see *⚠ Breaking changes*).
- **Re-applying a raw export of a Survey created in the simplified format
  changes nothing when the server merges the update**: it no longer writes
  `isReadOnly: false` into its title Questions (see *⚠ Breaking changes*).
- **Re-applying a simplified export no longer erases an empty
  `exec.filter.filter`** (see *⚠ Breaking changes*).

- **The `--dry-run` of `workflows apply`, `apply -f` and `apply --dir` names
  the states of a transition by their code**, as the YAML does. A Workflow
  update that adds or edits a transition — a `partial: true` one included —
  printed `next[target="<_id>"].canChange` and the `next` list as the `_id`s
  the server stores, so three targets read `[3 items]`; it now prints
  `next[target="po_done"].canChange` and `["po_review", "po_done"]`, under
  `--legacy-replace-workflows` too. The `diff` of `--json` names them by their
  code in the same places, and a target no stored state answers to stays as
  written. What the apply sends does not change.
- **So do the warnings and the errors of a State's update where the backend
  pairs `next` by `target`**, in the dry run and in the apply. The warnings: one
  the server points at a
  transition by its `target`, such as a value already invalid before the
  update or a field it does not store; an operation the server announces that
  the local diff did not predict; and a predicted change the server does not
  announce. The errors: a violation the server reports at a transition, and a
  target the stored `next` repeats, which stops the update whether the server
  refuses it or cotctl finds it before sending (`STORED_KEY_CONFLICT`). The
  `ops` and `warnings` of `--json`, and the `data` of its `serverError`, stay
  as the server sent them, with its `_id`s.

- **Re-applying a Survey export in the other format changes nothing**: the raw
  export of a Survey created in the default format, and the default-format
  export of a Survey a raw apply rewrote, read `No changes` in the dry run and
  send nothing, where the first erased each `required: false`, empty `exec` and
  empty translations and the second wrote them back (see *⚠ Breaking changes*).
- **The dry run of a Survey update the server merges names every field it
  sends, and no other**: it no longer lists a stored field the server keeps,
  and no longer prints `Would UPDATE` without naming a field (see *⚠ Breaking
  changes*).

- **`slas list` no longer ignores `--task-group` when `--state-machine` is not
  given** (see *⚠ Breaking changes*).

- **The refusal of a `textinput` column of a `+table` whose `min` is above its
  `max` gives the real reason.** `validate` and the apply said the webclient
  could not fill the cell with any text. The server stores such a column, but
  its `min` is never usable as written: an older webclient or server refuses
  every non-empty cell, and a newer one lowers the `min` to the `max`. The
  `cotctl-surveys` skill gives the same reason. The refusal, its exit codes
  and the `--json` shape do not change.

### Docs

- **The `cotctl-apply` skill and the troubleshooting page name four more
  server error codes.** `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE` and
  `SELECTOR_MISMATCH`, each with what it means and what to do, and
  `INVALID_BODY` on every kind, not only on a Schedule: a key name such as
  `__proto__`, which the server refuses at any depth, is renamed in the YAML.
- **A PropertyType's `hidden` is described by what it does.** The server
  stores no visibility flag: `hidden: false` sends a field it drops, and the
  webclient's PropertyType form reads a type without `viewPermissions` as
  hidden. So an update that writes `hidden: true` without a `viewPermissions`
  list hides the type, where the references said it left a visible type
  visible. The `cotctl-properties` skill and the PropertyType references say
  so. The references and the examples also say what hiding takes away: the
  webclient's Database section, the only listing that filters by
  `viewPermissions`, stops listing the type, while the PropertyType admin
  screen and the pickers in forms do not filter by them.
- **The PropertyType references and examples say `viewPermissions` and
  `propertyImportPermissions` take permission codes**, such as
  `office-locations:view`, matched against the user's permission codes, not
  AccessRole names; they used `Admin` and `"Human Resources"`. The
  AccessRole reference no longer lists PropertyType among the kinds that name
  roles.
- **`--json` is described as redacting a User's password only.** The
  `cotctl-apply` skill and the `apply` and `schedules` references say that
  every other value of `ops` and `diff`, a stage's `data` among them, prints
  as the update writes it.
- **The Workflow references no longer promise a warning for a deactivated
  state machine whose only difference is its `propertyType`.** The apply does
  not compare that key, so such a state machine reads `unchanged`, with no
  warning, and the change is not sent.
- **The skills and references say "where the backend supports it"** for what
  they used to tie to "current backends", which changes meaning with time.

- **`cotctl release-notes 0.17.0-C6` names the exit code of a
  `taskExportPermissions` code no AccessRole grants, `2`, and the apply under
  `-y` that refuses it too, while the permission catalog can be read.** It
  also names the exit code of a value that is not a list of codes: `1`, or `2`
  in a `partial: true` Workflow.

- **The `cotctl-workflows` skill and the `ESMCode` reference no longer say the
  `src` of a `CCJS` stage escapes COTLang.** On COTLang v2, the default engine,
  the `src` of a `CCJS` stage is parsed as an `ESMCode` one is, so a `||` cuts
  it too; only COTLang v3 leaves either as written.
- **The `cotctl-bots` skill, the Bot YAML reference and the
  `bot-with-survey-command` example no longer say that cotctl sends
  `parametrizedBot.version: 'v3'` on create.** cotctl sends the version as
  written and adds none, so a Bot created without one runs on COTLang v2, as the
  new `|` warning of `bots apply` says. Only an SLA's `pb.version` gets `v3` on
  create.

- **A CI login does not need `--allow-unverified-company` on most environments,
  as the 0.12.0 notes said.** They gave as the reason a token whose user cannot
  read `GET /api/companies/:id`, but that route needs an authenticated token and
  no permission, so no token is refused it for its permissions — not even one
  restricted to a few permissions. The company check cannot conclude only when
  that request fails or answers no company; that is when
  `--allow-unverified-company` keeps a run without a terminal from stopping, at
  the cost of a label nothing verified. The CI recipe of `cotctl login` no
  longer passes it.

- **The embedded skills describe the new checks.** `cotctl-surveys` lists the
  button themes the webclient offers, and says that option labels and values
  are strings and that `propertyType: null` warns. `cotctl-properties`,
  `cotctl-apply` and `cotctl-workflows` say that a `COTProperty` may name a
  Property an earlier document of the same file creates; `cotctl-properties`,
  `cotctl-apply` and `cotctl-jobtitles`, that one the same `apply --dir`
  creates or sets inactive fails. `cotctl-properties` gives the list bounds
  the apply refuses on a node it creates, and that `validate` warns (`S8`);
  and that a bound that is not a whole number, or is negative, fails `validate`
  (`S3`) and every apply, on any node.

- **The embedded skills describe the new behavior.** `cotctl-apply`,
  `cotctl-bots`, `cotctl-jobtitles`, `cotctl-routines` and `cotalker-docs` say
  what a command does without a terminal. `cotctl-apply` says that X2 to X5
  only warn, what `--remote` looks up for them (R4 and R5) and what X8 checks;
  `cotctl-workflows`, that X3 to X5 only warn and that R4 and R5 fail a code
  neither the server nor the directory has; and `cotctl-upgrade`, that X1 to
  X7 only warn. `cotctl-apply`, `cotctl-properties` and `cotctl-workflows` say
  that a `COTProperty` cannot name a Property an earlier document of its own
  file deactivates.
  `cotctl-workflows` says which field P2 reads and that N5 and N6 only count
  the Task asset Properties; `cotctl-routines`, that the text dry run names
  each field an update changes; and `cotctl-surveys`, that only the
  simplified format holds an `onPlay` button's `debounceTime` to 1000 ms.
- **The Survey reference says `permissionsV2` takes permission codes**, such as
  `ordenes-compra:start-form`, not AccessRole names; it described an array of
  roles.
- **The Survey validation reference puts the minimum `debounceTime` of an
  `onPlay` button where it is checked**: the semantic validation of the
  simplified format, on a Question and on a `+table` column. It listed it
  among the schema checks both formats run, although the raw format and the
  server take any number.
- **The example output of `validate --dir` is what the command prints**: a
  check's line shows its message without its ID, which `--json` carries; X1
  is listed; and the totals match the lines, with and without `--remote`.

- **The embedded skills follow the changes.** `cotctl-workflows` says that
  `validate --remote` looks up the stored Workflow a `partial: true` Workflow
  edits and the Surveys it names;
  `cotctl-properties`, that the `display` of a PropertyType or a Property is
  required only to create it (`S9`), that a list bound an update changes on a
  stored node meets the rule a create does, and that an inactive Property still blocks
  `properties deactivate`, as in the webclient; `cotctl-apply`, that a dry run under
  `--skip-remote-validation` says which checks it skipped; `cotctl-jobtitles`,
  that a JobTitle's `display` is required only to create it; and `cotctl-export`
  illustrates the compact diff of a first raw re-apply with an entry such a
  re-apply still shows, instead of one for `isReadOnly`, which no longer
  changes.

- **`cardLabels` are the webclient's Tags 1 to 5.** The Workflow reference and
  the `cotctl-workflows` skill say that the webclient's editors show the five
  slots as the fields Tag 1 to Tag 5, and that a slot holds a PropertyType
  code, never the text of a label: `status1: Monto` fails the apply and its
  `--dry-run` with `PropertyType "Monto" not found`.
- **An empty `arrayMax` is not "no limit" for the webclient, and a number
  validator cannot be removed.** The schema node reference and the
  `cotctl-properties` skill say that a list of files whose `arrayMax` is
  stored as `null` hides the upload button in a Task and a collection element,
  that the webclient's PropertyType admin and a Workflow's data model are what
  store that `null`, that `validate --workflow` (`T5`) and
  `property-types export` warn of it, and that writing the limit brings the
  button back. They
  also say that `min`, `max`, `arrayMin` and `arrayMax` can be changed but not
  removed, where the docs said validators can be changed freely: a YAML that
  leaves one out keeps the stored value, and `null` fails validation.
- **The `workflows scaffold` tutorial adds a StartForm.** The scaffold writes
  no Survey; the tutorial shows one that starts the flow's tasks, with
  `permissionsV2: ["ordenes-compra:start-form"]` — the field the `P2` check of
  `validate --workflow` reads, where a Survey's `permissions` names
  AccessRoles — and the state machine's `requiredSurvey` that names it.
- **The tutorial's PropertyType example validates.** Its form fields wrote
  `validators` as a list, which `cotctl validate` refused with
  `expected object, received array`; they now write it as a mapping,
  `required: true` inside it.
- **Why a raw survey export can fail its own `validate`.** The server stores a
  `+table` column's `exec` without parsing it, and the raw format refuses one
  that does not parse in any stage. The raw editing practices say how to
  re-apply such an export: fix the `exec`, or export the survey simplified,
  which refuses it only in `preload` and `validate`.
- **`cotctl release-notes 0.17.0-C5` and the `--legacy-replace-workflows`
  reference say everything the flag replaces when the YAML leaves it out**,
  beyond `taskExportPermissions`: the other permission lists,
  `hideClosedAfterDays`, `weight` and the Group's `isActive`; a state machine's
  `requiredSurvey`, card labels, `allowedExtensions` and asset `property`; a
  state's survey triggers and subtask; and the `requiredSurvey`, `permissions`
  and bots of each transition the YAML lists, whose `canChange` goes back to
  `manual`. A transition's `permissions` it drops raise no destructive finding,
  so `--fail-on-destructive` does not stop on them — in any mode, as the exit
  code and `apply` references and the `cotctl-apply` skill now say too.
- **The `cotctl-surveys` and `cotctl-workflows` skills name three traps of a
  Survey's `exec`.** A `validate` that writes, with `SET_RESPONSES`, a question
  its own `context` reads is cut by the webclient
  (`Cyclic survey change cascade cut`), which `validate` and every apply warn
  about by default; in the browser the webclient keeps the Surveys it has
  loaded in memory and answers `property#channel` from a 10-second cache, so a
  test after an apply or a bot's write needs a freshly loaded page, while the
  mobile app's offline copy of the Surveys does not refresh on a reload; and a
  Workflow bot that saves to the
  Property a `preload` reads gets a 403 unless its bot User holds
  `admin-properties-write`. The exec contexts reference carries the cache note
  too.
- **A `|` in the `src` of a `CCJS` or `ESMCode` stage.** The CCJS and COTLan
  references, and the `cotctl-routines`, `cotctl-workflows` and `cotctl-bots`
  skills, say that COTLang v2, the default engine, splits the `src` on `|`, so
  a `||` empties it and the stage fails with `"src" is required`; that a
  ternary avoids it; and which commands warn: `validate` for a Workflow's bots
  (`S10`), and the dry run and the apply of every kind with a bot. The ESMCode
  reference points to the same warning.
- **What `P4` checks.** The `validate` reference, the bot User guide, the
  `cotctl-workflows` skill and the `JPProperty` and `PBUpdateProperty`
  references describe the check the way its `Added` entry does: those two
  stage types in the Workflow's own bots, run by `validate --workflow` only.
  The `PBCreateProperty` reference says that `P4` does not check that stage.
- **The `cotctl-workflows` skill lists `S10` and `S11` among the offline checks
  of `validate --dir`**: a `|` in a script `src` on COTLang v2, and a
  `maxIterations` above 10000, both warnings.

- **The embedded skills follow the change.** `cotctl-surveys` says that an
  update writes no default where the stored survey or question holds no value
  — a create, `--legacy-replace` and a new question still get it — and that
  the first re-apply of an export of a survey built in the web app can still
  send an update; `cotctl-export` says which fields a raw question keeps, and
  illustrates the compact diff of a first raw re-apply with the reset it still
  writes, `- questions[].command.resetIdentifiers ×3`. The hint a refused
  default-format export prints says that the first raw apply can still write
  an update.

## 0.17.0 — 2026-11-14

The headline is **keeping your YAML and your Claude Code skills in step with `cotctl`**. A new command, `cotctl release-notes`, prints what each version from 0.10.0 on changed for YAML files, entry by entry, and a new embedded skill, `cotctl-upgrade`, uses those notes to bring a repository of YAML up to date with the installed `cotctl`: it proposes the changes and checks them with `validate` and `apply --dry-run`, and never applies anything. And the skills `cotctl skills install` installed now follow the `cotctl` that runs them: before every command, `cotctl` updates the ones behind its version and leaves alone the ones you edited since it last wrote them. A skill installed by 0.16.0 or earlier carries no record of what `cotctl` wrote, so the first command copies it to `~/.cotctl/skills-backup/<date>/` and rewrites it, edited or not, unless its files already match.

The rest of the release adds `taskExportPermissions`, which says who may export a Workflow's Tasks; sends a table's text column that leaves out `max` with 1000 instead of 5000 in the simplified format, and refuses one whose `min` is above its `max`; stops `apply --dir` and `validate --dir` from reading hidden folders and `node_modules`; points every warning about a legacy Survey key at the release-note entry that explains it; and makes `validate -f --json` print JSON. Read *Breaking changes* before the first run on 0.17.0; the *Migration* checklist at the end of this section lists the main steps.

### ⚠ Breaking changes

Grouped by theme. Each group says who it affects and what to do.

#### `apply --dir` and `validate --dir` skip hidden files and folders and `node_modules`

They used to read every `.yaml` and `.yml` file at any depth, so in a repository with the `cotctl` skills installed locally they also read the example YAMLs under `.claude/skills/`: the preview listed them, and with `-y` they joined the batch, most often failing it. Below the directory you pass, a file or folder whose name starts with `.` — such as `.git/`, `.claude/` or `.gitlab-ci.yml` — and `node_modules/` are now skipped, without a message. The directory you pass is read even when its own name starts with `.`.

- **Who this affects:** anyone who keeps YAML they apply with `--dir` in a hidden file or folder, or below a `node_modules` folder, inside the directory they pass.
- **What to do:** move the YAML into a folder whose name does not start with `.`, and drop a leading `.` from its file name. To keep it where it is, pass that folder itself to `--dir` — the hidden folders below it are still skipped — or pass the file to `-f`, of `cotctl apply` for the kinds it takes or of its kind's own `apply` command, such as `cotctl routines apply -f <file>`; validate it the same way, for the kinds `validate` takes. Nothing reports a skipped file, so compare the files `apply --dir <dir> --dry-run` lists with the YAMLs you meant to apply. Leave the example YAMLs of a local skills install where they are.

#### A table's text column: `max` defaults to 1000, and a `min` above the `max` is refused

- **In the simplified format, a `textinput` column of a `+table` that leaves out `max` is sent with `max: 1000`**, where it was sent with 5000. A standalone `textinput` question keeps 5000, and the raw format still sends a column as written. So the first apply of an unchanged YAML over a column stored with 5000 lowers it to 1000 — `Would UPDATE` in a dry run, with the column's `max` in the diff — and the applies after it change nothing.
- **`surveys export` leaves out a text column's `max` only when it is 1000**, and writes any other value, 5000 included, so re-applying an export made with this version, on a server without the 1000-character cap, keeps the column as stored. An export made with an earlier `cotctl` leaves out the 5000 a column stores, so its first apply lowers the column to 1000; an export made with this version, applied with an earlier `cotctl`, writes 5000 again.
- **`validate` and every apply, `--dry-run` included, refuse a `textinput` column of a `+table` whose `min` is above its `max`** — in the simplified format, above the 1000 the column is sent with when it leaves out `max`. The server stored such a column, but its `min` is never usable as written: an older webclient or server refuses every non-empty cell, and one that applies the 1000-character cap lowers the `min` to the `max`. `validate` fails with exit `1`, and every apply refuses the Survey with exit `2` before writing it, naming the column. The simplified format reads a quoted `min` or `max` as the number it spells, as the server does; a raw-format column without `max` is sent without one and is not compared. Neither the webclient's survey builder nor the server compares the two, so `validate` and every apply refuse whole the export of a Survey that stores such a column, even when the change being applied does not touch the table. It is a semantic check, so `--skip-semantic-validation` turns it off.

- **Who this affects:** anyone who applies Survey YAML with a text column in a `+table` — above all a simplified one that leaves out `max` while its answers can run past 1000 characters, and any whose `min` is above its `max`, written by hand or exported as stored.
- **What to do:**
  - Nothing, for a column whose answers fit in 1000 characters. A longer text belongs in a standalone `textinput` question, which keeps its 5000.
  - A server that caps a table's text column at 1000 characters refuses a `min` or `max` above 1000, which this version still accepts: to apply the YAML there, lower it to 1000, or move the longer text to a standalone `textinput` question. A webclient whose survey builder applies the same cap marks such a column invalid and limits its cells to 1000 characters. An answer already stored with a cell over 1000 characters still shows, but editing it in the webclient needs that cell shortened.
  - Fix a column refused for its `min` by lowering the `min` to its `max` or below — to 1000 when it declares no `max` — or, for a `min` of 1000 or less, by raising the `max` to it. That includes a column exported as stored.

#### `--legacy-replace-workflows` empties a `taskExportPermissions` the YAML leaves out

`taskExportPermissions` (see *Added*) is a sixth permission list of a Workflow. Under `--legacy-replace-workflows`, a YAML that declares a root field besides `kind`, `id`, `nameCode` and `stateMachines` but leaves this one out empties the stored list, as it empties the other five permission lists the YAML leaves out: the flag builds the update without the stored values. Every Workflow YAML written for an earlier `cotctl` leaves it out, so one that declares any of those other root fields, applied with the flag over a Workflow whose list holds codes — such as one set in the webclient — empties it; a YAML with no root field besides those four does not write the Workflow's lists. The dry run reports the emptied list as a `danger` finding, so `workflows apply --dry-run --fail-on-destructive` exits `2` over a Workflow that stores one.

- **Who this affects:** anyone who applies Workflows with `--legacy-replace-workflows`.
- **What to do:** declare `taskExportPermissions` in the YAML to keep the list, or apply without the flag, which keeps what the YAML leaves out.

#### The installed Claude Code skills update before every command

Before every command, `cotctl` now updates the Claude Code skills it installed — globally and in the `.claude/skills/` of the current directory — and adds `cotctl-upgrade` where `cotctl-*` skills are installed. *Added* describes what it rewrites and what it leaves alone.

- **Who this affects:** repositories that commit `.claude/skills/` — the first command a new `cotctl` version runs there can leave the skill files and `.cotctl-manifest.json` changed, which fails a CI step that requires a clean tree — and anyone who edited a skill installed by 0.16.0 or earlier: the first command of 0.17.0 rewrites it, after copying it to `~/.cotctl/skills-backup/<date>/`.
- **What to do:** carry your edits over from that copy in `~/.cotctl/skills-backup/<date>/`, then commit those changes; or set `COTCTL_NO_SKILLS_REFRESH=1` to turn the check off where a clean tree is required.

#### Warnings about legacy Survey keys

- **They no longer start with `[cotctl deprecation]`.** `hint`, `api`, `translations.hint` and `personFilter.allow: no_filter` are still accepted and sent under their current names, but each warning now names the question or the `+table` column and ends with the release-note entry that explains it: `questions[identifier=plate].hint: "hint" is deprecated: write "help" (cotctl release-notes 0.10.0-C19)`. Every new line contains `(cotctl release-notes `. Every apply prints them on stderr, and so does `validate -f` without `--json`; `validate --dir` puts them in its report — on stdout, or in its `--json` output — and `validate -f --json` in its JSON document. The `subtype: long_text` warning, and `validate`'s advice to drop `hint` or `api` when `help` or `source` is also set, take the same form.
- **Under `validate --dir`, a file that writes one of those forms is a WARN where it was a PASS**, with one `M1` issue per form, so `summary` counts it under `warn`. The exit code does not change. Under `validate --dir --json`, the `subtype: long_text` warning and the advice to drop `hint` or `api` come as `M1` issues with a `note`, where they were `S4` issues.
- **`--skip-semantic-validation` no longer silences any of them**, in `validate` or in any apply; it used to silence the `subtype: long_text` warning and the advice to drop `hint` or `api`. **In an apply, `-q` now silences them**, where the `[cotctl deprecation]` lines printed regardless.

- **Who this affects:** scripts that search stderr for `[cotctl deprecation]`, pipelines that read `validate --dir`'s verdicts or its `--json` issues, and anyone who relied on `--skip-semantic-validation` to silence these warnings.
- **What to do:** replace each legacy form with the one its warning names — `cotctl release-notes <id>` prints the entry, with the YAML before and after. Match `(cotctl release-notes ` where a script matched `[cotctl deprecation]`, and expect `M1` where it read `S4` for those two warnings. A pipeline that keeps a legacy form on purpose can silence the apply's warnings with `-q`.

#### `validate --skip-semantic-validation` is for Surveys only

`validate` now refuses `--skip-semantic-validation` on a file or a directory that holds a kind other than Survey, as `apply` does, with the same error — `--skip-semantic-validation / --skip-remote-validation are Survey-only.` — and exit `1`. `validate -f` used to accept the flag on any kind and ignore it. On Surveys, `validate --dir --skip-semantic-validation` now skips their semantic checks, as `apply --dir` does; it used to run them anyway, so `validate --dir` could fail a directory the apply passed.

- **Who this affects:** pipelines that pass `--skip-semantic-validation` to `validate`.
- **What to do:** remove the flag, or validate the Surveys on their own.

#### `cotctl skills`: three changes a script may rely on

- **With `CLAUDE_CONFIG_DIR` set, `--global` uses `$CLAUDE_CONFIG_DIR/skills/`**, so skills installed before under `~/.claude/skills/` stop showing in `cotctl skills list` and `uninstall` (see *Fixed*).
- **`install` and `uninstall --all` exit `1` where a newer `cotctl` wrote the scope's record**, `.cotctl-manifest.json` — and `install` also where it cannot be read — installing or removing nothing. `cotctl skills uninstall <name>` still removes a single skill there.
- **`install` and `uninstall` report their errors in English**, and a file an install cannot write is named with its error code, as `skills update` names it: `.claude/skills: could not install the skills (EACCES on .claude/skills/cotctl-apply/SKILL.md)`.

- **Who this affects:** scripts that run `cotctl skills`, and anyone with `CLAUDE_CONFIG_DIR` set.
- **What to do:** with `CLAUDE_CONFIG_DIR` set, run `cotctl skills install --global` again, and delete the old copies under `~/.claude/skills/` by hand. After an exit `1` caused by a newer `cotctl`'s record, run `cotctl update` and install or uninstall again. Update any match on the old error text.

#### Exit codes

These cases change:

| Command | Case | Was | Now |
|---|---|---|---|
| `validate -f`, `validate --dir` | `--skip-semantic-validation` on a file or a directory that holds a kind other than Survey | The flag was accepted and had no effect | `1`, with `--skip-semantic-validation / --skip-remote-validation are Survey-only.` |
| `validate`, every apply, `--dry-run` included | A `textinput` column of a `+table` whose `min` is above its `max` — in the simplified format, above 1000 when it leaves out `max` | `0`, and the server stored it | `1` from `validate`; `2` from every apply, before the Survey is written |
| `cotctl skills install` | The skills directory's record was written by a newer `cotctl`, or cannot be read | `0`, installed | `1`, nothing installed |
| `cotctl skills uninstall --all` | The skills directory's record was written by a newer `cotctl` | `0`, removed | `1`, nothing removed |
| `cotctl skills uninstall <name>` | A name that is a path, such as `../skills-old` or `cotctl-apply/references`, or that starts with `.` | `0`, and it deleted that folder | `1`, nothing deleted |

A file that writes a legacy Survey form keeps its exit code: under `validate --dir` it is a WARN where it was a PASS. The new `cotctl release-notes` and `cotctl skills update` commands have exit codes of their own; see *Added*.

- **Who this affects:** any script or pipeline that branches on `$?`.
- **What to do:** re-check each row your scripts rely on.

### Added

- **The Claude Code skills installed with `cotctl skills install` follow the `cotctl` that runs them.** Before every command, `cotctl` checks the global skills and the `.claude/skills/` of the current directory, and brings the ones behind its version up to it.
  - **A skill nobody edited is rewritten.** An edited one is left as it is, and named with the command that replaces it at each new version that ships for it something other than what `cotctl` last wrote there. A symbolic link in place of a file or folder inside a skill counts as an edit, since `cotctl` never writes or deletes through one.
  - **A skill's folder that is itself a symbolic link** is followed only when what it leads to holds a `SKILL.md` and, for a project's `.claude/skills/`, lies inside that folder too, since a cloned repository can bring the link along. Any other is left as it is and recorded as removed; `cotctl skills install <name> --local` replaces with a folder a project link that leads out of `.claude/skills/` or to nothing.
  - **Skills installed by 0.16.0 or earlier** carry no record of what `cotctl` wrote. Those whose files already match this version are recorded as they are; the others are copied once to `~/.cotctl/skills-backup/<date>/` before they are rewritten. One with a symbolic link inside it is named at every version, since nothing records what it held.
  - **A scope that holds every skill `cotctl` ships but `cotctl-upgrade` counts as installed with `--all`**, so it receives the skills later versions add. A skill deleted by hand stays deleted, and skills a newer `cotctl` wrote are left alone.
  - **The check says what it did in one `[cotctl]` line on stderr.** An edited skill it left, a project skill whose folder is a link leading out of `.claude/skills/`, and a failure carry the `Warning: ` prefix of `cotctl`'s other warnings. It never writes to stdout and never stops the command, and a skills directory it cannot write to is skipped without a word.
  - **It does not run under `cotctl skills` or `cotctl update`**, nor in a build from source (`0.0.0-dev`), and `COTCTL_NO_SKILLS_REFRESH=1` turns it off. A repository that commits `.claude/skills/` gets the rewritten files and `.cotctl-manifest.json` as changes to commit — see *Breaking changes*.
- **`cotctl skills update` does the same on request**, for both scopes or for the one `--local` or `--global` names. `--force` also replaces edited skills, after copying them to the backup folder, and `--json` prints what happened in each scope. It exits `1` when a skills directory, or the backup folder, cannot be read or written, and names the file or folder that failed. `COTCTL_NO_SKILLS_REFRESH` does not apply to it.
- **`cotctl release-notes` prints what each `cotctl` version changed for YAML files**, from release notes compiled into the binary and written for an AI agent that writes or upgrades `cotctl` YAML. Each note sorts its entries by what they ask of a YAML — action required, behavior changed, now accepted, deprecated, new — and each entry that can affect an existing YAML says how to find one and, where it helps, shows it before and after and names the command that catches it.
  - Without an argument, it lists the versions with a one-line summary; with a version, it prints that note, and with an entry id such as `0.16.0-C3`, that entry.
  - `--since <version>` prints every note after it, up to the `cotctl` that runs, oldest first. `--kind` and `--action` keep the entries about some kinds or of some sections, and `--json` prints them structured.
  - An argument it cannot read exits `2`, and a version or an entry it has no note for exits `1`.
  - The notes cover every version from 0.10.0: a YAML written for an older `cotctl` may need changes no note describes, and `--since` warns so.
- **A new embedded skill, `cotctl-upgrade`, brings a repository of YAML up to date with the installed `cotctl`.** It guides Claude Code through reading the release notes after the version the repository was last reviewed against, validating the YAMLs, proposing the changes the notes call for as a diff, and checking them with `validate` and `apply --dry-run`. It never applies anything.
  - **Where it starts.** The version is kept in `.cotctl-upgrade.json`, at the root of the repository, written once a review is finished and meant to be committed with the YAMLs. Without it, the skill reads every note.
  - **How it is installed.** Installing any `cotctl-*` skill installs `cotctl-upgrade` too, and the check before every command adds it where `cotctl-*` skills are already installed, unless it was uninstalled by name or deleted by hand, or its folder is a link that `cotctl` does not follow. `cotctl skills uninstall --all` keeps no record, so the next install brings it again.
  - **How it checks.** It runs `validate` and `apply --dir --dry-run --continue-on-error --json` against the profile you choose, before changing anything and again after, and compares each check with its own earlier run, file by file, so a failure that was already there is not taken for one the changes caused. A failure the first dry run never checked, in a file the changes did not edit, counts as one that was already there. A repository that holds the YAMLs of several companies is checked folder by folder, each against its own profile.
  - **When a review is not complete.** For a folder without a profile, the skill runs only `validate`, says that the dry-run comparison is missing there, and does not write `.cotctl-upgrade.json`. The same holds for a folder whose dry run checked nothing, as with an expired session, and was not run again.
  - **Upgrading only some YAMLs.** Name the files, folders or pattern — such as the YAMLs under one folder — and the skill searches and changes only those files, while still checking the whole folder they are applied from with `validate --dir` and `apply --dir --dry-run --continue-on-error`, so references between files are still checked. It reports the named files one by one, and the files outside them that should follow a change; for the rest, it says how many fail and reports in full any failure that is new there. Such a review never writes `.cotctl-upgrade.json`, and neither does a review of one company's folder in a repository that holds several: the next full review starts from the same version and reads the same notes again.
  - **What the dry run cannot show.** The dry run stops at a document's first error, so for a document that still fails, the skill also reads the cross-reference results of `validate`, searches a generic asset's `asset.property`, which they do not cover, and tells you the document was checked only up to its error. A Workflow in a file `validate` fails, or marked `partial`, is never covered by those results, so the skill searches that Workflow as well and tells you no command checked it.
  - **What neither check reads.** Every review lists the YAMLs that declare a `cotctl` `kind` and that neither check reads — hidden, below `node_modules`, reached through a symbolic link or, in a full review, outside every folder it checks — and never edits them. You can edit one yourself, or move it into a checked folder so the next review checks it. The skill also points out a misspelt `kind`, even in a file whose other kinds the dry run checks.
- **`validate` and every apply, `--dry-run` included, point each legacy Survey form at the release-note entry that explains it.** A form `cotctl` still accepts under an older name warns (`M1`); a form a later version stops accepting fails that Survey (`M2`) before it is sent, with the same pointer — a multi-document `surveys apply -f` goes on with the other Surveys, and `apply --dir` stops there unless `--continue-on-error` is given. No form is refused in 0.17.0: the five it reports all warn (`M1`). They read the YAML as written, so a document its schema or a `file://` reference refuses still gets them, and each form is reported once. `validate --dir --json` and `validate -f --json` carry each one as an issue with a `note`, the id of its entry (`"note": "0.10.0-C19"`), next to `id`, `severity` and `message`. Without `--json`, `validate -f` prints them on stderr, after the document's header in a file of several documents.
- **`validate -f <file> --json` prints its result as JSON**, in the shape `validate --dir --json` gives each file: `file`, `fileResults` with the file's one entry — its `kind`, `docCount`, `kindCounts`, `severity` and `issues`, with the same issue ids — and `summary`, plus `remoteResults` with `--remote`. A migration warning (`M1`) or refusal (`M2`) is an issue with its `note`, and no longer a line on stderr. A file that cannot be read or parsed, or that holds no document, is an `S1` issue and exits `1`. The flag used to be accepted and ignored: the command printed its text output.
- **`taskExportPermissions`: who may export a Workflow's Tasks.** A list of permission codes, like `readPermissions` and the other four permission lists. The webclient offers the export of a Workflow's Tasks only in its Table view (`grid`), and only to a user holding one of them, so an empty list offers it to nobody. It only hides the export in the webclient: the API does not restrict it.
  - **Leaving it out keeps what the Workflow has**, and a new Workflow gets `[]`, as one created in the webclient does. A Workflow stored before the field existed has none, which reads as empty: its export leaves the key out, and writing `taskExportPermissions: []` over it sends nothing.
  - **`validate` and every apply accept it.** A `--dry-run` refuses a code no AccessRole grants, reports a `danger` finding when the YAML empties the list — which `--fail-on-destructive` turns into exit `2` — and a `warning` when it drops some of its codes.
  - **`workflows export` writes it when the Workflow stores it**, `workflows get` prints it as `Task export permissions`, and `validate --dir` and the `validate --workflow` checklist read it with the other lists, so the *Manager role exists with all flow permissions* check fails when the Manager role lacks one of its flow codes.
  - **It needs a backend that stores the field.** An older one accepts the request and drops the key, so the apply reports success and the next `--dry-run` lists the same change again.
  - **An export that carries the key needs 0.17.0 or later to write the key:** `cotctl` 0.14.0 through 0.16.0 refuse it as an unrecognized root key (exit `1`), and earlier versions drop the key without a word.
  - Under `--legacy-replace-workflows`, a YAML that leaves it out can empty the stored list; see *Breaking changes*.

### Changed

- **`cotctl skills install` keeps a record of what it wrote**, in `.cotctl-manifest.json` inside the skills directory, so that a later `cotctl` can tell an edited skill from one it may replace. It still overwrites the skills it installs, edited or not, but now names on stderr the edited files it replaced and, on a line of its own, the deleted ones it restored, and deletes the files a version no longer ships unless someone edited them.
- **A skill counts as installed only in a folder named exactly as the skill, letter case included**, also on a disk that ignores case, as macOS's does by default: `cotctl skills list` shows a folder such as `COTCTL-APPLY` as not installed, `cotctl skills uninstall --all` leaves it, and the update before every command does not update it. `cotctl skills uninstall <name>` still removes it.

### Fixed

- **With `CLAUDE_CONFIG_DIR` set, `cotctl skills install --global` installs where Claude Code reads a user's skills**, `$CLAUDE_CONFIG_DIR/skills/`. It wrote to `~/.claude/skills/` whatever the variable said, so with it set the skills never reached Claude Code. `skills list`, `skills update` and `skills uninstall` use the same directory. Skills an earlier version installed under `~/.claude/skills/` stay there: run `cotctl skills install --global` again, and delete the old copies by hand.
- **`cotctl skills install` no longer writes through a symbolic link inside a skill.** Where a file or folder of the skill was a link, the install wrote into whatever the link pointed at; it now replaces the link itself.
- **`cotctl skills uninstall` takes a single name, never a path, and no hidden name.** A name such as `../skills-old` deleted the `skills-old` folder beside the skills folder, and one such as `cotctl-apply/references` a folder inside a skill. Both are now refused before anything is deleted, as is a name that starts with `.`, such as `.cotctl-manifest.json`, the record of the skills installed and uninstalled there. Any other folder there can still be uninstalled by its name.
- **Several messages no longer print the control characters of an identifier or a `kind` raw.** A Survey `code` or another identifier, and an unrecognized `kind`, reached the terminal as the YAML wrote them, so a line break could forge a line of the output and an escape sequence could drive the terminal. These messages now print each control character as `\uXXXX`: the error for an identifier a batch repeats, such as `Survey "a\u000ab" appears 2 times in this batch`; the refusal of an unknown `kind` by `apply -f` and `validate`, and of a file `apply -f` refuses for mixing kinds; and what the Survey semantic checks report. So does the `identifier` of an error, and of a document `apply --dir` skips, in the `--json` output of `apply --dir`, `routines apply` and `surveys apply`. Other messages still print an identifier as written, such as an AccessRole's `name`. What is sent to the server does not change, and the path a `file://` reference names still prints as written.

### Docs

- **The skills embedded in the CLI describe 0.17.0.** `cotalker-docs` also searches the documentation for `release-notes`, `skills` and `mcp`; `cotctl-apply` and `cotctl-workflows` say that `apply --dir` and `validate --dir` skip hidden files and folders and `node_modules`; `cotctl-apply` covers `validate -f --json` and the `M1` issue a legacy form becomes under it; `cotctl-export` and `cotctl-surveys` say how a table's text column round-trips; and `cotctl-workflows` says that the webclient offers the Task export only in the Table view, and which earlier `cotctl` versions refuse or drop `taskExportPermissions`. Installed skills take this from the first command after the update, unless edited; `cotctl skills update --force` replaces those too.

### Migration

1. **Install 0.17.0** — `npm install -g @cotctl/cli@0.17.0`. In CI, move the pinned version on purpose, after reading the breaking changes above.
2. **In a repository that commits `.claude/skills/`**, expect the first command of 0.17.0 there to change the skill files and add `.cotctl-manifest.json`: commit them, or set `COTCTL_NO_SKILLS_REFRESH=1` where a CI step requires a clean tree.
3. **Check that no YAML you apply with `--dir` sits in a hidden file or folder, or below `node_modules`**: run `apply --dir <dir> --dry-run` and compare the files it lists with the ones you meant to apply.
4. **Run `validate --dir` over your Survey directories** and fix each `+table` text column whose `min` is above its `max`. Review the simplified text columns that leave out `max`: their first apply lowers a column stored with 5000 to 1000.
5. **If you apply Workflows with `--legacy-replace-workflows`**, declare `taskExportPermissions` in each YAML that declares a root field besides `kind`, `id`, `nameCode` and `stateMachines`, or the apply empties the stored list.
6. **Replace each legacy Survey form** with the one its warning names — `cotctl release-notes <id>` shows how — and switch any stderr match on `[cotctl deprecation]` to `(cotctl release-notes `.
7. **Drop `--skip-semantic-validation` from `validate` runs over kinds other than Survey.**
8. **With `CLAUDE_CONFIG_DIR` set**, run `cotctl skills install --global` again and delete the old copies under `~/.claude/skills/` by hand.
9. **Re-check every branch on `$?`** against the table in *Exit codes*.
10. **To bring the rest of a repository's YAML up to date**, use the `cotctl-upgrade` skill, or read `cotctl release-notes --since <the version you upgraded from>`.

## 0.16.0 — 2026-11-04

_Edited on 2026-11-23: removed implementation details of how an update reaches the server. What 0.16.0 does is unchanged._

The headline is **data-loss advisories**. When a release fixes a loss of data, it now publishes an advisory with the package, and from this version on `cotctl` does not run a command an advisory names on a version it affects: it exits with a new code, `5`, `--dry-run` included. The first one, `COTCTL-2026-001`, covers the card labels and allowed extensions that every StateMachine update erased from 0.5.1 to 0.11.x. See [`cotctl update`](./commands/update.md).

The rest of the release makes the dry run and `validate --remote` reach the apply's verdict in many more cases, has the server report the changes of a Routine update where the backend supports it, lets a `COTProperty` node reference a Property by code and refuses the references the webclient cannot show, stops a simplified survey re-apply from erasing `exec.onChange`, `exec.presave` and `exec.filter`, and fixes SLA applies, which since 0.12.0 reported every write as failed — and so stopped `apply --dir` at the first SLA file. Read *Breaking changes* before the first run on 0.16.0; the *Migration* checklist at the end of this section lists the main steps.

### ⚠ Breaking changes

Grouped by theme. Each group says who it affects and what to do.

#### Data-loss advisories stop a command with exit `5`

- **A command a published data-loss advisory names no longer runs on a version it affects.** The check before every command reads the advisories together with the latest version. A named command stops, `--dry-run` included, after printing the loss, the advisory id and the version that fixes it on stderr. Without a terminal, in CI or with `-y`, it exits `5` right away. On a terminal it offers `update` or `cancel` — there is no `continue` — and `cancel` exits `5`; an update that fails stops the command too, where a failed automatic update lets it run. Every other command runs as before, so `export` keeps working on an affected version to back up what is stored.
- **`COTCTL_NO_UPDATE_CHECK` no longer turns the whole check off.** It still silences the update notice, the prompt and the automatic install, but not the advisories: a command an advisory names still exits `5`, and the lookup that brings them still runs — at most once every 12 hours while `~/.cotctl` can be written, which on a runner that starts with an empty home directory is once per job. Where npm cannot be reached, that lookup waits up to 1.5 seconds before the command runs.

- **Who this affects:** every pipeline, and anyone who set `COTCTL_NO_UPDATE_CHECK` to keep `cotctl` off the network.
- **What to do:** when a command exits `5`, update `cotctl` and run it again. To run an affected version anyway, set `COTCTL_ACCEPT_ADVISORY` to the id the message names — several ids separated by commas or spaces, matched whatever their case; the command then runs with a warning on stderr. `npm view @cotctl/cli cotctl.advisories --json` lists the published advisories. Only 0.16.0 and later read them: an earlier version, 0.14.x and 0.15.x included, runs every command whatever is published.

#### SLA applies succeed, and `apply --dir` now reaches the files after them

`slas apply` and `apply --dir` report the SLA they created or updated as `created` or `updated`, and exit `0`. In every version from 0.12.0 until this one, each SLA create and update ended in `the backend accepted the write but answered with no Sla document, so nothing was written` and exit `1`, although the write had happened. So `apply --dir` without `--continue-on-error` stopped after the first file holding an SLA, and never applied the rest of the SLA files, nor the Schedule, User, Bot and Webhook files after them.

- **Who this affects:** anyone who runs `apply --dir` over a directory that holds SLAs, and scripts that read that `1` as "nothing was written".
- **What to do:** before the first `apply --dir` on 0.16.0, review the files that come after the first SLA file, or run the same `apply --dir` with `--dry-run`: this version applies them. A script now gets `0` for the same write.

#### `cotctl login -c` names the profile

`login` saves the profile under the name `-c` gives it, before or after `login`, as `--profile` does. It used to ignore `-c` and save the profile under the `--subdomain` value, with exit `0`. When `-c` and `--profile` are both given with different names, `--profile` wins and `login` warns on stderr. An empty or blank `-c` counts as not given.

- **Who this affects:** scripts, aliases and wrappers that pass `-c` to `login` — including one that adds `-c` to every command.
- **What to do:** select the profile by its `-c` name, or drop `-c` from the `login` line. When the `-c` name is a profile that already exists, `login` now asks before overwriting it, and without a terminal or `--yes` exits `1` where it used to save under the subdomain. With `--yes` it does not ask: it overwrites that profile with the credentials of whichever environment the login authenticated against, so check the name a script that passes both `-c` and `--yes` targets.

#### Survey YAML: what validation accepts and refuses

Validation now follows what the server stores and the webclient's survey builder saves.

- **Accepted now:**
  - a `gte` or `lte` condition on a question that is neither a `textnumber` nor a `datetime`, in both formats, with a warning: the webclient compares those operators only on a number or a date, so the condition never matches and the question is never shown. The raw format refused it, and the simplified format accepted it without a word;
  - a raw `exec.onPlay.button` with any of `label`, `type`, `theme` or `debounceTime` missing, or a `null` button — the server leaves each key optional;
  - under `allow: jobTitle`, `jobs: "*"`, which the builder saves for every job title; `jobs: []`, with a warning that it leaves the person picker with no users; and a list holding `"*"`, with a warning, which the apply sends as the string `"*"` where it used to fail with `JobTitle "*" not found`;
  - a syntax error in a simplified `+table` column's `exec.onDisplay`, `exec.onPlay`, `exec.postsave` or `exec.onSubmitSuccess`, with a warning: the server never parses a column's exec, and a cell never runs those stages. `preload` and `validate` still fail.
- **Refused now:** a simplified `exec.onChange`, `exec.presave` or `exec.filter` that is not an object, and, on a question, one whose JavaScript does not parse. The simplified format now sends these stages (see *Fixed*), and the server parses them when it saves the question. Both refusals stop `validate` and the apply. The object check is part of the schema, so `--skip-semantic-validation` does not turn it off; the syntax check is semantic, so it does.
- **New messages:** `jobs` written as a single code still fails, with `jobs must be a list, or "*" for every job title`; a missing `jobs` fails with `jobs is required when allow is "jobTitle": …`.
- **Under `--skip-semantic-validation` only**, `validate --remote` and the survey apply look up a question identifier holding `/`, `?`, `#` or `%` as written, where the lookup cut it short or decoded it. The verdict can turn either way: an identifier a question of another survey of the company already uses is now refused as a conflict, and one that was refused for the text before a `?` or `#` now passes. Without the flag, the semantic check refuses such an identifier first.

- **Who this affects:** pipelines that relied on `validate` to stop a `gte` or `lte` on text or an empty `jobs`, or that match the old `jobs` messages; anyone with simplified exec stages, which `validate` and every apply, `--dry-run` included, now refuse when they are not objects or do not parse.
- **What to do:** where you relied on a refusal, match the new warning on stderr; update any match on the `jobs` messages. Write a simplified exec stage as an object — `src` and `context`, plus `filter` on the `filter` stage. Where `validate` names a syntax error in one, fix the JavaScript at the path it gives, or remove the stage: the webclient never runs it, and the apply then erases it from the question. Rename an identifier refused as a conflict.

#### Properties and PropertyTypes

- **The Property `code` rules apply only to a create.** The API enforces them — `^[a-z][_a-z0-9]*$`, at least 3 and at most 50 characters — when it creates a Property, a PATCH cannot change a stored `code`, and the backend stores many codes that do not match, which `properties export` writes as stored. So `validate -f` and `validate --dir` exit `0` with a warning on such a code, where they exited `1` (or, past 50 characters, passed without a word), and `properties apply`, `apply -f` and `apply --dir` refuse it only when they would create the Property, `--dry-run` included. An empty `code` still fails `validate`.
- **A `COTProperty` node's value must name an active Property of the node's `subType`**, by `code` or `_id`. The webclient lists a node's Properties by its `subType`, so it showed anything else as empty and dropped it at the next edit. `properties apply`, `apply -f` and `apply --dir`, `--dry-run` included, now fail that Property for a Property of another `subType`, any reference under a node with no `subType`, an `_id` of a deleted or deactivated Property or of none, an empty item in a list, and a Property the list already holds — a code and the `_id` of the same Property count as a repeat. A value the Property already stores stays, with a warning.
- **`properties export` writes the `code` of a Property a `COTProperty` node references**, where it wrote its `_id`, so the export round-trips by code. An `_id` it cannot name — a deleted or deactivated Property's, or one under a PropertyType that is inactive or that the profile cannot read — stays, with a warning.
- **A schema node `key` longer than 62 minus the length of the PropertyType's `code` is refused** by `property-types apply`, `apply -f` and `apply --dir`, `--dry-run` included, on a node they create, and on an update of a type that stores one whenever the update sends something. The backend checks that limit on every node of every write, so such a key passed `validate` and the dry run and failed the apply. `validate` warns about it.

- **Who this affects:** pipelines that relied on `validate` to stop a bad Property code, anyone applying Properties with `COTProperty` references, and scripts that read ids out of a Properties export.
- **What to do:**
  - Rely on the dry run for the code check before a create: `--dry-run` refuses the code with exit `1` when the apply would create the Property. Depending on the server's configuration, the apply of an update that sends a change to a Property whose code breaks the rules can still fail, although `validate` and the dry run let it through; a re-apply that changes nothing sends no request.
  - Reference an active Property of the node's `subType`, and drop empty and repeated items. A stored node's `subType` cannot change, so moving a reference to a node that has one means a new node.
  - Apply a Properties export taken with 0.16.0 with 0.16.0 or later: an older `cotctl` sends the codes as written and the backend refuses them. An export taken earlier still applies.
  - Shorten the node `key`, or the `code` of a type being created. A type already stored with such a key refuses every write in the backend, with or without `cotctl`.

#### `validate --remote` checks the Surveys a Workflow names

`validate --dir --remote` and `validate -f --remote` fail on a Survey a Workflow names — a StartForm's `requiredSurvey`, a transition's `requiredSurvey`, a State's `surveyTriggers` — that the server does not have, as `apply --dry-run` already did; they used to end `ready to apply`. The error names where the Workflow names the Survey. With `--dir`, a Survey the directory declares counts as present, since `apply --dir` creates every Survey before any Workflow; with `-f`, only the server counts. A missing profile now stops such a run, where it passed. Without `--remote` nothing changes.

- **Who this affects:** pipelines that gate a pull request on `validate --remote`.
- **What to do:** correct the Survey code, add the Survey to the directory, or apply it first. Validate a Workflow file whose Surveys sit in sibling files with `--dir`, next to them. Pass `-c <profile>`, or set `COTCTL_TOKEN` and `COTCTL_API_URL`: `--remote` cannot look a Survey up without a credential.

#### Exit codes

These cases change:

| Command | Case | Was | Now |
|---|---|---|---|
| Any command a published advisory names, `--dry-run` included | Run on a version the advisory affects | The command ran | `5`, not run |
| `slas apply`, `apply --dir` | An SLA created or updated | `1` | `0` |
| `workflows apply`, `apply -f`, `apply --dir` | A `partial: true` Workflow that is not valid once merged with the stored one — a state, transition or state machine it names that is not stored and leaves out what a new one needs, a key named twice, a key the stored list repeats, a bot slot holding several stored bots | `1` | `2`, as a `partial: true` Bot, Routine, SLA or Schedule already got |
| `validate --dir --remote`, `validate -f --remote` | A Workflow names a Survey the server does not have (nor, with `--dir`, the directory) | `0` | `1` |
| `validate --remote` | A Workflow names a Survey to look up, and no profile is given | `0` | `1` |
| `validate -f`, `validate --dir` | A Property `code` outside `^[a-z][_a-z0-9]*$` or shorter than 3 characters | `1` | `0`, with a warning |
| `validate`, every apply | A `gte` or `lte` on a question other than a `textnumber`, in the raw format; a raw `onPlay` button with missing keys or `null`; `jobs: "*"` or `jobs: []` | `1` from `validate`; `2` from every apply | `0`, some with a warning |
| `validate`, `surveys apply`, `apply -f`, `apply --dir` | A simplified `exec.onChange`, `exec.presave` or `exec.filter` that is not an object, or, on a question, whose JavaScript does not parse | `0`, with a warning | `1` from `validate`; `2` from every apply, `--dry-run` included |
| `properties apply`, `apply -f`, `apply --dir` | An update of a Property whose `code` breaks the code rules — outside `^[a-z][_a-z0-9]*$`, shorter than 3 or longer than 50 characters | `1`, refused on every apply | `0`: only a create refuses it |
| `properties apply`, `apply -f`, `apply --dir` | A `COTProperty` reference outside the node's `subType` or under a node with none, an `_id` of a deleted or deactivated Property, an empty or repeated item | `0` | `1`, on the apply as on the dry run |
| `routines apply`, `apply --dir` | An update that changes the `body.stages` of a Routine whose stored stages repeat a `key` or lack one, where the backend supports it | The update went through | `1`, nothing written |
| `--dry-run` of Workflows, Properties and PropertyTypes | A write the apply refuses (see *Fixed*) | `0` | `1`, with the apply's error |
| `surveys apply`, `apply -f`, `apply --dir`, each with `--dry-run --skip-semantic-validation` | A shape the apply refuses when it builds the survey, such as a single-value `personFilter.jobs` | `0` | The apply's code: `2` for an input refusal, `1` for any other failure |
| `logs get --parts stage:<key>` | A log with no stage by that key | `0`, and a file with no results | `1`, and no file for it |
| `schedules logs`, `webhooks list`, `webhooks logs` | `COTCTL_COMPANY_ID` does not match the company of `COTCTL_TOKEN` | `1` | `2` |
| `schedules logs`, `webhooks list`, `webhooks logs` | A `-l` that is not a positive integer, or above 100 on `schedules logs` | Sent as written, or replaced (see *Fixed*) | `2`, nothing sent |
| `login` | `-c` names an existing profile, with no terminal and no `--yes` | `0`, saved under the subdomain | `1` |

A `partial: true` Workflow still exits `1` when the schema rejects the YAML itself, when it comes with `--legacy-replace-workflows`, when a state machine it names is stored pointing at a `propertyType` or an `asset.propertyType` that no longer exists, and when its `nameCode` or `id` is not stored. A `partial: true` PropertyType the merge refuses also still exits `1`. A `logs get` that stops at a missing stage prints no manifest under `--json`, and the files written before it stay. `cotctl logs` keeps its own `3` and `4`.

- **Who this affects:** any script or pipeline that branches on `$?`.
- **What to do:** re-check each row your scripts rely on. `5` means only an advisory stop, so a pipeline can tell it apart from a failed apply. The `COTCTL_COMPANY_ID` refusal still exits `1` from other commands, so test for a non-zero exit there. A script that reads one stage from several logs fixes the key with the stages the error names, or leaves that log out; `logs pull` still writes such logs, with a warning.

### Added

- **Data-loss advisories and `COTCTL_ACCEPT_ADVISORY`** — see *Breaking changes*, and [`cotctl update`](./commands/update.md) for every case, prompt and message.
- **Where the backend supports it, the server reports the changes a Routine update made.** The Routine ends up the same as on older backends, except for one thing: unless the YAML reorders `body.stages`, `dataType` is replaced whole, so an input written over another stored one keeps nothing of it. On such a backend:
  - **`--dry-run` asks the server** to validate the update without saving it. A profile without write permission, an older backend, and a YAML that reorders `body.stages` get `cotctl`'s own preview as before.
  - **`cotctl` checks its diff against the operations the server announces**, warns about one it did not predict — a warning `-q` does not silence — and prints the server's own warnings. An answer with no operation saved nothing, so the Routine is reported `unchanged`.
  - **An update that changes the `body.stages` of a Routine whose stored stages repeat a `key`, or lack one, stops with exit `1`**, writing nothing, with a message that names the stored stage and says to give it a unique `key` in the webclient's Routine editor before re-running.
  - **A YAML that reorders `body.stages`** is still written as on older backends, the only way that writes an order, with a warning saying so: `--dry-run` shows `cotctl`'s own preview, the result carries no `ops`, and an input written over another stored one keeps the stored `description` or `type`, with a warning naming them. A `partial: true` Routine is updated the same way as any other.
- **`routines apply --json`** prints one JSON object per Routine on stdout, errors included, as `schedules apply --json` does. A result also carries `ops` when the server reports them, and an error the server answered with a code keeps its `code` and `data`. `ops` lists the changes the server reported; empty means nothing was saved.
- **Two Workflow keys for the task list**, each needing a backend that stores the field — an older one accepts the request and ignores the key, so the next `--dry-run` lists the same change again:
  - **`taskPaginationLimit`**, how many Tasks the task list loads per page: an integer from 10 to 100 that takes precedence over the company's limit. Omitting the key keeps the stored value; `null` clears it, back to the company's limit. `workflows get` prints it as `Tasks per page`.
  - **`defaultSortBy`**, the order of the task list's default view: `modifiedAt` (the default) or `createdAt`; tasks are always listed newest first. Any other value is refused, `null` included: to go back to the default, write `modifiedAt`.
- **Profiles that share an ApiToken.** `login --token` and `--paste-token` warn on stderr when another profile already holds the token they save, naming it, and save the profile anyway. `cotctl logout --revoke` revokes the token even when another local profile still uses it, naming the profiles it leaves unable to authenticate (see *Fixed* for what `logout` does without it). `cotctl profile delete -y` deletes a profile without asking and leaves its token active.
- **`validate` and `--dry-run` warn about every key a survey question does not take** — a `tree` or `creation` written next to a `property` question's `filters` instead of inside one, a `jobs` outside `personFilter`, a `min` on a `gps` question, a raw-format key such as `isActive`, or a typo — which used to vanish from the write without a word. One warning per key names where it belongs or which types take it; `+table` columns get the same. No exit code changes.

### Changed

- **A survey update's dry run names what changes on each question.** The first raw re-apply of a survey built in the webclient read `Would UPDATE` without naming a field. The diff now has one entry per question and field, such as `questions[identifier="…"].isReadOnly`, and a second re-apply reads `No changes`. The compact diff counts a change several questions share on one line (`+ questions[].isReadOnly ×7`); `--diff verbose` lists every entry. A question or SurveyChat the update adds or removes is an entry of its own.
  - **In `--json`**, a stored value the update removes, such as `required: false`, is a `diff` entry with `kind: "deleted"`, and so is a question it removes. A pipeline that stops on any `deleted` entry will stop on those first re-applies: check the entry's `field`, or rely on `destructiveChanges` and `--fail-on-destructive`, which this does not touch.
- **`--diff verbose` lists what an entity with nothing to change keeps**, under its `No changes` line — a state machine whose declared `cardLabels` equal the stored ones shows `= cardLabels (preserved)`, which only `--json` carried. The text diff of a Workflow apply also names card labels `cardLabels`, the YAML key, where it printed `dynamicPropertyTypes`; `--json` keeps `field: "dynamicPropertyTypes"`.
- **A Property whose `id` the backend answers with a `404` fails alone.** `properties apply`, `apply -f` and `apply --dir` report `Property with id '<id>' was not found` and still exit `1`, but now apply the other Properties of the same file, which the `404` used to stop. Fix or remove such an `id` first if you relied on that stop. `apply --dir` still stops after that file unless `--continue-on-error`.
- **The embedded `cotctl-routines`, `cotctl-bots` and `cotctl-workflows` skills give every stage that can fail an error path.** They have Claude propose a handler for each stage that sends an email or a message, calls an endpoint, invokes a Routine or writes what the backend can refuse, instead of writing `ERROR: ""`, and ask before leaving one out. They pin the bot versions that report a failure on `ERROR` — `PBEmail` `3.0.1`, `PBMessage` `2.2.0`, `PBCreateTask` `2.0.1`, `PBChangeState` `2.1.0` — rename an existing stage's `next` when they pin it, say where no `ERROR` branch can catch a failure, and test both branches with `cotctl routines test` and `cotctl logs` before a Routine or a bot goes live. Run `cotctl skills install` again to get them.
- **`cotctl login --token -` reads the token from stdin before anything else** — before discovering the API URL or sending any request — as `--token @<path>` and a literal value already did, so an empty, oversized or stalled stdin fails first.

### Fixed

- **A simplified survey re-apply no longer erases `exec.onChange`, `exec.presave` and `exec.filter`.** The simplified export left them out and the apply never sent them, so re-applying a simplified export erased them from every question and `+table` column that stored them. Both formats now export and send them as written, and warn that the webclient never runs them — and that saving the survey from the webclient's builder removes them.
- **Survey exports that pass `validate` again.**
  - `surveys export --format raw` writes an `exec.onPlay.button` saved without some of its keys, which made the export fail its own `validate`.
  - `surveys export --format raw` skips a SurveyChat of a type no survey update accepts back, such as `text/system`, with a warning that applying the export deactivates it; it used to write it, and `validate` refused the file. The dry run warns about it too, and `--fail-on-destructive` lets it through.
  - `surveys export` writes a job-title filter stored as `"*"` (as `jobs: "*"`) or as a legacy single code (as a one-code list), which it used to leave out. A stored list holding `"*"` exports as `jobs: "*"`, with a warning that the next apply writes it back as the string.
- **Dry runs that announced a write the apply then refused.** Each now reports the apply's error and exit code:
  - a Workflow whose state machine references a PropertyType or Property that does not exist — a `cardLabels` or `allowedExtensions` code, the state machine's `propertyType`, its asset's `propertyType`, a generic asset's `property`, or a State's `property`. It used to show them as planned changes and exit `0`, and the apply stopped with `PropertyType "<code>" not found` or `Property "<code>" not found`. Under `apply --dir --dry-run`, a PropertyType or Property the same directory declares counts as present;
  - a Property YAML with an `id`: the dry run read the Property by `code`, so an `id` with a new code, an `id` with another Property's code and an `id` the backend does not hold announced a create or an update the apply refuses. It now reads by `id`, as the apply does, and refuses those and a changed `propertyType`;
  - a Property `code` longer than 50 characters on a create, and a schema node `key` the backend refuses on a node it creates — it must be 3 to 50 characters matching `^[a-z][a-z0-9_]*$`. Both failed the apply with a `400`; `validate` warns about both;
  - a `COTProperty` value of the wrong shape — a single value in an `isArray` node, a list in a single-value node, an empty `required` node, a list outside `arrayMin` / `arrayMax` — which failed the apply with a `400`. It now fails that Property alone. A stored value of the wrong shape fails a write that changes `schemaInstance`, with an error that says it is the stored value;
  - a survey under `--skip-semantic-validation` whose shape the apply refuses when it builds it.
- **A `COTProperty` node takes a Property code.** The apply resolves the code of each node to the `_id` the backend stores, where it resolved codes only in the `type: COTProperty` slice at the root of `schemaInstance`, so a node given a code passed `validate` and the dry run and failed the apply with a `400`. A code that names no Property fails only that Property, in the dry run as in the apply. A node named `propertyType` or `propertyTypes` is now read as a node. Under `apply --dir --dry-run`, a reference to a Property an earlier file creates shows as `<id of <code>, created by this batch>`.
- **`cotctl logout` no longer revokes an ApiToken another local profile still uses.** `login --token` and `--paste-token` can save one token in several profiles, and a `logout` of any of them revoked it for all. It now removes only the profile you named, keeps the token active and names the profiles that still use it; the last of them to log out revokes it. Only the profiles on this machine are checked: a token also kept as a CI secret is still revoked by the last local `logout`.
- **Logins that no longer leave an orphan ApiToken.** `cotctl login` asks whether to overwrite an existing profile before it authenticates, so answering `n` mints nothing — it used to mint a token, leave it active with no profile, and could deactivate the token the kept profile held. The automatic re-login, when a profile's ApiToken expires or is revoked mid-command, checks the user before it mints a new token; and when the profile cannot be saved, on a full or read-only disk, it names the token it minted and where to revoke it.
- **`schedules list` shows the schedules you expect.**
  - It is ordered newest first, so `--type all` shows the most recent schedules instead of the oldest ones in the company.
  - It reads beyond the first page, up to the newest 1000 schedules, so `-l` above 100 works. Where most schedules were canceled ones of SLAs, `--type all` could show `1 schedule(s)`. When it stops at 1000 and the server holds more, it says so on stderr.
  - `-s` filters, by the schedule's code or the name or description of its bot, case-insensitively; it returned the same listing as without it. `--no-cron` lists only one-shot schedules; it returned the cron ones too.
- **`-l` on `schedules logs`, `webhooks list` and `webhooks logs` does what it asks.** A negative value reached the backend as written, and on `schedules logs` lifted the 100-row cap — `-l -1` returned every log of the Schedule; a `0` or a non-number was replaced by the backend's default of 10 rows; and a value above 100 on `schedules logs` was cut to 100. Each now exits `2` before any request. Every value from 1 to the cap is sent as before, and the defaults are unchanged.
- **`apply --dir` names the files a run that stopped early never reached**, on stderr under the summary: `Not reached, the run stopped before them: …`. The summary's `skipped` count only covers what the run chose to skip, so a run that stopped at an error said `0 skipped` and nothing about the files after it.
- **`--legacy-replace-workflows` works over stored card labels** on a backend that protects them from the releases that erased them. The labels end up cleared as before.
- **Clearer messages.**
  - The SLA commands and `apply --dir` name the inactive Workflow a state machine belongs to, instead of saying it does not exist and asking you to apply a Workflow that is already applied. The SLAs of an inactive Workflow are still neither read nor applied.
  - A `partial: true` document that names an element no stored one holds — a misspelled `property`, `target`, `code` or stage `key` — leads with `State "<x>" is not stored in <list>, so partial: true would add it as a new state, and nothing stored completes what it leaves out:` instead of naming only the field the new element lacks.
  - `validate --workflow` names an inactive form by its code, marked `(inactive)`, and one no survey of the company answers to as the Workflow stores it, marked `(not found)`. A referenced form that is active no longer warns.
  - A question's context naming a `+table` column (`responses#<column>`) outside the table warns that it resolves empty, where it said the identifier does not exist in the survey.
  - An apply whose write the server answers with no document says it could not confirm the write, instead of claiming nothing was written. It still exits `1`.
  - `logs pull --parts stage:<key>` warns once per log that has no stage by that key, and still writes it.
- **The embedded skills' examples use bots that run.** They used `PBSendMessage`, which is not a registered bot type, and a `PBEmail` with `to`; they use `PBMessage` with `content`, `contentType`, `sentBy` and `channelIds`, and `PBEmail` with `targets`, `subject` and `content`. The `cotctl-workflows` skill's `PBCreateTask` has the `name` every version needs, and its Workflow example's survey-triggered and sub-task bots now do their work. The `cotalker-docs` skill tells `logout` and `profile delete` apart, and the `cotctl-apply` skill gives a `partial: true` Workflow the merge refuses its exit `2`. Run `cotctl skills install` again to get them.

### Docs

- **[Give every stage that can fail an error path](./resources/routines.md#give-every-stage-that-can-fail-an-error-path)**, a new section of the Routine guide: a stage that fails onto `ERROR: ""` ends the run unnoticed while the run is still logged as executed. It says where an `ERROR` branch cannot see the failure — the default version of `PBEmail`, `PBMessage`, `PBCreateTask` and `PBChangeState`, a `PBScript` stage invoking a Routine, a bot that throws its failure — and how to prove both branches with `cotctl routines test` and `cotctl logs`.
- **Every page of the [bot catalog](./workflow-bots/index.md) does the same.** Where a bot reports its failures on `ERROR`, its examples send them to a `notify_failure` stage, a pinned `PBMessage`; where it throws them or reports none — `PBGiphy`, `PBWhatsApp`, the `ST*` bots, `CBCheckOTsched` — the page says no `ERROR` branch catches them. The pages of the four bots above say which versions report on `ERROR`, and warn that pinning an existing stage renames its `next` (`DEFAULT` and `CREATED` become `SUCCESS`, `NOT-CREATED` becomes `ERROR`) and validates `data` the default barely checks — which `cotctl validate` does not catch.
- **Corrections worth checking if you configured from earlier pages:**
  - `PBCalendar` reports every failure on `ERROR`, although its only version declares just `DEFAULT`;
  - `PBConditional`'s `TRUE` and `FALSE` keys must be quoted — YAML reads them bare as booleans, and the stage never branched;
  - no `PBSheet` stage can be applied and run through `cotctl` today, and its page says why;
  - a `PBScript` stage takes `ERROR` only when the invoked Routine returns no results, not on a failure inside it;
  - the default `PBChangeState` accepts `quiet` and ignores it; only `2.0.0` refuses it;
  - the examples no longer use `PBSendMessage`, which is not a registered bot type, but `PBMessage` with its own `data`;
  - the examples of the error-path bots no longer put `{{…}}` placeholders in bot `data`, which is not a template: the placeholder reached the bot as literal text, and a pinned version that validates the field refused it on every run. The COTLang reference no longer lists `{{…}}` among its expressions;
  - `cotctl` prints no warning for a `schemaInstance` key the PropertyType does not define: it sends the key as written. The [Properties](./resources/properties.md) page now says so; check a type's keys with `cotctl property-types get` before writing them.
- **The [Authentication](./authentication.md) page gives, in one place, which commands exit `2` and which exit `1`** when `COTCTL_COMPANY_ID` does not match the token, and tells a script to test for a non-zero exit.

### Migration

1. **Install 0.16.0** — `npm install -g @cotctl/cli@0.16.0`. In CI, move the pinned version on purpose, after reading the breaking changes above.
2. **Before the first `apply --dir` on 0.16.0 over a directory with SLAs**, review the files after the first SLA file, or run the same `apply --dir` with `--dry-run`: earlier versions never applied them.
3. **Re-check every branch on `$?`** against the table in *Exit codes*. In particular, handle `5` — update `cotctl` and run again, or set `COTCTL_ACCEPT_ADVISORY` to the id the message names to run the affected version anyway.
4. **Expect one npm lookup per job even with `COTCTL_NO_UPDATE_CHECK`** set, on a runner that starts with an empty home directory: it no longer silences the advisories.
5. **Check scripts and aliases that pass `-c` to `login`**: the profile is saved under that name, and a `-c` naming an existing profile now asks, fails without a terminal, or is overwritten with `--yes`.
6. **Run `validate --dir` over your survey directories** and fix what it refuses: a simplified exec stage that is not an object, or whose JavaScript does not parse — every apply, `--dry-run` included, now refuses it too, with exit `2`. Run `validate --remote` with a profile or `COTCTL_TOKEN` and `COTCTL_API_URL`, and fix any Survey a Workflow names that exists nowhere.
7. **Fix `COTProperty` references** to name active Properties of the node's `subType`, without empty or repeated items; shorten a schema node `key` past 62 minus the type's `code` length; and apply a Properties export taken with 0.16.0 only with 0.16.0 or later.
8. **Re-check pipelines that stop on any `deleted` entry** of a survey dry run's `--json` diff: check the entry's `field`, or rely on `--fail-on-destructive`.
9. **Run `cotctl skills install` again** to get the skills' error-path guidance and corrected examples.

## 0.15.1 — 2026-10-27

A patch release for the AI assistant integration. **`cotctl` now connects Claude to Cotalker's production documentation server, `https://codex.cotalker.com/mcp`**, and a connection installed with the `global` scope now reaches Claude Code — before this release it never did. Nothing in your YAML or your profiles changes; a script that runs `cotctl mcp` should check the exit-code changes below.

A connection you set up with an earlier version keeps its old URL until you install it again: the *Migration* checklist at the end of this section says how.

### Exit codes

These `cotctl mcp` cases now exit `1` where 0.15.0 exited `0`:

| Command | Before | Now |
|---|---|---|
| `cotctl mcp list`, `cotctl mcp indices`, `cotctl mcp remove`, when the global configuration file is not valid JSON | `0`, ignoring that file's servers (in 0.15.0 the file was `~/.claude/settings.json`) | `1`, with an error that names the file — now `~/.claude.json`. `--scope local` does not read it |
| `cotctl mcp remove <name>` when no server is configured | `0`, with `No MCP servers configured.` | `1`, reporting that `<name>` was not found |
| `cotctl mcp remove <name>` for a server that is only in `~/.claude/settings.json`, or for a `.mcp.json` entry that is not an HTTP server | `0`, and the entry was removed | `1`, reporting that `<name>` was not found; the entry stays |

### Fixed

- **The documentation server answers again.** `cotctl mcp install` and `cotctl skills install` configured the staging server, which no longer answers: `cotctl mcp install` and `cotctl mcp indices` could not list its indices, and Claude got no documentation through the connection. They now use the production server, which publishes two indices — `cotctl-documentation` and `cotalker-implementation`.
- **A global connection reaches Claude Code.** `cotctl mcp install --scope global` and `cotctl skills install --global` wrote the server to `~/.claude/settings.json`, where Claude Code does not look for MCP servers, so it never appeared in `claude mcp list`. They now write it to `~/.claude.json` — or `$CLAUDE_CONFIG_DIR/.claude.json` when that variable is set — the file `claude mcp add --scope user` uses. Every other server and setting in that file keeps its value and the file keeps its indentation; a file that is not valid JSON is left untouched and the command stops with an error. Installing a global server, or removing one that is in `~/.claude.json`, also removes the same-named entry an earlier version left in `~/.claude/settings.json`, and says so.
- **`cotctl` only manages HTTP servers.** `cotctl mcp list`, `cotctl mcp indices`, `cotctl mcp remove` and `cotctl skills uninstall` consider only HTTP servers with a URL — the kind `cotctl` writes — in both `.mcp.json` and `~/.claude.json`, including HTTP servers you added yourself. A `stdio` or `sse` server, or one with no `type`, is not listed and cannot be removed through `cotctl`.

### Docs

- **[MCP integration](./mcp-integration.md) describes the production server**: its two indices, where each scope stores the connection, and how to move one made with an earlier version. The index names it used to show — `cotctl`, `cot-api` and `cot-models` — are not published by the production server, which answers `400 No valid indices found` to them.

### Migration

1. **Install 0.15.1.** A 0.15.0 installed with `npm install -g` on macOS or Linux updates itself the first time you run a command in a terminal, and 0.14.x asks first. In CI, with `-y`, with the standalone binary or on Windows, run `npm install -g @cotctl/cli@0.15.1` or download the binary. Updating `cotctl` does not move a connection you already installed: that is step 2.
2. **Install the documentation connection again** if you set it up with an earlier version: run `cotctl mcp install` with the same name and scope, and choose **Replace existing instance** if it asks — or run `cotctl skills install` (with `--global` for the global scope) and accept the MCP prompt, which rewrites the default `cotalker-rag` server with the default indices. A global connection from an earlier version never worked, so it needs this step too. An entry an earlier version left only in `~/.claude/settings.json` is not found by `cotctl mcp remove`: install it again with the same name to move it, or delete it by hand.
3. **Replace old index names** in setup scripts and in servers you registered with `claude mcp add`: use `cotctl-documentation` and `cotalker-implementation`, or leave `?indices=` out to search both. `--indices` is not checked against the server, so an old name produces a connection the server rejects.
4. **Check the result** with `cotctl mcp list`: each Cotalker server should show `https://codex.cotalker.com/mcp`. It also warns about any server an earlier version left in `~/.claude/settings.json`.

## 0.15.0 — 2026-10-23

The headline is **`cotctl logs`, a new command group that reads what a Routine did when it ran** — the context the run received, the configuration it ran with, what each stage returned and its error — and saves it as JSON files, without copying anything out of the webclient. It needs backend `release-5.13.0` or later in the environment you point it at.

The rest of the release makes survey validation agree with what the server and the webclient accept, keeps a survey's stored placeholders and input labels across re-applies, makes `validate --workflow` check the forms a Workflow is actually wired to, and makes `cotctl login` and `COTCTL_TOKEN` accept only ApiTokens. Most of the nine breaking changes are YAML that used to pass and is now refused before anything is written. The *Migration* checklist at the end of this section lists everything to do.

### ⚠ Breaking changes

Grouped by theme. Each group says who it affects and what to do.

#### Survey YAML that validation now refuses

Each of these used to pass `validate`. It now fails `validate` with exit `1`, and every apply, dry runs included, refuses it with exit `2` before anything is written.

- **A `subtype` its question type does not take**, on a `textinput`, `textnumber`, `listquestion` or `datetime` question or `+table` column, in both formats. It used to pass: an unchanged export of a survey that stores one — `short_text` on a `textnumber`, say — re-applied with exit `0`, and an apply with something to write failed with the server's `500`. The error lists the values the type takes, and `--skip-semantic-validation` does not turn the check off. The one exception is `long_text` on a `textinput`, a legacy value older surveys store: it is accepted, with a warning, and sent as `short_text`, so the first apply of an unchanged survey that stores it writes `short_text` (`Would UPDATE` in a dry run) and the ones after it change nothing.
- **A `property` question's `tree.filter` or `creation.permissions` that is not a list.** Either key used to be refused only when empty, so a non-empty string went through. It is a semantic check, so `--skip-semantic-validation` turns it off. The other way round, an empty list is now accepted (see *Fixed*).
- **`dependsOn`, `showWhen` or `resetIdentifiers` at the root of a `+table` column**, in both formats. They passed, and the apply dropped them without a word, so the condition never reached the server. No export writes them there.

- **Who this affects:** anyone with hand-written survey YAML, and anyone re-applying the export of a survey that stores a `subtype` the server does not accept.
- **What to do:**
  - Set each `subtype` to a value its type takes — `short_text` on a `textinput`; `number`, `integer` or `rating` on a `textnumber`; `list` or `toggle` on a `listquestion`; `absolute`, `relative` or `createdAt` on a `datetime` — or remove the key, which is always valid.
  - A `datetime` with a `subtype` also needs a numeric `min` and `max`, which neither `validate` nor `apply` checks: without them the webclient refuses every answer (`absolute`) or accepts a single day (`relative`, `createdAt`). On `relative` and `createdAt` the limits are **seconds** before and after the reference date — copy them from the export of a survey whose limits were set in the webclient. Avoid `absolute`: the webclient refuses every answer even with the limits its own builder saves, so use `relative` or `createdAt`, or leave `subtype` out.
  - Write `tree.filter` and `creation.permissions` as lists: `filter: [<value>]` instead of `filter: <value>`, and the same for `permissions`.
  - Remove `dependsOn`, `showWhen` and `resetIdentifiers` from the column — the apply never sent them, so the stored survey does not change. A column takes no condition at all (its `conditionalDisplay`, or `command` in the raw format, is refused too): put the condition on the `table` question itself, in its own `conditionalDisplay`.

#### What a survey update writes

- **An update in the simplified format keeps each question's stored `display`.** When `surveys apply`, `apply -f` or `apply -d` updates a survey, each question and `+table` column that keeps its identifier and its type keeps its stored `display` — a field's placeholder, the labels of a `datetime`'s inputs — where the update used to send its type's default: an empty placeholder, and the default Spanish labels on a `datetime`. So an unchanged YAML now writes something different over a survey whose `display` was set in the webclient or by a raw apply; over a survey the simplified format created and nobody edited since, it writes what it wrote before. *Fixed* has the details.
- **A two-entry chat bubble — a `+text` followed by a question whose type takes a title — is read as that title and its question, whatever the `+text` is called.** A `+text` used to count as a title only when its identifier ended in `_label` or `_<digits>`, or was `labelQuestion` followed by its question's identifier. Over a bubble like `[+text mileageHeading, textnumber mileage]`, the same simplified YAML now rebuilds the stored title in place, keeping its identifier, where it used to create `mileage_label` and deactivate the stored `+text`. So it writes something different, and `surveys apply --dry-run --fail-on-destructive` no longer exits `2` on it.

- **Who this affects:** anyone who relied on a re-apply to reset a placeholder or a label, and pipelines gated on `--fail-on-destructive` over surveys with such bubbles.
- **What to do:** to put a stored `display` back to its type's default, set it in the raw format (`surveys export --format raw`, edit the `display`, apply that file) or in the webclient. `surveys apply --legacy-replace` still sends the default, but it also wipes every field the YAML leaves out. Nothing is needed to keep a survey with such a bubble: a gated pipeline that relied on that exit `2` now gets, at most, a `survey.title-conditions-dropped` warning, when the title stores a condition of its own. A YAML exported earlier, with the title as a `text` question, applies as it did.

#### Record `id`s must be ObjectIds

`validate` and every apply, dry runs included, refuse an `id` that is not a 24-character hex ObjectId on an AccessRole, Property, PropertyType, Survey, User or Workflow, `partial: true` fragments included. The `id` is refused before the record is looked up by it; an apply that reads catalogs first, such as a User's JobTitles and AccessRoles, still reads them. Two cases that passed now fail:

- `id: ""`, which every apply treated as absent;
- a malformed `id` on a User or a Survey, which fell back to the email or the `code` when the server answered `404`.

The refusal exits with the code its kind gives any refusal, with or without `--dry-run`, through `apply -f`, `apply --dir` and the kind's own `apply`: `1` for an AccessRole, Property, PropertyType or Workflow, `2` for a User or Survey. `validate` exits `1` for every kind.

- **Who this affects:** anyone whose YAML carries an empty `id`, or an `id` copied wrong.
- **What to do:** remove the `id`, or set it to the record's `_id` as its export writes it — a `# id:` comment for an AccessRole, Property, PropertyType, User or Workflow, and an `id:` field for a Survey.

#### `cotctl login` and `COTCTL_TOKEN` accept only ApiTokens

`cotctl login --token` and `--paste-token` refuse a token they cannot recognize as an ApiToken — one whose `type` claim is missing or is not `api-token`, such as a session JWT copied from the browser, or one without a `company` or an `_id` claim — with exit `1` and before sending it anywhere, where they used to save it as an ApiToken profile. `--allow-unverified-company` does not waive the `company` claim. `COTCTL_TOKEN` applies the same check, so it now also refuses a token without a `type` or an `_id` claim.

- **Who this affects:** anyone who logs in with a token copied from the browser, and pipelines that pass a token through `COTCTL_TOKEN`.
- **What to do:** mint an ApiToken with `cotctl login`, or have an admin issue one from the webclient's ApiTokens panel, and use that one instead. A `COTCTL_TOKEN` without a `type` claim may be a session JWT, which expires within 7 days, or an ApiToken old enough to predate the claim — replace it either way. A profile saved earlier from a session JWT is not checked again: it stops working when that session expires, and `cotctl login` replaces it.

#### `validate --workflow`

- **It can now fail, and exit `1`, on a Workflow it used to report as production ready.** It checks the forms the Workflow references, not only those its permissions reach (see *Fixed*), so the two form checks that fail rather than warn — "Manager in access roles of all forms" and "`_ctrl` fields hidden in forms" — can fail on a form they never saw: one without the flow's Manager permissions in its `permissionsV2`, or with an editable `_ctrl` field. And a survey listing that fails no longer reads as "no linked forms": every form check fails with `Not checked — survey listing failed`. Both reach the exit code, with or without `--json`.
- **The flow-code check is now named `Flow code prefix (2-8 chars)`**, where it said `(2-4 chars)`: it follows the `--code` rule of `workflows scaffold` (see *Changed*). The `--json` shape and the exit codes do not change, but a script that picks that check by its `name` no longer finds it.

- **Who this affects:** pipelines gated on `validate --workflow`, and scripts that read its `--json`.
- **What to do:** a new FAIL on a linked form is a finding the command used to miss — fix the form as the check says. A FAIL that reads `Not checked — survey listing failed` is about the listing, not the Workflow: re-run once the listing answers. No flag brings back the old result. In `--json`, pick a check by its `id` (`N1` for the flow-code check), which does not change, rather than by its `name`.

#### Exit codes

These cases change:

| Command | Case | Was | Now |
|---|---|---|---|
| `validate`, every apply | A `subtype` its question type does not take | `0` from `validate`; an apply with something to write failed with the server's `500` | `1` from `validate`; `2` from every apply, before anything is written |
| `validate`, every apply | A `property` question's `tree.filter` or `creation.permissions` written as a non-empty string | `0` | `1` from `validate`; `2` from every apply |
| `validate`, every apply | The same keys written as an empty list | `1` from `validate`; `2` from every apply | `0`, accepted |
| `validate`, every apply | `dependsOn`, `showWhen` or `resetIdentifiers` at the root of a `+table` column | `0`, and the apply dropped them | `1` from `validate`; `2` from every apply |
| `validate` | An `id` that is not a 24-character hex ObjectId, `id: ""` included | `0` | `1` |
| Every apply, dry runs included | `id: ""` on an AccessRole, Property, PropertyType, Survey, User or Workflow, or a malformed `id` on a User or Survey | `0` | `1` for an AccessRole, Property, PropertyType or Workflow; `2` for a User or Survey |
| `login --token`, `login --paste-token` | A token that is not an ApiToken, such as a session JWT | `0`, saved as a profile | `1`, nothing saved |
| `validate --workflow` | A referenced form fails a form check, or the survey listing fails | `0` | `1` |
| `validate --dir --remote` | Any run | `1`, the combination was refused | `0`, or `1` when an offline or remote check fails |
| `surveys apply --dry-run --fail-on-destructive` | A two-entry bubble whose `+text` title did not follow the old naming | `2` | `0` |
| `surveys export` | A chat bubble the survey read returns empty | `2` | `0`, the bubble skipped with a warning |
| `schedules get`, `export`, `activate`, `deactivate`, `logs` | A Schedule whose code contains `#` | `1`, `not found` | `0` |

A malformed, non-empty `id` on an AccessRole, Property, PropertyType or Workflow already failed with `1`, as not found; it is now refused before the lookup, with the same code.

The new `cotctl logs` commands have exit codes of their own: `3` when some log was not delivered (not the partial write it means on `apply`), and `4` when the environment's backend cannot serve the logs yet. See *Added*.

- **Who this affects:** any script or pipeline that branches on `$?`.
- **What to do:** re-check each row your scripts rely on. Even a pipeline that only tests for a non-zero exit is affected by the rows whose old or new code is `0`.

### Added

- **`cotctl logs`: read what a Routine did when it ran, as JSON files.** The scheduler keeps one log per run for 7 days: the context the run received, the configuration it ran with, what each stage returned and its error. The commands need backend `release-5.13.0` or later, and a profile whose user has the `admin-schedules-read` permission, or one that includes it, such as `admin-schedules-write`.
  - **`logs list`** lists the runs that match the webclient's filters, newest first, a page at a time: `--workflow` (alone or with `--state` or `--sla`), `--bot`, `--schedule`, `--routine`, `--tag-value`, `--owner`, `--op`, and the dates `--from`, `--to` and `--since`. It prints a table, or with `--json` the page and the count of every matching run.
  - **`logs get <logId...>`** downloads logs by id, one file per log, named after the Schedule, the run's start in UTC and the log id. `--stdout` prints the logs instead of writing files.
  - **`logs pull`** downloads every run the same filters match. Beyond one page of 100 runs it asks first, with an estimate of the time it takes; `--yes` skips the question, and with no terminal to ask on, the run stops with exit `2` instead of waiting. It refuses a pull that matches more than `--max` runs, 500 by default; raise `--max` to download more.
  - **`--parts`** downloads only part of each log: `log`, `context`, `routine`, `results`, `error`, or one stage with `stage:<key>`.
  - **A log of 2 MiB or more**, which the scheduler keeps in S3, arrives like any other. When its download URL has expired, the log is reported as expired — with the instant the URL stopped working, when the URL carries one — and no file is written for it.
  - **Log files are owner-only (`0600`) on Linux and macOS**, a replaced copy included: a log carries what its run received and returned.
  - **For scripts**, `--json` on `get` and `pull` prints a manifest of each file written and of each log missing, expired or failed. Exit `3` means some log was not delivered, and `4` that the environment's backend has no log reader yet, or cannot filter by Routine — both arrive with backend `release-5.13.0`, which the no-reader message names.
  - **`--routine` cannot see every run, and says so each time it is used**: an interrupted run, a Routine called by another Routine, and a run of `routines test`, which `--owner TEST` lists instead.
  - **Known limitation:** an `--owner` with no `--bot`, `--workflow` or `--tag-value` beside it can answer `504` in a company with a very large number of Schedules of that owner. A shorter date window does not help; one of those three filters does.
  - **This is not the audit log.** Who changed a Routine's configuration, and when, is a different record, and the command name `audit-logs` is reserved for it.
  - **A new embedded skill, `cotctl-logs`**, lets an agent use these commands: `cotctl skills install cotctl-logs`. `schedules logs <code>` still shows the recent log entries of one Schedule in the terminal; `cotctl logs` finds runs across Schedules — by Workflow, Bot, Routine and the other filters — and saves each run's full log as a file.

- **`validate --dir --remote`** runs the remote checks `validate --file --remote` runs, on every Survey and Workflow that passed the offline checks; a `partial: true` Workflow fragment is not checked remotely. The combination used to exit `1`. `--json` gains a `remoteResults` key, present only with `--remote`; its results count in `summary`, and a FAIL exits `1`. An API error on a Survey is reported as that Survey's FAIL and the documents after it are still checked; an expired session or a missing profile stops the run.
- **`validate --workflow` warns about each form the Workflow references that the survey listing does not return** — a deleted or inactive survey — in a new check, "Referenced forms exist and are active", which names the reference as the Workflow stores it: an `_id` or a code.
- **New survey warnings** from `validate` and every survey apply, dry runs included. None of them refuses a file or changes the exit code, and `-q` silences them on `apply`:
  - a `showWhen` the webclient cannot honor: an empty one, which hides the question for good, and one with more than one entry, of which the webclient reads only the first (see *Docs*). A raw `command.values` on a question with an `isCommanded` gets the same warnings. The server stores both shapes, so neither is refused;
  - an `exec.onChange`, `exec.presave` or `exec.filter` stage, which the webclient never runs. In the raw format it is sent and stored as written; in the simplified format it is never sent, so an apply also removes it from a question that stores it;
  - `subtype: long_text` on a `textinput`, which cotctl sends as `short_text`, as the webclient's survey builder does when it loads the question. Write `short_text` to silence it.
- **Two new `ruleId`s in the `--json` output of a survey dry run:** `survey.empty-chats-deactivated`, when the apply deactivates a SurveyChat the YAML cannot write — a question bubble the survey read returns empty, or a text bubble the simplified export leaves out, which a re-apply used to deactivate with no line in the dry run — and `survey.title-conditions-dropped`, when it drops a title's own condition. Both are warnings: `--fail-on-destructive` exits `2` only on a `danger` finding.

### Changed

- **The confirmation of `schedules activate` and `schedules deactivate` names the Schedule's owner.** When the owner is not `AdminSchedules` — as with the Schedules the platform creates for SLAs and State changes — a warning also goes to stderr before the command acts, with `-y` too. Nothing is refused and the exit codes do not change.
- **`workflows scaffold --code` takes 2 to 8 characters, with digits after the first letter** (`qa011`): a lowercase letter, then lowercase letters or digits. It took 2 to 4 lowercase letters, and every code it took before is still accepted.
- **`validate --workflow` checks a flow against the code it was scaffolded with.** The flow-code check and the checks on form, PropertyType and Property code prefixes read the flow code from the states PropertyType that `workflows scaffold` generates, so a flow fresh out of `workflows scaffold --name purchase-orders --code po` no longer warns that its codes lack the prefix `purchase`. When that PropertyType carries no such code — as in a flow built in the webclient — they fall back to the part of the `nameCode` before its first underscore, as before. The flow-code check applies the `--code` rule, so a prefix of 5 to 8 characters, or one with digits, now passes. These checks only warn, so the exit code does not change.
- **`workflows scaffold --output-dir` accepts an existing directory.** It refuses — exit `1`, naming the files and writing nothing — only when one of the six files it generates is already there; it used to refuse any existing directory, even an empty one. The `--states` help now shows display names as typed (`"Approved,In purchase"`), which is what the flag has always kept.

### Fixed

- **Lookups that found the wrong record, or none.**
  - `routines get`, `routines export` and `routines test` look up exactly the code they are given. A code containing `#`, `?`, `/`, `\` or `%` could make the lookup find another routine — `routines test 'daily#x' -y` resolved, and ran, the routine `daily`. The code is now sent encoded, and a Routine with another code than the one requested is now reported as not found.
  - `schedules get`, `export`, `activate`, `deactivate` and `logs` find a Schedule whose code contains `#`, as the codes the platform gives the Schedules of SLAs and State changes do. They answered `Schedule "…" not found` and exited `1` for a Schedule that exists.
- **Exports that pass `validate` again.**
  - `surveys export --format raw` no longer writes `resetIdentifiers: [""]`, nor a reset identifier that names no question of the export. The empty entry the webclient's builder stores becomes `resetIdentifiers: []`, or the `command` is left out when the reset was all it held; an identifier naming a question the survey no longer returns — removed or deactivated — is left out, with a warning, as in the simplified format. The first apply of such an export stores an empty list in place of `[""]`, which changes nothing in the form, and erases the left-out identifiers from the stored reset.
  - `validate` and every apply accept a `property` question whose `tree.filter` or `creation.permissions` is an empty list — what the webclient saves for a tree with no narrowing, and for inline creation open to every user, and what `surveys export` writes back. `tree.target` is still required.
  - `property-types export` leaves out `min`, `max`, `arrayMin` and `arrayMax` when they are stored as `null`, and `validators` when nothing is left, so the file passes `validate`. `property-types get` no longer prints `min: null`, `max: null` or `default: null`.
- **Survey exports that keep more of the survey.**
  - `surveys export` no longer fails on a chat bubble the survey read returns empty because its questions were deactivated or deleted. It used to exit `2`; the bubble is now skipped with a `SKIPPED` warning that names the SurveyChat an apply of the export deactivates, and the export exits `0`.
  - The simplified export keeps the question of a `[+text, question]` bubble, with its reset, whatever the `+text` is called. It used to write the `+text` as a `text` question and leave the question out, so the exported YAML of those surveys changes. A title's own condition, help text and `required` are not kept in the simplified format: the export warns about each and points to `--format raw`, and the dry run warns about the condition.
  - The simplified export warns about a condition operator the simplified format does not accept, such as the `=` older webclient versions stored, and points to `--format raw`. The operator is still written as stored, so `validate` still refuses the file, but the export now says so first.
- **Re-applying a survey in the simplified format no longer empties a field's placeholder or renames a `datetime`'s labels.** A `textinput`, `textnumber` or `property` question kept the placeholder set in the webclient only until the next apply, and a `datetime`'s labels from the English webclient were replaced with the Spanish defaults. An update now keeps the stored `display`, in `+table` columns too, except where the YAML sets it: a `text` question's `label` and a `listquestion`'s `options[].label` are its whole `display`, and a `gps`, `image`, `file` or `signature` question sends its `label` as the first entry and keeps the stored ones after it. A new question, a changed type, and a `datetime` whose `dateMode` adds or drops the time input get the default. The dry run lists each `display` the update changes and counts each stored one it keeps as `preserved`.
- **`validate --workflow` and Workflow dry runs.**
  - `validate --workflow` checks the forms a Workflow is wired to. A form is linked when the Workflow references it — a StartForm's `requiredSurvey`, a transition's `requiredSurvey`, a State's `surveyTriggers` — or when its `permissionsV2` grant one of the flow's TaskGroup permissions, and a form linked both ways counts once. Only the second kind used to count, so a Workflow wired through its States reported `No forms linked to this workflow` and its form checks checked nothing. The form-code check now names the forms it checked, and the survey listing no longer fails on a backend configured with a lower page limit.
  - A Workflow's dry run lists a declared `cardLabels` equal to the stored one as `preserved`, so the diff alone shows that the labels survive the apply. It counts in the headline's `preserved` and reaches `--json` as one more `diff[]` entry, `field: "dynamicPropertyTypes"` with `kind: "preserved"`.
- **Script checks on `+table` columns.** The `context` of a column is checked against its row: a sibling column no longer draws a warning, and `responses#parent#X` is looked up in the row. A root question or the table itself in a column's `context`, and a column of another table, get their own warning, since in the cell they resolve empty. A column's `onDisplay`, `onPlay`, `postsave` and `onSubmitSuccess` warn that a cell never runs them, and a column's `preload` no longer draws the missing-`context` warning, since a cell runs it with `src` alone. No exit code changes.
- **`validate`, dry runs and apply no longer hang on a long `code` with an invalid character near its end** — a Property, JobTitle, Routine, Schedule, SLA or Webhook `code`, a Routine's `dataType[].key`, a Workflow's `nameCode` or a StateMachine's `code`. The same codes are accepted as before, and the errors that quote the pattern now write it `^[a-z][_a-z0-9]*$`.
- **Credentials and connection.**
  - The `[cotctl] Credentials from $COTCTL_TOKEN …` line prints after the first accepted response, and never for a refused token. The `EXPIRED at …` line is gone: an expired token stops before it is sent.
  - A `401` with `COTCTL_TOKEN` names the URL it was sent to and the likely causes — a revoked token, or one from another environment — instead of calling it "expired or revoked".
  - A trailing `/api` in `--api-url` or `COTCTL_API_URL` is dropped, with a notice. Requests used to go to `/api/api/…` and fail with a `404`.
  - A response that is not JSON names where its URL came from: `COTCTL_API_URL` or the profile. The error for a command run without `-c` names `COTCTL_TOKEN` and `COTCTL_API_URL`.
  - `login --token` and `--paste-token` no longer invent an expiry for a token from the ApiTokens panel, which has none: they report `no expiry`, as `COTCTL_TOKEN` does. A profile saved earlier keeps the invented date until the next `cotctl login`.
- **Messages.**
  - A Survey's validation messages name a question type the way its YAML writes it: ``columns is only valid on a `type: table` question`` (or `+table` in a `chat[]` YAML) instead of the internal content type, and a refused type change of a saved table column reads in the YAML's own keys — `type: textnumber (subtype: number) → type: textinput`, `dateMode: date → date_time`. What is refused did not change.
  - A repeated `identifier` in a simplified Survey points at the repeat and names the question that already has it — `questions[2].identifier: Identifier "x" is already used by questions[0] (label "First field")` — where the error named itself.
  - `validate --workflow` on a Group that is not a Workflow says so, with the message `workflows get` gives, instead of a raw `API Error 404`. It still exits `1`.

### Docs

- **The skills embedded in the CLI describe 0.15.0**: `cotctl logs` and the new `cotctl-logs` skill, what a survey update keeps, the `subtype` values each question type takes, the raw format's round trip, and the `workflows scaffold` rules.
- **Earlier guidance was corrected on these points** — worth checking if you configured from it:
  - **Not every `showWhen` entry has to hold.** The webclient reads only the first entry, so a list of them is neither an AND nor an OR: two `eq` entries only ever match the first value, and a numeric range written as a `gte` entry and an `lte` one is only the `gte`. For an OR, write one `op: regex` entry with `|` between the values. `regex` never matches a `textnumber` or a `datetime` answer, so an OR cannot be written on those.
  - **The raw format does not guarantee a re-apply that changes nothing.** The first apply of a raw export over a survey built in the webclient usually still sends an update (`Would UPDATE` in a dry run), because what the webclient stored differs from what a raw apply writes; from the second apply on, the raw round trip changes nothing. The error that points a failed simplified export to `--format raw` now says this too.
  - **The `cotctl-routines` and `cotctl-bots` skills point to `cotctl logs`** for a Routine's or a Bot's runs, where they said the backend had no way to read them.

### Migration

1. **Install 0.15.0** — `npm install -g @cotctl/cli@0.15.0`. From 0.14.x, cotctl announces it by itself and, in a terminal, offers to install it (a standalone binary is shown the command instead); in CI or with `-y` it only prints a notice. It never installs a minor version unasked, since one carries breaking changes, and `COTCTL_NO_UPDATE_CHECK=1` turns the check off. In CI, move the pinned version on purpose, after reading the breaking changes above.
2. **Run `validate --dir` over the directories that hold your Surveys, Workflows, AccessRoles, Properties, PropertyTypes, JobTitles and Users before you move a pipeline to 0.15.0** — it does not recognize the other kinds — and fix what it refuses: a `subtype` its question type does not take, a `tree.filter` or `creation.permissions` that is not a list, a condition at the root of a `+table` column, an `id` that is not a 24-character hex ObjectId. Add `--remote` to run the remote checks on every Survey and Workflow too.
3. **Give every `datetime` with a `subtype` a numeric `min` and `max`** — seconds on `relative` and `createdAt` — and prefer `relative` or `createdAt` over `absolute`, or leave `subtype` out.
4. **Replace any token that is not an ApiToken** in `COTCTL_TOKEN` and in `cotctl login --token` or `--paste-token` — a session JWT copied from the browser above all — with one minted by `cotctl login` or issued from the webclient's ApiTokens panel.
5. **Re-check pipelines gated on `validate --workflow`**: it now checks every form the Workflow references, and in `--json` a check is found by its `id`, not its `name`.
6. **Re-check pipelines gated on `surveys apply --dry-run --fail-on-destructive`** over surveys whose `+text` titles do not end in `_label`: the dry run no longer exits `2` on them.
7. **Reset a placeholder or an input label in the raw format or in the webclient**: a simplified re-apply now keeps the stored one.
8. **Before using `cotctl logs`**, check that the environment runs backend `release-5.13.0` or later, and that the profile's user has `admin-schedules-read`, or a permission that includes it such as `admin-schedules-write`.
9. **Re-check every branch on `$?`** against the table in *Exit codes*.

## 0.14.0 — 2026-10-10

A large release with one idea behind most of it: **an update now changes only what your YAML says.** Until now every `apply` filled each key the YAML left out with its default before sending an update, so re-applying a file could quietly empty permission lists, reactivate records or stop a schedule's cron. From this release an omitted key keeps its stored value, an element of a keyed list is matched with its stored counterpart, re-applying a YAML that changes nothing sends nothing, and an export writes only what is stored. On top of that, **`partial: true`** lets a document edit one element of a long list — one schema node, one bot stage — without restating the rest.

The release also moves many failures from the middle of an apply to before anything is written, makes the dry run report what the apply will actually do, and brings many exit codes in line with their contract (see *Exit codes* below). And it is **the first version that checks for new versions of itself**, which means the move from 0.13.x to 0.14.0 is still a manual install — see *Version updates* under *Added*. The *Migration* checklist at the end of this section lists everything to do.

### ⚠ Breaking changes

Grouped by theme. Each group says who it affects and what to do.

#### Updates keep what your YAML leaves out

An update used to fill every key the YAML omitted with its default — `[]` for a workflow's five permission lists, a user's roles or a job title's lists, `7` for `hideClosedAfterDays`, `true` for `isActive`, `60` for a schedule's `timeoutMinutes` — and overwrite whatever the server had. Now an update carries only the keys the YAML declares, and the server keeps the rest. A create still fills every default. The same rule reaches inside nested structures:

- **Objects the server replaces whole are completed from the stored one**, so a key left out of them keeps its value: an SLA's `start`, `end`, `data` and `pb`; a bot's `parametrizedBot`; a schedule's `body`; a state machine's `asset`; a survey's `nameTranslations`, `editable`, `hidden` and `post`; a user's `hierarchy`; and a workflow slot's bot when the stored slot holds one bot. A declared list is still the complete list — except a property type's `schemaNodes`, which keep the nodes the YAML leaves out. A webhook's `context` and each survey question still travel as written.
- **List elements are matched with their stored counterpart, and keep the keys they omit**: a bot's commands by `slashCmd` (a survey command by `surveyIds`) and their `arguments` by `name`; the stages of a bot, a routine, an SLA's `pb` and a schedule's `body` by `key`, as long as they keep their bot type; a routine's `dataType` inputs and a property type's schema nodes by `key`. So a command that omits `isActive: false` stays deactivated, and a stage that omits `isCritical` keeps it. A stage is completed at its own level only: a `data` or `next` it declares travels whole. A command that is neither a slash nor a survey command is never matched and travels as written, and `apply` warns on stderr which stored keys it loses. In a routine's `dataType` and a schedule's `body.stages`, which the server updates by position, `apply` also warns which keys an element keeps from the stored one it lands on.
- **A stage that omits `version` keeps its stored version; `version: null` (or `""`) puts it back on the bot type's default.** In a schedule, which already kept the stored version, what is new is that `version: null` unpins the stage.
- **A survey trigger that omits `bots` keeps the bots stored for that survey.** It used to be sent with an empty list, which wiped them.
- **A property type update sends `viewPermissions` as written.** It used to send `[]` unless the YAML said `hidden: false`. An update that writes `hidden: true` and no `viewPermissions` still removes them, now with a warning.
- **A written `[]` now empties three lists that used to ignore it:** a bot's `extraData`, a workflow state's `next`, and a user's whole `hierarchy` when `boss`, `peers` and `subordinate` are each written as `[]` — a list left out keeps its stored value.
- **Updating an inactive User or JobTitle whose YAML omits `isActive` succeeds, and the record stays inactive.** It used to be refused — with exit `2` from `users apply` and `jobtitles apply` — unless `--allow-reactivate` was passed, which then reactivated it.

Two paths keep the old behaviour on purpose: `--legacy-replace-workflows` (on `apply` and `workflows apply`) and `surveys apply --legacy-replace` still build the update from the create defaults, so a field the YAML omits is still wiped.

- **Who this affects:** anyone whose YAML relies on leaving a key out to reset it, or on a key left out of a nested object being dropped.
- **What to do:** write every key an update must reset, with the value you want:
  - `[]` to clear a list — a workflow's permission lists, a user's `accessRoles`, a survey trigger's `bots`, a property type's `viewPermissions` — and, to empty a user's whole `hierarchy`, `[]` in each of `boss`, `peers` and `subordinate`;
  - `""` to clear a text inside one of the objects above — a translation left out of a survey's `nameTranslations` now stays stored until the YAML writes it as `""`;
  - `isActive: true` to reactivate a record (plus `--allow-reactivate` for a User or a JobTitle) or a bot command, `isCritical: false` on a stage, `required: false` on a routine input;
  - the default itself wherever you relied on it, such as `hideClosedAfterDays: 7` or `timeoutMinutes: 60`;
  - `version: null` on a stage that must go back to its bot type's default — and in a schedule, remove a `version: null` that should keep the stored version.

  The other way round, **leave out** a bot's `extraData`, a state's `next`, or a user's `hierarchy` or any one of its three lists, to keep them. `cotctl workflows scaffold` without `--states` writes `next: []` on the `in-progress` state: if that state got transitions in the webclient, remove the line or write them before re-applying. A pipeline that relied on that refusal to leave an inactive User or JobTitle untouched now gets `0` with the rest of the YAML applied — take the record out of the YAML instead.

#### Exports write only what is stored

Every `export` used to write a key the stored entity lacked with its default, and re-applying that export sent those keys as changes. Now a key the entity lacks stays out of the export, and re-applying an unchanged export sends nothing.

<details>
<summary>Keys an export no longer fills in, by kind</summary>

- `roles export`: `description`.
- `property-types export`: `isActive`, `hidden`, `viewPermissions`, `propertyImportPermissions` and `schemaNodes`; in each node `isArray`, `validators.required`, `weight`, `isActive` and `isHidden`.
- `properties export` and `webhooks export`: `isActive`.
- `jobtitles export`: `isActive`, `accessRoles`, `allowedExtensions` and `elements`.
- `users export`: `name.lastName`, `name.secondLastName`, `phone`, `accessRoles`, `extra`, `settings` and each `hierarchy` list.
- `workflows export`: `weight`, `isActive`, the five permission lists, `hideClosedAfterDays` and a state machine's `isActive`.
- `routines export`: `type`, `isActive`, `dataType` and each input's `required`.
- `slas export`: `reset`, `repeat`, the `start` and `end` lists and `data.baseDate`.
- `schedules export`: `cronTimeZone`, `timeoutMinutes`, `priority`, `owner`, `execPath`, `tags`, `hooks`, `isSystem`, `runVersion` and the keys of `exponentialBackoff`.
- `bots export`: `extraData` and `commands`; in each command `isSlash`, `isSurvey`, `showHelp`, `isActive`, `surveyIds` and `arguments`, and in each argument `isOptional`.

</details>

Two more exports changed shape. `users export` writes the hierarchy of the profile's company only; it used to fall back to the user's first company. `workflows export` leaves out a transition's `canChange` that the YAML cannot express (`task-ui`, `*`, several values) instead of turning it into `manual` or `none`, so re-applying keeps it; a transition created from such an export starts as `manual`.

Three exports still send an update when re-applied unchanged: `users export` leaves out an inactive access role, with a warning, so the re-apply removes it from the user; `routines export` writes the routine's `code` as its `display` when it stores none; and the first re-apply of a survey built in the webclient rewrites it in cotctl's shape — it reads `would-update`, not `no-op`, and the dry run's diff does not show why, since it covers the survey's root fields only.

- **Who this affects:** scripts that read keys from an exported YAML, and anyone keeping exports made with 0.13.0 or earlier — in a repository, for instance.
- **What to do:** read a missing key as the default the export used to write. **Re-export every YAML exported with 0.13.0 or earlier before re-applying it**, or it sends as changes the defaults the entity does not store. Re-export it into a scratch folder and merge it into the YAML you keep — or delete from that YAML the keys listed above — rather than overwriting a file that holds edits not yet applied. The costliest case is a schedule stored without `cronTimeZone`: the old export wrote `America/Santiago`, which moves its cron three or four hours away from the scheduler's own zone, and the `isActive: true` it wrote relaunches the cron in that zone right away. `apply` now warns about such a zone.

#### Schedules: status and cron

The scheduler stops the cron of a running schedule — status `running`, `tick` or `idle` — whenever it updates it. This release makes `apply` deal with that explicitly:

- **An update no longer changes a schedule's status.** `apply` used to leave every schedule it updated in `pending`, which reactivated a canceled one, and a YAML without `isActive` counted as active. Now only `isActive: true` or `isActive: false` activates or deactivates; an omitted `isActive` does neither.
- **With `isActive: true`, `apply` relaunches the cron right after the update** — the same call `cotctl schedules activate` makes — and shows it as `+ activate` after the code in the dry run, the confirmation prompt and the result line, and as `statusCall` under `--json`. That suffix replaces the dry run's stderr line `apply will also + activate the schedule.` The cron starts again with the new configuration once its `time` has passed.
- **A YAML that omits `isActive` leaves an updated running cron stopped**, while the status keeps reading what it read, until `cotctl schedules activate <code>` — or until the scheduler service restarts, at a moment nobody picks, such as the next deploy. `apply` exits `0` and warns on stderr.
- **A schedule that runs once is never relaunched**, since with its `time` in the past it would run again right away. `apply` warns when it updates a finished one, and when `cron: ''` empties the cron of a running one.
- **A schedule that is `done`, `error` or `incomplete` now counts as active.** `isActive` is compared with the status alone, as `cotctl schedules export` reads it: active unless `canceled`. So `isActive: false` now deactivates a finished schedule, moving it to `canceled`, and `isActive: true` alone no longer runs one again.
- **A relaunch that fails after the update exits `3`**, from `schedules apply` and `apply --dir`: the update is stored, so a re-apply would send nothing and the cron would stay stopped. A status change that fails after the update exits `1`, since a re-apply sends it again.

- **Who this affects:** anyone who applies schedules, and any script that reads their output or retries on a non-zero exit.
- **What to do:**
  - Write `isActive: true` in the YAML of every schedule whose cron must keep running — `cotctl schedules export` writes it. Write it too to reactivate a canceled schedule, which an update used to do by itself.
  - Remove `isActive: false` from a finished schedule that should keep its status, and run `cotctl schedules activate <code>` to run a finished one again.
  - On exit `3`, run `cotctl schedules activate <code>` instead of re-applying.
  - A script that read `apply will also + activate the schedule.` (or `+ deactivate`) on stderr reads the suffix after the code on stdout instead — `Would UPDATE: <code> + activate`, `Updated: <code> + activate`, the `[UPDATE]` and `[updated]` lines of `apply -d` — or `"statusCall"` under `--json`. One that matched a line ending in the code accepts the suffix.

#### `partial: true` and the `partial` key

`partial: true` is new in this release (see *Added*), and it changes how a document that already carries the key is read:

- **On a PropertyType or a Workflow, `partial: true` is now read.** 0.13.0 dropped the key without a warning and applied the document as a complete one: it refused a fragment for the required fields it left out, applied a complete document as a full update, and created the entity when none was stored. Now the document edits only the elements it names, and one whose entity is not stored is refused.
- **Any other value of the key, and the key on any other kind, is refused** before anything is sent, by `validate`, `apply -f`, `apply -d` and every per-kind `apply`. `partial` takes only `true`, and only on a PropertyType, Bot, Workflow, Routine, SLA or Schedule document. 0.13.0 dropped the key from an AccessRole, Property, User or Survey document without a word.
- **A refused partial document exits with the code its kind gives any refusal:** `1` for a PropertyType or a Workflow, `2` for a Bot, a Routine, an SLA or a Schedule, and `2` for a Workflow that names a deactivated state machine. A refused `partial` key exits `2` from `apply -f` and from the commands that give a refusal `2`, but `1` from `roles apply`, `properties apply`, `property-types apply`, `workflows apply` and `validate`; `apply -d` treats the file as one it cannot parse, exits `1`, and goes on with the other files only under `--continue-on-error`.

- **Who this affects:** anyone whose YAML already carries a top-level `partial` key.
- **What to do:** remove `partial: true` from a PropertyType or Workflow YAML that should still be applied whole, or that creates its entity. Remove the key, whatever its value, from AccessRole, Property, User, Survey, JobTitle and Webhook documents, and any value but `true` from the six kinds that take it.

#### `file://` references

- **Every kind now reads `file://` in its script fields**, not only a Survey: the `data.src` of a `CCJS` or `ESMCode` stage — in a Bot, a Routine, an SLA, a Schedule or a Workflow's bot slots — and a Survey's `src`, `editable.src`, `hidden.src` and the `src` of an `exec` hook on a question or a table column. A CCJS stage's `data.src: "file://script.js"` used to reach the server as that literal path; it is now sent as the file's content. `validate -f`, `apply -f`, `apply --dir` and every per-kind `apply` read them.
- **Only those fields.** 0.13.0 read a Survey's references in any `src` key, at any depth. A `file://` in any other `src` key now keeps its text, with a warning that `-q` does not silence; one in a key other than `src` was never read and draws no warning.
- **A reference must stay inside the YAML file's directory.** `file://../…`, an absolute path elsewhere, and a symlink that leads outside it — a linked file, or a path under a linked directory — are refused with exit `1` before the document is sent, even when the file exists; the error says where a link leads. A symlink whose target stays inside is still followed. The limit is the directory of **each file**, not the root of `--dir`, so a project with one folder per kind and a shared scripts folder beside them runs into it.
- **A reference that cannot be read fails with exit `1`** — a missing file, a directory, or a named pipe, which used to leave the run waiting forever. `validate -f` now reports it, for every document of the file; it used to pass such a reference outside a Survey and let the apply send the literal path. Outside a Survey it fails before anything is sent, unless `apply --dir --continue-on-error` skips the whole file that holds it and applies the others — the run still exits `1`, or the `2` or `3` another document gives. A Survey's fails before that Survey is sent: a multi-document `surveys apply -f` goes on with the other Surveys, while `apply --dir` stops there unless `--continue-on-error` is given — with `-y`, after writing the files before it.
- **In a `partial: true` document, a `file://` in the `data.src` of a stage written without its `name` is refused**, since the document alone cannot tell the stage's bot type.
- **The file's extension only decides a warning.** A file ending in `.js`, `.mjs` or `.cjs` is read without one; a file with any other extension is read with a warning, which `-q` silences in an apply. When the reference is a symlink, the extension that counts is the one of the file it leads to.

- **Who this affects:** anyone who keeps scripts in files referenced with `file://`.
- **What to do:** move each script — or copy its folder — under the directory of the YAML file that references it, instead of linking it, and point the reference at the new path; create the file a reference names, or write its content inline. Write inline the content of a `file://` in a `src` key that is not a script field. In a `partial: true` document, write the stage's `name` (`CCJS` or `ESMCode`). A pipeline whose `validate -f` passed a reference that `validate --dir` refused now fails at that first step.

#### Bot stages: required `data` entries and versions

- **Every apply, `--dry-run` included, refuses with exit `2` a bot stage written without a `data` entry its bot type requires** — in a Bot, a Routine, an SLA, a Schedule and a Workflow's bot slots, with or without `partial: true`. The required entries come from the live bot catalog for the stage's bot type and version, and the rule is the webclient's: an entry may not be absent, `null`, `""` or `[]`, nor may a list hold such an element (`user: ["", "u1"]` is refused as `data.user[0]`). It applies to a new stage, a stage moved to another bot type or version, and an update that drops an entry the stored stage has. A stage written over a stored one that already lacks the entry only draws a warning, so an export re-applies over the stages it came from. A catalog that cannot be read skips the check with one warning.
- **A `PBScript` stage needs `data.data`** — the routine's input — besides `data.code`, in every version. Every PBScript example cotctl shipped left it out, and the ones that passed an input put it beside `data.code`, where it never reached the routine.
- **`schedules apply` checks each stage's `version` against the catalog**, as routines, SLAs and bots already did, and refuses with exit `2`, `--dry-run` included, a version the bot type does not register, or none on a type with no default. It used to apply cleanly and fail when the schedule ran. `slas apply` now refuses the same case with `2` instead of `1`.

- **Who this affects:** anyone who applies bot stages — and especially anyone promoting an export from one company to another, as from QA to production: the check compares with the stages stored *there*, so a stage not stored there yet is new, and every entry it lacks is refused.
- **What to do:** give each entry the refusal names (`data.<key>`) a value; a stage that moves to another version needs every entry that version requires. Put a routine's input under `data.data`, and write `data: {}` when the routine takes none. **Re-export routines exported with an earlier version**: those exports lost every empty object, so their `PBScript` stage is refused where the stored one holds `data.data: {}`. For versions, write one that `cotctl bot-types versions <BotType>` lists, or leave it out on a type with a default.

#### New refusals before anything is written

Each of these used to pass `validate` and the dry run and then fail in the middle of the apply, or be stored in a way nobody intended. They are now refused up front.

**Workflows**

- **`asset.property` takes one Property code, and a `generic` asset must have it.** A generic asset with no `asset.property` or with `property: []` — `asset.property must name one Property on a generic asset: the server refuses to save the asset without it` — and any asset with a list of two or more are refused with exit `1`, `--dry-run` included, on an update too. They used to fail at the state machine's write, with a server error. A `unique` asset may still leave the key out. **What to do:** declare `asset.property` on every generic asset, with the one code the asset is — `cotctl workflows export` writes it.
- **A key the Workflow root does not declare is refused** with exit `1`. A key written one level too high — `cardLabels` at the root instead of under a state machine — used to be dropped without a word; the message says where a state machine field goes (`stateMachines[].cardLabels`), and answers a `code` or a `name` with the root's `nameCode` or `nameDisplay`. **What to do:** move the key under the state machine it belongs to, or remove it.
- **A Survey the server does not have is refused before the first write**, with exit `1`, `--dry-run` included: a transition's `requiredSurvey`, a StartForm's `requiredSurvey.surveyCode` and a state's `surveyTriggers[].survey`. The apply used to stop halfway, after creating the Group, the TaskGroup, the state machine and its states, and exit `3`. A Survey that the same `apply --dir` applies earlier counts as present. **What to do:** apply the Survey first, or add it to the directory. A cleanup step that waited for exit `3` in this case now gets `1`, with nothing left to clean.
- **A state machine whose `code` a deactivated state machine holds is refused** with exit `2`, before anything is written, `--dry-run` included. The dry run used to plan a create, and the apply wrote the Group and the TaskGroup before the server refused it. Nothing in the API updates or reactivates a deactivated state machine. **What to do:** remove it from the YAML, declare it with `isActive: false` to leave it as stored, or give it another code.

**Surveys**

- **`dateMode` takes only `date` or `date_time`**, on a `datetime` question and on a `datetime` column of a `+table`: `validate` exits `1` and an apply `2`. Any other value — `time` and `datetime` included, or an empty `dateMode:` — used to be saved as a date only, without the time of day and without a word. There is no time-only mode. **What to do:** write `dateMode: date_time` where the question should capture the time of day, and `date`, or nothing, where it should not. A `+table` column already saved as a date stays one — on a column, `date_time` is a type change the apply refuses — so capture the time in a new column.
- **A `table` question whose `max` is below 1 is refused**, with `max must be at least 1 row — remove it to keep the 50-row cap` (`validate` exits `1`, an apply `2`), even when an unedited export of such a table is re-applied. **What to do:** remove the `max`. Such a table only half works today — the webclient refuses to submit it — and without `max` it takes up to 50 rows; set a `max` of 1 or more only to actually limit the rows.
- **A YAML that would write one stored chat twice is refused** with exit `2`, `--dry-run` included. The server keeps the last write, so one of the questions used to leave the survey without a word. Two kinds of YAML do it: one that gives a new question the identifier of a stored title while keeping that title's question, and one that declares apart two questions the survey stores in one chat. **What to do:** give the new question another identifier, and declare two questions that share a chat with the `chat` format, which keeps them together.
- **A question identifier — or the title name cotctl gives a question, `<id>_label` or `<id>_label_<n>` — that another question of the company already holds exits `2` with `Identifier "<id>" cannot be reused`**, instead of `1` and the server's raw `500`. That includes a question a survey stopped declaring, which the server keeps. **What to do:** declare the question with another identifier; neither cotctl nor the public API can delete a stored question.
- **`surveys export --format` takes only `simplified` or `raw`**, in lower case. Any other value — `xml`, `json`, `RAW` — exported the simplified format and exited `0`; it now exits `1`. **What to do:** pass one of the two, or leave the flag out for the default.

**Other kinds**

- **A PropertyType schema node's `editable` block is refused** with exit `1`. The platform has no `editable` on a schema node and dropped it, `file://` included, without a word. **What to do:** remove the block; to keep users from editing the field, use `isNonEditable: true`.
- **A `name` (AccessRole, Bot), a `code` (PropertyType) or a `stateMachine` (SLA) made only of whitespace is refused like an empty one** — exit `1` for an AccessRole or a PropertyType, `2` for a Bot or an SLA. An AccessRole or a Bot used to be written named with spaces. **What to do:** give the field a value.
- **Reading a Routine found by its `code` needs the `admin-pbscripts-read` permission** — `routines get`, `routines export`, `routines test`, and an apply of a Routine document without `id` whose routine exists — because cotctl now reads it the way the webclient does. A profile without it gets `API Error 403` and exit `1`. **What to do:** grant the profile's user `admin-pbscripts-read`, the permission `routines list` already needs.
- **A batch that declares the same entity twice fails before that entity is written**, where the last document used to win: two documents of one kind with the same `code`, `name`, `email` or `nameCode` — an SLA's `code` within its state machine — in one file, or anywhere in the directory under `apply -d`. Every `apply` exits `2`; with `apply -d --continue-on-error`, the files that do not repeat it still apply, and each document skipped with the refused file is named. **What to do:** keep one document per entity — the last one, which used to win.
- **`apply --dir --dry-run` refuses a User, a JobTitle or a Survey's `permissions` that names an AccessRole by a name the directory renames away, or a role the directory leaves inactive**, with exit `2`, as the apply already did. **What to do:** write the role's new name, and remove a role the directory leaves inactive, or activate it.

#### Exit codes

What each code means as of this release — the cases in the table below now line up with it:

- **`0`** — success.
- **`1`** — the default failure: a runtime failure (the network, the server, a catalog that cannot be read), a file or `file://` reference that cannot be read, every `validate` failure, and what an AccessRole, PropertyType, Property or Workflow refuses.
- **`2`** — a YAML refused before its document was sent (other documents of the same run may have been sent) for a Survey, User, JobTitle, Bot, Routine, SLA, Schedule or Webhook, plus three refusals that exit `2` whatever the kind: an entity declared twice, a bot stage missing a required `data` entry, and a state machine `code` that a deactivated one holds. Apart from that, `2` also means a `danger` finding under `--dry-run --fail-on-destructive`, and a survey that `surveys export` cannot model.
- **`3`** — an apply that stopped partway and left something needing attention — resources a Workflow created, or a schedule whose cron relaunch failed — which wins over any other code.

These cases change:

| Command | Case | Was | Now |
|---|---|---|---|
| Every `apply`, `roles`, `properties` and `property-types apply` included | A batch declares the same entity twice | `0`, the last document won | `2` |
| `surveys apply`, `apply -f` | A survey YAML they refuse: a schema or semantic error, an identifier another survey holds, a question type change, a reference that does not resolve, a renamed `code`, an unknown AccessRole or `permissionsV2` code, a table edit its locks refuse | `1` | `2` |
| `surveys apply`, `apply -f`, `apply --dir` | A question identifier or title name another question holds | `1`, the server's raw `500` | `2`, `Identifier "<id>" cannot be reused` |
| `slas apply`, `schedules apply`, `apply --dir` | A YAML they refuse: the schema, a `cron` that does not parse, a `PBScript` stage naming a routine the company lacks, an SLA `stateMachine` missing — or ambiguous without `--task-group` — or `start` / `end` states it does not have, an unregistered bot version | `1` (`0` for a schedule stage's unregistered version, which was not checked) | `2` |
| `apply --dir` | A document its own command refuses with `2` | `1` | `2`, also after `--continue-on-error` |
| `apply --dir --dry-run` | A User, JobTitle or Survey naming an AccessRole the directory renames away or leaves inactive | `0`, or `1` | `2` |
| `bots apply`, `routines apply`, `users apply`, `jobtitles apply`, `apply -f` with a User or JobTitle | A runtime failure: a PBScript catalog that cannot be read, a User or JobTitle lookup that fails | `2` | `1` |
| `bots apply --dry-run` | An HTTP or network failure while previewing a bot | `2` | `1` |
| `apply -f`, `workflows apply -f` | A workflow apply that stopped partway, under `--rollback` too | `1` (from `workflows apply -f`, only when a failed request stopped it) | `3` |
| `workflows apply`, `apply -f`, `apply --dir` | A Survey the server does not have | `0` from a dry run; `3` (`1` from `apply -f`) after writing part of the workflow | `1`, nothing written |
| `workflows apply`, `apply -f`, `apply --dir` | A state machine `code` that a deactivated one holds | `0` from a dry run; `1` or `3` after writing the Group and TaskGroup | `2`, nothing written |
| `schedules apply`, `apply --dir` | The cron relaunch fails after the update | — | `3` |
| `users apply`, `jobtitles apply`, `apply -f`, `apply --dir` | An inactive User or JobTitle whose YAML omits `isActive` | Refused: `2` from `users apply` and `jobtitles apply`, non-zero from `apply` | `0`, applied, stays inactive |
| `jobtitles apply` | A system JobTitle's code typed back wrong at its prompt | `2` | `0`, `Apply cancelled.` |
| `surveys export` | A `--format` other than `simplified` or `raw` | `0` | `1` |
| `surveys apply --dry-run --fail-on-destructive` | The update would deactivate questions | `0` | `2` |
| `workflows apply` / `surveys apply --dry-run --fail-on-destructive` with a legacy-replace flag | The write empties a permission list | `0` | `2` |
| `apply --dir` without `-y` | Its preview finds an error, without `--continue-on-error` | Asked; a yes wrote the files before the error | The error's code, nothing asked or written |

`slas apply` and `schedules apply` still exit `1` for a request that fails while the SLA is looked up, a routine catalog that cannot be read, and a script stage without `--allow-script-bots`.

- **Who this affects:** any script or pipeline that branches on `$?`.
- **What to do:** re-check each row your scripts rely on. Even a pipeline that only tests for a non-zero exit is affected by the rows whose old or new code is `0`: it now fails, or passes, where it did not.

#### Output that scripts read

- **An entity your YAML does not change is reported as unchanged, never as updated.** The result line reads `Unchanged` from most per-kind `apply` commands, `<kind> "<identifier>" unchanged — nothing to send` from `apply -f` and `surveys apply`, and `[unchanged]` from `apply -d`; a dry run prints `No changes` (`[NO-OP]` under `apply -d`) instead of `Would UPDATE`. Each summary gains an `unchanged` count after `updated`, and `updated` counts only what was sent. Under `--json` the action is `no-op` in a dry run and `unchanged` in an apply.
- **What `--rollback` deactivated reads as rolled back, not as created**: `<kind> "<identifier>" rolled back — created, then deactivated` from `apply -f`; `[rolled-back]` and an `N rolled back` count from `apply --dir`; `Rolled back <kind>: <identifier>` from `workflows apply`, which now prints result lines after a partial apply; `"action": "rolled-back"` under `--json`.
- **Under `--json`, stdout carries only JSON.** The confirmation prompt and `Apply cancelled.` of `surveys apply`, `workflows apply` and `properties apply` print on stderr.
- **A repeated entity skipped under `apply -d --continue-on-error`** reads as a `[skip]` line, a `skipped` count in the summary, and `"action": "skipped"` under `--json`.
- **A runtime failure in a User's or a JobTitle's pre-apply checks** reads `Pre-apply checks could not run for …` instead of `Pre-apply validation failed for …`, and a failed User lookup reads `Could not look up the user by id "…"`.
- **A multi-document `surveys apply -f` goes on after a survey that fails** — its read, its write, or a `file://` it cannot read — where it used to stop the file there. The failed survey prints `Error: <code>: …` (a `"would-error"` line under `--json`), and the exit code does not change. `surveys apply` has no `--continue-on-error` to choose the old behaviour.

- **Who this affects:** scripts that parse result lines, summaries or the `action` field.
- **What to do:** accept the new values, and add the `unchanged` count to `updated` when you compare it with the number of documents. To stop at the first survey that fails, apply each survey from its own file, one call per file, and stop at the first non-zero exit.

#### Dry-run gates and interactive runs

- **`surveys apply --dry-run --fail-on-destructive` exits `2` when the update would deactivate questions.** A stored question the YAML leaves out is deactivated, and the dry run now reports it as a `danger` finding — `⚠ DANGER`, and `"ruleId": "survey.questions-deactivated"` under `--json`. 0.13.0 did not report it, so the gate passed. The gate is all or nothing: a question you remove on purpose fails it too. An unmodified export made with 0.13.0 or earlier can fail it as well, because that export misread a title named `labelQuestion<identifier>` as a question of its own and left the real one out (see *Fixed*).
- **Under `--legacy-replace-workflows` and `surveys apply --legacy-replace`, the dry run shows the write those flags make**, so `--fail-on-destructive` now exits `2` where that write empties a permission list (`workflow.permissions-wipe`, `state-machine.requiredSurvey.permissions-wipe`, `survey.permissions-wipe`). The dry run used to compare the YAML with the stored values and report those fields as preserved. `apply -f` and `apply --dir` show the same findings and still exit `0`: they have no `--fail-on-destructive`.
- **Without `-y`, `apply --dir` previews the whole directory before it asks** (see *Fixed*), and a preview that finds an error ends the run with that error's code — `2` for a refused YAML, `1` otherwise — without asking or writing anything, unless `--continue-on-error` is given. In 0.13.0 a yes applied the files before the error. A declined prompt that shows errors exits with their code, where it exited `0`.

- **Who this affects:** pipelines gated on a dry run, and scripts that answer the `apply --dir` prompt.
- **What to do:** in a gated pipeline, declare a question to keep it; to remove it on purpose, check the question the gate names and apply without the gate — a real apply ignores the flag. Re-export surveys exported with 0.13.0 or earlier before gating them. Under the legacy flags, declare the permission list to keep it, or drop the flag, whose absence merges what the YAML omits. To apply what a broken directory still holds, pass `--continue-on-error`; to skip the preview, `-y`.

### Added

- **Version updates: cotctl tells you when a newer version is out, and installs the ones without breaking changes.** Before every command but `cotctl update`, it reads the latest published version of `@cotctl/cli` from npm.

  - **In a terminal**, an update without breaking changes — a patch, such as `0.14.0` to `0.14.1` — is installed before the command, which then runs on the new version and returns its own exit code. One with breaking changes — before 1.0, a minor version bump, such as `0.14.x` to `0.15.0` — is offered on every command with three options, `update`, `continue` and `cancel`, next to the link to its release notes; `cancel` exits `0` without running the command, and choosing `update` exits `1` without running it when this copy cannot update itself, another cotctl process is installing an update, or npm fails.
  - **Without a terminal, or with `-y`/`--yes`**, it never asks and never installs: it writes a notice to stderr and runs the command, without touching stdout. A terminal means that stdin, stdout and stderr are all attached to one and the `CI` environment variable is not set, so a CI job, a pipe or redirected output count as unattended — but a script started from a terminal does not. Set `COTCTL_NO_UPDATE_CHECK=1` in such a script, or pass `-y`, so it neither installs a patch partway through nor stops at the prompt.
  - The check waits at most a second and a half, is ignored silently when it fails, and its result is kept for 12 hours next to the profiles. **`COTCTL_NO_UPDATE_CHECK=1` turns it off.**
  - Only an installation made with `npm install -g` on macOS or Linux, with write permission on npm's global directory, updates itself. A standalone binary, an installation inside a project or through `npx`, Windows, and an installation made with `sudo` are shown the command to run by hand instead. A standalone binary is also told to delete that file or replace it with the new version's: if it comes first in your `PATH`, it keeps running the old version.
  - If an automatic install fails, cotctl says so, carries on with the current version, and does not retry that version for 12 hours. A whole installation is cut off at five minutes.

  **`cotctl update`** updates to the latest version on demand, also without a terminal. It exits `0` when it updated or was already up to date, and `1` when it could not reach npm, this copy cannot update itself, another cotctl process is installing an update, or npm failed.

  **0.13.x and earlier do not carry the check**, so the move to 0.14.0 is manual: `npm install -g @cotctl/cli@0.14.0`, or replace the standalone binary with the 0.14.0 one. From then on the notices come by themselves.

  **In CI, cotctl never updates itself**: a pipeline keeps running whatever version its install step fetched, and gets a notice on stderr on every command while a newer one exists. Install a pinned version (`npm install -g @cotctl/cli@0.14.0`) rather than the latest — an unpinned install picks up the next minor release, breaking changes included, on its next run — and move the pin on purpose, after reading that release's breaking changes. Set `COTCTL_NO_UPDATE_CHECK=1` in the job to skip the lookup before every command.

- **`partial: true` edits one element of a keyed list without rewriting the others.** A PropertyType, Bot, Workflow, Routine, SLA or Schedule document that carries it names only the elements it changes. To edit one node of a property type with fifteen, write the type and that node — its `key` and the change — and the other fourteen stay as stored:

  ```yaml
  kind: PropertyType
  code: office_location
  partial: true
  schemaNodes:
    - key: address
      display: Street address
  ```

  - **What it reaches:** a property type's `schemaNodes` (by `key`); a bot's `commands` (by `slashCmd` or `surveyIds`) and their `arguments` (by `name`); a workflow's states (by `property`) with their `next` (by `target`) and `surveyTriggers` (by `survey`); and the stages (by `key`) of a bot's `parametrizedBot`, a routine's `body`, an SLA's `pb`, a schedule's `body` and the bot in each of a workflow's bot slots. It works in `apply -d`, `apply -f` (a PropertyType or a Workflow), `property-types apply`, `bots apply`, `routines apply`, `slas apply`, `schedules apply` and `workflows apply`.
  - **How it merges:** a named element is completed from its stored pair, so it may leave out what the schema otherwise requires — a node's `basicType`, a stage's `name`, a state machine's `name`, `propertyType` and `asset`, a schedule's `time` and `body`. The merged document is then validated whole: an issue in what the document writes refuses it, naming the element (`schemaNodes[key="serial"].basicType: …`), and an issue the stored entity already has elsewhere is a warning. Inside a named stage, `data` and `next` merge key by key: write one key to change it, `null` to remove it, or `{}` to empty the whole field — `next: { ERROR: notify }` reroutes one branch and keeps the others. A schedule removes no key, since its scheduler keeps them: there, a `null` or `{}` over a stored value is refused, and a branch is emptied by writing it as `""`.
  - **What it never does:** delete, reorder or create. A stored element the document leaves out keeps its place; a new one is added last with a warning — and so is an element whose key was edited, such as a survey command's `surveyIds`; a document whose entity is not stored is refused. A bot's `commands: []` deletes nothing under the marker. The one exception is a workflow bot slot written as `bots: []`, which is emptied as without the marker, deleting the bot stored there with its stages; the dry run and the apply warn of it, and `-q` does not silence that warning. A stage the merge leaves unreachable is warned of; applying the full document, without the marker and without that stage, is what deletes it.
  - **It never guesses:** an element whose key the stored list repeats, or that the document names twice, is refused before anything is sent, naming the key — and so is a declared bot in a workflow slot that stores several bots.
  - **What it reports:** the dry run lists the stored elements the document keeps (`Kept 14 schemaNodes the partial YAML does not name (partial: true deletes nothing)`), the apply names them on its result line, and `--json` carries them as `preservedElements` with `reason: "partial"`. `validate -f` and `validate -d` check a partial PropertyType or Workflow on its own, with its required fields optional; a partial Bot, Routine, SLA or Schedule is checked by `apply --dry-run`.
  - **Not covered:** a routine's `dataType` (a partial routine that declares it is refused), a survey's questions, lists of values such as permission codes, and every other kind. `--legacy-replace-workflows` refuses the marker, and editing a stored `PBScript` stage still needs `--allow-script-bots`.

- **`apply` warns on stderr before an update that takes something away or stops something** — with `--dry-run`, in an interactive apply and with `-y` alike. `-q` does not silence these warnings, and none of them changes an exit code:
  - a User losing access roles — which takes the user out of the task groups those roles grant;
  - a TaskGroup losing permission codes, list by list (a dry run reports them as findings instead: a list emptied whole as `DANGER`, any other loss as `warn`, carried in `destructiveChanges` by `workflows apply --dry-run --json`);
  - a running cron that a YAML omitting `isActive` updates, or that `cron: ''` empties;
  - a property type's view permissions emptied by `hidden: true`;
  - a Bot losing commands, each named by `slashCmd` or `surveyIds`, where a dry run used to show only the count;
  - a workflow bot slot stored with several bots, all of which the declared bot replaces;
  - a schedule stage or a routine input written over another stored one, naming the keys it keeps from it;
  - a cron moved to a time zone the schedule does not store — for `America/Santiago`, the zone an old export wrote, the warning also says to re-export.
- **More dry runs print a per-field diff.** `apply -f --dry-run` and `apply --dir --dry-run` print, under each PropertyType, Property, Workflow (with its state machines and states) or Survey, the diff the per-kind commands print. The new `--diff <mode>` sets how much — `off`, `compact` (the default) or `verbose` — `-q` drops it, and `apply --dir --json` carries the whole diff. `property-types apply --dry-run` shows what an update changes, one line per schema-node field, where it printed only `Would UPDATE`.
- **`schedules apply --json` and `apply --dir --json`** print one JSON object per line on stdout, in the shape of `surveys apply --json`: `statusCall` (`activate` or `deactivate`) when a schedule update is followed by that call, `file` under `apply --dir`, and a failed document as `"action": "would-error"` with its `error`. The prompts print on stderr. `apply -f` refuses `--json`.
- **`conditionalDisplay` takes `resetIdentifiers` on its own**, on a question no other question commands: the webclient clears those answers whenever this question's answer changes, which is what empties the answers nested under a main option. `dependsOn` and `showWhen` go together or not at all, and `resetOnHide` is refused without them. `surveys export` now writes such a reset in this form, where it used to drop it — and **earlier versions refuse a YAML that uses it**, so a team that shares exports should move to 0.14.0 together.
- **New warnings for configuration that applies and then does not work:**
  - a `+survey` question embedding an inactive survey — the backend fails to load a public survey that embeds one;
  - the survey keys the server does not store — `onlyChannelCreation`, `responders`, `representation`, `bounds` and `reassignable`: a create gets their defaults whatever the YAML says, and an update that is sent erases a value another client stored — the warning before such an erase survives `-q`;
  - `conditionalDisplay.resetOnHide: true`, which the server does not store, so it clears no answer — `resetIdentifiers` is what does;
  - a StartForm's or a transition's permission code that no active AccessRole grants — a typo, an AccessRole id where a code belongs, or a code only an inactive role grants. No user holds it, and a list made only of such codes keeps the StartForm or the transition from everyone;
  - a `bots export` whose YAML cannot be re-applied as it is, because a survey command is stored without `surveyIds`;
  - a card-label slot that `isActive` lists but that holds no PropertyType, from `workflows export`;
  - a Workflow bot stage that lacks a required `data` entry, from `validate -f --remote`.

  And `validate --dir` looks for each Survey a Workflow names among the directory's Surveys, reporting one it does not declare as a warning, since it may already exist on the server.

### Changed

- **Large companies see fewer server reads.** `apply --dir`, `surveys apply -f` and the Workflow apply look each survey code up once per pass or per file, read a Workflow's state Properties in one batched request, and read the bot-version catalog once per pass instead of once per document. The writes and the exit codes do not change.

### Fixed

- **Re-applying what you already applied changes nothing.**
  - `apply` sends only the keys whose value differs from what the server holds, and no request at all when none does. A re-apply used to write every entity again, and the write was not harmless: task groups, state machines, states, SLAs and bots were saved again, a property type pushed its schema nodes to its task groups again, a survey deactivated and reactivated all its chats, and a schedule update stopped an active cron. A survey is saved whole, so it is sent in full or not at all. A value stored in another shape — a list in another order, another type — is still sent: the cost is one extra request, never a lost change.
  - The dry run announces what the apply does. An existing entity is no longer always `would-update`, and changes the apply never sends are gone: a Bot's `extraData` and a Routine's `description`, `dynamicPropertyTypes`, `nameTranslations` and `requiredSurvey.autoCreateTask` on workflows, a Property's `schemaInstance` reference, a Survey's `permissions` under `--skip-remote-validation`, and StartForm and transition `permissions` shown as AccessRole ids.
  - A schedule's `time` and `endDate` are compared as the instant the scheduler stores, and a date-time without a zone designator means UTC, whatever the zone of the machine running cotctl — `apply` warns about one, so write it with `Z` or an offset. The scheduler ignores `owner` and `runVersion` on an update, so they no longer count as changes, and `apply` warns when they differ from the stored values.
  - A Routine is read the way the webclient reads it, so an empty object such as a `PBScript` stage's `data: {}` survives: a routine written that way converges instead of reporting the same change after every apply, and `routines export` keeps it. `routines test` no longer sends a `version: null` for the bot and its stages, which a company with `enableSecurity` refused, and `routines get --json` prints the routine as `routines list --json` does.
  - A workflow bot stored without a pinned version is no longer sent back as `version: null`, which the server's own validator rejected: a StartForm, subtask, transition or survey trigger that omitted `bots` could fail the update of its state machine or state.
- **Exports that now apply again.**
  - `workflows export` no longer fails on a state machine with a `generic` asset (`asset.property.map is not a function`); the Property code it writes resolves back on apply, and an `asset.property` with one code now applies.
  - `workflows export` leaves out a slot's `bots` when the slot stores more than one bot, with a warning, and a state's sub-workflow `subtask.target` — `apply` refused both — and the update keeps the stored values.
  - `slas export` writes `start.states` and `end.states` by Property code, so re-applying no longer fails with `state id … does not belong to the target StateMachine`.
  - `surveys export` keeps `isBulkForm` — re-applying a bulk form's export used to turn it off and take the form out of the **Actions** menu of a workflow's task view — and the `onPlay` button of a question with no `onPlay` script, which re-applying deleted.
  - `surveys export` folds a title named `labelQuestion<identifier>`, as solution presets name them, into its question. It used to export the title as a `text` question and drop the question it titles, so applying the export deactivated that question. **An export made with 0.13.0 or earlier still lacks the question: export the survey again before applying it** — with `-y`, the apply deactivates it without asking.
  - `surveys export` no longer writes `resetIdentifiers: [""]`, nor an identifier that names no question of the export — it warns instead — both of which made `validate` and every apply refuse the file it had just written.
  - In a survey built in the webclient, a question's title (`<question>_<digits>`) is no longer counted as a question the update deactivates, and the apply writes it back under its stored identifier and `_id` instead of replacing it with a new title. A real question whose identifier ends in `_label` is now named when an update deactivates it.
- **Surveys.**
  - A conditional question that depends on another conditional question keeps reacting to it, whatever their order in `questions`.
  - A survey YAML that omits `questions` is no longer refused when the survey has a table.
  - `validate -f --remote` accepts a child survey declared earlier in the same file, as `surveys apply -f` does.
  - A question the survey removed and the YAML declares again is refused with `Identifier "<id>" belongs to a question removed from this survey`, instead of a claim that another survey holds it.
  - An apply about to erase a `resetIdentifiers` stored on a question says so before writing, even under `-q`. `surveys apply --dry-run --legacy-replace` warns when a declared `editable` without `src` would delete the stored script.
  - New warnings, which `-q` silences: a `display` on a simplified question or `+table` column, which was never sent — on a `text` question the visible text is its `label`, rendered as Markdown; a `dateMode` on a type other than `datetime`; and a `resetIdentifiers` with no condition on a `text` question.
  - `surveys list --all` lists the inactive surveys too.
- **Dry runs refuse what the apply refuses.**
  - A PropertyType dry run runs the schema-node immutability check and resolves a pinned `id` as the apply does, so a changed `basicType`, or an `id` the company does not have, fails the preview too. A node that omits `subType` keeps the stored one instead of failing with `subType is immutable`, and each node is compared with the stored node it actually replaces.
  - `apply -f --dry-run` and `apply -d --dry-run` print the destructive findings they computed and never showed — a permission wipe, a deactivation, the questions an update deactivates — and an apply of a Survey, a Property or a Workflow prints the same findings on stderr before writing, with the dry run's severity; `-q` keeps them. `--dry-run` and `-y` now name the questions a survey update deactivates, in the `questions[]` and the `chat[]` formats.
  - `apply --dir --dry-run` reads a reference to what the same directory creates as the apply will find it: an SLA naming a Workflow's state machine or states; a JobTitle naming a Property, a PropertyType or an AccessRole; a Survey's `permissions`, `permissionsV2`, `+person` JobTitle, `propertiesChannel` or `propertiesLimit`; a User's access role, job title or `hierarchy`; a Property's `COTProperty` reference; a Routine's `PBScript` stage; and an AccessRole the directory renames or reactivates through its `id`. A reference to something only a later file creates is still an error, as in the apply.
  - A Workflow dry run shows its TaskGroup's fields — the permission lists, `hideClosedAfterDays`, `availableViews`, `defaultView`, `defaultSelectedTaskTab` — a StartForm moved to another Survey, a state machine's `asset`, and the `initialStateMachine` the apply sets.
  - A workflow update may leave out the `version` of a bot type with no default when the stored stage pins one; it used to be refused with `version must be specified`.
- **Prompts show the warnings while you can still decline.**
  - Without `-y`, `apply --dir` runs the directory as `--dry-run` does, with the same flags, and prints that preview before it asks. The prompt totals it — `3 CREATE · 12 UPDATE · 40 NO-OP · 1 ERROR — Apply 15 changes to dev?` — and is skipped when there is nothing to send; a file it cannot read is an `ERROR` row, as with `-y`. Each stored entity is read twice: once to preview, once to write.
  - `bots apply`, `property-types apply` and `apply -f` with property types print their warnings before the prompt, and list each entity as `CREATE`, `UPDATE`, `NO-OP` or `ERROR`. The User, JobTitle, SLA, Schedule, Webhook and Routine prompts label an unchanged entity `NO-OP`, and an interactive `workflows apply` runs its own dry run before asking. `users apply` warns about a user it creates with no password and no `--notify-email` before you confirm.
  - `property-types apply` and `apply -f` stop before the prompt, having written nothing, when planning a document fails, and report the documents they handled when another one fails.
  - A Ctrl-C at a prompt, or a system JobTitle's code typed back wrong, stops `apply --dir` — `--continue-on-error` included — and every per-kind `apply`: what was already applied is reported, and the run reads `Apply cancelled at a prompt: nothing after it was applied.`
  - The password prompt of an automatic re-login prints on stderr, so it no longer lands among `--json` lines. `routines apply` prints each warning once.
- **Workflows, property types and SLAs.**
  - `workflows apply` patches only the level the YAML touches, the Group or the TaskGroup, and a YAML whose only root field is `defaultSelectedTaskTab` now applies it.
  - A transition that omits `canChange` keeps its stored value instead of becoming `manual`.
  - A property type update sends its schema nodes in their stored order, the omitted ones in place and the new ones last; a YAML listing them in another order produced an update the server rejected as forbidden.
  - A JobTitle update that omits `accessRoles` no longer asks for the typed confirmation on the `admin` and `bot` job titles, and a User's `displayName` uses the stored last name when the YAML omits `name.lastName`.
  - The Workflow apply's warning about a routine's required `dataType` inputs reads them from `data.data`, and says when one is written beside `data.code`, where it never reaches the routine.
  - An SLA resolves a state whose Property a batched read left out, instead of refusing it as not found.
  - A workflow apply that a failed request stopped prints the result lines of what it wrote, and still exits `3`.
- **Messages, help and `--json`.**
  - `properties list --json`, `property-types list --json`, `roles list --json`, `surveys list --json` and `workflows list --json` print `[]` when nothing matches, instead of a line of text.
  - `workflows apply -q` drops the advisory warnings, as its help promises, and `surveys apply`, `workflows apply` and `properties apply` no longer print `--quiet ignored with --json`.
  - An update the server refuses for changing a read-only field, such as a `code`, names the field in every environment — `Attempted to modify a read-only field (path: /code)`, or `API Error 403` with a `Debug:` line — and keys such as `password` or `token` in that `Debug:` part read `[REDACTED]`.
  - The hint for a refused `code` change names the entity refused. For a JobTitle it gives the steps: deactivate the stored one with `cotctl jobtitles deactivate <code>`, apply the YAML without `id` to create the new `code`, and move the users to it.
  - A server `500` on a User names the write it answered: `Update rejected by server (HTTP 500)` or `Hierarchy PATCH rejected by server (HTTP 500)`.
  - A Bot or a Routine with an empty `name` or `code` is named by its position (`document <n>: name: name is required`), and messages joined with `; ` no longer carry a stray period.
  - `surveys export -o json` and `-o yaml` no longer suggest a `--format json` or `--format yaml` that does not exist. `schedules activate` and `schedules deactivate` describe what they do: `activate` sets a schedule in any status back to `pending`, and `deactivate` cancels one in any status. When the user cannot create an ApiToken, `cotctl login` points at `--paste-token`, or `--token` for a non-interactive run.

### Docs

- **The skills embedded in the CLI describe 0.14.0**: the `file://` rules, the version notice, `partial: true`, what an update sends and what it keeps, the `--json` fields `preservedElements`, `diff` and `destructiveChanges`, and `cotctl bot-types list` for the bot type catalog. The `@cotctl/cli` README describes `partial: true`.
- **Earlier guidance was corrected on these points** — worth checking if you configured from it:
  - A StartForm's or a transition's `permissions` take **permission codes**, not AccessRole ids. A list of ids matches no user and keeps the transition from everyone: replace each id with the permission code it was meant to require. `apply` now warns of a code no active AccessRole grants.
  - A `PBScript` stage passes only `data.data` to its routine (see *Bot stages* above).
  - `resetOnHide: true` has no effect; `resetIdentifiers` is what clears answers. And cotctl cannot set a survey's `onlyChannelCreation`, `responders`, `representation`, `bounds` or `reassignable`.
  - To soft-delete a routine, export it, set `isActive: false` and apply it back. A stub with a placeholder stage replaces the routine's real stages.
  - `apply --dir` applies files and documents in order: a child Survey, and the Routine a `PBScript` stage calls, must come in an earlier document or file; the Property a `COTProperty` names, in an earlier file; a User a `hierarchy` names, in the same file or an earlier one.
  - `apply -f` refuses `--continue-on-error` with exit `1`; it was described as ignored. `bots apply` asks you to type the bot name before `commands: []` deletes every command, `-y` included, while `apply --dir` names the commands in its preview instead. `apply` (`-f` or `--dir`) has no `--fail-on-destructive`, and a `danger` finding is not always asked about: `-y` skips the question and `apply --dir` never asks it. `schedules activate` leaves the cron `pending` until its `time` has passed.

### Migration

- **Install 0.14.0 by hand once** — `npm install -g @cotctl/cli@0.14.0`, or replace the standalone binary. It is the first version that announces the next ones. In CI, pin the version and set `COTCTL_NO_UPDATE_CHECK=1`; in a script started from a terminal, set it too or pass `-y`.
- **Re-export every YAML exported with 0.13.0 or earlier before re-applying it** — schedules (their time zone), surveys (`labelQuestion` titles) and routines (empty objects) above all. Export into a scratch folder and merge into the YAML you keep, rather than overwriting edits not yet applied.
- **With 0.14.0 installed, run `apply --dir --dry-run` (or each kind's `apply --dry-run`) over your YAML before you move a pipeline to it**, and fix what it refuses, such as a bot stage missing a required `data` entry (`data.data` on `PBScript`), a `generic` asset without `asset.property`, a Workflow naming a Survey the server lacks, a `dateMode` other than `date` or `date_time`, a table `max` below 1, a `file://` outside the YAML file's directory, an entity declared twice, a `partial` key.
- **Write what an update must reset** — `[]`, `""`, `isActive: true`, `version: null`, `bots: []`, `viewPermissions: []` — and leave out a bot's `extraData`, a state's `next` and a user's `hierarchy` to keep them.
- **Write `isActive: true` on every schedule whose cron must keep running**, and remove `isActive: false` from the YAML of a finished schedule that should keep its status: the apply now deactivates it.
- **Move `file://` scripts under the directory of the YAML file that references them.**
- **Re-check every branch on `$?`** against the table in *Exit codes*, and every parser of result lines or `--json` against *Output that scripts read*.
- **Re-check pipelines gated on `--dry-run --fail-on-destructive`**: a survey YAML that leaves out a stored question, and a legacy-replace write that empties a permission list, now exit `2`.
- **Move the team, and every pinned CI install, to 0.14.0 together when you share survey exports**: earlier versions refuse the `conditionalDisplay` with `resetIdentifiers` alone that 0.14.0 exports write.
- **Remove `partial: true` from PropertyType and Workflow YAML meant to be applied whole**, and any `partial` key from the kinds that do not take it.
- **Grant `admin-pbscripts-read`** to the profiles that read or apply routines by `code`.
- **Replace AccessRole ids in StartForm and transition `permissions`** with the permission codes they were meant to require.

## 0.13.0 — 2026-10-02

A reliability release for survey validation. The headline is that **a survey embedding another survey is no longer rejected because of how the embedded survey is named** — the most visible of several checks that failed on YAML that was valid, or broke outright instead of reporting an error. One gap closed in the other direction: two fields that have to be lists are now checked as lists instead of being misread.

### ⚠ Breaking changes

**A `filters` written as a map, and a jobTitle `jobs` written as a single value, now fail validation.**

On a `+property` question `filters` has to be a list, and on a `+person` question with `allow: jobTitle` so does `personFilter.jobs`. A filter missing its leading `- `, or `jobs: mgr` instead of `jobs: [mgr]`, used to pass the semantic check — `validate` exited `0`, and so did `surveys apply --dry-run --skip-remote-validation`. The apply that followed then failed without naming the problem, or looked up one JobTitle per letter of the value. Both now report `filters must be a list` or `jobs must be a list`, name the question, and exit `1`. Under any other `allow`, `jobs` is still not read and still not checked.

- **Who this affects:** anyone whose survey YAMLs write a `+property` filter without its leading `- `, or a single-value `jobs` under `allow: jobTitle` — and any survey that `0.12.0` already applied from one of those files.
- **What to do:** start each filter with `- `, and write `jobs` as a list. Then check the surveys `0.12.0` applied **with a validation flag off**: under `--skip-remote-validation` it wrote a single-value `jobs` to the survey as a string, and under `--skip-semantic-validation` it wrote a missing one as an empty list. Those surveys **export without their JobTitle codes**, and re-applying that export fails with `jobs must not be empty when allow is "jobTitle"` — add the codes back as a list before you re-apply.
- **If you branch on exit codes:** with `--skip-semantic-validation` the apply now refuses both before writing anything, and exits `2` — `1` under `apply --dir`.

### Fixed

- **A survey that embeds another survey is no longer reported as missing because of how it is named.** `surveys apply`, `apply` (`-f` or `--dir`, `--dry-run` included) and `validate --remote` resolved each `+survey` question's `surveyCode` with a search the backend matches against the survey's **name**, not its code. A sub-survey named "Agregar Producto" with code `so_add_product` came back as `Survey with code "so_add_product" not found` and the command exited `1` — on valid YAML, an unchanged `surveys export` included. The only way past it was `--skip-remote-validation`, which switches off the survey's other remote checks along with it. The check now resolves codes the same way `apply` does when it writes the reference, so the two agree on what exists: a code that no survey carries is still reported, with the same message, and a reference to an inactive survey passes.

- **A `+survey` question whose `surveyCode` is missing, empty or not a string gets an error instead of breaking the command.** A `surveyCode` such as `123` or a list stopped `validate` and `apply` outright; an empty one, or one carrying an accent or a slash, failed the apply with an HTTP 400 from the backend. They now get the usual `survey requires a non-empty surveyCode` or `Survey with code "…" not found` and exit `1`.

- **A survey that references more than ten PropertyTypes, JobTitles or Properties no longer fails on all but ten of them.** Each kind of reference was looked up in a single request, which the backend answers with at most ten results. With eleven or more distinct codes of one kind — in `+property` questions, in the JobTitles of its `+person` questions, or in `propertiesChannel` / `propertiesLimit` — the rest came back as `… not found` and the command exited `1` on valid YAML. Which codes failed depended on the backend's ordering rather than on your file, so the same reference could pass in one survey and fail in another. Each lookup now asks for every code it sends.

- **A `+property` question without `filters`, or a `+person` question without `personFilter`, is reported instead of breaking the command.** The apply stopped on an internal error that hid `property requires at least 1 filter` or `person requires personFilter` along with every other error it had already found. Those are now reported together, and the command exits `1` as it does for any other invalid survey. `validate --remote --skip-semantic-validation` broke the same way; it now completes its remote checks.

- **`properties apply`, `workflows apply` and `jobtitles apply` no longer fail with HTTP 431 when their YAML carries many long codes.** They looked codes up in requests of up to 100 whatever their length, so enough long PropertyType or Property codes made a request larger than the backend accepts. They now split them the way the survey checks do.

- **The help of `--skip-remote-validation` and of `validate --remote` names what each one covers.** `--skip-remote-validation` said "Skip remote identifier validation", but it skips the survey's remote checks of identifiers, of references to surveys, PropertyTypes, JobTitles and Properties, and of permission names. Three things still reach the API with the flag: a missing sub-survey and an unknown AccessRole in `permissions` still stop the apply, because both are resolved when the survey is written, and a YAML that sets the survey's `id` still has its `code` compared with the server's. `validate --remote` said it checked identifiers; it also checks a survey's references to surveys, PropertyTypes, JobTitles and Properties.

### Docs

The question-type reference now says that a `+property` question's `filters` and a jobTitle `jobs` have to be lists, and that a `person` question needs its `personFilter`; the troubleshooting page lists this release's new messages with their fix. The `apply --dir` page no longer says surveys are applied in reference order: they go in path order, so a child survey that does not exist yet has to sort first. The `surveys` page expands `--code` and adds that `--search` matches names.

### Migration

- **Run `validate` over your YAML before you upgrade a CI gate.** The two list rules are reported there now, and a file that breaks either one was already being misread on the next apply.
- **Re-check the surveys `0.12.0` applied from a single-value `jobs`.** They export without their JobTitle codes; add the codes back as a list before re-applying.
- **Drop `--skip-remote-validation` if you added it to get a sub-survey through.** The false `not found` it worked around is fixed, and the flag was switching off the survey's other remote checks with it.

## 0.12.0 — 2026-09-11

A consolidation release. The headline is that **`cotctl` can now authenticate from the environment**, so a pipeline no longer has to hand-write a profile file. Alongside it, two state-machine settings that could only be configured from the webclient became declarable from YAML — and, in the same pass, stopped being silently erased on every apply.

### ⚠ Breaking changes

**`validate --dir` now fails on two things it used to let through.**

A directory that exits `0` today can start exiting `1`, for either of two reasons. The first is **a survey's semantic errors** — repeated identifiers, a reserved identifier, a `dependsOn` pointing at an identifier that does not exist. Those rules ran only at apply time until now. The second is **a `file://` reference that does not resolve**, in any kind — a PropertyType carrying `editable.src: "file://missing.js"` passed as a plain string before and now fails the run.

- **Who this affects:** anyone running `validate --dir` as a CI gate over a directory of YAML.
- **What to do:** run it once before you upgrade the pipeline, and fix what it reports. Nothing new is wrong with those files — the same failure was already waiting on the next `apply`.

**`conditionalDisplay` and `command` inside a `+table` column are now rejected.**

Neither key was ever evaluated at column level: the client always renders every cell of a table. A YAML that validates and applies today stops doing both.

- **Who this affects:** anyone whose survey YAMLs put a condition on a table *column*.
- **What to do:** move the condition up to the `table` question itself, which is the level that is actually evaluated. Conditional display on a top-level question is unchanged.

**`surveys export` now exits `2`, not `1`, when the simplified format cannot represent the survey.**

This matches the contract every other input failure follows — `0` ok, `1` runtime failure, `2` invalid input. A transport or authentication failure still exits `1`.

- **Who this affects:** only a pipeline that tests for `== 1` specifically. One that treats any non-zero exit as a failure is unaffected.
- **What to do:** if you branch on the exit code, add `2`. And note this is a different `2` from the one above: a `+table` column refusal is a schema failure, which exits `1` from `validate`, `apply` and `surveys apply` alike.

**`surveys export` no longer writes `conditionalDisplay` or `command` inside a column.**

Since neither key does anything at that level, an export → edit → apply round trip was carrying a field with no effect.

- **Who this affects:** anyone who diffs exports against a file produced by an earlier version.
- **What to do:** expect the two keys to disappear from the next export. On the raw format this also removes an inert `command` value from the backend on the next apply, because a raw round trip replaces the question's content wholesale. Nothing observable changes, but the removal is real.

**`workflows apply --dry-run` reports up to two more `preserved` fields per state machine.**

Nothing about the apply changed. The two fields below stopped being wiped, and a preserved field is also a *reported* one, so the headline `N preserved` count grows.

- **Who this affects:** only a script that parses that number or diffs the dry-run output verbatim.
- **What to do:** re-baseline the expected output. There is no change in behaviour behind the new count.

### Added

- **`cotctl` can authenticate from the environment, with no profile on disk.** Export an API token and the API URL of the environment it belongs to, then drop `-c/--company`:

  ```bash
  export COTCTL_TOKEN="$CI_COTCTL_TOKEN"
  export COTCTL_API_URL="https://www.cotalker.com"
  cotctl apply -f survey.yaml --yes
  ```

  Until now a pipeline had to write `~/.cotctl/config.json` by hand, reproducing an internal file format. The configuration is now built in memory and **nothing is written to disk**. The company is read from the token itself, so it cannot disagree with the credential, and one line goes to `stderr` naming where the credential came from.

  Four things worth knowing before you wire it up:

  - **`-c` still wins.** The variables are consulted only when `-c/--company` is absent, so no existing invocation changes meaning if `COTCTL_TOKEN` happens to be exported.
  - **It fails hard when the token is rejected.** On a `401`, or once the token has expired, `cotctl` stops and names `COTCTL_TOKEN` — it does not fall back to a password prompt, and it never writes your token into a profile behind your back.
  - **A browser session token is refused.** Only an API token is accepted, and the check costs no network call.
  - **`COTCTL_COMPANY_ID` is optional and asserts which company the job expects.** A token belonging to another one stops the run before anything happens, naming both ids.

- **`cotctl login --token` logs in with no terminal attached.** It takes a pre-generated API token as an argument instead of at a prompt, in three forms: the value itself, a file path (`--token @<path>`), or standard input (`--token -`).

  ```bash
  echo "$CI_COTCTL_TOKEN" | cotctl login --token -
  ```

  **Prefer the indirect forms.** A bare value sits in the process arguments, where any process on the same host can read it. Neither indirect form can hang: `--token -` gives up after 10 seconds and stops reading at 8 KB, and `--token @<path>` warns — it does not fail — when the file is readable beyond its owner.

  **Do not name that CI variable `COTCTL_TOKEN`.** That name is reserved as an environment credential and exporting it changes the behaviour of every later command that omits `-c`.

  A CI run also needs `--yes`, and on most environments `--allow-unverified-company`: if the token's user cannot read the company record the check cannot conclude, and `--yes` deliberately does not answer that one.

- **A state machine can now declare the labels its task cards show.** Until now `cardLabels` could only be configured from the webclient. The YAML takes a slot → PropertyType **code** map, so declaring a slot is what activates it:

  ```yaml
  stateMachines:
    - code: sm_po_main
      cardLabels:
        status1: pt_po_priority
        status3: pt_po_supplier
  ```

  Slots may be sparse, and the card renders them in ascending slot order. **Omitting the key preserves whatever the webclient configured**; declaring the map deactivates every slot it leaves out, and `cardLabels: {}` deactivates all of them — `--dry-run` now says which labels the card stops showing. An unknown slot key is a validation error, and `validate --dir` resolves each slot against the PropertyTypes declared in the directory, so a typo is caught before the apply turns it into a `400`.

- **A state machine can now pin the extensions its tasks accept.** Same shape, same resolution by code:

  ```yaml
  stateMachines:
    - code: sm_po_main
      allowedExtensions:
        - pt_po_photo
        - pt_po_signature
  ```

  **An absent key and an empty list are different instructions.** Omitting the key preserves the server's list; `allowedExtensions: []` declares an empty list and **removes every extension** the state machine accepted. The list is replaced wholesale rather than merged, so an omitted entry stops being an accepted extension, and `--dry-run` reports how many would be lost.

- **`defaultSelectedTaskTab` — the tab a task opens on — now round-trips.** The field was invisible to `cotctl` in both directions, so a workflow configured from the webclient lost the setting the moment anyone rebuilt its YAML from an export. Accepted values are `notes`, `channel`, `task`, `documents` and `null`. **There is no `detail` tab** — it has been reported as one, and a `detail` value is rejected rather than sent. An omitted key preserves the server value, an explicit `null` clears it.

- **Clearing a webhook's `context` is announced before it happens.** An apply that would remove a populated `context` now names the slots being dropped and the consequence: the webhook stops being scoped and starts firing for every event of its trigger. Every path announces it — the warning channel on `--dry-run`, the confirmation preview on an interactive apply, and the warning channel again on an unattended one (`-y`, or `apply --dir`). **Including under `-q`**, which mutes only progress lines.

- **Two configuration mistakes that used to apply cleanly and then do nothing now warn.** A question declaring `dependsOn`, `showWhen`, `resetOnHide` or `resetIdentifiers` at its root — those keys only take effect inside `conditionalDisplay` — and a `preload` or `onDisplay` stage declaring `src` without `context`, which is what registers the hook. Both are warnings, not errors: no exit code changes.

- **`apply` accepts `-q, --quiet`.** `surveys apply` already had it, so until now the warnings above could not be silenced on the path that applies a whole directory.

- **`schedules logs` accepts `-v, --verbose`**, which prints the full stage output alongside the error.

- **⚠ `workflows export` output gains two fields.** `cardLabels` and `allowedExtensions` are emitted only when they are actually configured, so a workflow that uses neither exports exactly as before — but if you keep exports under version control, the shape of the document changed and it will show up in a review.

### Changed

- **`webhooks apply -q` now mutes progress lines instead of warnings.** The flag used to drop the warning channel entirely, which meant `webhooks apply -y -q` — the canonical CI shape — could clear a webhook's `context` without printing a single line. It now suppresses the per-webhook `Would CREATE` / `Would UPDATE` / `Created` / `Updated` lines; errors and destructive findings still surface. The flag, its short form and every exit code are unchanged, but a script that parsed those progress lines under `-q` was reading output the help text never promised.

### Fixed

- **`workflows apply` was silently erasing two state-machine settings on every run.** A workflow's card labels and its list of allowed task extensions were sent as fixed empty values on every request, including updates — and since the backend replaces them wholesale, **each apply cleared whatever the webclient had configured**. It happened on workflows whose YAML mentions neither field, so an apply meant to change a name or a transition also erased configuration set from the UI, with nothing in the output saying so. Both now preserve the server value on update, and both became declarable from YAML — see the two entries in *Added* above.

- **A `2xx` response carrying no document no longer reads as success.** Several endpoints answer `200` with an empty body for a request that did nothing — a patch against a record that was deleted, or one belonging to another company. `cotctl` reported the write as done and exited `0`, which in CI is indistinguishable from success. The writes now assert the document and fail naming the entity and its identifier. The same empty body on the **read** side used to read as a *hit*, which produced a string of user-visible failures now fixed:

  - **`schedules apply` never created a schedule** — every apply took the update branch.
  - **`surveys apply` reported every free question identifier as already taken**, blocking a legitimate apply.
  - **`surveys apply` refused a rename that never happened**, reporting the existing survey's code as `undefined`.
  - **`jobtitles apply` issued a patch against a nonexistent record.** It now creates, as the miss implies.
  - **`webhooks apply` reported `updated` for a write that never happened.**
  - A workflow apply could address an invalid task-group URL; it now fails naming the group.

  One exception is deliberate: creating a schedule genuinely answers empty by design, so `schedules apply` stays silent there. And `bots apply` still keeps its result when a patch answers empty — the Bot endpoints are documented to do that under some configurations — but it now **warns on `stderr`** naming the bot, so you can tell a real echo apart from a fallback.

- **A non-JSON response no longer surfaces as a parser error.** Any response that was not well-formed JSON reached the operator with no status, no URL and no body. Two reported symptoms:

  - `cotctl slas list` against an environment where the route is not routed showed `Unexpected token '<', "<html>..."`. It now reports `API Error 404: Not Found`, the method and URL invoked, the content type received, and the first 200 characters of the body.
  - `cotctl workflows export` of a workflow with no state machines showed `Unexpected end of JSON input`. An empty successful body is now an empty result, and a `404` from the state-machine endpoints means *there are none* — the command warns and continues instead of aborting, and the YAML it writes omits the key rather than emitting it empty, so it re-applies without deleting anything.

  A backend error message that **is** well-formed JSON still arrives unchanged.

- **The PropertyType report no longer claims a deletion nobody asked for was ignored.** There are two cases and the message only distinguished one. A YAML that **declares** `schemaNodes` and leaves some out is asking for a deletion, and `cotctl` still refuses it with `preserved N schemaNodes not in YAML`. A YAML that **never mentions the section** — the hand-written partial file that only touches `display` or `isActive` — asked for nothing, and now reads `kept N schemaNodes the YAML does not declare (no deletion was requested)`. Preservation itself is unchanged.

  The reference documentation for `schemaNodes` also stopped advertising a `[]` default, which implied that omitting the section and writing `schemaNodes: []` were equivalent. They are not, and that row is what led people to the message above.

- **A machine identifier pinned at login is no longer silently replaced.** The automatic re-login triggered when a token expires re-derived the identifier from the hostname and wrote it over whatever the profile held, so `cotctl login --machine-id ci-runner-3` reverted on the first re-authentication — and the minted token's code changed with it. A pinned value is now reused; a hostname-derived one keeps being re-derived, so a renamed host is still picked up. **Profiles written before this release are treated as derived** — re-run `cotctl login --machine-id <id>` once to pin the value.

- **`webhooks apply`: `context: null` now clears a webhook's `context`.** Until now it could only be emptied through a `context: {}` workaround. Omitting the key still preserves the server value, so no existing YAML applies differently.

  | YAML | Result |
  |---|---|
  | `context` omitted | preserved |
  | `context: null` | cleared (recommended) |
  | `context: {}` | cleared (legacy, still supported) |

  `context: null` is accepted on **every** trigger, including the non-task ones that reject a *populated* `context` — clearing a stale value is exactly what that validation asks you to do.

- **`apply` no longer throws away every semantic warning.** It kept only the entries marked as errors, so `validate` was the one command in the CLI that ever showed a warning — and `apply` is where the problem is actually suffered. Exit codes are unchanged: a warning stays a warning.

- **`validate --dir` accepts a survey with external `exec` hooks again.** A `src: "file://./scripts/validate.js"` reached the new semantic pass as literal text and was reported as a JavaScript syntax error. References are now resolved before validating, exactly as `validate -f` and `apply` already did.

- **A deactivated PropertyType no longer aborts `workflows apply`.** A faster batched lookup introduced in this release filtered on active records only, so a workflow referencing a deactivated PropertyType — in `propertyType`, `asset.propertyType`, a card-label slot or `allowedExtensions` — started failing with `PropertyType "<code>" not found`. Unresolved codes now fall back to an individual lookup, so the behaviour is back to what it was.

- **A workflow apply resolves its PropertyTypes in one query.** It used to ask for each code separately, per state machine: a workflow of 8 state machines with 4 distinct codes each made up to 32 requests where it now makes 1.

- **A refused `surveys export` names the question.** Several failure paths aborted the whole export with a message identifying neither the survey position nor the question. On a survey with sixty questions that is a message with nowhere to go. Each one now names the chat index and the identifier, and points at `--format raw`.

  **`--format raw` is the supported escape hatch for a legacy survey**, not just a debugging aid. It exports the survey verbatim and re-applies unchanged; it was previously mentioned only in passing.

- **A simplified export that silently dropped content now warns.** The worse failure was not the abort above but the *successful* export of an incomplete document: the YAML looks fine, gets committed, and the next apply is what removes the missing questions. Three cases now print to `stderr` naming what was left out, with `stdout` untouched so piping and `-o` are unchanged — a chat bubble of an unexpected content type, a legacy bubble packing several questions into one, and a standalone text question consumed as somebody else's label because of how its identifier is spelled.

- **A taken question identifier now says which question took it.** The message stopped at "it exists elsewhere", so you had to export in raw and dig the id out by hand. It now carries the id, the label, the type, whether the question is still active, and the export command to run. The owning survey itself cannot be named — the API offers no way to reverse that lookup.

- **`schedules logs` renders the error the backend was already sending.** A failed stage printed a date and `executed` and nothing else, while the detail sat unread in the response. The error now prints under the existing line whenever there is one. The current line and `--json` are unchanged, so a script parsing either keeps working.

- **`workflows apply` stops offering an escape hatch it rejects.** When the permission catalogue did not answer, the message suggested retrying "or skip with `--skip-remote-validation`" — a survey-only flag that every path reaching a workflow refuses, so anyone following the suggestion got an error. It now says what actually works, and states that a workflow has no bypass flag.

- **A workflow dry run says when it could not resolve the PropertyType codes.** The lookup behind `cardLabels` and `allowedExtensions` used to degrade to nothing and say so nowhere, so the diff reported no change for those fields — a dry run could look clean because the lookup had failed rather than because nothing had changed.

- **A login that supplies its own token no longer reports having created one.** With `--token` or `--paste-token` the success line read `API token "…" created` and printed a revoke URL, for a token you did not mint and a panel you may not be able to reach. Both now report `accepted` and print no revoke line.

- **`-q` said something false in seven commands, and now separates two classes of message.** The help text for `apply`, `bots apply`, `schedules apply` and `routines apply` promised to suppress non-fatal warnings without saying that a destructive finding is not one of them; on `properties apply`, `surveys apply` and `workflows apply` it announced "Only output errors" while a `⚠ DANGER` line still reached `stderr` under it. The flag's behaviour is unchanged — only the promise was false.

  Behaviour did change in one place: **`-q` now really does silence `apply`'s Workflow warnings**, which kept printing "Unknown bot type …" despite the flag. And the rule that holds everywhere: **`-q` never silences a destructive finding**, on any kind. Progress lines and advisory warnings are muted; a finding that announces data being removed is not.

- **The `--legacy-replace` warnings are in English, and no longer announce a removal that already passed.** `apply`, `workflows apply` and `surveys apply` printed their escape-hatch warning in Spanish — the only non-English runtime text in the CLI — and promised the flag would disappear in a version this release is four and five minors past. Both flags are still present and behave identically; the text now states they are deprecated with no removal version announced.

- **Smaller message fixes.** A `subfilterValue` error named the wrong field and offered no way out; it now says the value is required unless the subfilter is `*`. A `jobtitles apply` that falls back to creating because a record disappeared between listing and lookup now says so instead of doing it in silence. A workflow whose task group is missing now fails with a message naming it instead of a bare `404`. And `surveys apply` no longer prints its warnings in two different shapes — the mobile table warning now looks like every other warning.

- **The assistant guidance bundled with the CLI was corrected on five points.** These strings are compiled into the binary, so a wrong one cannot be fixed until the next release. It described two survey behaviours the CLI does not have; it taught a deprecated full-collection scan for job titles; it stated that every command requires a profile, which stopped being true with the environment credential above; it knew neither half of `schedules logs`; and it presented a `validate --dir` → `apply --dir` pipeline over twelve kinds when `validate --dir` recognises seven, so a directory holding routines, SLAs, schedules, bots or webhooks stopped at the validation step.

### Known limitations

These are named, not fixed. They are worth knowing before you build a pipeline on them.

- **`apply` never prints the destructive-findings block.** The `⚠ DANGER` / `⚠ WARNING` block a dry run shows under `surveys apply`, `workflows apply` and `properties apply` is not rendered by the generic `apply` — it computes the findings and discards them, and it declares no `--fail-on-destructive` either. For surveys, workflows and properties that block is the only place those findings surface, so **`apply --dir --dry-run` is the quietest preview available**: silent about exactly the changes that cannot be undone. Use the per-entity command when you want a preview that flags them. Webhooks are the exception — their findings also go through the warning channel, which `apply` does print.

- **`schedules list --op failed` cannot find a stage that failed inside the bot.** The scheduler does not mark the run as failed in that case, so a health check built on that filter reports green through a schedule failing every night. The gap is in the backend, not in the CLI.

- **`schedules list` accepts a single-run filter it never applies.** The flag is parsed and never forwarded, so the listing comes back unfiltered and exits `0`. Filter the `--json` output instead.

- **`-l, --limit` on `schedules list` bounds what the backend returns, and the active filter runs afterwards**, client-side — so a listing can come back shorter than the limit.

### Migration

- **Run `validate --dir` once before you upgrade a CI gate.** Two new classes of failure are reported there now, and both were already waiting on the next apply.
- **Re-export if you keep YAML under version control.** Workflow exports gain two fields, survey exports drop two keys inside table columns, and neither change is a behaviour change — but both show up as a diff.
- **Re-pin a machine identifier.** A profile written before this release is treated as hostname-derived, so run `cotctl login --machine-id <id>` once if you rely on the flag.
- **Check exit-code branches on `surveys export`.** A simplified-format refusal now exits `2` instead of `1`.

## 0.11.0 — 2026-09-01

### ⚠ Breaking changes

**`cotctl slas apply` no longer forces `pb.version: 'v3'` when updating an SLA.**

The default still applies when **creating** one. On update, a YAML that omits `pb.version` (or carries it as `null` / `""`) now leaves the server's value untouched instead of overwriting it with `'v3'`.

- **Who this affects:** anyone who relied on `apply` to normalize SLAs created outside `cotctl` up to V3. Those SLAs stay on whatever engine they have. If their bots use COTLang expressions (`$VALUE#...`, `$INPUT#...`) in the stage `data`, those go unresolved under V2 — with no error.
- **What to do:** pin the version explicitly in the YAML —

  ```yaml
  pb:
    version: "v3"
    start: ...
  ```

  An explicit `pb.version` was never touched by `apply`, on create or on update, and still is not.

**A `table` question written in the simplified format is now validated exactly like the raw format.**

The simplified schema previously skipped several checks the raw format always enforced — allowed column types, no nested tables, the column count and row limits, the column identifier charset, required column headers, and the per-column-type requirements. A survey YAML with a `table` question that passed `validate` before may now be refused.

- **Who this affects:** anyone whose survey YAMLs carry `table` questions written in the simplified format. The payloads now being refused were already failing, or silently misbehaving, on the server — the missing checks only hid that until now.
- **What to do:** re-run `validate` over those files before your next apply —

  ```bash
  cotctl validate -f survey.yaml
  ```

  A new refusal means the YAML was relying on one of the gaps above, so fix it as the error describes rather than reading it as a regression.

### Added

- **`table` questions now round-trip through the CLI.** `export` writes a table's `columns` — previously dropped, so an exported YAML described a table with no columns — and `apply` validates and applies them, in both the raw and the simplified YAML formats.
- **A saved table and its columns are protected from destructive edits.** Removing the table (or changing its identifier), removing a column (or changing its identifier), changing a saved column's type, and reordering, renaming or removing a saved option — each of these would silently orphan or re-label answers already stored, so all four are now refused, in `--dry-run` as much as in a real apply. Renaming a table or a column is still fine — only the identifier is frozen — and so is adding a new column or appending new options.
- **`apply` warns when a new table won't render on mobile yet.** It works on web today; mobile support is coming in a later app release.
- **`--allow-unverified-company` on `login`** lets you continue when the environment can't confirm which company a token belongs to — see the company-verification fix below.

  ```bash
  cotctl login --url web.cotalker.com --subdomain acme --allow-unverified-company
  ```

- **`-y, --yes` on `login`** overwrites an existing profile without asking, and running `login` without a terminal now fails fast instead of hanging.

  ```bash
  cotctl login --url web.cotalker.com --subdomain acme --yes
  ```

- **`apply` reports the PropertyType schema fields it preserved**, instead of merging them back silently:

  ```
  Updated: office_location (preserved 1 schemaNode not in YAML: 'city')
  ```

  and `--dry-run` shows the same information before anything is sent. Deleting a schema field through YAML still isn't supported — use `isActive: false` to retire one.

- **These release notes are now generated automatically.** Every `cotctl` release opens a draft pull request against this page with the new section already drafted; it is reviewed and curated before it merges, so what you read here has been through a human pass.

### Changed

- **`cotctl login --url` and `--api-url` now accept a host with no scheme.** `--url web.cotalker.com` resolves to `https://web.cotalker.com`, and the command prints the URL it resolved. An explicit `http://` is honored, for local and on-premise environments without TLS.

### Fixed

- **`login`'s API-URL autodiscovery no longer hangs**, and explains what it tried when it fails. Every attempt is now bounded (6 seconds per candidate, 10 seconds for the whole sweep), the `www.` ↔ `web.` sibling host is tried as a fallback, and a failure lists every URL it tried and why. It also stops picking up a **commented-out** `api` value from a whitelabel configuration file — which used to make `login` discover, and authenticate against, the wrong host.
- **`login` refuses to save a profile for the wrong company.** The browser sign-in flow authenticates against whichever Cotalker session the browser already has, so signing in with another company's session open used to save a profile pointing at that company, silently. `login` now verifies the company after minting the token and before writing anything, and fails on a mismatch — naming both companies and how to fix it. When the company can't be verified at all, `login` asks before saving; `--allow-unverified-company` is how to proceed without a terminal. **This is a behavior change for unattended `login`:** a scripted run against an environment that can't expose its company used to succeed with a warning; it now fails unless you pass the flag.
- **A cancelled profile overwrite now fails instead of reporting success.** Answering anything but `y` to the overwrite prompt used to exit `0`. It now exits `1`, on stderr. **If a script only checks the exit code, this is a behavior change** — a cancelled login now stops the pipeline instead of continuing with an unwritten profile, which is the intent.
- **`Profile saved` is now verified against the file.** `login` re-reads the config after saving and confirms the profile is actually there before printing success, naming the exact path (`Profile saved as "acme" to ~/.cotctl/config.json`).
- **`surveys export` no longer overwrites one exec script with another.** Two questions that produced the same extracted-script filename used to collide, and the second write silently won. **Exported script files change name as a result of this fix** — re-export rather than renaming existing files by hand.
- **Four `--help` descriptions asserted things that were already false.** Two flags claimed a removal that never happened, and `property-types get --show-inactive` promised a filter it doesn't apply (inactive fields are already listed by default, tagged `[INACTIVE]`). No flag changed name or behavior — only what `--help` said about them.
- **`surveys list --help` no longer advertises a `-c` short form for `--code`.** `-c` is already the global `--company` flag, so the short form never reached `--code` — it silently searched for a *profile* with that name instead. `--code` itself is unaffected.
- **The AI assistant's built-in guidance is corrected on two points it had gotten out of sync on:** a workflow's `icon` field takes SVG path data, not an icon name, and a routine invoked from a bot stage takes its declared inputs as sibling keys of `code` in the same `data` block — omitting a required one never fails the apply, the routine just runs with that input empty.

### Migration

A YAML exported by an older version has no `columns` block on its table questions, because `export` used to drop them. Re-applying such a file against a survey whose table already has saved columns now trips the "column exists but is missing from the YAML" refusal — once per column, since from the file's point of view every column disappeared. **Re-export those surveys** before re-applying them.

## 0.10.0 — 2026-08-21

### ⚠ Breaking changes

**`--allow-script-bots` is now required on every `apply` path.**

Applying a YAML that declares a stage of a script-executing bot type — `PBScript`, `CCJS` or `ESMCode` — now fails before anything is created or modified. Until this release the gate only existed on `cotctl workflows apply`; through the other paths such a bot applied silently and ran arbitrary JavaScript at runtime.

It now covers `bots apply`, `slas apply`, `schedules apply`, `routines apply`, and both `apply -f` and `apply --dir` — which previously had no way to pass the flag at all.

- **What to do:** re-run the same command with `--allow-script-bots` to opt in explicitly. Pipelines that apply these bot types **will start failing** until you add it. The error message names each offending stage and its type.
- **Careful in CI:** the refusal doesn't use one exit code. `bots apply` and `routines apply` exit **2**; `slas apply`, `schedules apply`, `workflows apply` and `apply -f` / `apply --dir` exit **1**. If your script branches on the exit code, pin it to the command you actually invoke.

**`webhooks apply` rejects a populated `context` outside the task trigger.**

Scoping by `survey` / `group` / `taskGroup` only means something for `create-edit-delete-task`. On any other trigger the backend accepts it and then matches no event at all, so every delivery is dropped without a warning.

- **What to do:** change the trigger to `create-edit-delete-task`, or remove `context`. An empty `context: {}` is still accepted everywhere, so clearing a stale value keeps working.

**A `PBScript` stage whose `data.code` isn't in your routine catalogue is rejected.**

The code is now resolved against the live catalogue at apply time, with a suggestion when a close match exists. Before, the backend accepted any string and failed in production instead.

- **What to do:** fix the typo, or apply the routine first. `apply --dir` already orders `Routine` before `Sla` and `Schedule` for exactly this reason.

**Duplicate `stage.key` values inside one bot are rejected.**

- **What to do:** give each stage a distinct key. Repeated keys made `stage.next` and `bot.start` ambiguous and broke the stage-identity fix below.

**`permissionsV2` on a Survey is validated against the permission catalogue.**

The field takes permission *strings*, never AccessRole *names* — passing a role name used to produce an opaque `HTTP 500`.

- **What to do:** replace role names with permission codes. Matching is case-sensitive. Use `--skip-remote-validation` if the divergence is intentional.

### Added

- **`apply` retries rate limits on its own.** An `HTTP 429` now backs off and retries up to 3 times, honouring `Retry-After` when the backend sends it. Large `apply --dir` batches no longer abort halfway and need a manual re-run.
- **Exit code `3` for a partial apply.** When a Workflow apply fails after creating some resources, it leaves orphaned records behind. `apply --dir` and `workflows apply -f` now exit `3` so CI can tell "needs manual cleanup" apart from an ordinary failure. `cotctl apply -f` doesn't subscribe to the signal and still exits `1` — pin your CI branch to the command you invoke.
- **`validate --dir` understands `JobTitle` and `User`.** Both are now schema-checked offline instead of falling through as an unrecognized kind. Seven kinds are recognized — still fewer than the twelve `apply --dir` handles, so `Routine`, `Sla`, `Schedule`, `Bot` and `Webhook` are not covered yet.
- **`--dry-run` resolves references inside the same batch.** A permission code, an AccessRole → JobTitle or a JobTitle → User reference defined in another document of the same run no longer reports a false failure.
- **`scaffold` accepts state names as you type them.** `--states "Aprobada" "En compra"` keeps the display name and derives the `code` slug from it; you no longer have to pre-slugify by hand and lose the label.
- **Non-blocking warnings** for three documented data traps that previously only surfaced at runtime.

### Fixed

- **SLA state references resolve to the right id.** An SLA whose `start.states[]` / `end.states[]` used state codes resolved to the wrong record and was rejected with `HTTP 500: SMStates not found`. Codes now work as documented, and remain the recommended form. If you write a raw ObjectId there it must be the `SMState._id`.
- **Bot and SLA stages keep their identity across applies.** Stage ids were reassigned on every apply, producing a permanent false diff in `--dry-run` that never converged.
- **`surveys` search no longer returns the whole catalogue** when the search term sanitises to an empty string.
- **`workflows apply` can clear `requiredSurvey` again**, and the dry-run preview now shows changes to `next[].canChange`, `next[].requiredSurvey` and `next[].bots` — they were being applied without appearing in the preview.
- **Multi-document files are dispatched per document.** A YAML mixing several `kind`s was previously dispatched by the first document's kind alone.
- **The bundled AI skills stated the wrong `apply --dir` order.** Six of them had drifted and listed `Survey` after `Workflow` — the inversion that orphans records when a state machine fails to create. If you author YAML with an assistant, this is worth re-reading.

### Docs

Reference pages updated for `subfilter` / `subfilterValue` on properties, `dataType[]` when a stage invokes a routine, `surveyTriggers` preserve-vs-delete semantics, the `validate` exec-hook contract, and the `transitions[].requiredSurvey` clearing semantics.

<div className="alert alert--secondary">

**Older releases.** Versions before `0.10.0` are not documented here. If you're on one of them, upgrade to the latest and read the section above before your next apply.

</div>
