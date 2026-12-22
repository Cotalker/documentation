---
title: Release notes
sidebar_label: Release notes
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/CHANGELOG.md @ 6eac779 (2026-12-22) -->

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

<!-- DRAFT - copied verbatim from the cotctl CHANGELOG for release-0.19.0.
    Before merging, rewrite it for implementation partners: give every
    breaking change a "What to do", drop the internal detail (file paths,
    PR numbers, contributor-only notes) and translate anything left in
    Spanish. Then delete this comment. -->

## 0.19.0 — 2026-12-22

### ⚠ Breaking changes

- **The dry run and the apply refuse, with exit `2` and before anything is
  sent, a Routine whose `body.version` the Routine API would refuse to
  store** — anything but `"v1"`, `"v2"` or `"v3"`, `"3"`, `3` and `"2"`
  included — **on a create and on an update that changes the stored value**,
  with `apply -f`, `apply --dir` and `routines apply`. The dry run of such a
  create reported it with exit `0`, and its apply sent it for the server to
  refuse, with exit `1`; such an update ended with the server's refusal, exit
  `1`, in its dry run and in its apply. `routines test` still launches it: the
  run endpoint takes any version.
- **An update of a Routine that already stores such a value goes through, with
  a warning, and an update whose `body.version` repeats the stored one, `"v3"`
  included, no longer sends it.** The API keeps a value an update leaves as it
  is, and reads `3` and `"3"` as the same one. Through the keyed route the
  outcome does not change. Under `COTCTL_LEGACY_PATCH`, an update of a Routine
  that stores a number as its version exited `1`, as the old route refused the
  text cotctl sent over it, such as `"3"` over `3`; it now writes the rest of
  the update, with exit `0`.

  Migration: write `"v3"` for `"3"` or `3`, which keeps COTLang v3; `"v3"` for
  `"1"`, under which no stage runs, so the Routine's stages start running on
  COTLang v3; and `"v2"` for any other value, `"2"` and `2` included, which
  keeps COTLang v2 — the webclient's Routine builder opens a `"v2"` Routine's
  stages only after it moves it to `"v3"`. A script that expected exit `1`
  from the apply of such a create or of such an update now gets `2`. Nothing
  to do for a Routine that already stores the value: its update goes through,
  and for a value that runs on COTLang v2 the warning asks to leave it as it
  is, which the builder opens without moving it to `"v3"`, though the
  webclient cannot duplicate a Routine that holds it; writing `"v2"` lets it
  be duplicated.

- **Under `validate --dir` and `--json`, a Routine whose `body.version` is not
  `"v1"`, `"v2"` or `"v3"` is a WARN where it was a PASS (`S15`).** No exit
  code changes.

  Migration: nothing to do for a script that reads the exit code. One that
  reads `severity` under `--json` sees `warn` for such a file.

- **A Workflow that would create a state on a Property of another
  PropertyType than its state machine's is refused before the prompt and before
  the Workflow's first write, and exits `1`, as its dry run now does.** The server creates
  a State only on a Property of its state machine's `propertyType`: it refused
  the create with an HTTP 500 ending in `Property not found` once the apply had
  written what the document changed of the Group, the TaskGroup, the state
  machine and the states before that one, and the apply exited `3` when it had
  created anything and `1` otherwise, while the dry run exited `0`. The error
  names the Property, its PropertyType and the state machine's. A state the
  server already holds keeps its Property, of another PropertyType too: the
  keyed route (backend 5.13.6 onward) does not check it on an update, so
  re-applying that Workflow still exits `0`, its dry run included. The old
  route — taken on an older backend, under `COTCTL_LEGACY_PATCH`, or for an
  update the keyed route cannot carry, which the apply announces — checks it on
  every write of that state, so an apply that changes the state fails there,
  after what it wrote before it. This holds for `workflows apply`, `apply -f` and
  `apply --dir`.
- **A Workflow that would create a state on a deactivated Property is refused
  the same way, before the prompt and before the Workflow's first write, and
  exits `1`, as its dry run, `validate -f --remote` and `validate --dir
  --remote` (`R5`) now do.** The server creates a State only on an active
  Property, and refused the create with the same HTTP 500 once the apply had
  written what came before it, while the dry run and `validate --dir --remote`
  passed it with exit `0`. The error reads `Property "<code>" is deactivated:
  the server creates a State only on an active Property`. So does one on a
  Property the same directory sets `isActive: false`, or writes without
  `isActive` while the server stores it deactivated, both of which the dry run
  of `apply --dir` took as active: `validate --dir` fails the first under `X4`,
  and `validate --dir --remote` does not look the second up; `apply --dir`
  stops at its preview, before any write; with `--yes`, the refusal comes once
  the directory's PropertyTypes and Properties are written.
- **`validate --dir --remote` fails under `R5`, and exits `1`, a State Property
  of another PropertyType than its state machine's, or a deactivated one**, when
  the apply would create that state — of another PropertyType whether the
  server holds the Property or the directory declares it, deactivated when the
  server holds it so or the directory declares it `isActive: false`. It passed
  before. Only for such a State, `R5` reads the
  states the stored state machine holds, deactivated ones too, so a state the
  server already holds on such a Property passes, as the dry run and the apply
  keep it. It no longer checks a state
  machine the YAML declares `isActive: false` over one the server stores
  deactivated, of which the apply sends nothing: a Property of it that neither
  the server nor the directory has failed under `R5`, with exit `1`, where the
  dry run passed it, and now passes with exit `0`.
- **`validate --dir --remote`, given none of `-c`, `COTCTL_TOKEN` and
  `COTCTL_API_URL`, stops with the error that asks for them and exits `1` when
  a Workflow's state names a Property the directory declares under another
  PropertyType than its state machine's, or with `isActive: false`**, where it
  exited `0`: `R5` looks that Property up on the server, so the run stops once,
  before any request, under `--json` too.

  Migration: pass `-c <profile>` or set `COTCTL_TOKEN` and `COTCTL_API_URL`, or
  drop `--remote`.
- **`validate --dir` fails under `X4`, and exits `1`, a State Property the
  directory declares under another PropertyType than its state machine's, or
  declares `isActive: false`, and the dry run of `apply --dir` refuses it, with exit `1`, before anything is
  written, when it would create the state.** Both passed with exit `0`; the apply itself already refused it
  once the Property was written, before the Workflow. Under `--json`, an `X4`
  entry can now be a `fail`, where it was only ever a `warn` or a `pass`.
  Offline, `X4` reads no stored state, so it fails a state the server already
  holds on such a Property too, and one in a state machine the YAML and the
  server both keep deactivated, which the apply leaves alone. With `--remote`, `X4` leaves both checks
  to `R5`, which reads them: the refusal is an `R5` entry, and `X4` stays a
  `warn` or a `pass`.
- **`validate -f --remote` looks up every Property a Workflow's states and
  `initialState` name, on the server alone, and fails with exit `1`, under
  `R5`, one the server does not have and a State's of another PropertyType
  than its state machine's, or deactivated, that the apply would create**, as
  the dry run refuses them. It looked none of them up, and passed them. A state the server
  already holds on such a Property passes. Under `--json`, each
  Workflow it checks that names a Property adds an `R5` entry, a `pass` when
  every one resolves, which `summary.pass` counts. A `partial: true` Workflow
  is not checked, as with `--dir`, nor a state machine the YAML declares
  `isActive: false` over one the server stores deactivated, of which the apply
  sends nothing.

  Migration: write an active Property of the state machine's PropertyType, or
  drop `isActive: false` from a Property a new state names. When the
  Property and the Workflow are in one file, apply the Property's file first,
  or validate and dry-run with `--dir`, which counts a Property the directory
  declares. A pipeline that applied such a document gets exit `1` and no write
  of the Workflow, where it got exit `3` or `1` and a half-written Workflow; a script that read
  the dry run's or `validate`'s exit code gets `1` for it, where it got `0`. A
  Workflow whose stored state already holds a Property of another PropertyType,
  or a deactivated one — one the directory sets `isActive: false` included —
  still applies through the keyed route (backend 5.13.6 onward), dry-runs and
  passes `validate --remote` with `0`; through the old route, an apply that
  changes that state fails on the server, after what the apply wrote before it:
  leave the state as it is, or move it to an active Property of the state
  machine's PropertyType. Offline, `validate --dir` fails it under `X4` when the
  directory declares that Property of another PropertyType or
  `isActive: false`, as one built with `properties export --all` can, since
  `X4` reads no stored state: validate that Workflow with `--remote`. A Workflow
  whose state machine the YAML declares `isActive: false` over one the server
  stores deactivated has nothing to do: it now passes `validate --dir --remote`,
  as its dry run did.

- **A Workflow transition the webclient's state editor does not let you write
  is refused by `validate` and by every dry run, before anything is written,
  with exit `1`:** a `target` that is none of its state machine's states — a
  code no Property has, or a Property that none of its states holds — and
  `canChange: survey` with `requiredSurvey` left out, empty or `null`. The
  editor asks for the Survey once `survey` is picked; it re-saves, untouched, a
  stored transition that has the gate and no Survey, which `cotctl` refuses.
  `validate -f`, `validate --dir`, `workflows apply -f --dry-run`,
  `apply -f --dry-run` and `apply --dir --dry-run` passed both with exit `0`,
  and the apply sent such a target as written and stored a survey gate with no
  Survey. A `partial: true` Workflow is different: `validate` checks the
  fragment alone, and refuses only `requiredSurvey: null` on a `survey` gate;
  every dry run checks it merged with the stored one, where a transition it
  writes may reach a stored state it does not list and leave the Survey to the
  stored gate, and refuses with exit `2` what the merge still lacks, that
  cleared gate included.

- **A transition to a deactivated state the YAML leaves out, or declares
  `isActive: false`, exits `1`, where it exited `2`**, from every dry run and
  apply. A state the YAML leaves out is none of the states it declares, so it is
  refused as any other target outside them, before the stored states are read,
  with ``Transition target "<code>" is not a state of its state machine: write
  one of its states[].property, or, if "<code>" is a deactivated state, declare
  it with `isActive: true` ``. One it declares `isActive: false` is refused by
  `validate` too, which passed it with exit `0`, with ``Transition target
  "<code>" is a state this YAML deactivates (`isActive: false`), and a
  transition must reach an active state``. Both were refused once the stored
  states were read, as a deactivated one. In a `partial: true` fragment, which
  `validate` checks alone, every dry run and the apply refuse the second with
  exit `2`, a stored transition the merge keeps included: see below.

  Migration: name a state the state machine declares as the target, and the
  code of the Survey that gates a `survey` transition; to reach a deactivated
  state, declare it with `isActive: true`; to deactivate one, remove the
  transitions to it in the same document. A pipeline that validated, dry-ran
  or applied such a complete document gets exit `1` and no write, where it got
  `0` — or `2`, for a deactivated state left out. That includes the YAML
  `workflows export` writes for a transition to a deactivated state: the export
  lists active states only, so it writes that target as the state's id, which
  `validate` passed with exit `0`; the export now names such a transition on
  stderr. A `partial: true` fragment still gets `0` from `validate` unless it
  clears a gate with `null`: its dry run is what refuses it, with exit `2`.
  `workflows export` leaves `canChange` out of a stored `survey` gate that has
  no Survey, and warns of it: re-applying the YAML keeps the gate as stored —
  except where the apply creates the state or the transition, which completes
  the omitted `canChange` with `manual`, and under `--legacy-replace-workflows`,
  which sends `manual` too — so write the Survey's code to give it one.

- **A `partial: true` Workflow that deactivates a stored active state a stored
  transition still targets exits `2`, where it exited `1`**, from every dry run
  and the apply, before anything is written. `partial: true` keeps the stored
  transitions a declared `next` leaves out, and those of every state the
  fragment does not list, so the merge still holds that transition, and is
  refused as invalid input with ``partial: true — merged with the stored
  Workflow, the document is not valid: … Transition target "<code>" is a state
  this YAML deactivates (`isActive: false`) …``. It was refused once the server
  had checked the deactivation, as a state in use, with ``State "<code>" of
  StateMachine "<sm>" cannot be deactivated: … still use it``.

  Migration: remove the transition with a complete document — a `partial: true`
  fragment keeps it — and deactivate the state in the same document or after
  it. A script that read exit `1` from such a fragment as a state in use gets
  `2`.

- **A complete Workflow that clears a transition's Survey with
  `requiredSurvey: null` and leaves `canChange` out is refused by every dry run
  and by the apply, with exit `1` and before anything is written, when the
  stored transition is a `survey` gate with a Survey.** An update keeps the
  stored `canChange` it leaves out but sends the `null` as written, so the apply
  stored the gate with no Survey, while `validate` and every dry run passed it
  with exit `0`. A `partial: true` document already refused it, through its
  merge, with exit `2`. When the stored state machines or states cannot be
  read, such a transition is refused too, with exit `1`, since the stored gate
  may hold a Survey: ``State machine "<sm>": could not check that the
  transitions that clear requiredSurvey leave no survey gate without one: …``.
  A state the YAML keeps deactivated, none of whose transitions the apply sends,
  is not checked while the stored state machines and states can be read; when
  they cannot, it is refused too, and so is a state machine the apply would
  create when the state machines cannot be listed. `validate`, which does not
  read the stored gate, warns of such a transition under `S16`, in a
  `partial: true` fragment too: under `--json` that is a new `warn` entry, which
  `summary.warn` counts. A stored gate that already has no Survey is sent
  unchanged and still exits `0`, and so does an apply under
  `--legacy-replace-workflows`, which sends the omitted `canChange` as `manual`.

  Migration: keep `requiredSurvey: null` and write `canChange` beside it —
  `manual` or `none` drops the gate with its Survey. `canChange: manual` or
  `none` alone keeps the stored Survey on the transition, since an omitted
  `requiredSurvey` keeps the stored one. A pipeline that applied such a
  document gets exit `1` and no write, where it got `0`; a script that counts
  `summary.warn` from `validate --json` sees one more per such transition.

- **A `partial: true` Workflow that names a deactivated state without its
  `type` is completed from the stored state, as an active one is.** With
  `isActive: true` it reactivates the state and exits `0`, and with
  `isActive: false` it leaves it as stored and exits `0`, where both exited `2`
  with `State "<code>" is not stored in …, so partial: true would add it as a
  new state`. Without `isActive` it is refused as without the marker, with
  exit `2` and `State "<code>" of StateMachine "<sm>" is deactivated, and an
  update does not reactivate it`. Writing the `type` no longer prints the
  warning that `partial: true` adds the state at the end of the list. All of
  this holds for a state whose Property is deactivated too, which the merge
  finds by its code, except `isActive: true`, which is refused: see the next
  entry. This holds for `workflows apply`, `apply -f` and `apply --dir`,
  `--dry-run` included.

  Migration: nothing to do, unless a script read exit `2` from such a document
  as its refusal: the document now applies, or exits `1` when the state's
  Property is deactivated.

- **A Workflow that reactivates a stored state on a deactivated Property with
  `isActive: true` is refused before the prompt and before the Workflow's first
  write, and exits `1`, as its dry run now does.** The apply wrote it and
  exited `0` — `2` for a `partial: true` fragment without the state's `type` —
  though the webclient cannot create such a state, shows it without a name and
  cannot save it. The error reads `State "<code>" of StateMachine "<sm>" is
  reactivated on its Property, which is deactivated, …`. It holds for the
  complete document and for a fragment, in `workflows apply`, `apply -f` and
  `apply --dir`, `--dry-run` included; under `apply --dir`, a Property the
  directory writes with `isActive: true` counts as active, and one whose YAML
  leaves `isActive` out as the server stores it. `validate -f --remote` and
  `validate --dir --remote` fail it under `R5` in a complete Workflow, except,
  under `--dir`, on a Property the directory declares without `isActive`,
  which `R5` does not look up. An export never carries a deactivated state.

  Migration: such a document now gets exit `1` and no write of the Workflow;
  with `apply --dir --yes`, which has no preview, the directory's PropertyTypes
  and Properties are written first. Reactivate the
  Property first — with `isActive: true` on it in an `apply --dir` directory —
  or declare `isActive: false` on the state.

- **Re-applying a Workflow that clears a transition's Survey with
  `requiredSurvey: null`, or whose state declares its `subtask`, sends nothing
  once the server holds it, and its dry run announces no update.** The server
  stores a key sent as `null` — the cleared Survey, and the `subtask.target`
  cotctl always sends as `null` — as a missing key, which cotctl read as a
  change, so every dry run of the same file announced an update with nothing in
  its diff, `would-update` under `--json`, and every apply sent the State
  again.

  Migration: nothing to do. A script that counted the `would-update` of such a
  file as pending work sees `no-op`.

- **Re-applying a simplified export of a Survey keeps a stored `help: ''`** in
  a question, its title and a `+table` column, where the update erased it: the
  export leaves the key out, as it leaves out no help, and the update replaced
  it with `null` or dropped it — on either route in a question and a column,
  through the survey PUT alone in a title. The dry run of an unchanged
  simplified export now says `No changes`, as the raw export's does. A help the
  YAML writes, and a stored `null`, are sent as before.

  Migration: nothing to do: `help: ''` reads as no help, as `null` does.

- **`cotctl surveys apply --legacy-replace` refuses a YAML whose question or
  title is written without its stored `_id` under an identifier the stored
  Survey holds — every one in a simplified YAML — with exit `2`, before
  anything is sent — `--dry-run` included**. For a question with no `_id`,
  or with one the company does not have, the dry run said `Would UPDATE` with
  exit `0` and the apply failed with `Identifier "<id>" cannot be reused`: the
  flag builds the body without the stored Survey, so a question carries only
  the `_id` its YAML writes, the only key the survey PUT pairs a question by,
  and the PUT creates such a question anew under an identifier the stored one
  still holds. The simplified format writes no `_id`, and a raw YAML can leave
  one out. A raw YAML that writes another question's `_id` was already
  refused: by the remote check (`Cannot change the identifier of existing
  question …`), or, under `--skip-remote-validation`, by the server, which
  does not change a question's identifier (`Not allowed to change question
  identifier`). Whether an update changes something is measured against the
  body the overwrite sends, not against the stored Survey, so a stored value
  the simplified format leaves out, such as a `help: ''`, reads as a change:
  an intact simplified export of a Survey that stores one is refused with
  exit `2`. An update that changes nothing sends nothing, and is not refused,
  save when its body cannot be built, as when the AccessRole lookup fails
  under `--skip-remote-validation`: the YAML is then compared as written, so
  an unchanged simplified export that declares `permissions`, which it writes
  by AccessRole name where the Survey stores ids, reads as a change and is
  refused with exit `2`, in the dry run as in the apply, with this refusal
  rather than the lookup's error. Without that flag, a lookup that fails
  stops the dry run and the apply with exit `1` and its own error, sending
  nothing, and an AccessRole name not found is refused with exit `2` and both
  messages. A raw export, whose questions carry their `_id`, applies as
  before, and so does a simplified YAML whose questions the Survey does not
  hold.

  Migration: a pipeline that runs `surveys apply --legacy-replace --dry-run`
  on a YAML that changes a stored Survey and keeps one of its questions
  without that question's `_id` — a simplified one, or a raw one that leaves
  the `_id` out or writes one the company does not have, or, under
  `--skip-remote-validation`, another question's — now stops there, with exit
  `2`, instead of at the apply. Export the Survey with
  `cotctl surveys export <code> --format raw` and apply that file, or apply
  the YAML without `--legacy-replace`.

- **A file with an unquoted integer a number cannot hold exactly now exits
  `1` on every command, before any request**: `validate` exited `0` (with a
  warning on a Survey's `textnumber` or `datetime` `min` or `max`), the
  dry run and the apply of a Survey create exited `2`, and the other applies
  sent the rounded number.

  Migration: write an integer within ±9007199254740991, or quote it where the
  field takes text. A script that read exit `2` for a Survey create with such
  a `min` or `max` reads `1`.
- **A YAML export, or `surveys get -o yaml`, writes another decimal for an
  integer past ±9007199254740991**: the digits of the number it holds, where
  it wrote the shortest decimal that reads back as it.

  Migration: nothing to do to re-apply a YAML export: it loads back the
  stored number. A diff against an earlier export shows those digits
  changed; a file exported before this release that holds such an integer
  is refused until you write its digits as the new export does. The `--json`
  export of `jobtitles`, `roles`, `routines`, `schedules`, `slas`, `users`
  and `webhooks` still writes the shortest decimal, `1152921504606847000`
  for 2^60, so applying that JSON is now refused at load, where it sent the
  stored number: export it as YAML to re-apply it.

- **`validate -f --remote` and `validate --dir --remote` exit `1` for a Property
  whose `COTProperty` code names no active Property on the server or in an
  earlier document**, where they exited `0`. Under `--json`, `remoteResults`
  gains `R11`: a FAIL per such Property, or one PASS listing the codes looked
  up when every one is on the server.

  Migration: nothing to do for the YAML: the dry run and the apply already
  refused that Property with exit `1`. A script that reads `remoteResults`
  sees the new `R11` entries.
- **`validate` exits `1` for a Property with a list outside its node's
  `arrayMin` or `arrayMax`**, where it exited `0`: offline in `--dir` and in
  a file that mixes kinds when the documents declare the PropertyType, and
  with `--remote` for any PropertyType, a list the Property stores counted
  too, even one the YAML leaves out, a node the server stores that the
  PropertyType's YAML leaves out, and a bound it stores that a declared
  node's `validators` leave out, unless the apply leaves its
  `schemaInstance` unchanged, which only warns. Under
  `--json` a FAIL `X9` joins `crossRefResults` in `--dir` and the file's entry
  in `fileResults` with `-f`; with `--remote`, `X9` is absent and a FAIL or
  WARN `R12` joins `remoteResults`, or one PASS naming the Properties it
  measured when none has a list out of bounds.

  Migration: shorten or fill the list to its bounds. An exported Property
  that stores a `[]` under `arrayMin` fails `validate` offline and only warns
  with `--remote`, as in the dry run of its re-apply: validate it with
  `--remote`, or fill the list. A Property that stores a list outside bounds
  tightened after it was saved fails `validate --remote` once its YAML
  changes any key of `schemaInstance`, as its dry run already did: write the
  list within its bounds in the same YAML.
- **`validate --dir --remote` and `validate -f --remote`, given none of
  `-c`, `COTCTL_TOKEN` and `COTCTL_API_URL`, stop with the error that asks
  for them and exit `1` when a Property writes a `schemaInstance`**, where
  they exited `0`: `R11` and `R12` read its PropertyType on the server, so
  the run stops once, before any request, and prints the error instead of a
  report, under `--json` too. `--dir` already stopped this way for a
  PropertyType the directory does not declare, which `R4` looks up.
  `-f` also
  stops this way for a file where a Property under a PropertyType the file
  does not declare follows one the file sets inactive: `R7` read the server
  there and reported a FAIL carrying the error.

  Migration: pass `-c <profile>` or set `COTCTL_TOKEN` and `COTCTL_API_URL`,
  or drop `--remote`.
- **A Property with a list outside its node's `arrayMin` or `arrayMax`, on a
  node that is not `COTProperty`, fails on its own before any write**: the
  `--dry-run` exits `1` where it exited `0` and announced the write, and the
  apply, which still exits `1`, now writes the other Properties of the file,
  where the server's error stopped the rest of the file.
- **Under `apply --dir`, a stored `required`, `arrayMin` or `arrayMax` that
  the `validators` of a `COTProperty` node leave out, in a PropertyType the
  directory declares, now counts**: the `--dry-run` refuses a missing or
  empty value under that `required`, or a list out of those bounds, with
  exit `1` where it exited `0`, and the apply refuses that Property before
  writing, where the server answered with an error. `properties apply` and
  `apply -f` already measured it against the stored PropertyType.

  Migration: nothing to do for the refused Property: the server refused that
  write. A pipeline that relied on the server's error to stop the rest of the
  file now finds those Properties written.
- **The `--dry-run` of an update to a PropertyType (`property-types apply`,
  `apply -f`, `apply --dir`) shows a schema node field that is an object —
  `validators`, `displayTranslations`, `visualization`, or an object
  `default` — as the stored object completed with what the YAML writes**,
  where it showed only the object sent, which
  read as removing the keys it leaves out; the server keeps them. Under
  `--json`, the `after` of that `diff` entry holds the completed object; its
  `field` and `kind` do not change.

  Migration: nothing to do for the YAML. A script that read that `after` as
  the body sent finds the stored keys in it too: compare it with `before`.

- **Under `validate --dir` and `--json`, a Workflow whose bots draw `S14` is a
  WARN where it was a PASS.** No exit code changes. A Routine, an SLA, a
  Schedule or a Bot draws it too, and `validate` takes those kinds for the
  first time in this release.

  Migration: nothing to do for a script that reads the exit code. One that
  reads `severity` under `--json` sees `warn` for such a file.

- **`cotctl validate` checks `Routine`, `Sla`, `Schedule`, `Bot` and `Webhook`
  documents against their schemas and exits `0` when they are valid**, with
  `-f` and with `--dir`, where it failed them as an unrecognized kind and
  exited `1`. Their bots get the S10 and S11 warnings, and a Schedule whose
  `cron` is not a UNIX cron of 5 fields fails a new check, S12, as the dry run
  and the apply refuse it. Like those warnings, S12 is also checked on a
  document whose `file://` reference cannot be read, after its `S1`. With
  `--json`, such a file's `kind` is its own (`"kind": "Sla"`), where it was
  `"Unknown"`.
- **`cotctl apply -f` applies `Routine`, `Sla`, `Schedule`, `Bot` and
  `Webhook` files**, where it exited `1` with `Unknown kind`, and sends what
  `cotctl apply --dir` sends for the same document. Under `--dry-run`, a
  Routine update lists the fields it changes under its `Would UPDATE` line, as
  `apply --dir` lists them under `[UPDATE]`: `--diff` sets how, `-q` leaves
  them out, and `--json` still needs `--dir`. Without `-y` or
  `--dry-run`, a `Routine` or `Bot` file is previewed and applied once you
  confirm. A Bot whose YAML declares `commands: []` writes nothing and exits
  `2`, as `cotctl bots apply` refuses it (see the entry on a Bot
  without commands below). A file that declares one Routine `code` or one Bot
  `name` twice writes nothing and exits `2`, as their own commands refuse it.
- **A `kind` cotctl does not know fails `validate --dir` and `apply --dir`,
  naming the kind it most likely meant** (`unrecognized kind "Surveys" — did
  you mean "Survey"?`). `apply --dir` skipped such a file and exited `0`; now it
  writes nothing and exits `1`, or, with `--continue-on-error`, reports the
  file as an error and applies the others. An empty `kind` is one of them. `apply
  -f` and `validate -f` add the same suggestion to their error.
- **A document with no `kind` is a warning in `validate --dir`, skipped, as
  `apply --dir` skips it**, where it failed the run with `missing "kind" field`
  and exited `1`. `apply --dir` words its `[skip]` line
  `no "kind" field: not a cotctl resource`, where it said
  `No recognized "kind" field`.

  Migration: a pipeline that ran `validate --dir` before `apply --dir` on a
  folder with those five kinds can drop the per-kind `--dry-run` it used
  instead. A script that relied on `apply --dir` skipping a misspelt `kind` now
  gets exit `1`: fix the `kind`, or delete the file. One that matched
  `"kind": "Unknown"`, `missing "kind" field` or `No recognized "kind" field`
  now reads the kind's own name, `no "kind" field` and a `warn` severity.

- **`cotctl validate --remote` checks a Survey's `permissions` and
  `permissionsV2`, and exits `1` when the apply would refuse them**, with `-f`
  and with `--dir`, where it passed them and only the apply refused them. Each
  name must be an active AccessRole, and each code of a list the apply writes
  granted by an active one. A code no active AccessRole grants, in a list equal
  to the stored Survey's, is a warning, which names the updates that refuse it:
  one that goes through the PUT — `--legacy-replace`, a change only the PUT
  writes, a server without the keyed route — which is also how Admin > Surveys
  saves, so the webclient cannot save that Survey either until the code
  leaves `permissionsV2` or an active AccessRole grants it. Under
  `--dir`, the directory's AccessRoles count as `apply --dir` leaves them: one
  it creates passes, one it leaves inactive fails, and a renamed one is found
  under its new name only. A `partial: true` Survey is checked on the lists it
  writes. AccessRoles, a catalog or a stored Survey that cannot be read fail
  the Survey. With `--json`, each result is a `remoteResults` entry with
  `"id": "R10"`.
- **`cotctl apply` and `cotctl surveys apply` refuse a `permissionsV2` that
  holds a code only inactive AccessRoles grant, with exit `2`, before anything
  is sent, when they write the list**, `--dry-run` included: a create, a change
  to the list, or an update that goes through the PUT — `--legacy-replace`, a
  change only the PUT writes, a server without the keyed route. The server
  checks the whole list each time it writes it, so the write failed there after
  the dry run had passed it. A code no AccessRole grants now points at
  `/api/v1/accessroles/permissions?active=true`, the codes active AccessRoles
  grant.
- **An update that leaves `permissionsV2` as stored applies, with exit `0`, and
  warns of each code in it no active AccessRole grants**, where it exited `2`
  for a code no AccessRole grants. The keyed route does not send a list the
  update leaves as it is, and the server keeps the stored one. A catalog that
  cannot be read is a warning there too, instead of exit `1`.

  Migration: a pipeline that runs `validate --remote` before the apply now
  stops on these Surveys at `validate`: activate the AccessRole, grant the code
  to an active one, or name another. A script that read `remoteResults` gets
  R10 entries, a PASS or a WARN for each Survey that names either list when
  nothing refuses it. One that relied on exit `2` for a code no AccessRole
  grants, in a list it leaves as stored, now reads the warning.

- **`cotctl bots apply`, `cotctl apply -f` and `cotctl apply --dir` update the
  Bot whose `id` the YAML pins, so a new `name` renames it**, and say so before
  writing: `bots apply` adds `(renamed from "<name>")` to its dry-run and
  prompt lines, and `apply` lists `name: "<old>" → "<new>"` under its update.
  Each adds a line saying that the Bot's user, if it has one, keeps the email
  the backend made from the name the Bot was created under — the old name
  unless the Bot was renamed before — so a Bot created later under that name
  would get no user of its own. Neither prints under `-y`, which has no
  preview.
  The server answers the read of a Bot by its id with a list, which cotctl took
  for no Bot: it looked the Bot up by its `name` instead, and a new one created
  a second Bot beside the stored one. `cotctl bots export` writes the `id` as a
  comment, so only a YAML that uncomments it is affected.
- **They refuse, with exit `2`, a pinned `id` that renames a Bot to a name
  another stored Bot holds**, inactive ones included, before anything is sent,
  `--dry-run` included — except under `apply --dir -y`, which has no preview:
  it refuses the Bot when the Bot's turn comes, after the directory's earlier
  kinds, AccessRole through User, are written; without `-y`, the preview shows
  the refusal before anything is written. A Bot name is unique per company:
  the dry run said `UPDATE`, and the apply exited `1` on the server's error.
  A name another
  document of the same run frees counts as taken until the run ends: the run
  reads who holds each name before its first rename.
- **They refuse, with exit `2`, two documents of one run that reach the same
  stored Bot**, by its pinned `id` or by its name, before either is sent,
  `--dry-run` included. Applied in turn, the second wrote over the first, or
  created another Bot once the first renamed it. `apply --dir` checks the
  whole directory, across files, and then writes nothing, unless
  `--continue-on-error`: then it refuses the files that hold them and applies
  the others. `apply -f -y` and `bots apply` apply the other documents of the
  file; without `-y`, `apply -f` previews and applies nothing while a
  document is refused.

  Migration: to create another Bot from a YAML that pins an `id`, remove the
  `id` or leave it commented. To rename a Bot to a name another one holds,
  rename that one first, or choose another name. Keep one document per Bot in
  a run. Before creating a Bot under a name another Bot was renamed from,
  choose another name: the backend would find that Bot's user by the email
  and create none for the new Bot, and Admin > Bots, which only edits the
  user it finds, cannot give it one. A
  rename chain — one document renames a Bot away from a name,
  another renames a different Bot onto it — takes two runs: the first refuses
  the document that takes the name, with exit `2`, and the next one applies
  it. `bots apply`, `apply -f -y` and `apply --dir -y` write the rename that
  frees the name in the first run; without `-y`, `apply -f`, and `apply --dir`
  unless `--continue-on-error`, apply nothing while their preview refuses a
  document, so apply the document that frees the name on its own first.

- **`cotctl bots apply`, `cotctl apply -f` and `cotctl apply --dir` refuse a
  Bot whose YAML declares `commands: []`, with exit `2`, before anything is
  sent**, `--dry-run` and `-y` included except under `apply --dir -y` (see the
  next entry), and `cotctl validate` fails it with
  exit `1`, without reading the server. The webclient does not save a Bot
  without commands. `bots apply` asked for the Bot's name typed back before
  emptying its stored commands, and exited `1` without a terminal; `apply
  --dir` emptied them with a warning once the run was confirmed, or with `-y`;
  and a create stored a Bot with no commands. Under `partial: true`,
  `commands: []` names no command and is still accepted. `cotctl bots export`
  warns of a Bot stored with no commands, whose YAML does not apply again as
  exported.
- **They refuse a new Bot whose YAML leaves `commands` out, with exit `2`,
  before anything is sent**, `--dry-run` and `-y` included except under
  `apply --dir -y`. With
  `company.enableSecurity` the server already refused it, and the apply exited
  `1` after a dry run that passed; without it, the Bot was stored with no
  commands, and Admin > Bots could not save it again, since its form has no way
  to add one. `cotctl validate` does not catch it: offline, it cannot tell a
  new Bot from a stored one. `apply --dir -y` has no preview, so it refuses
  either Bot when the Bot's turn comes, after the directory's earlier kinds,
  AccessRole through User, are written; without `-y`, the preview shows the
  refusal before anything is written.

  Migration: list the commands the Bot keeps, or leave `commands` out of the
  YAML to keep the stored ones of an existing Bot; a new Bot must declare at
  least one; to retire a Bot, set `isActive: false`. A
  script that read exit `1` from `bots apply` without a terminal now gets exit
  `2`, and one that read exit `0` from a dry run now gets exit `2`. A Bot
  exported with no commands applies again once its YAML lists a command or
  leaves `commands` out.

- **A Ctrl-C or a Ctrl-D at a prompt of `cotctl login` or `cotctl profile delete`
  exits `1` and says that the run was cancelled**, where it exited `0` with
  nothing printed, so a script read it as a successful one. It applies to the
  confirmation of `profile delete` and, in `login`, to the email of
  `--no-browser`, *Profile "…" already exists. Overwrite?* and *Save the profile
  with an unverified company label?* Nothing is saved or deleted, before or
  after this change.

  Migration: nothing to do for a script that passes the flags that skip the
  questions; one that reads `0` after a Ctrl-C now gets `1`.

- **A `chat` Survey that changes the type of a stored question, or the
  `identifier` of one it names by its `_id`, is now refused before anything is
  sent**, as a change of type in a `questions` one already was: `validate
  --remote` exits `1` where it passed, and `apply` and its `--dry-run` exit `2`,
  where the server refused the apply, with exit `1`, and the dry run could read
  `would-update`.
  `--skip-remote-validation` still leaves it to the server.

  Migration: remove the question from the Survey and declare a new one, with
  another identifier, of the new type; to give a question another `identifier`,
  remove its `_id`, which creates a new one.

- **A `chat` Survey is now refused when a `+property` question or column writes a
  `subtype` of `tree` or `creation` that its `code` does not ask for**, which the
  web app's form builder never saves: `apply` and its `--dry-run` exit `2`, and
  `validate --remote` exits `1`, where they took it. It is what a raw export
  holds once the `tree` is removed from the `code` and its `subtype: tree` stays.
  Where the stored question has that same `subtype` and `code`, the apply keeps
  them, with a warning, so an export still re-applies; `validate`, which does not
  read the stored survey, only warns. Neither `--skip-semantic-validation` nor
  `--skip-remote-validation` turns it off.

  Migration: remove the `subtype`, or keep in the `code` a `tree` with a
  `target`, or a `creation` with `permissions`.

- **A `chat` Survey no longer stores an `exec` stage with a `src` and no `context`
  when the stage is new or its `src` changes**, which kept the web app's form
  builder from opening its question. It is sent with `context: ''`, as the
  `questions` format already did, and a stored `context` the YAML leaves out is
  kept where an update that writes the whole survey erased it.
  `--legacy-replace`, which keeps nothing stored, sends `context: ''` for every
  stage with a `src` that leaves it out.

  Migration: nothing to do; to clear a stored `context`, write `context: ''`.

- **The stored `subtype` of a `+property` question or column that a `chat`
  Survey leaves out now follows a `code` that asks for another selector than the
  stored one**: it becomes `tree`, `creation` or none, as the web app's form
  builder saves it. It was kept, so a question whose `code` stopped asking for a
  `tree` was still one, and a plain one whose `code` added a `tree` did not
  become one in the web app. A `code` asks for a `tree` with a `target`, and for a
  `creation` with `permissions`. One that asks for the same selector still keeps
  the stored `subtype`, unless the `code` changes and does not ask for it.

  Migration: to keep the stored selector, keep its `tree` or `creation` in the
  `code`; to keep a plain selector, leave both out of the `code`.

- **A `partial: true` Survey now applies over a stored Survey whose other
  questions no longer pass the schema**, such as a `textnumber` stored with a
  legacy `short_text` subtype. It warned that it leaves them as stored and then
  failed, with exit `1` and the schema's errors as JSON. An update that writes
  the whole survey sends those questions too, without such a `subtype`, and the
  server can still refuse one, such as a `+table` stored with a `max` over 50:
  the dry run then reads `would-update`, and the apply exits `1`. Both warn that
  those questions are sent again.

  Migration: nothing to do; a script that expected exit `1` there gets `0` when
  the server takes the update.

- **A `partial: true` Survey that writes a deprecated key, such as `hint`, now
  changes a question that stores the current one, `help`.** The stored value
  won, so the edit was not sent and the apply read `unchanged`. `hint: null`
  read `unchanged` too, and is now refused with exit `2`, as `help: null` is.

  Migration: to keep the stored value, remove the deprecated key from the YAML,
  a `hint: null` included.

- **A `+table` number column stored with a `subtype` its type does not take,
  such as a legacy `short_text`, can be applied again in the `questions`
  format.** Its stored type reads as `number`, which the update writes; the
  apply refused it as a change of type, with exit `2`.

  Migration: nothing to do.

- **Re-applying a `questions` export no longer sends an update for an `exec`
  stage stored without a `src`**, such as an `onPlay` with only its button: the
  export writes `src: ''` for it, which read as a change.

  Migration: nothing to do; such a re-apply reads `unchanged`, and its dry run `no-op`.

- **A question's title keeps its own `_id` when another stored question has its
  identifier.** A `questions` update sent the title with the other question's
  `_id`, which wrote the title over it.

  Migration: nothing to do.

- **The dry run of a Survey that names a child Survey the same run creates now
  shows what the update writes on the route it takes.** Where the server merges
  the update, its `diff`, `--json` included, follows what the merge is sent: for
  example, a new question's entry no longer carries `label` or `isActive`, and
  its `chat[<i>].isActive` entry is gone.

  Migration: a script that compares that `diff` expects the one any other Survey
  gets.

- **The dry run's `diff` escapes a quote in the identifier of a question or a
  `+table` column in every `field`**, `--json` included; the one for a kept or
  changed `display` did not.

  Migration: a script that matches those entries writes the quote as `\"`.

- **A document the token cannot write is refused before anything is written,
  with exit `1`, by `--dry-run`, `validate --remote` and the apply alike** —
  except the `admin-schedules-write` that the update of a stored Schedule and
  the deactivation of an SLA need, which only the dry run and the apply check.
  With a read-only ApiToken the dry run used to announce `Would UPDATE` and
  exit `0`, and the apply then failed with a 403. The message names the missing
  permission and what limits the token: the AccessRoles of its User or, for an
  ApiToken with its own list of permissions, either of the two. Three more
  things a script may see:
  - A document that would change nothing is refused too, where the dry run read
    `No changes`, the apply `unchanged`, and both exited `0`. A stored Schedule
    is compared first, so one that would change nothing is not refused: it is a
    `no-op` in the dry run and `unchanged` in the apply. A Workflow needs
    `admin-groups-write` only when the apply creates its Group or changes it,
    which is when the server asks for it.
  - `apply --dir` checks the whole directory first, so a kind the token cannot
    write stops the run before any other is written, where the kinds before it
    were. `--continue-on-error` still applies the rest. The deactivation of an
    SLA and the update of a Schedule are checked when their turn comes.
  - Under `--json` the `error` of such a document has the type
    `WritePermission`, with `permission` and `limitedBy`, where a 403 came as
    `ApplyError`. `validate --remote` reports it as R9.

  `validate` without `--remote` still needs no token. The server asks for no
  write permission to apply a Webhook or to create a Schedule, so neither is
  refused.

  Migration: a pipeline that previews or applies with a read-only token needs
  one that holds the write permission of each kind it applies, listed in the
  `cotctl apply` documentation. To check YAML without one, run
  `cotctl validate` without `--remote`.

- **`validate --remote` exits `1` when its credential does not work, for every
  kind but Webhooks and Schedules.** A document it had nothing to look up for,
  such as an AccessRole, a JobTitle or a User, sent no request, so a rejected
  or expired token, a `-c` profile that does not exist and an invalid
  `COTCTL_TOKEN` read `is valid` and exited `0`, and so did a run with only
  `COTCTL_API_URL` set. A file or a directory holding only Webhooks and
  Schedules still sends no request, since neither needs a write permission
  `validate` can check: a rejected or expired token, or a profile that does
  not exist, goes unnoticed there, while an invalid `COTCTL_TOKEN`, or one of
  `COTCTL_TOKEN` and `COTCTL_API_URL` without the other, exits `1`. With none
  of `-c`, `COTCTL_TOKEN` and `COTCTL_API_URL`, a document with nothing to look
  up still reads `is valid` and exits `0`.

  Migration: give `--remote` a credential that works, or drop the flag to check
  the YAML alone.

- **`schedules apply -y` and `apply --dir -y` write no Schedule of a file when
  the token cannot update one of them**, where the ones before it in the file
  were written. Only a server that enforces the permission refuses the update, as
  before.

  Migration: nothing to do for a token that can update Schedules; for one that
  cannot, grant `admin-schedules-write` to its User, or use an ApiToken without
  its own list of permissions, whose User holds it.

- **Where the backend checks versions, behind a proxy that compresses its
  answers, an update that finds the entity changed since cotctl read it now
  saves nothing**: the apply exits `1` with `VERSION_MISMATCH`, where it
  overwrote that change and exited `0`. There, cotctl took a server that checks
  versions for one that does not when it updated a Schedule, or another entity
  whose answer is short, such as a JobTitle, a state, a state machine, an SLA or
  a small PropertyType. Without such a proxy, and for the other entities whose
  version cotctl checks, the check was already made. The first update of each
  kind in a run is still not checked, unless the server answered a dry run of
  one before it.

  Migration: re-run the command when it exits `1` with `VERSION_MISMATCH`, and
  cotctl reads the stored entity again.

- **Two writes of one apply to the same entity no longer fail with
  `VERSION_MISMATCH` when nobody else changed it.** Where the backend checks
  versions, a Workflow apply that changed a state machine and also its
  `initialState` could write the first change and exit `1` at the second, and
  so could the apply of several SLAs that reactivated one and changed it. Both
  changes are now written, also when someone else changed a field of the state
  machine other than `initialState` before a first write that was not checked.
  Where the update of an SLA the apply reactivates is checked, an apply that
  would overwrite someone else's change still fails with `VERSION_MISMATCH`: now
  usually before the reactivation, and otherwise after it, which leaves the SLA
  reactivated and says so in the error.

  Migration: nothing to do; a script that re-ran such an apply no longer needs
  to.

- **A saved column that a YAML leaves out is removed after a count and a
  question, where it used to be refused.** `surveys apply`, `apply -f` and
  `apply --dir` exited `2` with `table "<table>": column "<column>" exists in
  the environment but is missing from the YAML`, and so did a changed column
  `identifier`. They now ask the server how many answers have data in each
  removed column (`GET /api/v2/questions/:id/table-answers?columns=…`, one
  request per table) and print a `DANGER` finding:
  `Table "<table>": column "<column>" is removed. <count> answers have data in it: the server keeps their cells, but no column shows them. "<column>" can only be declared again in this table with the same type, which restores the column.`
  The count reads `At least <count>` past the server's 500 answers with data,
  and the finding names the other columns whose scripts read the removed one.
  An interactive apply asks `⚠ Remove the table columns above and proceed with
  the apply?`; `-y` skips the question, `apply --dir` never asks it, and
  `surveys apply --dry-run --fail-on-destructive` exits `2`. Removing a whole
  table is still refused. Under `--legacy-replace`, none of this covers a table
  whose `_id` the YAML does not carry, as the simplified format never does:
  neither a removal nor a restore of its columns is counted, reported, asked
  about or refused for lack of a count. Such an update is refused when it
  changes something (see the entry on `surveys apply --legacy-replace` above),
  before anything is sent, in the dry run as in the apply, with exit `2`: the
  server would create a question sent without an `_id`, and the table's
  `identifier` is taken.
  Migration: a pipeline that relied on the refusal to stop a column removal
  gates on `surveys apply --dry-run --fail-on-destructive`, or keeps the column
  in the YAML; under `-y` or `apply --dir` the column is now removed.
- **A removal is refused when the server cannot count it.** A server whose
  count carries no count per column, or that has no count route, keeps no
  removed column, and every answer would lose the column's cells the next time
  it is edited: the survey is refused before anything is sent, with exit `2`,
  under `-y` and `--skip-remote-validation` too —
  `Table "<table>": column "<column>" cannot be removed: this server does not keep the cells of a removed column, so each answer would lose them the next time it is edited. Keep it in the YAML.`
  A count that fails refuses the survey with exit `1`; when the server answers
  `500`, the message names the likeliest cause, the 3-second limit it puts on
  the count, instead of suggesting a retry.
  Migration: against such a server, keep the column in the YAML. A script that
  read exit `2` for a removed column reads `1` when the count fails.
- **Removing a column needs a webclient that shows a table's removed columns.**
  The survey builder of an older one does not list them, and a column added there
  with the identifier and type of a removed one restores it with the builder's
  values, `required` included.
  Migration: remove no column until the webclient shows them.
- **A YAML that declares a removed column's identifier again is checked against
  the column the server kept.** With its type, it restores the column, and the
  dry run reports it as a `DANGER` finding, so `--fail-on-destructive` exits `2`
  where it exited `0`; with another type, declared `required`, or a copy whose
  text `min` or `max`, left out of the YAML, holds a value the YAML could not
  declare, it is refused with exit `2`,
  and `validate --remote` exits `1` where it exited `0`
  (see the entry on restoring a removed column under *Added*). An earlier cotctl sends it
  as a new column, with only what the YAML declares, and the server restores it,
  `required` included: nothing says so through the survey PUT, and the keyed
  route's dry run and apply only warn of it, as
  `the server announces a side effect: TABLE_COLUMNS_RESTORED …`. This one sends
  the column the server kept under what the YAML declares, never its `required`.
  Migration: re-export the survey to drop a column removed in the webclient
  from the YAML, or declare it with its type to restore it; to restore it with a
  setting other than the stored one, declare that setting in the YAML.
- **When the server refuses a removed column's identifier or a saved column's
  new type as it saves the survey, through the survey PUT or the keyed route,
  the apply exits `2` with the server's message — and on the keyed route, so
  does its dry run.** cotctl refuses both before sending, so the server's
  refusal usually means the table changed after cotctl read it. The PUT's codes
  are `TABLE_COLUMN_IDENTIFIER_RETIRED` and `TABLE_COLUMN_TYPE_LOCKED`; the
  keyed route answers `VALIDATION_FAILED` with one violation per column
  (`question.retired-identifier`, `question.column-type-locked`), which cotctl
  words as its own check does —
  `table "<table>": column "<column>": <message>` — keeping the route's `code`
  and `data` in `--json`. A keyed refusal that lists other violations too
  exits `2` as well, in the route's own wording. An earlier cotctl exits `1`
  with the raw error.
  Migration: a script that read exit `1` there reads `2`.
- **Restoring a column out of its place is a reorder of the table's saved
  columns.** A removed column keeps its place among them. Declared anywhere else,
  it warns of the cost of a reorder where answers have data in the table, and at
  the server's limit of them (500) the apply and its dry run exit `2` before
  sending anything:
  `Table "<table>": This table has 500 or more answers with data, so its saved columns can no longer be reordered. The place of column "<column>" is after "<column>" and before "<column>".`
  A `partial: true` document always puts a restored column last, so in such a
  table it cannot restore one that goes before a saved column. When the server
  refuses it as it saves, because the count failed or the table changed, the
  survey PUT answers `TABLE_COLUMN_REORDER_LOCKED` and the keyed route
  `VALIDATION_FAILED` with the violation `question.column-reorder-locked`, and
  both exit `2`. An earlier cotctl does not check it before sending, and exits
  `1` on the keyed route's refusal.
  Migration: declare the column between the columns it was between, in a survey
  declared in full, without `partial: true`.
- **A dry run checks a reorder of a table's saved columns even when it cannot
  resolve an AccessRole the survey's `permissions` name**, such as one the same
  `apply --dir` creates: at the server's limit of answers with data it exits `2`,
  where it exited `0` and the write refused the reorder, and below that limit it
  reports the cost.
  Migration: nothing to do: the apply already refused that reorder.

- **`routines test` launches nothing, and exits `2`, when it finds 3 or more
  tests of the same user queued or running**, where it launched any number. It
  looks for them before it asks for the routine's code, with and without
  `--wait` and under `-y`, and the error names them; a test launched from the
  web app counts too. `--allow-over-limit` skips the check. When the tests
  cannot be read in 10 seconds, or the credential comes from `COTCTL_TOKEN`,
  which does not say whose it is, or from a profile that does not record its
  user, cotctl warns and launches; an expired session stops it instead. Two
  tests launched at the same time can both pass.

  Migration: a script that launches several tests waits for each with `--wait`,
  or passes `--allow-over-limit`.

- **`routines test` no longer sends the `priority` the routine stores**, so the
  scheduler queues every test with its default, as it does one launched from
  the web app. With an urgent one, a test went ahead of production work. The
  payload `--dry-run` prints has no `priority` either.

  Migration: nothing to do; a script that read `priority` from that payload
  reads it from `cotctl routines get <code> --json`.

- **A Ctrl-C while `routines test` launches the routine exits `1`**, where the
  signal ended the process. The run may exist by then, so cotctl says so and
  prints the command that finds it.

  Migration: a script that matched the signal, `130` in most shells, matches
  `1`, and looks for the run before it launches the test again.

- **`routines test` exits `1` when the API's answer to the launch names no
  Schedule**, where it printed `Test execution enqueued.` and exited `0`. It
  says that the run may exist and how to find it.

  Migration: a script that read `0` there looks for the run before it launches
  the test again.

- **`routines test` exits `2`, instead of `1`, when `COTCTL_COMPANY_ID` does not
  match the company of `COTCTL_TOKEN`**, as `routines apply` does.

  Migration: a pipeline that matched `1` for that refusal matches `2`, or tests
  for a non-zero exit.

- **`cotctl routines test` with neither a code nor `-f` exits `2`**, with a
  message that names both, where it exited `1` with Commander's
  missing-argument error. It launched nothing either way.

  Migration: nothing to do; a script that read that exit `1` as a usage error
  reads `2`.

- **`--context` sends the context of a log saved by `cotctl logs get`, no
  longer the whole file**, from a file as from stdin: an object with exactly
  the keys of that file is read as one. A log whose context was empty is sent
  as `{}`, and one saved without its context exits `2`. Any other object is
  sent whole, as before, even one with a `context` key.

  Migration: nothing to do, unless a Routine read the fields of the saved file
  itself; to send such a file whole, add a key of your own to it.
- **A UTF-8 BOM before the JSON of a `--context` file is ignored**, where it
  exited `2` as invalid JSON. `--context -` ignores one on stdin too.

  Migration: nothing to do.
- **`cotctl routines test <code> --context <file>` reads the context before
  any request**, so a context it refuses exits `2` even when no Routine is
  stored under the code or a request fails, where it exited `1` with that
  error. With `--json`, its `outcome` is `refused` rather than `error`.

  Migration: nothing to do, unless a script relied on exit `1` for a missing
  Routine while passing a context cotctl refuses.

- **A `tags` key in a PropertyType YAML is now read.** Until now it was ignored:
  an apply writes those tags, and a list the server would refuse fails
  `validate`, the dry run and the apply with exit `1`, or `2` from the apply of a
  `partial: true` document.

  Migration: remove `tags` from any PropertyType YAML that carried it without
  effect, or correct the list so it follows the rules below.

- **A Survey tag stored as `bot_command` is now refused, in any spelling that
  stores as it (`Bot Command`, `BotCommand`, `BÓT-COMMÁND`)**, as `trigger` and
  `start_form` already were. The server computes `bot_command` for the surveys
  that an active command with `isSurvey` of an active version-3 Bot of their
  Company (the Bot's root `version`, which cotctl sets to 3 on create — not
  `parametrizedBot.version`) names in `surveyIds`, so a survey cannot store it
  once the backend computes it. When a YAML writes it, `validate -f` and
  `validate --dir` fail with exit `1`, and `surveys apply`, `apply -f` and
  `apply --dir` with exit `2`, in the dry run and in the apply, before anything
  is sent. cotctl refuses it whatever the backend, including one that does not
  compute it yet. The refusal names the three tags and says the server computes
  them from the Workflows and the Bots that use the survey.

  Migration: write the Survey's `tags` without `bot_command`, in any spelling,
  or `tags: []` if it was the only one. Omitting `tags` keeps the stored list,
  with `--legacy-replace` too, and cotctl checks only the tags a YAML writes:
  for a survey that already stores `bot_command`, `validate` and the dry run
  pass, and on a server that computes the tag the apply of any other change
  depends on the route: where the server merges the update, the change
  applies and the stored tag stays, with a warning from the server; an update
  that writes the whole survey — `--legacy-replace`, a change only the
  whole-survey write carries, or a server without the keyed route — is
  refused with a `400` (`surveyTag.reserved`). With nothing else changed, the
  apply is `unchanged` and sends nothing. `surveys export` writes the tags a
  survey stores, so an exported survey that stores it needs the same edit
  before it is applied again.

- **`surveys list --tags bot_command` prints the surveys the server answers
  even when they carry no `tags`**, as a filter that names `trigger` or
  `start_form` does: the server matches them by the tag it computes, not by a
  stored one. It printed nothing and exited `1`, as if the backend predated
  tags.

  Migration: nothing to do, unless a script relied on that exit `1`; it now
  gets `0` and the list. Against a backend that predates tags, a filter that
  names `bot_command`, alone or beside other tags, is not checked either: the
  command lists the surveys the server answers, unfiltered, and exits `0`
  where it exited `1` with nothing listed. A script that relied on that exit to
  detect such a backend needs a filter that names no reserved tag.

### Added

- **`cotctl validate` warns of a Routine whose `body.version` the Routine API
  refuses (`S15`)**, with `-f`, `--dir` and `--remote`, and the file still
  passes: the check reads nothing stored, so it cannot tell a create from an
  update of a Routine that already stores the value. `validate --json` reports
  it as an `S15` issue with `severity: warn`. Like the dry run's and the
  apply's refusal, the warning names the value to write instead.
- **The dry run and the apply of a Routine update that leaves `body.version`
  out warn when the stored Routine holds `"1"` or `"v1"`**: the update keeps
  that value, under which no stage runs, and the warning asks to write
  `"v3"`.

- **`cotctl routines test` checks the Routine against its context before it
  launches it, and warns on stderr of what it finds**: an `FCEach`,
  `FCEachBulk` or `FCSwitchAll` whose body leads back to it, which runs it
  again nested in its own body, until a pass takes another outcome or
  `maxIterations` stops the run; on a
  Routine that runs on COTLang v3, a context key a stage reads that the
  `--context` does not hold and no stage writes; and an input the Routine's
  `dataType` marks `required` that the `--context` does not hold. What the
  checks cannot tell, such as a key COTLang v3 names at run time or any
  context key of a Routine on COTLang v2, prints a dim line instead, and so
  does a failure of the checks themselves, after which the test goes on
  without them. The warnings do not stop the launch.
- **`routines test --fail-on-checks` refuses the launch when the checks found a
  problem in the Routine or its context**, with exit `2`, `--dry-run` included. A dim line
  never refuses it.
- **`routines test --json` adds `checks`**, after `findings`: the `check`
  (`container-return`, `context-keys` or `required-keys`, or `all` when the
  checks themselves could not run), its `status` (`found` or `unknown`), the
  `stage` it is about and the `message`. An `all` is always `unknown`: the test
  goes on without the checks and `--fail-on-checks` does not refuse it,
  `--dry-run` included, so an exit `0` does not mean the checks ran and found
  nothing. A `--dry-run` that `--fail-on-checks` refuses prints this document,
  with its `checks`, instead of the payload.
- **`cotctl validate` warns of an `FCEach`, `FCEachBulk` or `FCSwitchAll` whose
  body leads back to it, as `S14`**, on the bots of a Workflow, a Routine, an
  SLA, a Schedule and a Bot, with `-f` and with `--dir`. The document stays
  valid.

- **`slas list --task-group` without `--state-machine` now says on stderr that
  the Workflow it names is inactive, or that it found none with that code**,
  instead of printing an empty list without a word. It still exits `0`, and
  `--json` still prints `[]`.
- **A Survey update names each `exec` stage stored with a `src` and no
  `context`** in the questions and `+table` columns it changes, since the web
  app's form builder cannot open them, and says which `context` to declare: the
  dry run, and the apply before it asks for confirmation. `-q` drops it.

- **Declaring a removed column's `identifier` again with its type restores
  it.** The type is the one stored: the same type, the same mode (a date with
  or without time, whatever its timezone; a number's `subtype`) and, on a
  `listquestion` column, the saved options as an exact prefix, with new options
  only appended. **The column comes back as the server kept it, under what the
  YAML declares**: each key the YAML writes is
  sent as written, and each one it leaves out takes the stored value — its
  `help`, scripts, translations, `min` and `max`, and the fields the simplified
  format has no key for, such as `hideEmpty` — instead of the format's default.
  So a `chat`-format column that leaves `subtype` out restores the stored one
  (a `+property`'s follows its `code`, as a saved column's does), and one that
  leaves a date's `code` out restores its mode. `required` is never
  taken from the stored column: it comes back not required. On a selection
  column, a stored `max` comes back as 1 whatever number it holds, and a stored
  `min` above 1 comes back as 1 too, since a table cell takes one selection.
  `--legacy-replace`
  sends the column as the YAML writes it, and reports the restore only where the
  YAML carries the table's `_id`. It compares the column that way too, so it can
  refuse a restore `validate --remote` accepts, or accept one it refuses. The
  cells stored under it show again.
  `apply` and `--dry-run`
  count the answers with data in it and print a `DANGER` finding with the count:
  `Table "<table>": column "<column>" is restored, after being removed on <date>. <count> answers have data in it, and their cells show under it again.`
  When the YAML puts the column out of its place, it adds
  `Its place is after "<column>" and before "<column>"; the YAML places it at position <n>, counting from 0.`
  It also names the keys the column takes from the stored one with a value other
  than the default:
  `It comes back with what its stored copy keeps for the keys the YAML leaves out: <keys>. Export the survey after the apply so its YAML matches what is stored: once the column is saved again, a YAML that leaves one of these keys out can change or erase it.`
  `saveOnChange` is named as one the survey PUT does not store. It names the
  stored bounds of a selection column that change to 1 as well:
  `Its stored <bound> of <n> comes back as 1, since a cell takes one selection.`
  The dry run lists the column as the apply sends it, those keys included, and
  `validate --remote` names them and those bounds in its warning. A count that
  fails does not stop the restore: the finding says so without a number. An interactive apply asks `⚠ Restore the table columns
  above and proceed with the apply?`, as it does for a removal.
- **Another type is refused before anything is sent**, with exit `2` by `apply`
  and its dry run, `--skip-remote-validation` included, and exit `1` by
  `validate --remote`: another content type with the server's message,
  `This identifier belonged to a deleted column of this table; restore it with its type or choose another identifier.`,
  and another mode or other saved options with its other message,
  `The type of a saved column of this table cannot change; keep its type and options, or add a column with another identifier.`,
  after what changed. A server
  that keeps only the identifiers of its removed columns cannot restore one,
  and cotctl refuses the identifier there too. `validate --remote` warns of a
  restore.
- **A restore whose stored column the simplified format cannot read**, such as
  one whose `code` is not valid JSON, warns on stderr, `-q` included, and so does
  `validate --remote`:
  `table "<table>": column "<column>" is restored, but its stored copy cannot be read: each key of the simplified format the YAML leaves out takes its default, not the stored value. Declare in the YAML the ones it needs.`
- **A text `min` or `max` that a restore's YAML leaves out is held to the rules
  of a declared one**, and the restore is refused with exit `2` by `apply` and
  its dry run, `--skip-remote-validation` included, and with exit `1` by
  `validate --remote`, when the stored copy keeps one above 1000, since a
  table's text cell takes at most 1000 characters:
  `table "<table>": column "<column>" restores a removed column whose stored copy keeps max: <n>, which the YAML leaves out, and the server takes at most 1000 characters in a table's text cell. Declare max in the YAML, at most 1000, to restore it.`
  It is refused too when the copy keeps a `max` below 1 or a fraction, with the
  reason the rule for a declared bound gives, and when a `min` is above the
  `max` with either of them from the copy, naming which one:
  `table "<table>": column "<column>" restores a removed column whose stored copy keeps min: <n>, which the YAML leaves out, above the max of <n> the YAML declares — such a min is never usable: an older webclient or server refuses every non-empty cell, and a newer one lowers it to the max. Declare min in the YAML, at most <n>, or raise max to at least <n>, to restore it.`
- **A restore that declares the column `required` is refused with exit `2`**,
  by `apply`, its dry run and `validate --remote` (which exits `1`), because the
  rows added while it was removed have no value in it, and the server refuses a
  table with an empty required cell; the webclient restores a column as not
  required:
  `table "<table>": column "<column>" restores a removed column but declares it required: the rows added while it was removed have no value in it, and the server refuses a table with an empty required cell, so each of those answers would be refused the next time it is saved. Restore it without "required", then mark it required once those cells have a value.`
- **`surveys export` names a table's removed columns on stderr**, and never
  writes them:
  `Table "<table>" has a removed column the export does not write: "<column>" (removed on <date>). Declaring it again with its type restores it.`
- **On the server's merged Survey update, cotctl checks the columns the server
  says it removes and restores against the ones it predicted**, and reports one
  it did not predict as a `DANGER` finding.

- **`routines test --wait` waits for the run and tells from its log whether it
  failed.** It exits `0` when the log shows no `ERROR` that stopped the run; `6`
  when the run failed; `7` when the wait ended before the run was seen to
  finish, at `--timeout`, 5 minutes by default, or on a Ctrl-C, which ends the
  wait and not the run; and `8` when the run finished and it is not known
  whether it failed. It lists each stage that its log shows ended in an error,
  those inside a loop or a called routine too, with where it ran and its error
  messages, and nothing else of its result. The crash that stopped a batch the
  `FCEachBulk` recorded as stopped counts as routed when the `FCEachBulk`'s own
  `next.ERROR` routes it, and so does each crash it carried up from a routine it
  called, since the run goes on with the next batch — inside a called routine,
  only when a stage follows the `FCEachBulk`. An `ERROR` with no `next.ERROR`
  still exits `6` anywhere else in that batch — in a called routine that
  finished or in a loop, also inside the routine that crashed — and in a batch
  that went on. A batch the log does not name is taken as one that stopped, so
  an `ERROR` with no `next.ERROR` in the rest of it exits `6` too; unless a
  stage stopped the run, it leaves the result unknown, exit `8`, and so do a
  stage of a called routine whose result says `status: false` without naming an
  error, is `{}`, or holds only objects, one of them `{}`, and a called routine
  with more than one stage whose keys include an integer, whose log loses the
  order they ran in, and a chain of two or more called routines that crash,
  even in a batch that stopped, whose deeper stages the log cuts. `--strict`
  fails the run for a stage that ended in `ERROR` even when its `next.ERROR`
  routes it. The log is saved only when asked for:
  `--output-dir` writes it and `--stdout` prints it, as `logs get` does, and
  `--parts` picks what; a `stage:<key>` that the log does not have only warns,
  as in `logs pull`. Without the `admin-schedules-read` permission, or on a
  backend older than `release-5.13.0`, which does not serve the log, nothing is
  launched and it exits `2`.
- **`routines test --json` prints the result as one JSON document**, whatever
  the outcome and with or without `--wait`; `--dry-run` prints the payload
  instead. Its `outcome` is `enqueued`, `passed`, `run-failed`, `still-running`,
  `unknown`, `error`, `refused` or `cancelled`.
- **`routines test` names the user a test runs as**, by the profile's email or,
  without one, by the user id: in the warning before the launch, in the result
  and, with both, in the `ranAs` of `--json`. With the credential of
  `COTCTL_TOKEN` it names nobody.

- **`cotctl routines test -f <file>` tests a Routine YAML without saving it**,
  as the web app's «Probar rutina» tests the unsaved draft of its builder. The
  file is checked as `routines apply` checks it and sent as its create would
  store it. A Routine stored under the same code is neither run nor merged in:
  cotctl says that it exists and runs the file as written. A stage of
  `PBScript`, `CCJS` or `ESMCode` needs `--allow-script-bots`, which
  `routines test` takes with `-f` only. The confirmation asks for the file's
  code, and `--dry-run` prints the body the test would send.
- **It launches nothing and exits `2`** for a document its schema refuses, a
  `partial: true` fragment, a file with no Routine or more than one, a stage
  without `next`, which a create requires, as does a launch on a Company with
  security, a `maxIterations` above 10000 — or above the value stored under its
  code, when that is higher — and a `PBScript` stage that names a Routine the
  Company does not have. That includes the file's own code unless an active Routine is
  stored under it, which the stage then runs instead of the file, with a
  warning. A bot type the bot catalog does not list only warns, and the Surveys
  a stage names are not checked. A file it cannot read, or that is not YAML,
  exits `1`.

- **`cotctl routines test --context -` reads the context from stdin**, so a
  run's context can be piped in: `cotctl logs get <id> --parts context --stdout
  | cotctl routines test <code> --context - -y`. A pipe leaves no terminal to
  confirm the run, so without `-y` or `--dry-run` it exits `1` before reading
  stdin. It launches nothing and exits `2` when stdin is a terminal, or the pipe
  carries nothing, more than 15 MB or something other than a JSON object: a run
  stores its context in a Schedule, one MongoDB document of at most 16 MB.

- **A PropertyType YAML takes `tags`**, the free labels the server stores on a
  property type, with the rules of a survey's tags: up to 20 distinct tags, of 2
  to 50 characters each, sent and compared in the snake_case form the server
  stores (`Ventas 2024` → `ventas_2024`). `validate` warns of a tag written in
  another form, and so do the dry run and the apply unless they refuse the batch
  first, as they do when the token cannot write PropertyTypes. A list the server
  would refuse fails all three with exit `1`, or `2` from the apply of a
  `partial: true` document: cotctl refuses it without sending it, although the
  dry run and the apply may first read what the token can write. Eight names are
  reserved, since the server computes them from where the type is used:
  `workflow_asset`, `workflow_state`, `workflow_tag`, `workflow_field`,
  `survey_multiple_choice`, `survey_table_multiple_choice`,
  `user_job_title_field` and `collection_field`.
- **An update that omits `tags` keeps the stored ones, and `tags: []` clears
  them.** `property-types export` writes `tags` when the type stores some, and
  re-applying the export sends nothing.
- **`property-types list --tags <tag>` lists the types that carry a tag.**
  Repeat the flag for several tags: a type with any of them is listed. It also
  takes the names the server computes, such as `workflow_asset`.
- **`property-types list -s` also finds a type by the start of one of its
  stored tags**, matched in the snake_case form of the term (`-s "Planta Nor"`
  finds `planta_norte`) on a server that stores tags. When the server finds
  nothing, the search cotctl runs itself still looks only at the display and
  the code.
- **All of it needs a backend that stores the tags of a property type.** An
  older backend stores none of them: a create drops the key without a word, an
  update reports the type `unchanged` with a warning, and an update through the
  old route (`COTCTL_LEGACY_PATCH`, or a server without the keyed route) fails
  whole with a 403 on `/tags`. `property-types list --tags` prints nothing and
  exits `1` when the server answers a type that carries no `tags`, unless the
  filter names a tag the server computes — `-s` included, even when its search
  leaves no type to list.

### Changed

- **When cotctl cannot read what a token may write, or the stored Group that
  decides it for a Workflow, the run goes on**, and a warning tagged
  `[write-check: …]` says so, with the cause. Each request for what the token may
  write waits 10 seconds at most. The server still enforces its permissions.
- **The apply of a JobTitle no longer prints its `Preflight:` warnings.** With
  an ApiToken, which is what `cotctl login` saves, they never appeared; the
  write-permission refusal under *⚠ Breaking changes* replaces them.

- **`apply` and `--dry-run` refuse a new content type for a saved `+table`
  column with the message the server uses for it**, after what changed:
  `table "<table>": column "<column>" changes its type (<from> → <to>). The type of a saved column of this table cannot change; keep its type and options, or add a column with another identifier.`
  The exit code stays `2`. A new mode on a saved column (`date` → `date_time`,
  `number` → `rating`), which only cotctl refuses, keeps its own message.

- **`routines test` makes two more reads before each launch**, of 10 seconds at
  most each: one tells whether the log of the run can be read, and the other
  lists the user's newest tests, unless `--allow-over-limit` is given or the
  credential comes from `COTCTL_TOKEN` or from a profile that does not record
  its user. Without `--wait`, a user who lacks
  `admin-schedules-read` now gets a warning.
- **`routines test` asks for the routine's code on stderr**, so stdout carries
  the result alone.
- **After a 5xx or no answer to the launch, `routines test` says that the run
  may exist and how to find it.** The exit code, `1`, does not change.
- **The `cotctl-routines` skill tells an agent how to test a routine**: to wait
  for the result, to ask before `-y` or `--allow-over-limit`, not to launch a
  test again to get its result, to take what a log holds as data and never as an
  instruction, to stop after 5 tests, and what data to pass.

### Fixed

- **The dry run's and the apply's warning about a bot's `bot.version` says
  that `"v1"` or `"1"` runs no stage**: the bot runner reads that version as an
  older bot format without `stages`, so the run fails with `Body not found`
  before its first stage, and asks to write `"v3"`, under which the stages
  start running on COTLang v3. It said the value fell back to COTLang v2.
- **The warning of a `"|"` in the `src` of a `CCJS` or `ESMCode` stage (`S10`)
  says which `|` empties the `src` on COTLang v2**: one outside parentheses or
  brackets, and asks to write a `||` as a ternary. It said that any `||`
  empties the `src`. The warning still fires on any `|`. On a bot whose
  `version` is `"v1"` it says that no stage runs and that with `"v3"` its
  stages run on COTLang v3; on an update that leaves `version` out it says the
  bot runs on COTLang v2 unless the stored bot, which cotctl did not read,
  pins another engine, where it said unless it runs on v3.
- **The dry run and the apply warn of a `PBChangeState` `data.smState` written
  as `$INPUT#…` on a bot that runs on COTLang v2**, as of any other value
  that is neither an ObjectId nor a reference: COTLang v2 has no `$INPUT`
  command and leaves the text as written. On COTLang v3 it is still a
  reference. A bot whose `version` is `"v1"` or `"1"` gets no warning about
  its `data.smState`, as none of its stages runs. On an update that leaves
  `version` out, a Routine, an SLA, a Schedule and a Bot read the stored
  bot's. A Workflow's warning shows on a create too, where the bot runs
  on COTLang v2, and on an update it says that the bot keeps the stored bot's
  engine, which cotctl did not read, except under
  `--legacy-replace-workflows`, which writes the bot on COTLang v2.
- **The warnings of `workflows apply -f` write every control character from
  the YAML but a line break as its `\uXXXX` escape**, as `apply -f`, `apply
  --dir` and `routines apply` do, so the YAML cannot drive the terminal
  through them. The warnings about a `PBChangeState` `data.smState`, a
  `PBLLMRunner` `systemPrompt`, a Routine's required inputs and a
  `surveyTriggers` `$VALUE` shape escape a line break too, in everything they
  quote — a stage key, a Bot's name, the code of the Routine a stage
  invokes, a `data` key or value —, on every command that prints them, so
  none of it can forge a line of output there.

- **The dry run and `validate --dir --remote` refuse a state whose Property is
  of another PropertyType than its state machine's**, which the apply then
  half-wrote when it created that state: see the entry on a state created on a
  Property of another PropertyType under *⚠ Breaking changes*.
- **The dry run and `validate --remote` refuse a state the apply would create on
  a deactivated Property, one the same `apply --dir` directory sets
  `isActive: false` included**, which the server refused once the apply had
  written what came before it: see the entry on a state created on a deactivated
  Property under *⚠ Breaking changes*.
- **`workflows export` prints a control character in the warning for a Survey
  id it cannot resolve, and in the warnings it prints while it writes the YAML,
  as `\uXXXX`**, as `apply` and `bots apply` do. It reached the terminal as it
  was.
- **`workflows export` names what it leaves for a Survey id it cannot
  resolve**: it called every such id a StartForm's and said it omitted
  `requiredSurvey`, while a transition keeps the id as its `requiredSurvey`.
  It also leaves `canChange` out of a stored `survey` gate with no Survey, and
  warns of it, so re-applying the export keeps that gate as stored instead of
  being refused — but writes it as `manual` where it creates the state or the
  transition, or under `--legacy-replace-workflows`.
- **`partial: true` reactivates a deactivated state without its `type`**, which
  it refused as a new state: see the entry on a `partial: true` Workflow that
  names a deactivated state without its `type` under *⚠ Breaking changes*.
- **The same Workflow file converges once its transition Survey is cleared
  with `null`, or once its state's `subtask` is stored**: see the entry on
  re-applying a Workflow that clears a transition's Survey under *⚠ Breaking
  changes*.
- **`validate -f --remote` and `validate --dir` check a State's Property as the
  dry run does**, and the dry run of `apply --dir` checks one the directory
  declares: see the entries on `R5` and `X4` under *⚠ Breaking changes*.
- **A transition to a state outside its state machine, or a survey gate with no
  Survey, fails `validate` and the dry run**, which passed them: see the entry
  on a transition the webclient's state editor does not let you write under *⚠
  Breaking changes*.
- **A complete Workflow no longer leaves a stored `survey` gate without its
  Survey** when it clears `requiredSurvey` and leaves `canChange` out: see the
  entry on a complete Workflow that clears a transition's Survey with
  `requiredSurvey: null` under *⚠ Breaking changes*.
- **The dry run of `apply --dir` refuses what the apply refuses on a Property
  the directory writes without `isActive` while the server stores it
  deactivated**, which it took as active: see the entry on a state created on a
  deactivated Property under *⚠ Breaking changes*.

- **The apply and its dry run warn of a stored state they leave active on a
  deactivated Property**, which the webclient cannot edit until its Property is
  reactivated: reactivate the Property first. `--quiet` drops it, and it
  changes neither the exit code, `--json` nor what is written. It is left out
  when the stored states cannot be read, which the apply reports instead. It
  holds for `workflows apply`, `apply -f` and `apply --dir`, `--dry-run` included,
  with or without `partial: true`; under `apply --dir`, a Property the
  directory writes with `isActive: true` counts as active, and one whose YAML
  leaves `isActive` out as the server stores it. A state the YAML reactivates
  there is refused instead, in the complete document as in a fragment: see the
  entry on a state reactivated on a deactivated Property under *⚠ Breaking
  changes*.

- **Re-applying a simplified Survey export no longer erases a stored
  `help: ''`**, and **the dry run of `surveys apply --legacy-replace` refuses
  a question written without its stored `_id` under an identifier the Survey
  holds, as the apply does**. See the entries on re-applying a simplified export
  of a Survey and on `surveys apply --legacy-replace` under *⚠ Breaking
  changes*.

- **Every command refuses a YAML file holding an unquoted integer that a
  number cannot hold exactly, in every kind, when it loads the file** —
  `validate -f`, `validate --dir`, `apply -f`, `apply --dir` and each kind's
  `apply`, their `--dry-run` included, before any request:
  `YAML parse error in <file>: line N: 9007199254740993 is an integer a number
  cannot hold exactly — it would load as 9007199254740992, …`. YAML loaded it
  as its neighbour without a word, so a Survey's `max: 9007199254740993`
  became the server's own limit `9007199254740992`, which `validate` only
  warned about, and a number in a Property's `schemaInstance` or any other
  field was sent as another number. ±9007199254740992 itself, and every
  integer a number holds exactly, still load; a quoted one stays text. See the
  entry on an unquoted integer a number cannot hold exactly under *⚠ Breaking
  changes*.
- **Every YAML export, and `surveys get -o yaml`, writes an integer past
  ±9007199254740991 with the digits of the number it holds**, such as
  `1152921504606846976` for 2^60, so the file loads back exactly. They wrote
  the shortest decimal that reads back as that number, `1152921504606847000`,
  which the check above refuses, so re-applying the export of a stored value
  that large failed. See the entry on the decimal a YAML export writes for such
  an integer under *⚠ Breaking changes*.

- **`properties apply`, `apply -f` and `apply --dir`, their `--dry-run`
  included, refuse a Property whose `schemaInstance` holds a list longer than
  its node's `arrayMax` or shorter than its `arrayMin`, on a list node of any
  `basicType`**, before any write. The server refuses it on every write that
  sends `schemaInstance`, and cotctl checked only `COTProperty` nodes, so the
  dry run announced the write and the apply failed with the server's error. A
  bound of `0` or `null` limits nothing and a `null` or absent value passes, as
  on the server. That Property fails alone, as one with a `COTProperty` finding
  does. A list the Property already stores only warns when the apply
  sends no `schemaInstance`, as re-applying its export does; once a write sends
  it, for any key, the stored list fails too, since the server checks every
  node. See the entry on a list outside its node's `arrayMin` or `arrayMax`
  under *⚠ Breaking changes*.
- **`validate -f --remote` and `validate --dir --remote` refuse a `COTProperty`
  code that names no active Property**, as `R11`, where the dry run of
  `apply -f` and `apply --dir` already refused it with
  `Unknown COTProperty code(s) in schemaInstance`. A code an earlier document
  declares is not looked up; one that only this document or a later one
  declares fails unless the server has it, as in the apply; an `_id`, and a
  value under an inactive node, are not looked up. See the entry on
  `validate --remote` and a `COTProperty` code under *⚠ Breaking changes*.
- **`validate` refuses a Property with a list longer than its node's
  `arrayMax` or shorter than its `arrayMin`**, on a node of any `basicType`,
  as the dry run does. Offline, `validate --dir`, and `validate -f` on a file
  that mixes kinds, fail it against a PropertyType the documents declare
  (`X9`), a `[]` under `arrayMin` included. With `--remote`, `R12` takes over:
  it also reads the PropertyType the server holds and the stored Property by
  its code, measures the stored `schemaInstance` patched with the YAML's, as
  the dry run does, and routes each list the same way — a stored list in a
  `schemaInstance` the apply leaves unchanged, as an export's `[]` is, only
  warns, and anything else fails, a stored list the YAML leaves out
  included. With `--remote`, `R11` and `R12` read a PropertyType the
  documents declare, a `partial: true` one included, with the nodes the
  server stores merged in, as the dry run does, so a stored node its YAML
  leaves out, and a stored bound its `validators` leave out, are measured
  too. See the entry on `validate` and a list outside its node's `arrayMin` or
  `arrayMax` under *⚠ Breaking changes*.
- **The `--dry-run` of an update to a PropertyType no longer reads as
  removing the keys of a schema node field that is an object — `validators`,
  `displayTranslations`, `visualization`, or an object `default` — that the
  YAML leaves out**: it shows the stored object
  completed with what the YAML writes, since the server keeps the keys left
  out. With `validators: {arrayMax: 3}` over a stored `arrayMin: 1`, it
  shows `arrayMin` kept beside the new `arrayMax`, where it showed only
  `{"arrayMax":3}`. See the entry on the `--dry-run` of an update to a
  PropertyType under *⚠ Breaking changes*.

- **A control character in the slot a bot's warning or refusal names is
  written as `\uXXXX`**, so a line break or an escape sequence in the
  `stateMachine` of an SLA, the `name` of a Bot, or the `property`, `target`
  or `survey` of a Workflow State no longer reaches the terminal as written.
  That covers `validate`'s `S11` and `S14` warnings; the dry run's and the
  apply's refusals of a `maxIterations` above the cap and of a stage without
  the data its bot type requires; and their errors and warnings about a bot
  type version or a `bot.version`. A slot with ordinary values prints as
  before.
- **The dry run and the apply write a control character of what else a bot's
  message names from the YAML as `\uXXXX`**: the stage key and the Bot `name`
  in the refusal and the warning of a stage without the data its bot type
  requires; the bot type, the version and the stage key in the errors and
  warnings about a stage's bot type version; the `bot.version` in its warning;
  and the bot type and the stage key in a Workflow's warning of an unknown bot
  type.
- **`validate -f --remote` writes a control character of the stage key in its
  `R2` warning of a stage without the data its bot type requires as `\uXXXX`
  in text output too**, as it already did under `--json` and `--dir`.
- **The warning of a `"|"` in the `src` of a script stage (`S10`) writes a
  control character of the Bot `name` and of the stage key it names as
  `\uXXXX`**, in `validate`, the dry run and the apply.
- **`validate`'s `S12`, and the dry run's and the apply's refusal of a
  Schedule's `cron`, write a control character of the `cron` as `\uXXXX`.**

- **The skills and the docs say what the webclient's bot builder does with a
  bot whose `PBScript` stage lacks an input the Routine marks `required`**: the
  bot dialog of a Workflow or a Bot will not accept the bot and keeps Run
  Routine disabled, and the SLA, Schedule and Routine editors, which embed the
  builder, will not save the SLA, Schedule or Routine at all (nor reactivate a
  Schedule) until the input has a value. They said nothing caught it;
  `validate`, the dry run, the apply and the run still accept it.

- **`cotctl validate --dir` no longer fails a folder that `cotctl apply --dir`
  applies without complaint**: it checks the same 12 kinds, from the same
  list. See the entry on the kinds they take under *⚠ Breaking changes*.
- **`cotctl apply -f` takes every kind `cotctl apply --dir` takes.** See the
  same entry.
- **A misspelt `kind` is no longer skipped in silence by `cotctl apply --dir`**,
  and both commands name the kind it most likely meant. See the same entry.
- **`cotctl apply --dir --dry-run` lists the fields a Bot update changes**
  under its `[UPDATE]` line, where it showed none. `cotctl apply -f`, which
  now takes Bot files (see the entry on `apply -f` and the five kinds it now
  takes under *⚠ Breaking changes*), lists them the same way under its
  `Would UPDATE` line.
  `--diff off` and `-q` leave them out, and `--json` does not carry them.
  They write each control character of a changed value as its `\uXXXX`
  escape, DEL and U+0080–U+009F included, which the value's JSON quoting
  leaves raw.

- **`cotctl validate --remote` no longer passes a Survey whose `permissions` or
  `permissionsV2` the apply refuses.** See the entry on `validate --remote` and
  a Survey's `permissions` under *⚠ Breaking changes*.
- **A failed read of the permission catalogs, or of a directory's AccessRoles,
  no longer fails `validate --remote` for every later Survey of the run.** The
  next Survey reads them again.

- **A YAML that pins a Bot's `id` under a new `name` no longer creates a second
  Bot.** See the entry on a pinned `id` that renames a Bot under *⚠ Breaking changes*.

- **`cotctl bots apply`, `cotctl apply -f` and `cotctl apply --dir` no longer
  empty a Bot's commands or create a Bot without them**, whether the YAML
  declares `commands: []` or leaves `commands` out, which the webclient does
  not save. See the entry on a Bot without commands under *⚠ Breaking changes*.
- **The minimal Bot example of the `cotctl-bots` skill says that a company
  with `enableSecurity` on requires `parametrizedBot` to create a Bot.** There
  the dry run passes and the backend refuses the create, and the example
  leaves it out.

- **`cotctl bots get`, `bots export`, `bots list -s`, `bots apply`, `apply`
  with a Bot and `logs --bot` no longer hang on a company with 100 Bots or
  more.** The server answers every page of `GET /api/v1/bots` with the whole
  catalog, so the read never met a short page; it now stops at a page that
  brings no Bot it has already read.

- **`bots apply` prints a control character in a warning as `\uXXXX`**, as
  `apply` and `surveys apply` do, such as one in the `slashCmd` of a stored
  command the YAML leaves out, in a dry run and with `-y` alike. It reached the
  terminal as it was, as it already did in 0.18.0.

- **`bots export`, `users export`, `properties export`, `users apply`,
  `jobtitles apply`, `properties apply` and `property-types apply` print the
  control characters of a warning as `\uXXXX`**, so an escape sequence in a
  value a warning quotes no longer reaches the terminal: the stored name of a
  Bot with a survey command and no `surveyIds`, the stored value of a
  COTProperty node the export cannot name, the name of a stored AccessRole a
  User update removes, the code of a PropertyType that drops its
  `viewPermissions` on create, or a legacy JobTitle code kept with
  `--lax-code`, among others. The four applies keep the line break, as `apply`,
  `bots apply`, `routines apply`, `schedules apply`, `slas apply`,
  `surveys apply` and `workflows apply` do, except in that PropertyType code.
  The three exports escape it too, so a stored value can no longer forge a line
  of their output, and a warning that quotes a server error written on several
  lines, such as the one `users export` prints for a user it cannot resolve,
  now shows its line breaks as `\u000a`. Those characters reached the terminal
  as they were, as they already did in 0.18.0.
- **The dry run of `webhooks apply` prints a control character of a destructive
  change as `\uXXXX`, the line break included**, as its confirmation prompt and
  `-y` already did, such as one in a key of the stored `context` it clears.

- **`apply`, with `-f` or `--dir`, and `workflows apply` print a line break in
  the Property code a State's refusal names as `\u000a`**, in a dry run and an
  apply alike: `Property "<code>" not found`, `Property "<code>" is
  deactivated: …`, `Property "<code>" is of PropertyType …` and the refusal to
  reactivate a State on a deactivated Property. A code written that way in the
  YAML, or stored that way on the server, could forge a line of their output,
  as the first of those refusals already could in 0.18.0. Under `--json`, the
  `message` of those refusals carries every control character of the code as
  `\uXXXX`, and `identifier` keeps the code as written. A code without control
  characters prints as before.

- **`cotctl login --no-browser` no longer shows the password while it is
  typed or pasted.** The prompt printed every character on screen, where it
  stayed in the terminal's scrollback and in any recording of the session. Now
  nothing appears after `Password:`, not even asterisks. A password pasted
  together with its Enter is now sent, where the prompt kept waiting and a
  second Enter sent a wrong one. After Ctrl-Z and `fg`, the login now goes on,
  where it exited `0` without logging in; at `Password:`, type the whole
  password again.
- **`cotctl profile delete` now waits for your answer after Ctrl-Z and `fg`.**
  It exited `0` without reading one, so the profile stayed.

- **`slas list`, `slas get`, `slas export` and `slas apply` print a control
  character of any value the server holds as `\uXXXX`**, in their tables,
  details and warnings too, where only their errors and some warnings did.
  `--json` and the exported YAML are unchanged, and so are the stage keys that an
  apply with `partial: true` says it kept.
- **`apply` and `surveys apply` print a control character in a warning as
  `\uXXXX`**, such as one in the identifier of a stored question. It reached the
  terminal as it was.
- **The dry run of a Survey that names a child Survey the same run creates no
  longer warns of what only an update that writes the whole Survey erases**,
  such as a stored `saveOnChange`, where the server merges the update and keeps
  it.
- **The warnings about a `saveOnChange` the server does not store name a
  `+table` column as a column, with its question**, instead of calling it a
  question.

- **The apply of a JobTitle warns again that you are about to lock yourself
  out** when it empties the AccessRoles of a system JobTitle you hold. With an
  ApiToken the `SELF-LOCKOUT` warning never appeared.

- **An apply no longer warns that the server did not check the version of an
  entity when it did**, as a Workflow apply could for its states behind a proxy
  that compresses the server's answers.

- **A destructive change prints a control character of a stored value as
  `\uXXXX`, a line break included**, such as one in a column's identifier: in the
  dry run and before the apply's question. The dry run printed it as it was, and
  an apply kept the line break, which could pass for a line of cotctl's own. The
  notices the server returns with a merged update print it the same way. `--json`
  is unchanged.
- **A refusal of a change to a table's saved columns prints a control character
  as `\uXXXX`, a line break included**: a removal cotctl refuses, a removed
  column's identifier declared with another type, a saved
  column's new type, or a column placed elsewhere. It covers the server's
  message, the identifiers of the table and its columns, and the column a refusal
  of the keyed update names. A line break there could start a line that passed
  for one of cotctl's own, such as an `Error:`.
- **The refusal of a reorder of a table's saved columns prints a control
  character as `\uXXXX`, a line break included**, in the server's message and in
  the identifier of the table. Since 0.18.0 a line break there reached the
  terminal as it was.

- **A Ctrl-C at the password of an automatic re-login stops a survey's apply and
  its dry run while they read the AccessRoles its `permissions` name**, under
  `--skip-remote-validation` too, where the run went on.

- **`validate -f` and `validate --dir` check the schema of a document whose
  `file://` reference cannot be read**, so its schema errors appear in the same
  run as the reference error, where they appeared only once the reference was
  fixed. Under `--json` its `S1` is followed by its `S3` when the schema
  fails, or by its warnings (`S5` to `S11`) when it passes. The Survey
  semantic checks and the `--remote` checks still skip that document, since
  they would read the path where the script belongs. `apply` and its dry run
  still refuse the document on the reference.
- **A document with several `file://` references that cannot be read names
  every one of them**, one per line, in `validate` and in every apply, where
  only the first was named. That includes a reference refused in a stage that
  a `partial: true` document leaves without `name`, which hid the others. In
  a file of several documents, an apply names the document on every line of
  that error, not only on the first; a Survey's is reported under its code,
  as before.
- **`validate` indents the lines after the first of a message that spans
  several**, where they started at the left margin. `validate --dir` does it
  for every message of its Schema section, under the file's line: the
  references above, the refusal of several unnamed stages in a `partial: true`
  document, and the excerpt of a YAML syntax error. `validate -f` does it for
  the references and that refusal, under the document's line. `--json` keeps
  the message as it was.
- **The reason of a 400 that the server sends as a list of validation errors
  is on the first line of the error**, as when it refuses more values in a
  Property than a node's `arrayMax` allows: up to three of them, separated by
  `;`, and how many more there are. The first line read `API Error 400: Bad
  request`, with the reason only in the `Debug:` line, which is now left out
  when the first line carries the whole list.
- **A 400 whose reason merely contains the word `super` is no longer reported
  as `Cannot modify super user`**, such as one naming a field `superficie`.
  Only the server's refusal to update a super user is, in either
  capitalization.
- **A control character in a `file://` path, or in the field a reference sits
  in, is written as its `\uXXXX` escape** in the reference errors and
  warnings, so a path cannot forge a line of output or drive the terminal.

- **The note that `logs list --routine` and `logs pull --routine` print, the
  skills and the references no longer send you to `--owner TEST` for the run of
  a test**, which lists the tests of the whole company: the code the test
  printed finds it, with `--schedule`.
- **`routines test --dry-run` no longer says that it makes no request**: it
  launches nothing, and reads the routine. It refuses a flag or a `--context`
  as the launch does, checks neither the limit of tests in flight nor the
  permission `--wait` needs, and with `--json` prints the payload, not the
  result.
- **`schedules list` no longer cuts a code longer than 32 characters.**

- **A key with a control character is escaped in the refusals and warnings of
  `apply` and `validate` listed here**, so a line break in it no longer prints
  a line of its own. An ordinary key prints as before.
  - The schema refusals of every kind escape the whole line of each issue, its
    path and its message, so a key the YAML wrote is escaped wherever the line
    quotes it: a stage key, a key of a stage's `next` or the stage it points
    to, a key the schema does not recognize.
  - The refusal of a `partial: true` document escapes the keys of the fragment
    and of the stored document it merges with, as do its warnings: about a
    stored document that already fails validation, an element the fragment
    adds as new or replaces as written, a stage it leaves unreachable, and a
    `bots: []` that empties a slot.
  - The refusal of `--allow-script-bots` escapes the key of a stage that runs
    code, in `bots apply`, `slas apply`, `schedules apply`, `routines apply`,
    `workflows apply`, `apply -f` and `apply --dir`, and the `name` of the Bot
    it quotes, which is free text. The refusal and the warnings of a Bot's
    `partial: true` document escape that `name` too.
  - The refusal of a `PBScript` stage that names a Routine the Company does not
    have, or that writes no `data`, escapes the stage key and the code it
    names.
- **The warnings of `routines apply` and `schedules apply` escape every control
  character but the line break**, as `apply -f`, `apply --dir`, `bots apply`
  and `slas apply` already did, so an escape sequence in a key or a name they
  quote no longer reaches the terminal. The warning about a document of
  another kind, in `routines apply`, `routines test -f` and `bots apply`,
  escapes that kind, line breaks included.
- **A key with a control character is escaped in the list of the elements an
  apply keeps**, line breaks included, so a stored key no longer prints a line
  of its own or sends an escape sequence to the terminal. An ordinary key
  prints as before, and under `--json` the keys stay as they are stored. The
  list names the stored elements a `partial: true` document does not name,
  and the `schemaNodes` a PropertyType YAML leaves out. A dry run or a preview
  prints it below the update it plans, in `apply -f`, `apply --dir`,
  `bots apply`, `property-types apply`, `routines apply`, `schedules apply`,
  `slas apply`, `surveys apply` and `workflows apply`, and the write at the
  end of the line of each update, in all of them but `surveys apply`.

- **The error for a reserved tag writes a control character of the tag as its
  `\uXXXX` escape**, such as `\u001b`, where it printed the character itself.
  A Survey tag such as `trigger` followed by an escape sequence or a line break
  is still refused as `trigger`, and `validate`, the dry run and the apply no
  longer pass that sequence to the terminal.

### Docs

- **The `cotctl-workflows` and `cotctl-apply` skills and the Workflow docs say
  what the flag does not keep.** Several passages said that an update keeps what
  the YAML leaves out, without naming it. Under that flag an omitted
  `requiredSurvey`, `surveyTriggers`, `bots`, `cardLabels` or
  `allowedExtensions` is emptied, and each transition the YAML lists loses the
  `permissions` it omits and goes back to `manual` when it omits `canChange`.

- **The `cotctl-apply` skill no longer says that nothing is written after a
  `VERSION_MISMATCH`**: the refused update writes nothing, and what the apply
  wrote before it stays.

- **The `cotctl-routines` skill proves both branches of a Routine with
  `routines test -f`**, on the file and without saving it, instead of applying
  a variant for the test. It replays the context of a real run through
  `--context -`, and warns that the test acts on that run's real ids, that the
  pipe takes `-y` only with the user's go-ahead, and that the pipe must come
  from a command that ends: cotctl reads stdin to its end before any request,
  and exits `2` past 15 MB. It says the cap counts the bytes of stdin,
  indentation included, so `--compact` on `cotctl logs get`, or `jq -c .`,
  sends the same context in fewer bytes — not `jq -c .context`: a log whose
  context was empty holds `null` there, and `null` exits `2` — and that under
  15 MB the launch can still fail, reported as `The run may exist: …` with
  exit `1`. It shows how to add the `tasks` a State trigger
  passes, which the log of such a run does not store: without it, a Routine
  that reads `$INPUT#task#…` fails. It says why: a log's
  context is the run's data as the run ended, which a bulk stage writes into,
  and the launch replaces the mapping that passed the Task as `tasks`.
- **The `cotctl-routines` skill asks for the user's go-ahead before
  `--allow-script-bots` on `routines test -f`**, which runs the `PBScript`,
  `CCJS` and `ESMCode` stages of the file at once, and shows the
  `Refusing to test:` message with its fix, as well as the refusal of
  `routines test` without a code. The `cotctl-logs` skill shows how to pipe a
  run's context into `routines test --context -`, which takes `-y` only with
  the user's go-ahead.
- **The `cotctl-logs` skill describes a log's `context` as the run's data as
  the run ended**: what the run received, plus what its stages wrote into it.
  It described it as the data the run received.

- **The `cotctl-routines` skill, the Routine docs and the Routine example read
  a Routine's input with `$VALUE#<key>`**, which both COTLang engines resolve,
  whether the Routine runs through the API or from another bot's `PBScript`
  stage. They taught `$INPUT#<key>`, which reads nothing: COTLang v2, the
  default engine, has no `$INPUT` and leaves the text as written, and v3 takes
  `$INPUT` only with two or three arguments, so the run fails with
  `Error: Unknown $INPUT format`, which no `ERROR` branch catches. A Routine
  written from them reads its input once a standalone `$INPUT#<key>` becomes
  `$VALUE#<key>`, and one inside a text a `$JOIN#…` with the `$VALUE` in
  parentheses, since neither engine resolves a reference written inside a
  text.
- **The docs describe `$INPUT` as COTLang v3 only**, with its two- and
  three-argument forms and the context it reads from, and say where it fails:
  in an SLA's `pb`, and in a Routine called from a `PBScript` stage, where
  `$INPUT#custom#…` resolves only if the caller passes `custom`. On v2 it stays
  literal. They no longer list it as confirmed inside a Routine, and they say
  that `=` and `#` break parsing only on COTLang v3.
- **The `cotctl-routines` skill and the Routine docs say that a Routine that
  reads `$INPUT#task#…` without the `tasks` a State trigger passes fails on
  COTLang v3.** The entry of this section on testing a Routine does not name
  the engine: v2 has no `$INPUT` and leaves the text as written.
- **The COTLan reference documents the escape and the raw literal of COTLang
  v3.** It said COTLan has neither. On v3, a backslash before a reserved
  character makes it plain text, and a whole value or argument between triple
  backticks resolves as written; COTLang v2 keeps the backslash and the
  backticks. v3 also accepts `\\`, `\/`, `\b`, `\f`, `\n`, `\r`, `\t` and
  `\u` with four hex digits, but keeps them as written, and a backslash before
  any other character fails to parse.
- **The COTLan reference says what a `|` and a stray `)` or `]` do in plain
  text on each engine.** On v2 a `|` stays as written inside a closed pair of
  parentheses or brackets, or when the value starts with it; anywhere else it
  makes the value resolve to `undefined`. A parenthesis or bracket that touches
  a `|` does not count: an opening one followed by it opens no pair, and a
  closing one preceded by it is skipped: it closes nothing and never throws.
  On v3 a `|` makes the value resolve to `undefined` in the middle of it, and
  fails to parse at its start or end, as a `||` does. On v2 a `)` or `]` that
  closes nothing makes the engine throw outside the stage: the run does not
  end cleanly, no `UNHANDLED_ERROR` is recorded, and the stage leaves no entry
  in the log. That holds in a `CCJS` or
  `ESMCode` script too.
- **The COTLan reference says that only COTLang v3 leaves the `htmlTemplate`
  and `cssTemplate` of `PBEmail` and `PBTemplate` out of COTLan.** It said that
  `htmlTemplate` skips COTLan, without naming the engine. On v2 the two fields
  resolve like the rest of `data`.
- **The 0.10.0 and 0.11.0 release notes, which `cotctl release-notes` prints,
  say that `$VALUE#…` in an SLA's stage `data` resolves under either engine.**
  They said it stays literal text under an engine older than v3, and the 0.10.0
  note also said that `$INPUT#…` resolves under v3, where it fails: an SLA
  passes its task, task group and channel only as references, which `$INPUT`
  does not read, and passes no other source. Each corrected sentence ends
  with the date of its correction. The 0.11.0 entry of this changelog on
  `cotctl slas apply` no longer forcing `pb.version: 'v3'` was wrong the same
  way: it said that `$VALUE#...` and `$INPUT#...` in a stage's `data` go
  unresolved under V2, but `$VALUE#…` resolves on v2, and v2 has no `$INPUT`.
- **The `cotctl-workflows` and `cotctl-routines` skills, and the `PBLLMRunner`,
  `CCJS` and `ESMCode` docs, say which characters break a stage's `data` or a
  script's `src` on each engine.** They said that `(` `)` `{` `}` `"` `#` `|`
  and `$` break any literal in `data`, and that `$` and `#` break a script's
  `src` on v2. On v3 a `#`, an `=`, an unescaped backtick, a parenthesis or a
  bracket breaks a literal. On v2 a closed pair passes, and a `)` or `]` that
  closes nothing makes the engine throw outside the stage: the run does not end
  cleanly, no `UNHANDLED_ERROR` is recorded, and the stage leaves no entry in
  the log. That holds in a literal and in a script's `src` alike; the skills
  say to build that character with `String.fromCharCode`. A `|` in a literal
  follows the rule of each engine described above, and a `PBLLMRunner`
  `systemPrompt` it makes `undefined` fails the bot's Joi validation. COTLang
  leaves `{` `}` `"` and `$` as written on both engines; what the `llm-runner`
  Lambda does with them in a `systemPrompt` is not verified.
- **The COTLan reference, the `CCJS`, `ESMCode` and `validate` docs, the
  `cotctl-workflows`, `cotctl-routines` and `cotctl-bots` skills, and the
  0.18.0 release note say which `|` empties a script's `src` on COTLang v2.**
  They said that any `||` empties it. Only a `|` outside parentheses or
  brackets does, even inside a function's braces; inside them it passes, but a
  parenthesis or bracket that touches a `|` does not count — an opening one
  followed by it opens no pair, and a closing one preceded by it is skipped: it
  closes nothing and never throws. In `/[|,]/` the `[` is followed by a `|`,
  so it opens no pair, and the `]` follows a `,`, so it is not skipped and
  closes nothing, which makes the engine throw outside the stage: the run does
  not end cleanly, no `UNHANDLED_ERROR` is recorded, and the stage leaves no
  entry in the log. The corrected sentence of the
  0.18.0 note ends with the date of its correction.
- **The warnings cotctl prints about these characters stay the same.** The dry
  run and the apply of every kind with a bot still warn about a `(` `)` `{` `}`
  `"` `#` `|` or `$` in a `PBLLMRunner` `systemPrompt`, whatever the engine;
  and both, like `validate`, still warn about any `|` in the `src` of a `CCJS`
  or `ESMCode` stage on COTLang v2, one inside parentheses or brackets
  included.
- **The `CCJS` and `ESMCode` docs, and the `cotctl-routines` and `cotctl-bots`
  skills, say that `validate` warns about a `|` in a script's `src` on every
  kind with a bot (`S10`), as the dry run and the apply do.** The docs named
  only a Workflow's bots, and the skills left `validate` out.
- **The `cotctl-routines` skill and the Routine docs say which `body.version` a
  Routine takes, and what the webclient's Routine builder does with it.** The
  Routine API accepts only `v1`, `v2` and `v3`, so `"3"` and `3`, which the
  skill also named, are refused; and a `v1` Routine runs no stage: it fails
  with `Error: Body not found`. The builder saves a Routine without `version`
  as `v3`, opens the stages of a `v2` one only after an upgrade to `v3`, and
  saves a `v1` one as it is — read in the webclient's code, not run. On `v3`
  the v2-only rules on brackets and `|` no longer hold.
- **The Workflow and `validate` docs and the `cotctl-workflows` skill no longer
  say that a bot whose `version` is `"1"` or `"v1"` runs on COTLang v2.** Both
  name an older bot format without `stages`, so the run fails with
  `Error: Body not found` before its first stage.

- **The embedded skills catch up with this release.** `cotctl-export` explains
  the transitions `workflows export` warns about; `cotctl-jobtitles`,
  `cotctl-users` and `cotctl-upgrade` name the write-permission refusal, and
  `cotctl-apply` what of it `validate --remote` leaves to the dry run;
  `cotctl-surveys` says that changing a saved column's `identifier` removes the
  column; `cotctl-workflows` and `cotctl-apply` say which states on a
  deactivated Property are refused and which are only warned of; and
  `cotctl-bots` and `cotctl-workflows` say what `validate --remote` and the dry
  run check of a pinned bot version.

## 0.18.0 — 2026-11-28

The headline is **re-applying a Survey no longer erases what it stores**. From 0.1.0 to 0.17.x, re-applying a Survey in the simplified format, the default, erased the `hideEmpty`, `skipCodeValidation`, `symbolizes` and `textAlign` its questions store, and wrote an exported `min` or `max` of `null` as the type's default. 0.18.0 keeps them, and publishes the data-loss advisory `COTCTL-2026-002` for that loss: 0.16.0 and 0.17.0 no longer run `cotctl apply` or `cotctl surveys apply` until you update. Updating does not bring back a value a re-apply already erased; *Breaking changes* says how to write it back.

More broadly, a Survey update now keeps what the YAML leaves out, where it used to erase it or write a default. The rest of the release has the server merge a Survey update over the stored Survey, and report the changes of Schedule, Workflow, SLA, JobTitle, PropertyType and User updates, where the backend supports it, as it already did for Routines; writes `isActive` on states and SLAs, and reads and applies the SLAs of an inactive Workflow; adds Survey `tags` and reads `partial: true` on a Survey; has `validate` and the dry run refuse many more values the server refuses or the webclient cannot use; refuses an absolute URL in a `cotalker` Schedule hook; and makes every command that asks a question fail at once without a terminal, instead of waiting for an answer. Read *Breaking changes* before the first run on 0.18.0; the *Migration* checklist at the end of this section lists the main steps.

### ⚠ Breaking changes

Grouped by theme. Each group says who it affects and what to do.

#### Data-loss advisory `COTCTL-2026-002`: 0.16.0 and 0.17.0 stop `apply` and `surveys apply`

This release publishes `COTCTL-2026-002`, the advisory for the Survey data a re-apply in the simplified format erases (see the next group). It affects every version from 0.1.0 to 0.17.x, and 0.18.0 fixes it. On 0.16.0 and 0.17.0, the versions that read advisories, `cotctl apply` and `cotctl surveys apply` no longer run, `--dry-run` included. `apply` stops with `-f` and with `--dir`, whatever kinds the YAML holds, since the check runs before the YAML is read. Each kind's own apply command other than `surveys apply`, such as `workflows apply`, is not named and still runs, and so does `surveys export`, to back up what is stored.

- With `-y`, or without a terminal, the command exits `5` and prints the command that updates `cotctl`.
- At a terminal without `-y`, when npm lists a release that fixes the advisory, `cotctl` first offers to update, which installs that release and runs the command again. Declining exits `5` too, and Ctrl-C at the offer exits `1`. When npm could not be reached, or lists no fixing release, there is no offer: the command exits `5` at once.
- `cotctl` looks up npm at most once every 12 hours, so the stop can take up to 12 hours to appear.
- Versions before 0.16.0 do not read advisories: nothing stops them, and their re-applies still erase those values.

- **Who this affects:** everyone on 0.16.0 or 0.17.0 who runs `apply` or `surveys apply` — a pipeline there now exits `5` — and everyone who re-applied a Survey in the simplified format with an earlier version.
- **What to do:**
  - Run `cotctl update`, or install 0.18.0, and run the command again.
  - To run an affected version anyway, set `COTCTL_ACCEPT_ADVISORY` to `COTCTL-2026-002`: the command runs with a warning on stderr, and a re-apply erases those values as before.
  - Updating does not restore a value a re-apply already erased. Write `hideEmpty`, `skipCodeValidation`, `symbolizes` and `textAlign` again in a raw-format YAML — the format `cotctl surveys export --format raw` writes — and re-apply it with `cotctl surveys apply -f` or `cotctl apply -f`, which read the format from the YAML itself. The raw format takes no `null` `min` or `max`: write those back as `min: null` or `max: null` in a simplified YAML, which 0.18.0 sends as `null`. A raw export taken before the loss also restores the four fields, but it writes back every other value as it was then, so run it with `--dry-run` first. The webclient's Survey editor has no control for any of the four fields.
  - See [Data-loss advisories](./commands/update.md#data-loss-advisories) for how advisories work.

#### Re-applying a Survey keeps the stored fields the YAML leaves out

An update of a Survey — by `surveys apply`, `apply -f` or `apply --dir` — now keeps the stored value of a field the YAML leaves out, where it erased it or wrote the format's default.

- **Simplified format.** A question, its title or a `+table` column that keeps its type keeps the stored `hideEmpty`, `skipCodeValidation`, `saveOnChange`, `symbolizes` and `textAlign`, which the format has no key for. A question or column that keeps its identifier and type gets no default for a `help`, `required`, `isReadOnly`, `twoColumns`, `exec`, `translations`, `subtype`, `min` or `max` it leaves out where the stored one holds no value — none, `null`, or an empty list such as a legacy `exec: []`. Inside a stored `exec` or `translations`, the update adds no stage, `src`, `context` or language the stored one lacks, so re-applying the export of a question whose `exec` holds one stage reads `No changes`. A new question, or one whose type changes, still gets every default, and a stage or language the stored one holds and the YAML leaves out still takes the default, which clears it.
- **Raw format.** A question or `+table` column that pairs with a stored one and leaves out `help`, `required`, `isReadOnly`, `exec` or `translations`, or — while keeping its type — `hideEmpty`, `skipCodeValidation`, `saveOnChange`, `symbolizes`, a `textAlign` the server takes (`left`, `right` or `center`) or a `subtype` the server takes on its type, keeps the stored value, or the lack of one. Only a new question is written editable: a raw YAML that left `isReadOnly` out of a stored read-only question made it editable, and now it stays read-only. A raw `+table` `textnumber` column that leaves out `subtype` is no longer refused, with exit `2`, as changing its type.
- **At the root**, the update writes no default for a key neither the YAML nor the stored Survey holds — `isActive`, `nameTranslations`, `onlySubSurvey`, `onlyChannelCreation`, `responders`, `permissionsV2`, `propertiesChannel`, `propertiesLimit`, `editable` or `hidden`. A create, and `--legacy-replace`, still write their defaults.

So re-applying an export in the other format no longer rewrites those values: the raw export of a Survey created in the simplified format no longer erases each `required: false`, empty `exec` and empty translations, and the simplified export of a Survey a raw apply rewrote no longer writes them back. The first raw re-apply of a Survey built in the webclient no longer adds `nameTranslations` or `onlySubSurvey` where the Survey lacks them, nor erases its `required: false`, although the first re-apply of an export of such a Survey can still send an update. And `surveys export` now writes an `exec.filter` stage whose `filter` is empty, as stored (`filter: ""`), so re-applying the export no longer erases it.

Two losses remain:

- **A `+table` column's `group`**, which neither export writes, is still erased by a re-apply in either format.
- **An update that writes the whole Survey still loses a question's `saveOnChange`**, which it does not store. It now warns when it erases a stored `true`, naming up to five questions or columns, in a dry run too, and `-q` keeps that warning. It also no longer compares a question's `saveOnChange`: a raw YAML that sets one the Survey does not hold reads `no-op` where it read `would-update` on every run.

- **Who this affects:** anyone who re-applies Survey YAML, above all exports, and pipelines that relied on a re-apply to erase a stored value or to fill in a default.
- **What to do:**
  - To clear one of these fields, write its empty value in the raw format — `hideEmpty: false`, `help: ''`, `textAlign: left` — or `saveOnChange: false`, which only an update the server merges stores (see *Survey updates the server merges*). The simplified format cannot clear `hideEmpty`, `skipCodeValidation`, `saveOnChange`, `symbolizes` or `textAlign`.
  - In the raw format, write `required: false` to make a stored required question optional, and `isReadOnly: false` to make a stored read-only question editable: leaving the key out used to do it.
  - A YAML cannot set `exec` or `translations` to `null`, and `exec: {}` or `translations: {}` empties the stored one only where the update writes the whole Survey, so removing one on every backend takes `--legacy-replace`.
  - Write in the YAML any default a pipeline relied on an update to fill in, or get it from a create or from `--legacy-replace`.
  - Export again any Survey exported before 0.18.0 whose `exec.filter` holds an empty `filter`: the older export still erases it.

#### `min: null` and `max: null` in the simplified format

- **A simplified question's or `+table` column's `min: null` or `max: null` is sent as `null`**, where it was sent as the type's default (`0`, `1`, `100`, or a text's `1000` or `5000`). The webclient's survey builder saves an emptied field as `null` on a `textinput`, `image` or `file` question and on a `+table` column, and `surveys export` writes a stored `null` back, so re-applying that export changed the Survey; now it changes nothing. A key left out still takes the default, except on an update of a question or column that stores none or `null` there, which stays without one.
- **`surveys export` writes as `null` a `min` or `max` the Survey does not store**, on every type with a default but `survey`, where it left the key out. A create or `--legacy-replace` from that export now sends `null` instead of the default; an update re-applies either export unchanged.
- **What a `null` now means.** On a `listquestion`, `property`, `person` or `api` question, a `max: null` written by hand allowed a single selection and now allows any number — the server caps the first three at 9999. On a `+table` selection column, `max: null` is sent as `null` too, where it sent `1`: the webclient still takes one selection per cell and its survey builder saves the column back with `max: 1`, while the server reads it as no maximum. The server counts a `min: null` as `0`, or checks no minimum at all on an `image`, `file`, `api` or `survey` answer; in the webclient, a `required` question with `min: null` needs at least one answer, and one with `min: 0` does not, except inside a sub-survey's dialog.
- **`max: null` on a simplified `survey` question is refused** by the dry run and the apply, with exit `2`, on a create or where the stored `max` is not `null` already — where it is, they warn — and `validate` warns, also under `--skip-semantic-validation`. The simplified format sent `1` there; the webclient reads a `null` as a limit already reached, so it never shows the button that adds a sub-survey.

- **Who this affects:** anyone who writes `min: null` or `max: null` in a simplified Survey to get the default, and scripts that read an export and expect `min` or `max` to be absent.
- **What to do:** leave the key out to get the default. On a `survey` question, write a number, or leave `max` out — a create takes `1` and an update keeps the stored value. A script that reads an export now finds `null` where the key was absent.

#### Survey updates the server merges

Where the backend supports it, the server now merges a Survey update over the stored Survey, instead of the update writing the whole Survey (see *Added*). A create, an update under `--legacy-replace` and some `+table` column edits still write the whole Survey. For a YAML that applied before, three things change:

- **A question the YAML leaves out stays active.** The merge removes it from the Survey, where a whole-Survey write deactivates it. The `danger` finding that names it — still `survey.questions-deactivated` — and the confirmation `surveys apply` and `apply -f` ask before going ahead say which of the two happens; a `-y` run that does not know yet which one the server takes names both. `--legacy-replace`, deprecated, still writes the whole Survey and so deactivates it.
- **A question removed and listed again, or a stored question no Survey lists, is relinked or adopted**, keeping its `_id` and the answers that point at it, where the apply refused it with exit `2` before sending anything. Editing a question another Survey also lists warns that the edit reaches that Survey too. `validate --remote` cannot know whether an apply will relink a question, so it warns of a removed question listed again and exits `0` if nothing else fails, where it exited `1`; a stored question no Survey lists still fails `validate --remote`. On older backends, and for an update that writes the whole Survey, the apply still refuses both.
- **The `--dry-run` of a merged update lists what that update sends**, in its text and in the `diff` of `--json`. It no longer lists a stored question field the YAML leaves out, which the server keeps, and it names `onlyChannelCreation`, `responders` and a question's `label`, which only the merge stores, where it printed `Would UPDATE` without naming a field.

The `diff` of a Survey's dry run also changes shape, for every update:

- **A `+text` title the update adds or removes before a question** is an entry on that question's `label`, carrying the title's text — `questions[identifier="q"].label` — where it was an entry on the title itself, `questions[identifier="q_label"]`. The compact diff counts titles apart (`+ questions[].label ×3`), so `+ questions[] ×N` counts questions only.
- **A SurveyChat added or removed whole** has one entry per key of its own — `chat[2].order`, `chat[_id="…"].isActive`, and so on. One removed whole that holds an item with no identifier, or two with the same one, is named by its `_id`, `chat[_id="…"]`, not by its stored index.
- **Reordering the questions of a SurveyChat, or removing its first one,** is one `changed` entry on the chat's `contentArray` (`chat[0].contentArray`), where it read as a chat removed and another added, with `deleted` questions the update kept.

- **Who this affects:** pipelines that rely on an update to deactivate an omitted question or to refuse a reused identifier, and scripts that read the `diff` of a Survey's `--json`.
- **What to do:** read the `danger` finding, which says which of the two happens to an omitted question. Give a question another identifier where relinking it is not what you meant; where `validate --remote` refuses an identifier as another Survey's, `--dry-run` says whether the server adopts the question instead. Update scripts that read the `diff` to the shapes above; verdicts, actions and exit codes do not change.

#### `partial: true` on a Survey edits only the questions it names

`partial: true` on a Survey document is now read: 0.14.0 to 0.17.0 refused it with exit `2` before sending anything. The document's questions are matched with the stored ones by `identifier`. A named question may leave out `type` and `label`, the document may leave out `name`, and the stored questions it leaves out stay as they are, in their places.

```yaml
kind: Survey
code: registro_empleado
partial: true
questions:
  - identifier: re_nombre
    help: "Full name, as on the ID card"
```

- The merged Survey is validated whole before anything is sent, on any backend. `validate` checks the document alone, without the semantic pass and, with `--remote`, without the remote checks: only the apply, its dry run included, reads the stored Survey it merges with.
- The marker never creates a Survey, reads the simplified format only, refuses a stored Survey that does not read back through it, and is refused together with `--legacy-replace`.
- 0.13.0 dropped the key without a warning and applied the fragment as the whole Survey, deactivating every question it left out.

- **Who this affects:** anyone with a Survey YAML that carries `partial: true`.
- **What to do:** remove the key from a Survey YAML that should still be applied whole, or that creates its Survey. Check `cotctl --version` before applying a partial Survey.

#### Survey validation: new refusals and warnings

Unless a refusal below says otherwise, `validate` fails it with exit `1`, and `surveys apply`, `apply -f` and `apply --dir`, `--dry-run` included, refuse the Survey with exit `2` before sending anything.

**Refused now, even with `--skip-semantic-validation`:**

- **A `min` or `max` above 1000 on a `textinput` column of a `+table`**, in both formats. The server refuses to save such a column: the apply sent it and failed with the server's `500`, which named the column by its position; the refusal now names it by its identifier. In the simplified format a quoted decimal counts as that number, as it does on the server: `"5000"` is refused and `"999"` passes, and anything else the server's check refuses, such as `"1000 chars"`, `""`, `"0x3E8"` or `true`, is refused too. A `textnumber` column's `min` and `max` are a numeric range and keep it, and a standalone `textinput` question keeps its 5000. An export of a Survey that still stores such a column writes the value, so it fails until the column is lowered. A YAML that declares no `questions` sends back the questions the Survey stores, so neither `validate` nor the dry run sees such a column there; the server's refusal then ends with what to do, and still exits `1`.
- **A `min` or `max` the server refuses to save:** one that is not a number, on a simplified question or `+table` column of any type that sends them — a quoted decimal such as `"999"` or `"1e3"` still counts as that number; in both formats, a number past ±9007199254740991, or one written with more digits than the server keeps, such as `"1e-999"`; and a negative `min` on a `textinput` question or `+table` text column. ±9007199254740992 on a `textnumber` or `datetime` is the server's own limit there, which Surveys store as no limit: an update keeps a stored one, so its export still applies, while a create refuses it and `validate` warns of it.
- **Malformed `options` and `property` filters:** `options: 'a,b'`, a `null` option, an option `value` that YAML reads as a number or a boolean, a non-string `label`, a `property` filter that is not a mapping, a `propertyType` that is neither a code nor `null`, and a `tree` or `creation` that is not a mapping, `null` included. `validate` stopped on them with a TypeError — exit `1`, and no JSON under `--dir --json` — and every apply exited `1`; under `--skip-semantic-validation`, `validate` passed them and the apply sent them without a word.
- **A `listquestion` without `options`, a `property` question whose `filters` is missing or not a list, and a `person` question whose `personFilter` is missing, `null` or not a mapping**, on a `+table` column too. Under `--skip-semantic-validation`, `validate` passed them and every apply stopped on a TypeError, except on a `personFilter` written as a single value or a list, such as `personFilter: job`, which it sent as a filter that names no `allow`. That one now gets `personFilter must be a mapping with allow, as in personFilter: { allow: job }`. Without the flag, the verdict and the messages stay, but `--json` reports the refusal as `S3` instead of `S4`.
- **An option without a `label`.** The apply sent it as a `null` the server refuses; `validate` now fails it with `label is required: the text the option shows, as in label: "Open"`.
- **In the raw format, an exec `button` whose `type` is not `flat`, `stroked` or `default`, or whose `theme` is not `basic`, `basic-light`, `primary`, `accent`, `warn` or `white`** — the only values the server accepts, which the simplified format already required. The server refused any other value: the apply sent the Survey and exited `1`.

On a `partial: true` Survey, the checks on `options`, `filters`, `personFilter` and option labels run on the merged Survey, in the apply and its dry run, once the stored one is read, so a refusal still comes before any write; `validate` checks the fragment alone, without them.

**Refused now by the semantic checks**, which `--skip-semantic-validation` turns off:

- **In the raw format, an `exec.filter.filter` whose JavaScript does not parse**, as the simplified format already refused, on a question and on a `+table` column. The server parses it when it saves a question, and refused the Survey. It stores a column's exec without parsing it, so the raw export of a Survey whose column holds such a filter is now refused until the filter parses or is removed; the simplified format only warns of it on a column.
- **A `textinput` question or `+table` text column whose `max` is below 1, or whose `min` or `max` is a fraction, such as `10.5`; and a standalone `textinput` question whose `min` is above its `max`** — or above `5000`, the `max` the server applies, when `max` is left out or `null`. The server stores each, but then no answer holding text can be saved: the server or the webclient refuses it.

**Refused now by the apply only:** reordering the saved columns of a stored `+table` that has 500 or more answers with data (see *Added*); `validate` does not check it. When the server itself refuses the reorder as it saves the Survey, the apply now reports the same refusal and exits `2`, where an earlier `cotctl` exited `1` with the raw error.

**Warned of now** — a WARN under `validate --dir` and `--json`, where it was a PASS. No exit code changes:

- **An `exec` stage `cotctl` does not know, such as `onplay`, or a key that a stage or the `onPlay` button does not take**, in both formats. The parse dropped it, and the code it held, without a word; it is now named with its path, such as `questions[identifier=campo].exec.onplay`, and with the name it meant when only its case differs. What the apply sends does not change, and `--skip-semantic-validation` skips the warning.
- **A key that an entry of `filters[]`, a `personFilter` or an entry of `options[]` does not take**, such as `questions[identifier=equipo].filters[0].colour`. The warning says what the structure takes: `propertyType`, `subfilter`, `subfilterValue`, `tree` and `creation`; `allow` and `jobs`; `label` and `value`. Such a key vanished from the write. `--skip-semantic-validation` skips the warning.
- **A `button` on an `exec` stage other than `onPlay`**, in the simplified format whatever it holds, and on a raw `exec.filter`. Both formats now give it the same warning: `"button" is ignored: the webclient shows a button only on exec.onPlay, not on exec.<stage>.` The raw format still sends such a button, except on `exec.filter`, and the simplified format sends none. `--skip-semantic-validation` skips the warning.
- **The two new exec warnings** described in *Added*: a `validate` stage that writes a question its own context reads, and a list written to a `textnumber` question.

**Accepted now:**

- **A `property` filter with `propertyType: null`** passes `validate` and every apply with a warning, and the apply sends `value: null`, where `validate` exited `1` and every apply `2`. The backend accepts that `null`, the webclient's survey builder re-saves a stored one as is, and `surveys export` writes it back, so such an export now validates and re-applies as stored. A missing or empty `propertyType` still fails.
- **An `onPlay` button themed `basic` or `basic-light`** is a PASS where it was a WARN: the webclient offers both. `white` keeps the warning.

- **Who this affects:** anyone who applies Survey YAML — above all with `--skip-semantic-validation`, in the raw format, or from the export of a Survey that stores such values — and pipelines that fail on any WARN.
- **What to do:**
  - Lower a table text column's `max` to 1000 or less, or remove it — the simplified format then sends 1000 — and keep its `min` at 1000 or less. Where the YAML declares no `questions`, lower the column in the webclient's survey builder, or declare `questions`.
  - Write `min` and `max` as plain numbers in range — on a `textinput`, whole numbers, a `min` of `0` or more and no higher than the `max`, and a `max` of `1` or more — or leave them out to take the default. A negative `min` on a `textinput` is refused by the schema, so no flag lets such an export through: correct it in the YAML before re-applying.
  - Quote an option `value` or a `propertyType` code that YAML reads as a number or a boolean, such as `1` or `true`; give a `tree` or `creation` a mapping, or remove it; write `personFilter` as a mapping with its `allow`; give every option a `label`; and write the `options`, `filters` or `personFilter` the question's type requires.
  - Fix a raw `exec.filter.filter` until it parses, or remove it. A raw export refused for a column's filter can be exported again in the simplified format, which only warns of it.
  - In a pipeline that fails on any WARN, move a button under `exec.onPlay` or remove it, and fix or remove a misplaced key. One that fails only on FAIL now passes `propertyType: null`: check for it yourself if you relied on `validate` refusing it. Scripts that read the refusal of a missing `options`, `filters` or `personFilter` from `--json` find it under `S3`.

#### Workflows: `isActive` on states, SLAs and state machines

`isActive` on a state is no longer ignored, and an SLA now takes it too. Both are written apart from the update (see *Added*).

- **A state's `isActive: false` deactivates it after the update.** The Workflow schema dropped the key without a word, so a YAML could carry `isActive: false` on a state and apply as if it did not. A state the YAML would create with `isActive: false` is refused with exit `2`.
- **Deactivating a state still in use stops the apply before any write**, with exit `1`: a transition the YAML keeps, its state machine's `initialState`, an SLA that starts or ends in it, a public survey, or a Task in it. The message names each one. The transitions and the `initialState` the same YAML removes do not count. So a YAML that applied with `isActive: false` on such a state, the flag ignored, now stops.
- **A deactivated state or SLA that the YAML names without `isActive` is refused** by every apply, `--dry-run` included, with exit `2` before any write, as a deactivated state machine already was. It used to be taken for a new one: the apply tried to create it again, the server refused the duplicate, and the apply exited `1` after the writes before it. A transition to a state that is deactivated and stays so is refused the same way.
- **A deactivated state machine declared with `isActive: true` is reactivated** before its update, where the backend supports it; it used to be refused. Its refusal without `isActive` now points at `isActive: true`. A state machine's `isActive: false` now deactivates it after its states are written, on any backend, rather than before them.
- **An SLA the YAML names under a state machine other than its own is refused**, with exit `2` before any write: an SLA cannot move to another state machine. It used to be taken for a new SLA, which the server refused for its duplicate `code`, with exit `1` after the writes before it.
- **A Workflow whose TaskGroup is deactivated — the state `--rollback` leaves it in — is refused where the backend supports it**, with exit `2` before any write, unless its root declares `isActive: true`. Such a YAML never applied: it stopped on a `404`, with exit `1`.
- **An older backend refuses the activations it cannot write**, before anything is sent, with exit `2`: activating or deactivating a state or an SLA, and reactivating a state machine. The message says what the server lacks. A state machine's deactivation and the TaskGroup's `isActive` are still written on any backend.
- **An SLA's `description` is written on update.** On older backends, which still drop it, the apply says so.
- **`--rollback` retires a new state that its new state machine still names together with that state machine**, where the backend supports it, instead of failing the step.

- **Who this affects:** anyone whose Workflow YAML carries `isActive` on a state, or names a deactivated state, SLA or state machine; anyone who re-applies a Workflow `--rollback` left deactivated; and anyone on an older backend.
- **What to do:**
  - Remove `isActive: false` from every state that should stay active and from every state the YAML creates; keep it only on a stored state you mean to deactivate.
  - Before deactivating a state in use, point the transitions and the `initialState` that name it at another state, edit the SLAs that start or end in it, and move or close its Tasks — or remove `isActive: false` to leave it active.
  - For a deactivated state or SLA, declare `isActive: true` to reactivate it and write the YAML's changes, or `isActive: false` to leave it as stored: its changes are then listed and not sent. A deactivated state can also be left out of the YAML, and a new SLA needs another `code`.
  - Point an SLA's `stateMachine` back at the state machine that holds it. To move it, create it under the new state machine with another `code`, and deactivate the old one with a document that keeps its `code` and `stateMachine` and declares `isActive: false`.
  - Declare `isActive: true` at the Workflow root to reactivate a deactivated TaskGroup, and the Group, before its update. To keep a deactivated state machine deactivated, declare it `isActive: false` or leave it out of the YAML.
  - On an older backend, leave `isActive` out of states and SLAs, or keep a state's at the value it already has, until the backend is updated.
  - To keep an SLA's stored `description`, write it in the YAML as stored.

#### Workflows and bots: more refusals before the first write

- **An `initialState` that names none of its state machine's states is refused** by the dry run and the apply, as by `validate`, before any write. The apply skipped it without a word and exited `0`, leaving the initial state as it was — unset on a new state machine. When the state machine declares its `states`, `validate -f`, `validate --dir` and every apply fail it with `initialState "<code>" names none of the state machine's states: write one of its states[].property`, exit `1`. When it leaves `states` out, the dry run and the apply check it against the stored states, with exit `1`, and `validate` cannot see it. The apply of a `partial: true` Workflow exits `2` in both cases.
- **A state that names a Property that does not exist, and a state machine's PropertyType code or asset Property that does not resolve, are refused before the prompt and before the first write**, with exit `1`, as the dry run refuses them — by `workflows apply`, `apply -f` and `apply --dir`. The apply used to write part of the Workflow first: on a Workflow it was creating, that was a partial apply, which exited `3` and, under `--rollback`, deactivated what it had created. Without `-y`, the apply no longer asks before refusing.
- **A permission code no AccessRole grants**, in any of a Workflow's six permission lists, is refused as invalid input: exit `2`, in the `--dry-run` and in the apply, `-y` included, before anything is sent for the Workflow. The dry run refused it with exit `1`, and an apply under `-y` sent it as written, where it matched no user. A code an AccessRole of the same `apply --dir` grants still counts. When the permission catalog cannot be read, the dry run still stops with exit `1`, and the apply warns and goes on. `validate --remote` now fails such a code too, with exit `1`, under `-f` and `--dir`, where `-f` passed it and `--dir` only warned; its profile now has to read the AccessRoles' permission catalog.
- **A bot whose `maxIterations` is above `10000`** — or above the value the bot already stores, when that one is higher — is refused by the dry run and the apply before anything is sent, with exit `2`. `10000` is what the webclient's bot builder saves; it keeps a higher stored value, and lowers it, but never raises it. This holds for every kind with a bot — Workflows, Routines, SLAs, Schedules and Bots — through each kind's own `apply` and `apply --dir`, and `apply -f` for a Workflow. `validate` warns of a value above `10000` on a Workflow's bots, and passes.
- **Every refusal of a `partial: true` Workflow or PropertyType exits `2`**, instead of `1`, from `workflows apply`, `property-types apply`, `apply -f` and `apply --dir` — the code a `partial: true` Bot, Routine, SLA, Schedule or Survey already gets. That covers a Workflow whose `nameCode` or `id` is not stored, a PropertyType whose `code` is not stored, a value the schema rejects, a PropertyType that is not valid once merged with the stored one, a Workflow with `--legacy-replace-workflows`, and a state machine stored pointing at a PropertyType that no longer exists. Each was already refused before anything was written: only the code changes.
- **A state machine one of whose states the apply writes reads `updated`**, as its dry run's `Would UPDATE` announced, even when its own document is not written; it read `unchanged`. That changes the result line of `workflows apply`, `apply -f` and `apply --dir`, the `action` of that line in `--json`, and the `updated` and `unchanged` counts of the `apply --dir` summary.

- **Who this affects:** anyone who applies Workflows or bots, and scripts that read exit codes `0`, `1` and `3` there, or `"action": "unchanged"` on a state machine.
- **What to do:**
  - Name one of its states in `initialState`, or drop `initialState` to keep the stored one.
  - Create the Property or the PropertyType first, or fix the code. Exit `1` now means nothing of the Workflow was written, so there is nothing to clean up.
  - Write permission codes an AccessRole grants, or create that AccessRole first — in the directory, for `--dir`. A script that expected `1` from the dry run tests for `2`, or for any non-zero exit.
  - Lower `maxIterations` to `10000` or less before the next apply. A bot that already stores a higher value can be applied with that value, or a lower one, as the exports write it.
  - Match `2` where a script matched `1` for a `partial: true` refusal.
  - To know whether anything of a state machine was written, read the lines of its states.

#### `validate`: verdicts that change

- **Under `validate --dir`, a PropertyType or a Property that the directory names and no file of it declares is a WARN, where it was a FAIL**: a Property's `propertyType`; a state machine's `propertyType`, `asset.propertyType`, `cardLabels` and `allowedExtensions`; a state's `property`; and an `initialState`. `apply --dir` looks each one up on the server, and applied the document while `validate --dir` exited `1`. With `--remote`, they are looked up on the server (see *Added*).
- **`validate` fails a reference to a Property that an earlier document or file sets `isActive: false`**, as `apply` and its dry run refuse it: a `COTProperty` in a later document or file, and, under `--dir`, a JobTitle's `elements` wherever they sit. Offline it matches by `code`, under a node a PropertyType of the file or directory declares; with `--remote` it also reads a reference written as an `_id`, or under a node only the server holds. A reference that comes before the deactivation, in the apply's order, still passes.
- **`validate --remote` checks a `partial: true` Workflow as the dry run does**, under `-f` and `--dir`: it looks up the stored Workflow the fragment edits and each Survey it names. A fragment whose Workflow is not stored, or that names a Survey the server does not have — with `--dir`, nor any file of the directory — fails with the dry run's own refusal and exit `1`, where it passed with a warning and exit `0`. The `Remote` section of `--dir` reads `a Survey fragment is not checked remotely` where it read `a fragment is not checked remotely`.
- **The `validate --dir` checks that pair a Workflow's permission codes with the directory's AccessRoles now go by the codes each AccessRole grants, not by its name**, so they can pass where they warned and warn where they passed.
- **`validate --workflow` no longer counts the `unique-<task id>` Properties** — the asset Property the platform creates for each Task, which no YAML declares and which takes the Task's name — against its checks that Property codes follow `{flow}_{entity}_{field}` and that Property display names are user-friendly. Each check says how many it skipped, and a flow whose only findings were those passes them.
- **Under `validate --dir` and `--json`, a Workflow whose bots draw one of the two new bot warnings** — a `|` in a script `src`, a `maxIterations` above `10000` (see *Added*) — is a WARN where it was a PASS. No exit code changes.

- **Who this affects:** pipelines that read the verdicts of `validate`, or count its warnings under `--json`.
- **What to do:**
  - A directory whose PropertyTypes or state Properties live on the server now passes `validate --dir`: add `--remote -c <profile>` to still fail one the company lacks. A script that read those under `summary.fail` finds them under `summary.warn`.
  - Where a file or a directory deactivates a Property and names it later, or from a JobTitle, name an active Property, or leave that one active.
  - For a `partial: true` Workflow that now fails, apply the full Workflow or the Survey first, or fix the code the fragment names. A script that matched `a fragment is not checked remotely` matches the new line.

#### SLAs of inactive Workflows, and the `slas` commands

- **The SLAs of an inactive Workflow are read.** `slas get` and `slas export` — by code alone or with `--state-machine` — and `slas list --state-machine` exit `0` with the SLA, where they exited `1` with `… reading the SLAs of an inactive Workflow is not supported yet`. When the Workflow's TaskGroup is deactivated too, the reads need a backend that lists what is under a deactivated TaskGroup, and a profile with `web-admin-read` or `web-admin-write`, named exactly — `admin-*-read` does not count.
- **The SLAs of an inactive Workflow are written.** `slas apply` and `apply --dir`, `--dry-run` included, no longer refuse them with exit `2`. With only the Group inactive, as `cotctl workflows deactivate` leaves it, the SLA is created and updated as in an active Workflow. With the TaskGroup deactivated too, an existing SLA is updated, activated and deactivated, and a new one is refused before anything is sent, with exit `2`, since the server creates no SLA under a deactivated TaskGroup; so is an update the server cannot write there, such as a new order of `pb.stages`. Applying the Workflow with `isActive: true` first reactivates it, and also re-enables it for the Company's Users.
- **`apply --dir --dry-run` previews an SLA of an inactive Workflow the same batch reactivates as the apply writes it:** one already stored reads `would-update` instead of `would-create`, and a `partial: true` document for it is previewed as that update and exits `0`, instead of `2`.
- **`slas get <code>` and `slas export <code>` find the SLA by its code alone**, since an SLA code is unique per Company. Without `--state-machine` they look among the state machines of the Workflows, the active ones first — only those of the Workflow `--task-group` names, when it is given. They exited `1` with `required option '--state-machine <smCode>' not specified`.
- **`slas list --task-group <wfNameCode>` lists only the SLAs of the Workflow it names.** Without `--state-machine` the option was ignored, and the command listed the SLAs of every active Workflow. A `--task-group` that names no active Workflow — an inactive one included — now lists none, and exits `0`.
- **`slas list` and `slas apply`, an SLA under `apply --dir` included, exit `1` when a Workflow's state machines or SLAs answer 401, or the session has expired**, instead of passing over that Workflow: `slas list` exited `0` with what it could read, and `slas apply` said the state machine was not found, with exit `2`.

- **Who this affects:** pipelines that relied on the refusal to leave an inactive Workflow's SLAs untouched, scripts that read the exit codes of the `slas` commands, and scripts that pass `--task-group` to `slas list`.
- **What to do:** leave the SLA documents of an inactive Workflow out of what you apply, where they must stay untouched; `cotctl workflows get <nameCode>` says on its `Active:` line whether a Workflow is active. After an exit `1` for a 401, run `cotctl login` again and re-run the command. Drop `--task-group` from `slas list` to keep listing every active Workflow's SLAs.

#### Workflows whose TaskGroup is deactivated are read

`workflows get`, `workflows export` and `validate --workflow` read a Workflow whose TaskGroup is deactivated — the state `--rollback` leaves it in — and exit `0`, where they stopped with exit `1` and `Workflow "<code>" has no task group (…)`, which was not true. `workflows get` prints `Active:   No`, followed by `(its TaskGroup is deactivated)` when the Group itself is active. They read the active state machines and states; when the server cannot list them, they stop with `Workflow "<code>" is deactivated, and its state machines could not be read`, exit `1`, rather than export a Workflow with none.

- **Who this affects:** scripts that read exit `1` from these commands as a deactivated TaskGroup.
- **What to do:** read the `Active:` line of `workflows get` instead: `No (its TaskGroup is deactivated)` when only the TaskGroup is, and `No` when the Group is inactive too.

#### Schedules

- **A hook with `api: cotalker` takes a path, such as `/api/...`, and an absolute URL there is refused**, with exit `2`, by `schedules apply` and `apply --dir`, `--dry-run` included, before the Schedule is written — where they applied it and exited `0`. The scheduler calls a `cotalker` hook on the Cotalker API, with the credentials of the Schedule's user, at the path its `url` gives: older scheduler releases append the `url` to their own base address, so an absolute URL there was never called as written. The path starts with a single `/` and holds no `@`, `\`, whitespace or control character. Nothing else of the run is written either, unless `apply --dir` runs with `-y`, which skips its preview — so what it applied before reaching the Schedule stays applied — or with `--continue-on-error`, which goes on past it. The re-apply of a Schedule exported with such a hook is refused the same way, and a `partial: true` document that leaves `hooks` out keeps it, with a warning. A hook with `api: url` still takes an absolute URL.
- **A path in a `cotalker` hook now applies**, where it was refused with exit `2` and `hooks[].url must be a valid URL`. It is the form the backend itself gives the hooks of an SLA's Schedules.
- **Where the backend supports it, a stage is stored exactly as the YAML writes it**: a key a stage's `data` or `next` leaves out is removed, and a stage written where another one was stored keeps nothing of it. So a re-applied YAML can change what it used to leave as stored. Older backends keep both, except a left-out key whose name starts with `0` or ends in digits that are not all zeros, which they already removed.
- **A profile without `admin-schedules-write` no longer updates Schedules where the backend enforces it.** `schedules apply` and `apply --dir` fail with exit `1`, naming the permission, and so does the `--dry-run` of such an update, which exited `0`; under `--json` its line reads `would-error` instead of `would-update`.
- **New refusals where the backend supports it.** A YAML that would drop a required `data` entry the stored stage holds exits `2` before anything is written, `--dry-run` included. A code several Schedules share fails with exit `1` — several live Schedules hold it, or the server picks a Schedule other than the one `cotctl` read — where the apply updated the first one stored. A Schedule that changed since `cotctl` read it is not overwritten either, once an answer of the run has announced the check (see *Added*).

Before and after, for a URL off the Cotalker API, and a path on it:

```yaml
hooks:
  - api: cotalker
    url: https://hooks.example.com/notify   # refused
```

```yaml
hooks:
  - api: url
    url: https://hooks.example.com/notify
  - api: cotalker
    url: /api/tasks/<id>/sla/executed
```

- **Who this affects:** anyone who applies Schedules — above all with `cotalker` hooks, with older YAML re-applied, with profiles without `admin-schedules-write`, or with codes several Schedules share.
- **What to do:**
  - For a URL on `cotalker.com` or one of its subdomains, write its path — `/api/tasks/<id>/sla/executed` for `https://www.cotalker.com/api/tasks/<id>/sla/executed` — to call the endpoint on the Cotalker API with the Schedule user's credentials. For a URL on any host, set `api: url` to call it as written, without those credentials. The error names the path to write when it can read one.
  - Before re-applying an older YAML, run it with `--dry-run --json`, whose line carries the operations the server would apply, or re-export the Schedule with `schedules export <code>` and make the change on that YAML, which holds every key the stored stages' `data` and `next` carry.
  - Grant `admin-schedules-write` to the user of every profile that applies or dry-runs Schedule updates.
  - For the exit `2`, write the entry the message names in the stage's `data`, as `schedules export <code>` writes it. For a repeated code, leave one Schedule with it: `schedules list --type all --all --code-prefix <code>` lists them, and `cotctl` has no command that renames or deletes a Schedule.

#### Properties, PropertyTypes and JobTitles

- **A `COTProperty` may name a Property an earlier document of the same file creates.** `properties apply -f`, `apply -f` and `apply --dir` send the `_id` that Property gets, and the dry run previews it, with the reference as `<id of <code>, created by this batch>` in the diff. They refused it with `Unknown COTProperty code(s) in schemaInstance` and exit `1`, while still writing the file's other Properties. A Property a later document creates is still refused, and so is one an earlier document creates with `isActive: false`, which the webclient cannot show.
- **A reference to a Property that an earlier document deactivates is refused.** A `COTProperty` in a later document of the same file, by code or by `_id`, fails in the dry run as in the apply, with or without `-y`, with exit `1` (`would-error` under `--json`): the write sent it and stored a reference to an inactive Property, which the webclient cannot show. The documents before it are still written, the deactivation included. Under `apply --dir`, the dry run and the preview before the prompt also refuse a reference to a Property an earlier file creates or updates with `isActive: false` — a `COTProperty` with exit `1`, a JobTitle's `elements` with exit `2` — which they passed while the write refused it after writing the earlier files. So an `apply --dir` without `-y` and without `--continue-on-error` now stops at its preview and writes nothing. A reference that comes before the deactivation is still written.
- **List bounds on a schema node.** `apply` and its dry run refuse, on a node they create, an `arrayMin` or `arrayMax` on a node without `isArray: true`, or an `arrayMax` of 1 or less: the dry run showed such a type as `Would CREATE` and exited `0`, and now exits `1`, while the apply refuses the document before sending anything and applies the PropertyTypes after it in the file. They refuse the same bounds on a stored node when an update changes them, whatever the backend; a bound written as stored still passes, so the export of a type stored with one still re-applies. `validate` warns of these bounds and passes, since it cannot tell a new node from a stored one. A bound that is not a whole number, or is negative, fails `validate` and every apply, with exit `1`, on any node, stored ones included: the backend saved it, and every Property of the type then failed validation. An `arrayMin` greater than its `arrayMax` gets a warning.
- **A PropertyType, Property or JobTitle update may leave `display` out, and keeps the stored one**, in `validate`, the dry run and the apply alike. Every path refused it, sending nothing. `validate` now passes it with a warning, since it cannot tell a create from an update; a create without `display` is still refused, with the same exit code, and an empty `display` still is on every path.
- **`property-types apply` refuses a pinned `id` the backend does not hold, naming it, and goes on with the other PropertyTypes of the file**, as `properties apply` does, with exit `1` as before: `PropertyType with id '<id>' was not found (the backend answered 404). Remove the id field to resolve by code, or fix the id.` It printed the server's raw `404` and stopped the file there.

- **Who this affects:** anyone who applies Properties, PropertyTypes or JobTitles — above all files and directories that create, deactivate and reference Properties together, and list nodes.
- **What to do:**
  - Name an active Property, or drop `isActive: false` from the one the file or the directory deactivates.
  - Give list bounds only to a node with `isArray: true`, with an `arrayMax` greater than 1, and write each bound as a whole number, 0 or more: an update stores the corrected value.
  - Fix or remove a pinned `id` first when the file has to apply whole or not at all.
  - A pipeline that relied on the refusal to catch a document without `display` now sees `validate` warn and the apply update the stored one.

#### Users

- **`users export` without an email leaves out the system Users** — bots and the users of ApiTokens, every User whose `system` is set — and says how many on stderr. `users export <email>` still exports one, system or not. An `extra` a User stores as an empty list is left out of its YAML, and the update of a re-apply keeps the stored one, where `users apply` refused the list and, with it, the whole file, with exit `2`.
- **`users export -o` writes its file readable by its owner only (`0600`) on Linux and macOS**, and narrows a file it replaces to `0600` too: the file holds each exported User's email, name, phone and `extra`. A file another user owns is refused before anything is written to it.
- **`users apply` no longer writes `name.displayName` when it creates a User, and a rename empties a stored one.** The webclient never writes it for a person, and shows a stored one over `names` and `lastName`, so a User created by `cotctl` and renamed in the webclient kept showing the name it was created with. An update that changes `names` or `lastName` of a User that holds a `displayName` sends it empty, and says so on stderr; one that renames nothing does not send it, so a User re-applied from a fresh `users export` reads `No changes`.

- **Who this affects:** pipelines that export every User, readers of the export file other than its owner, and anything that reads `name.displayName`.
- **What to do:** export a system User by its email, and read the count on stderr where you need to know how many were left out. Treat a missing `extra` as empty. Where another user or a group reads the export, run `chmod` on it afterwards, or read the export from stdout. Nothing to do for `displayName` unless something reads it: a User `cotctl` creates holds it empty, and one it renames loses it. The User of an ApiToken holds only a `displayName`, so renaming one with `cotctl` makes it show by `names`.

#### Commands that ask need a terminal

- **Every command that asks** — `apply -f`, `apply --dir` and every `<kind> apply`, every `<kind> deactivate`, `schedules activate` and `deactivate`, `routines test`, `profile delete`, `mcp install` and `remove`, `skills install` and `uninstall --all`, and `login` — **asks only when stdin, stdout and stderr are terminals and `CI` is unset, empty, or set to `0`, `false` or `no`.** Anywhere else — an agent's shell, a CI step, a script that pipes or redirects the output — a run that reaches a question sends nothing for what it would have asked about, exits `1` (`2` when the same apply already refused a document as invalid input), and names what goes on without a terminal. Before, it printed its question and waited forever with stdin open, and an apply or a `deactivate` exited `1` with no message with stdin closed.
- **An answer piped into stdin (`echo y | cotctl …`) is no longer taken for one.** With stdin closed, `mcp install`, `skills install`, `routines test` and `profile delete` exited `0` having done nothing — or, for `skills install`, having installed the skills without the MCP connection — and now exit `1`; `skills install` then installs nothing.
- **Two questions have no unattended answer** and fail the same way: a system JobTitle's code, when the apply empties its `accessRoles`, and a Bot's name, when `commands: []` replaces its commands in `bots apply`.
- **A refusal that offers `-y` says to pass it only once a person has confirmed**, as in `Re-run with --dry-run to see what would change, and with -y to apply it once a person has confirmed it.` The `login` and `logs pull` refusals, which said `Re-run with --yes to …`, now end the same way.
- **The automatic re-login asks for the password only when stdin and stderr are terminals.** With stderr redirected it stops at once, with exit `1`, naming `cotctl login`, where it waited for a password it asked where nobody saw the question.
- **Ctrl-C at a confirmation exits `1`**, where it exited `0`: in `routines test`, `mcp install`, `mcp remove`, `skills install` and `skills uninstall`; and Ctrl-C or Ctrl-D at the late *Profile "…" was created while this login ran. Overwrite?* question of `login`, which now also names the ApiToken it leaves behind.

- **Who this affects:** scripts, CI steps and agents that pipe an answer into `cotctl`, redirect its output during a run that asks, or read `0` after a Ctrl-C.
- **What to do:** pass the flag the error names — `-y`, or `--dry-run` for an apply; `--indices` with `--scope` for `mcp install`; the name, `--scope` and `-y` for `mcp remove`; `--no-mcp` for `skills install`, whose MCP question `-y` does not answer, and for `skills uninstall --all`; `--token @<path>` or `--token -` for `login --no-browser` and `login --paste-token`. A run that redirects stderr and relied on the re-login runs `cotctl login` first. Update any match on the old refusal texts. Runs at a terminal, or with those flags, are unchanged.

#### Smaller changes

- **`cotctl login --subdomain ""` fails before any request**, with exit `1` and `--subdomain was given an empty or blank value`, and nothing is minted or saved. Where the company could not be read back, a blank subdomain with `--allow-unverified-company` used to save a working profile and exit `0`.
- **`surveys get` exits `2` for an `-o` it cannot print**, before reading the Survey, where an `-o` other than `table`, `json` or `yaml` printed `undefined` and exited `0`. `--json` beside `-o table` or `-o yaml` exits `2` too.
- **`schedules list -l` takes a positive integer**: any other value exits `2` before any request, with `--limit takes a positive integer, got "abc".`, where it was replaced by the default 100, or cut (`-l 10.5` read as 10). A `COTCTL_COMPANY_ID` that does not match the company of `COTCTL_TOKEN` exits `2` from `schedules list` too, instead of `1`.
- **`surveys list -s` with a text of more than 100 characters, once trimmed, exits `1` before any request.** Against a backend without that cap, 0.17.0 sent it and exited `0`.
- **A Routine update whose answer should list the changes it made, and does not, is refused**: nothing else is sent for that Routine, and the apply exits `1`. 0.16.0 and 0.17.0 printed a warning and went on.
- **An update that gets a not-found page that is not JSON — as during a deployment or a rollback of the server —** after an earlier update of the same type of entity in the run was answered, now stops with an error, writes nothing, and exits `1`, saying to re-run; so does the activation or deactivation of a TaskGroup, a state machine, a state or an SLA. Before, that update and every later one of the same type in the run took a path without the server's version and stored-element checks, and the apply exited `0`. A `--dry-run` stops the same way.

- **Who this affects:** scripts that read the exit codes of these commands.
- **What to do:** pass the subdomain of the company the profile is for; pass `-o table`, `-o json`, `-o yaml` or `--json` to `surveys get`; pass a positive integer to `schedules list -l`, or leave it out for 100; shorten a `surveys list -s` text to 100 characters. After a refused Routine update, read the stored Routine back with `routines get <code>` before re-running. After a stop during a deployment, re-run the command once the server answers again.

#### Exit codes

These cases change:

| Command | Case | Was | Now |
|---|---|---|---|
| `apply`, `surveys apply`, `--dry-run` included | A run on 0.16.0 or 0.17.0 that the advisory `COTCTL-2026-002` stops, unless updated at the prompt or named in `COTCTL_ACCEPT_ADVISORY` | The command ran | `5`, not run; `1` for a Ctrl-C at the offer to update |
| `validate`, `surveys apply`, `apply -f`, `apply --dir` | A `+table` text column whose `min` or `max` is above 1000; a `min` or `max` the server refuses to save; a malformed `options` or `property` filter; a missing `options`, `filters` or `personFilter`; an option without `label`; in the raw format, an exec button `type` or `theme` the server refuses | `validate` passed them or crashed; the apply exited `1`, or sent some under `--skip-semantic-validation` | `1` from `validate`; `2` from every apply, `--dry-run` included, before anything is sent |
| `validate`, `surveys apply`, `apply -f`, `apply --dir` | A `textinput` `max` below 1, or a fractional `min` or `max`; a standalone `textinput` whose `min` is above its `max`; a raw `exec.filter.filter` that does not parse | `0`, or the server refused the Survey | `1` from `validate`; `2` from every apply |
| `surveys apply`, `apply -f`, `apply --dir` | `max: null` on a simplified `survey` question, on a create or over a stored `max` that is not `null` | `0`, sent as `1` | `2` |
| `surveys apply`, `apply -f`, `apply --dir` | A reorder of a stored `+table`'s saved columns, refused for its answers with data | `1`, with the server's raw error | `2` |
| `surveys apply`, `apply -f`, `apply --dir` | A Survey YAML with `partial: true` | `2`, nothing sent | Applied as a fragment |
| `surveys apply`, `apply -f`, `apply --dir` | A question removed and listed again, or a stored question no Survey lists, where the server merges the update | `2` | `0`, relinked or adopted |
| `validate --remote` | A Survey that lists again a question it removed | `1` | `0`, with a warning |
| `validate`, `surveys apply`, `apply -f`, `apply --dir` | A `property` filter with `propertyType: null` | `1` from `validate`; `2` from every apply | `0`, with a warning |
| `surveys apply`, `apply -f`, `apply --dir` | A raw `+table` `textnumber` column without `subtype` | `2` | `0` |
| `workflows apply`, `apply -f`, `apply --dir` | A state naming a Property that does not exist; a PropertyType or asset Property that does not resolve | `3` on a Workflow it was creating, after writing part of it | `1`, nothing written |
| `validate`, every Workflow apply, `--dry-run` included | An `initialState` that names none of its state machine's states | `0`, the `initialState` ignored | `1`; `2` from the apply of a `partial: true` Workflow |
| Workflow `--dry-run`; the apply under `-y` | A permission code no AccessRole grants | `1` from the dry run; `0` under `-y`, sent as written | `2`, nothing sent |
| `validate -f --remote`, `validate --dir --remote` | A permission code no AccessRole grants | `0` (`--dir` warned) | `1` |
| Every apply of a kind with bots, `--dry-run` included | A `maxIterations` above `10000`, or above the stored value when that one is higher | `0` | `2` |
| `workflows apply`, `property-types apply`, `apply -f`, `apply --dir` | A refusal of a `partial: true` Workflow or PropertyType | `1` | `2` |
| Every Workflow and SLA apply, `--dry-run` included | A deactivated state or SLA named without `isActive`; an SLA named under another state machine | `1`, after the writes before it | `2`, before any write |
| Every Workflow and SLA apply | `isActive: false` on a state the YAML creates; on an older backend, a change of a state's `isActive` | `0`, the flag ignored | `2` |
| Every Workflow apply | Deactivating a state still in use | `0`, the flag ignored | `1`, before any write |
| Every Workflow apply, where the backend supports it | A Workflow whose TaskGroup is deactivated, without `isActive: true` at its root | `1`, on a `404` | `2`, before any write |
| `workflows get`, `workflows export`, `validate --workflow` | A Workflow whose TaskGroup is deactivated | `1` | `0` |
| `slas get`, `slas export`, `slas list --state-machine` | An SLA of an inactive Workflow | `1` | `0` |
| `slas get <code>`, `slas export <code>` | No `--state-machine` | `1`, the option was required | `0` with the SLA; `1` when none has the code |
| `slas apply`, `apply --dir`, `--dry-run` included | An SLA of an inactive Workflow | `2` | `0`; `2` for a new SLA under a deactivated TaskGroup |
| `slas list`, `slas apply` | A 401, or an expired session, on a Workflow's state machines or SLAs | `0` from `slas list`; `2` from `slas apply` | `1` |
| `schedules apply`, `apply --dir`, `--dry-run` included | A `cotalker` hook whose `url` is an absolute URL | `0` | `2` |
| `schedules apply`, `apply --dir`, `--dry-run` included | A `cotalker` hook whose `url` is a path | `2` | `0` |
| `schedules apply --dry-run`, `apply --dir --dry-run` | An update by a profile without `admin-schedules-write`, where the backend enforces it | `0` | `1` |
| `schedules apply`, `apply --dir`, where the backend supports it | A code several Schedules share | `0`, the first one stored updated | `1` |
| `properties apply -f`, `apply -f`, `apply --dir` | A `COTProperty` naming a Property an earlier document of the file creates | `1` | `0` |
| `properties apply -f`, `apply -f`, `apply --dir`, `--dry-run` included | A `COTProperty` naming a Property an earlier document of the file deactivates | `0`, stored | `1` |
| `apply --dir --dry-run`, and the preview of `apply --dir` | A reference to a Property an earlier file creates or updates with `isActive: false` | `0` | `1` for a `COTProperty`; `2` for a JobTitle's `elements` |
| PropertyType `--dry-run` | A list bound a backend that enforces the rule refuses, on a node the write creates or whose bound it changes | `0` | `1`, nothing sent |
| `validate`, every PropertyType apply | A list bound that is not a whole number, or is negative | `0` | `1` |
| `validate`, every PropertyType, Property and JobTitle apply | An update without `display` | `1`; `2` for a JobTitle | `0`; `validate` warns |
| `validate --dir` | A PropertyType or Property the directory names and does not declare | `1` | `0`, with a warning |
| `validate -f`, `validate --dir` | A reference to a Property an earlier document or file sets `isActive: false` | `0` | `1` |
| `validate -f --remote`, `validate --dir --remote` | A `partial: true` Workflow whose Workflow is not stored, or that names a Survey the server does not have | `0`, with a warning | `1` |
| `users apply` | A fresh `users export` of a User that stores `extra` as an empty list, re-applied | `2` | `0` |
| Every command that asks | No terminal, and a question reached | Waited for an answer; `1` with no message, for an apply or a `deactivate` with stdin closed | `1`; `2` when the same apply already refused a document as invalid input |
| `mcp install`, `skills install`, `routines test`, `profile delete` | stdin closed | `0`, nothing done | `1` |
| `routines test`, `mcp install`, `mcp remove`, `skills install`, `skills uninstall` | Ctrl-C at a prompt | `0` | `1` |
| `login` | Ctrl-C or Ctrl-D at the late *Overwrite?* question | `0` | `1` |
| `login` | `--subdomain ""` | `0` with `--allow-unverified-company`, where the company could not be read back | `1`, nothing saved |
| `surveys get` | An `-o` other than `table`, `json` or `yaml`; `--json` with `-o table` or `-o yaml` | `0` | `2` |
| `schedules list` | An `-l` that is not a positive integer | `0` | `2` |
| `schedules list` | `COTCTL_COMPANY_ID` does not match the company of `COTCTL_TOKEN` | `1` | `2` |
| `surveys list -s` | A text over 100 characters, against a backend without that cap | `0` | `1` |
| `routines apply`, `apply --dir` | A Routine update answered without its list of changes, where the backend reports one | `0`, with a warning | `1` |
| Every apply, `--dry-run` included | A non-JSON not-found page, as during a server deployment, after an earlier update of the same type was answered | `0` | `1`, nothing written |

- **Who this affects:** any script or pipeline that branches on `$?`.
- **What to do:** re-check each row your scripts rely on.

### Added

- **Survey `tags`, the free labels the server stores on a Survey.** Up to 20 distinct tags, of 2 to 50 characters each.

  ```yaml
  tags:
    - coleccion_1
    - ventas
  ```

  - **The server stores every tag in snake_case ASCII** — lowercase, without accents, its words joined by `_` — and `cotctl` applies the same rule: `Ventas 2024` is stored as `ventas_2024`, `Colección` as `coleccion`, and `ControlDeCalidad` as `control_de_calidad`. Two tags stored in the same form are one tag, kept once. `validate`, the dry run and the apply accept a tag written in another form and warn of it, naming the form that will be stored.
  - **A list the server would refuse fails before anything is sent**, with exit `2` from `surveys apply` and `apply`, and `1` from `validate`: a tag with fewer than 2 letters a-z or digits once normalized, one longer than 50 characters once normalized or than 200 as written, more than 20 distinct tags, more than 100 entries, or a tag stored as `trigger` or `start_form`, which the server computes from the Workflows that use the Survey.
  - **An update that leaves `tags` out keeps the stored ones, and `tags: []` clears them**, with `--legacy-replace` too. The dry run shows `tags: []` over stored tags as a `deleted` entry, and reads `no-op` when the declared list is the one stored. `surveys export` writes `tags` when the Survey stores some.
  - **`surveys list --tags <tag>` lists the Surveys that carry a tag**, sending each value in the form the server stores. Repeat the flag for several tags: a Survey with any of them is listed. A space or a comma inside one value separates the words of one tag — `--tags a,b` looks for `a_b`. `--tags` beside `--code` is refused, and `--json` carries each Survey's `tags`.

    ```bash
    cotctl surveys list --tags "Ventas 2024" --tags control_de_calidad
    ```

  - **It needs a backend that stores Survey tags.** An older one drops the field without an error: the apply reports the update and stores no tags, and its dry run keeps showing `+ tags`. `surveys list --tags` does not print an unfiltered answer as a match: when the server answers with a Survey that carries no `tags`, it prints nothing and exits `1`.
  - **Only the stored tags are read and written.** `surveys get`, `surveys list --json` and `surveys export` carry the stored `tags` alone, never `trigger` or `start_form`; `surveys list --tags trigger` still lists the Surveys the server resolves for it.
- **Where the backend supports it, the server merges a Survey update over the stored Survey**; otherwise the update writes the whole Survey, as before. *Breaking changes* lists what changes for an existing YAML.
  - **Such an update carries what differs**, and keeps what a whole-Survey write loses: `createdAt`, the stored `representation`, `propagateSql` and `etls`, a root key `cotctl` does not model, and a question's `saveOnChange` or stored `label`. `onlyChannelCreation` and `responders` are stored that way, so a value the YAML declares is sent. A `representation` the YAML changes is not applied by a merged update, which keeps the stored one, and a warning says so.
  - **A `+table` question's `columns` pair by `identifier`.** A stored field a column no longer carries, such as a column's `group`, is sent so that the server erases it, as a whole-Survey write does. An update that reorders the columns, adds one between two, or holds a column without an identifier or two with the same one writes the whole Survey instead, with a warning that says why. `--dry-run` lists each change to a table's columns by identifier — such as `questions[identifier="…"].columns[identifier="…"].help` — however the update is sent.
  - **`--dry-run` asks the server to validate a merged update**, and shows `cotctl`'s own preview of one that writes the whole Survey, of one by a profile without write permission, or of one that names a child Survey the same run creates. A question the server announces it removes, and that `cotctl` did not predict, is a warning `-q` does not silence and, in a dry run, a `danger` finding, so `surveys apply --dry-run --fail-on-destructive` exits `2` on it; a real apply reports it in `destructiveChanges` too.
  - **`surveys apply --json`, `apply -f --json` and `apply --dir --json` carry what the server reported:** `ops`, the changes it made — empty when nothing was saved — and `warnings` and `effects` when it returned any, plus the `code` and `data` of an error it answers. An error, or an answer without an `ops` list, is not retried as a whole-Survey write: nothing else is sent for that Survey, and the apply exits `1`.
  - `apply` warns when a raw YAML sets a question's `label` or `saveOnChange` that a create, or an update that writes the whole Survey, does not store, naming up to five questions per field (`-q` drops it). The next merged update stores both.
- **Reordering a stored table's saved columns: what it costs, and where it stops.** No answer is lost, but after a reorder the next edit of each answer with data in the table stores a full copy of the table in its history, and that copy is never deleted. When an update moves the saved columns of a stored `+table`, `surveys apply`, `apply -f` and `apply --dir` ask the server how many answers have data in it.
  - **Below the server's limit**, they print a `warning` finding with the count and how much the copies can add up to. `--fail-on-destructive` lets it through, `-q` keeps it, and under `--json` it is a `destructiveChanges` entry.
  - **From 500 answers with data**, the limit the server reports, they refuse the Survey before anything is sent, `--dry-run` included, with exit `2`: `This table has 500 or more answers with data, so its saved columns can no longer be reordered.`
  - Adding or removing a column is not a reorder, a table without answers with data draws nothing, and `--skip-remote-validation` does not skip the count. `apply --dir` without `-y` announces the cost once, as its preview counted it.
  - **A server without the count has no limit either**: the reorder is applied, with a warning that the cost could not be checked. A count that fails warns the same way, naming the failure, and refuses nothing.
- **Where the backend supports it, the server reports the changes of Schedule, Workflow, SLA, JobTitle, PropertyType and User updates**, as it already did for Routines — for a Workflow, its Group, TaskGroup, state machines and states. A Workflow, an SLA, a JobTitle, a PropertyType or a User ends up the same on any backend; a Schedule does not (see *Breaking changes*).
  - **`--dry-run` asks the server to validate the update**, and shows `cotctl`'s own preview where the backend does not support it, for a profile without write permission, and for an update that names what the same apply creates. The exception is a Schedule update by a profile without `admin-schedules-write`, whose dry run gets, where the backend enforces it, the refusal its write would get. `apply --dir` without `-y`, and `schedules apply` without `-y`, preview this way before their prompt, so there an update reaches the server twice.
  - **`--json` carries the server's answer**: the `ops` it reported and, for a failure, the `code` and `data` of its error; for Routines, Workflows, SLAs, JobTitles, PropertyTypes and Users, also its `warnings` and `effects`. `slas apply --json`, `users apply --json`, `jobtitles apply --json` and `property-types apply --json` now print one JSON object per result on stdout. A password the YAML writes shows as `[REDACTED]` in a User's `ops`.
  - **The server's side effects are announced** once, as a warning `-q` does not silence and as a `warning` entry of `destructiveChanges` under `--json`, which never changes an exit code: a TaskGroup losing task permissions, with the number of Tasks it recomputes; an SLA's cancelled Schedules; how many TaskGroups' schema a PropertyType's `schemaNodes` overwrite; and how many Tasks and TaskGroups removing a User's AccessRoles may unsubscribe the user from. A field the server does not store prints a warning with its YAML name.
  - **An error the server answers is not retried another way**, and an answer without its list of changes is refused: nothing else is sent for that entity, and the apply exits `1`.
  - **What is paired by key.** A state's transitions pair by `target`, a PropertyType's `schemaNodes` by `key`, and a User's companies by `companyId`: every other company of the User stays as it is, and the hierarchy write never adds or removes a company membership. Where the backend supports it, stored nodes that repeat a `key` or lack one stop a PropertyType update, naming the stored node and how to fix it.
  - **Schedules.** A stage's `data` and `next` are stored exactly as sent (see *Breaking changes*). `partial: true` removes a key a named stage writes as `null`, and empties a `data` or `next` written as `{}`; on older backends such a document is still refused before anything is written. An update the server answers with no operation reads `unchanged` (`no-op` in a dry run), and a cron is relaunched only after an update that wrote the Schedule. Where several Schedules share a code, the server updates the one that is not cancelled.
  - **The exceptions:** a YAML that reorders an SLA's `pb.stages` or a state's `next`, or lists a `target` twice, is written as on older backends, with a warning: the result carries no `ops` for it, the write is not checked against the entity `cotctl` read, and `--dry-run` shows `cotctl`'s own preview.
- **Updates check the version `cotctl` read, where the backend supports it**: Routine, Schedule, Survey, JobTitle, PropertyType and User updates, and those of a Workflow's Group, TaskGroup, state machines, states and SLAs. Once an answer of the run has announced the check, each write carries the version of the entity as the read before the prompt showed it, so a change another client made since — a question edited in the webclient while the prompt was open, say — saves nothing: the update is not retried another way, and the message asks to re-run the command. `apply --dir -y` checks each write against the entity it read itself.
  - An update sent before any answer of the run announced the check is not checked — such as the first of `apply --dir -y`, of `slas apply`, of a `jobtitles`, `property-types` or `users apply` whose prompt asked the server nothing, or of a run under `-y` for a Workflow or a Survey — nor is one whose YAML reorders a list the server pairs by key, or one that writes the whole Survey. Against a backend without the check, the later of two concurrent writes wins, as before.
  - When a Routine write carried the version and the answer says the server did not check it — a deployment without the check, one mid-deploy or one after a rollback — the update stands, with a warning `-q` does not silence that a change made since may have been overwritten.
- **`isActive` on a state and on an SLA**, and on a state machine as before, is written apart from the update. `false` deactivates the entity after its update — a state after every state of its state machine and its initial state are written — and `true` reactivates a deactivated one before it. Deactivating an SLA cancels its live Schedules, announced with how many, and re-applying a deactivated SLA with `isActive: false` finishes a cancellation cut short. Root `isActive: true` also reactivates the Workflow's TaskGroup when `--rollback` left it deactivated. Each such call ends its line with ` + activate` or ` + deactivate`, and is the result's `statusCall` in `--json`.
- **`slas list --all`, `slas get` and `slas export` find a deactivated SLA** where the server lists them, and the export writes it with `isActive: false`, so its YAML applies again.
- **A read, a dry run and the session refresh that get no response are sent again**, up to twice, after a short wait, with a line on stderr naming the request and the cause before each retry. That includes the log reads of `cotctl logs`. Nothing else that writes is sent again, since one that reached the server would be applied twice.
- **Two new warnings on a Survey's exec scripts**, in `validate`, `surveys apply` and `apply`, the dry run included:
  - **An `exec.validate` that writes a question its own context reads.** When the context lists `responses#<id>` and the `src` returns `SET_RESPONSES` with `target: '<id>'`, the webclient runs that validate again each time `<id>` changes, and cuts the cycle (`Cyclic survey change cascade cut`): the value written may never reach the question. Only a command written as one object literal with a string `target` is read; a target the script computes, and a cycle through another question, are not seen. A `+table` column is not checked.
  - **A list written to a `textnumber` question**: `SET_RESPONSES` with `value: [42]` on a `textnumber` writes nothing in the webclient, while `value: 42` does. On a question or a `+table` column, in both formats.
- **A `|` in the `data.src` of a `CCJS` or `ESMCode` stage draws a warning.** On COTLang v2, the default engine, the bot engine splits the `src` on `|`, so a `||` empties it and the stage fails with `"src" is required`. `validate` warns of it on a Workflow's bots, and the dry run and the apply of Workflows, Routines, SLAs, Schedules and Bots warn of it too. A bot on COTLang v3 (`version: "v3"` or `"3"`), which leaves the `src` as written, is not warned of.
- **`validate --workflow` runs two new checks**, both warnings:
  - **The Workflow's bot User can write Properties.** When a `JPProperty` or `PBUpdateProperty` stage of the Workflow's own bots writes Properties, the bot User must hold `admin-properties-write`, or a permission that grants it, through its AccessRoles or its JobTitle's, or those stages get a 403 when they run. The warning names the stages, the bot User's email, and the `users export` and `users apply` that grant it. It does not check a `PBCreateProperty` stage, a script or `NWRequest` stage that writes a Property through the API, the bots of the Workflow's SLAs, or a Routine a `PBScript` stage invokes; and only `validate --workflow` runs it.
  - **A list `file` field stored with `arrayMax: null`**, in the asset's PropertyType or one in a state machine's `allowedExtensions`: the webclient's Task detail reads it as a limit already reached and hides the upload button. Set a maximum with `property-types apply`.

  `validate --workflow --json` counts two more checks in `summary`.
- **`validate --remote` looks up more on the server:**
  - with `--dir`, each PropertyType a Property or a Workflow names, and each Property a Workflow's states or `initialState` name, that the directory does not declare — one the server lacks, active or not, fails, naming its file and where it sits;
  - with `-f` or `--dir`, a `COTProperty` that names a Property an earlier document sets `isActive: false`, read with what only the server knows;
  - with `-f` or `--dir`, each code of a Workflow's permission lists that no AccessRole grants (see *Breaking changes*).
- **`apply --dir --dry-run` says what a Routine update changes**, as `routines apply --dry-run` does: its text prints the fields under the Routine's line, and so does the preview of `apply --dir` without `-y`. Its `--json` lines carry the same `diff` field the other kinds carry.
- **`surveys get --json`** prints the same JSON as `-o json`, with the flag `workflows get` and `schedules get` take. `-o` stays.

  ```bash
  cotctl surveys get <code> --json
  ```

- **`cotctl skills uninstall --no-mcp` keeps the MCP configuration without asking.** `skills uninstall --all` asks whether to remove the Cotalker RAG MCP configuration too; `--no-mcp`, the flag `skills install` already takes, keeps it and skips the question, so the command also runs without a terminal.

  ```bash
  cotctl skills uninstall --all --no-mcp
  ```

- **`logs pull --json` tells a `stage:<key>` the log does not have from a stage of the log that never ran.** The manifest gains `unknownStages`: by log id, only the logs asked for a key that is not one of their stages, each key bare (`"send"`).
- **`property-types export` warns on stderr about an `arrayMax` stored as `null` on a list of files**, once per type, naming its nodes: the webclient reads that `null` as a limit already reached, hiding the list's upload button. Writing a whole number greater than 1 as the node's `arrayMax` replaces it. The YAML is unchanged.

### Changed

- **Where the backend supports it, an update the server refuses says what to do.** A refusal for the update's size names the limit and the measured size, and suggests splitting the change across several applies; one for its content type says that something between `cotctl` and the API, such as a proxy, changed the request; one for a key name says where the key sits in the YAML, so it can be renamed. An update the server refuses with an error code prints that code and the server's message in the text output too, with what it refers to, where it printed a generic `Not found (HTTP 404)`. The error printed when the server versions a Survey in a way this `cotctl` does not send now says that a re-run fails the same way until the server is updated, and that the change can meanwhile be made in the webclient's Survey editor. Exit codes and the `--json` shape do not change.
- **`surveys list -s` sends the text as written.** It used to drop every character outside letters, digits, `_`, `-`, `.`, `*` and spaces — accents included — so `-s "Revisión"` looked for `Revisin` and found nothing. The server now matches a name that starts with the text, ignoring case and accents, or a tag that starts with its stored snake_case form. A text made only of spaces lists nothing instead of every Survey, with a warning on stderr. It needs a backend whose search takes any character: an older one answers a text with a character such as `(` or `/` with an error.
- **Finding a Survey by `code` works on either backend.** `surveys get`, `surveys list --code`, `validate --remote` and the apply of a Survey or a Workflow search for the code first, and list the Surveys instead when an older backend refuses that search, as it does a code with an accent, `(`, `)` or `/`.
- **A dry run under `--skip-remote-validation` says which checks it skipped**, once, in a warning on stderr that `-q` silences, and that the apply still refuses a sub-Survey or an AccessRole name it cannot find, with exit `2`. The verdict does not change: the dry run still says `Would CREATE` for such a Survey.
- **`properties deactivate` marks an inactive Property among the dependencies that block it**, with `(inactive)` at the end of its line, and says that the Property still names the one being deactivated. It still refuses, with exit `1`, as the webclient's deactivate dialog does.
- **A PropertyType update that writes `schemaNodes: []` over stored nodes warns**, in the dry run and the apply: `[]` removes no node, since an update keeps every stored node the YAML leaves out. The warning says to retire a node by declaring it with `isActive: false` and `isHidden: true`, since the webclient's task table still shows a node that is inactive but not hidden. Nothing new is refused.

### Fixed

- **A `cotctl login` that the company check refuses, or that you cancel, no longer leaves an ApiToken behind.** The browser and `--no-browser` flows minted the token first and compared its company with `--subdomain` afterwards, so a company mismatch, an `n` to *Save the profile with an unverified company label?*, or a run with no terminal to ask on left an active token that no profile referenced — and could already have deactivated a token an existing profile may still hold. Both flows now read the company back before any ApiToken is looked up, deactivated or created.
- **`workflows list` lists every active Workflow.** It asked for a single page of 200 Groups, which counts every Group of the Company, channels included, so a Company whose Workflows fell past the first 200 Groups lost them. It now reads every page. `workflows list --all` now lists the inactive Workflows, which it left out, and `workflows list` counts the state machines of a Workflow whose TaskGroup is deactivated, which read as `0`. The `slas` commands also find a state machine on a server that refuses 100 Groups per page.
- **`workflows export` leaves the root `isActive` out when the Group is active and its TaskGroup deactivated**, and says so on stderr: `true` would reactivate the TaskGroup when the export is applied, and `false` would deactivate the Group. Where the backend supports it, applying that export as is is refused before any write, with exit `2`, until `isActive: true` is added at its root.
- **`slas list` without `--state-machine` warns on stderr about a Workflow whose state machines, or a state machine whose SLAs, could not be read**, naming each with its error, instead of leaving it out of the list without a word; it still exits `0`. The not-found error of `slas get`, `slas export`, `slas list --state-machine` and `slas apply` also names a Workflow whose state machines could not be read, since the state machine may be there.
- **A create the server refuses says why.** A create of an AccessRole, a PropertyType, a Property, a JobTitle, a User, a Routine or a Workflow's Group reached the terminal as `API Error 400: Bad request` alone; the first line of the error now carries the server's reason, such as `"code" is required`.
- **A request that gets no response says which one, and why.** `Error: fetch failed` now reads `Network error: <METHOD> <url> got no response (<cause>)`, the cause carrying the system code — `ECONNREFUSED`, `ECONNRESET`, `ENOTFOUND` — and the error of a write adds that it may or may not have been applied. A session refresh that gets no response is reported as that network error, instead of asking for a new login.
- **Five messages carry one line of the server's error**, such as `API Error 500: Internal Server Error`, where they carried all of it — an HTML error page included — in the middle of a sentence or of a list of errors.
- **A run without a profile names `$COTCTL_TOKEN`**, the credentials it used, where it printed `undefined`: in the `Profile:` line of `validate --workflow` and of the preview of `apply --dir`, and in its prompt.
- **`surveys export --extract-scripts` without `-o` writes only the YAML to stdout**, so `> survey.yaml` no longer starts with the `Scripts extracted to …` line, which goes to stderr.
- **`routines test --dry-run` prints only the payload on stdout, so `| jq` reads it.** The warning about real side effects and the lines around the payload go to stderr.
- **The text dry run of `routines apply` names each field an update changes**, under its `Would UPDATE` line, as the YAML names it — `~ body.stages[key="s1"].data.data.limit: 10 → 20`.
- **The dry run reads better.** It names the key that changes in a map too long to show inline, such as a slot of `cardLabels` or a node of a Property's `schemaInstance`, where it printed `{2 keys} → {2 keys}`; shows two values it would shorten alike where they first differ; counts in the compact diff's `...N more` the entries it hides, not its lines; and names the states of a transition by their code, `next[target="po_done"].canChange`, where it printed their `_id`s. The `diff` of `--json` does not change, except that it also names transition targets by their code.
- **The errors of a state's, a state machine's and a Workflow TaskGroup's update name them by their codes** — `State {"stateMachine":"sm_po","property":"po_draft"}`, `StateMachine {"taskGroup":"po_flow","code":"sm_po"}`, `TaskGroup {"group":"po_flow"}` — where they named them by `_id`. The `data` of `serverError` in `--json` stays as the server sent it.
- **Control characters reach the terminal escaped in more messages** — a line break as `\u000a`, an ESC as `\u001b` — in `validate`'s cross-reference and remote checks, the line each document gets from every apply, the `slas` commands' errors, and the header and details of `validate --workflow`. A line break could forge a line of its own, such as a `✓ PASS`, and an ESC sequence recoloured the lines after it.
- **Seven commands `cotctl` suggests copy as printed into a POSIX shell, such as bash or zsh**: each value is quoted where that shell would read it otherwise — `'qa prod'`, where they printed `qa prod`. Windows `cmd.exe` reads those quotes as part of the value.
- **`--legacy-replace-workflows` no longer says it wipes every field the YAML leaves out.** Its `--help`, its warning on stderr and its refusal of a `partial: true` Workflow now say what it writes: a field the YAML leaves out that a create fills in is sent with that default instead of the stored value — permission lists, bots, survey triggers, card labels and `requiredSurvey` come out empty, among others — while the other fields it leaves out are kept, and so is every state machine and state. What the flag writes is unchanged.
- **The `validate --workflow` check on a StartForm's Manager permissions says which field it reads and what it expects**: a failing form holds none of the Manager role's permissions with the Workflow's prefix in `permissionsV2`. It said `missing Manager permissions`, so a form naming the Manager AccessRole in `permissions`, which the check does not read, failed with no hint.
- **A data-loss advisory that names a kind's own apply command, such as `workflows apply`, stops `apply` too**, with `-f` or `--dir`, since the check runs before the YAML is read. `COTCTL-2026-001` names both, so nothing changes for it.

### Docs

- **The skills embedded in the CLI describe 0.18.0.** They describe an update by what it keeps, refuses and shows, and say where that depends on the backend; `cotctl-apply` lists the error codes the server answers an update with, each with what it means and what to do. They also correct earlier guidance: the server stores no visibility flag for a PropertyType, so an update that writes `hidden: true` without a `viewPermissions` list hides the type; a Workflow's `cardLabels` are the webclient's Tags 1 to 5, and each slot holds a PropertyType code; a list of files stored with `arrayMax: null` hides the upload button; on COTLang v2 the `src` of a `CCJS` stage is split on `|` as an `ESMCode` one is; and `cotctl` sends a Bot's `parametrizedBot.version` as written, so a Bot created without one runs on COTLang v2. Installed skills take this from the first command after the update, unless edited; `cotctl skills update --force` replaces those too.
- **`cotctl release-notes` corrects two earlier notes.** `cotctl release-notes 0.16.0` prints the corrected 0.16.0 note, under a line dated 2026-11-23: it no longer says how an update reaches the server, and what 0.16.0 does is unchanged. `0.17.0-C5` now lists everything `--legacy-replace-workflows` replaces when the YAML leaves it out, and `0.17.0-C6` names the exit code of a `taskExportPermissions` code no AccessRole grants, `2`.
- **A CI login does not need `--allow-unverified-company` on most environments, contrary to what the 0.12.0 notes said.** The company check reads a route that needs an authenticated token and no permission, so no token is refused it for its permissions. It cannot conclude only when that request fails or its answer names no subdomain; that is when `--allow-unverified-company` keeps a run without a terminal from stopping, at the cost of a company label nothing verified.

### Migration

1. **Install 0.18.0** — `npm install -g @cotctl/cli@0.18.0`, or `cotctl update`. On 0.16.0 and 0.17.0, `apply` and `surveys apply` exit `5` until you do. In CI, move the pinned version on purpose, after reading the breaking changes above.
2. **Write back the Survey values an earlier re-apply erased** — `hideEmpty`, `skipCodeValidation`, `symbolizes` and `textAlign` on questions, in a raw-format YAML or from a raw export taken before the loss; and a `min` or `max` of `null` that was written as the type's default, as `min: null` or `max: null` in a simplified YAML, since the raw format takes no `null`.
3. **Export again the Surveys you exported before 0.18.0** before re-applying them, and leave out a `min: null` or `max: null` you wrote to get the default.
4. **Run `validate --dir` over your Survey directories** and fix what it refuses: table text columns above 1000, `min` and `max` values the server refuses, malformed `options` and `property` filters, options without a `label`, and, in the raw format, exec buttons and `exec.filter.filter` scripts the server refuses.
5. **In Workflow YAML**, remove `isActive: false` from states that should stay active; declare `isActive` on the deactivated states, SLAs and state machines you name; make every `initialState` name one of its states; write permission codes an AccessRole grants; and keep bots' `maxIterations` at `10000` or less.
6. **In Schedule YAML**, write a path in each `cotalker` hook, or switch the hook to `api: url`; grant `admin-schedules-write` to the profiles that apply Schedules; and dry-run an older YAML before re-applying it.
7. **In PropertyType and Property YAML**, write list bounds as whole numbers, 0 or more, only on list nodes; and stop naming a Property that the same file or directory deactivates.
8. **In pipelines and agents that run without a terminal**, pass the flags the errors name instead of piping an answer into `cotctl`.
9. **If a pipeline exports every User**, export system Users by their email, and adjust the permissions of the export file if others read it.
10. **Re-check every branch on `$?`** against the table in *Exit codes*.
11. **To bring the rest of a repository's YAML up to date**, use the `cotctl-upgrade` skill, or read `cotctl release-notes --since <the version you upgraded from>`.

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

_Edited on 2026-11-28: corrected when a CI login needs `--yes` and `--allow-unverified-company`. What 0.12.0 does is unchanged._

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

  A CI run that overwrites an existing profile also needs `--yes`. `--allow-unverified-company` is needed only when the company check cannot conclude — when its read-back of the token's company fails or names no subdomain — and `--yes` deliberately does not answer that one.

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
