---
title: CI/CD pipelines
sidebar_label: CI/CD
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/{apply,surveys,properties,workflows}.ts @ a9168d68 (2026-10-23) -->
<!-- the pinned version and the Skills step: repositories/cotctl/src/lib/skills-refresh.ts, docs/advanced-configuration.md @ acc260a9 (2026-11-14) -->
<!-- 0.19.0 (write permission, validate's credential and kinds, apply -f's kinds, the exit codes of routines test, the script-bot refusal, the codes that moved): repositories/cotctl/src/commands/{apply,validate,routines}.ts, src/lib/{write-access,write-permissions,kind-applier,apply-helpers,partial-workflow,validate-remote,env-credentials,routine-verdict,routine-test-report}.ts, CHANGELOG.md @ 6eac7798 (2026-12-22) -->

Everything `cotctl` does on your laptop, it can do unattended in a pipeline. Running it in CI/CD is what turns "a partner deploys changes by hand" into "changes are validated and deployed automatically on every merge" — repeatable, reviewable, and not dependent on anyone remembering the steps. This page shows the recommended shape and, importantly, how to handle credentials safely.

## The recommended pipeline shape

A good `cotctl` pipeline mirrors the manual workflow: **validate on every change, apply on merge.**

1. **On a pull request** — run `cotctl validate --dir` (offline, no credentials needed). This catches schema and cross-reference errors before review — since 0.19.0 for every kind `apply --dir` applies, Routine, SLA, Schedule, Bot and Webhook included (see [validate](./commands/validate.md#kinds)).
2. **On merge to your main branch** — run `cotctl apply --dir -c <profile>` against the target environment, optionally preceded by a `--dry-run`. Since 0.19.0 that dry run needs a token that can write what it previews: see [The token must be able to write](#the-token-must-be-able-to-write).

Because every apply is idempotent, re-running the deploy is always safe.

## Handling credentials safely

This is the part to get right. In a pipeline there's no browser to log in with, so you authenticate non-interactively — but **you never put a token in your repository**.

<div className="alert alert--primary">

**The rule: secrets live in your CI provider, never in code.** Store the credentials as encrypted CI secrets (GitHub Actions secrets, GitLab CI variables, etc.) and read them from environment variables at runtime. Never commit a token, and never paste one into a YAML or script that's checked in.

</div>

Both `cotctl login` (browser) and `cotctl login --no-browser` (email/password) are **interactive** — they open a browser or prompt for credentials — so they aren't suitable for an unattended job on their own. You authenticate with a **pre-generated API token** instead, and since **0.12.0** there are two ways to hand it over.

### The recommended way: an environment credential

Export the token and the environment's API URL, and `cotctl` runs with no profile at all:

```bash
export COTCTL_TOKEN="$CI_COTCTL_TOKEN"
export COTCTL_API_URL="https://www.cotalker.com"

cotctl apply --dir config/ --yes
```

There is no `login` step and no `-c` flag. **Nothing is written to disk** — the configuration is built in memory for that run — and the company comes from the token itself, so it cannot disagree with the credential.

Add `COTCTL_COMPANY_ID` to assert which company the job expects. A token belonging to another one stops the run before anything is sent, naming both ids, and exits non-zero — `2` or `1` depending on the command (see [Authentication](./authentication.md#company-mismatch-exit-codes)), so test for non-zero. On a job that can write, this is worth the one line:

```bash
export COTCTL_COMPANY_ID="64a1b2c3d4e5f6a7b8c9d0e1"
```

An expired or rejected token stops the run and names the variable. `cotctl` never re-authenticates from the environment and never writes your token into a profile, so a pipeline fails loudly instead of quietly continuing as somebody else.

### The other way: write a profile with `--token`

Use this when a single job addresses **several companies**, which an environment credential cannot do — it carries one token, so it carries one company. `cotctl login --token` registers a pre-generated token as a named profile with no terminal attached:

```bash
echo "$CI_COTCTL_TOKEN" | cotctl login \
  --url https://web.cotalker.com \
  --subdomain acme \
  --profile acme \
  --token - \
  --yes
```

Three details that decide whether this works in a real job:

- **Pipe the token in; do not pass it as a value.** `--token -` reads standard input, and `--token @<path>` reads a file. A bare `--token <jwt>` puts the secret in the process arguments, where any process on the same host can read it — and a CI provider masks its own log, not the process table.
- **`--yes` is required.** Without a terminal, the profile-overwrite guard fails instead of waiting for an answer that cannot arrive.
- **`--allow-unverified-company` is rarely needed.** The company check reads `GET /api/companies/:id`, which takes an authenticated token and no permission, so no token is refused it for its permissions. Add the flag only where that request fails or answers no company — the one case where the check cannot conclude, and `--yes` deliberately does not answer it — at the cost of a company label nothing verified. (The 0.12.0 notes said it was usually required; it is not.)

**Without a terminal, a question fails at once** (0.18.0+). Every command that asks — every apply and `deactivate`, `schedules activate` and `deactivate`, `routines test`, `profile delete`, `mcp install` and `remove`, `skills install` and `uninstall --all`, and `login` — asks only when stdin, stdout and stderr are terminals and `CI` is unset, empty, or `0`, `false` or `no`. Anywhere else, a run that reaches a question sends nothing for what it would have asked about, exits `1` (`2` when the same apply already refused a document as invalid input), and names the flag that goes on without one: `-y`, or `--dry-run` for an apply; `--no-mcp` for `skills install` and `skills uninstall --all`; `--token @<path>` or `--token -` for `login`. An answer piped into stdin (`echo y | cotctl …`) is no longer taken for one, and a run whose output is piped or redirected (`| tee`, `> file`, `--json | jq`) counts as having no terminal: pass the flag the error names.

`routines test --context -` (0.19.0+) reads a Routine's context from stdin, so a pipe always leaves it without a terminal to confirm the run on: without `-y` or `--dry-run` it exits `1` before reading stdin. Add `-y` once a person has approved the run, which acts on real records — see [routines test](./commands/routines-test.md#the-context).

<div className="alert alert--warning">

**Do not name that CI secret `COTCTL_TOKEN`.** The name is reserved as an environment credential, so exporting it changes the behaviour of every later command that omits `-c` — including the ones you meant to run against a different profile.

</div>

### The token must be able to write

**Since 0.19.0, a document the token cannot write is refused before anything is written, with exit `1` — by `--dry-run`, by `validate --remote` and by the apply alike.** A read-only ApiToken used to pass the dry run, which announced `Would UPDATE` and exited `0`, and then fail the apply with a `403`. Now the dry run fails, and the message names the missing permission and what limits the token:

```
the token lacks admin-surveys-write, which this write needs. No AccessRole of its User grants it: ask an admin for one that does, or use another profile.
```

For an ApiToken with its own list of permissions, the message says that either that list or its User's AccessRoles may be what limits it. Three more things a pipeline may notice:

- **A document that would change nothing is refused too**, where the dry run read `No changes` and the apply `unchanged`. A Workflow needs `admin-groups-write` only when the apply creates its Group or changes it.
- **`apply --dir` checks the whole directory first**, so a kind the token cannot write stops the run before any other kind is written; `--continue-on-error` still applies the rest. The deactivation of an SLA and the update of a Schedule are checked when their turn comes.
- **Under `--json`**, such a document's `error` has the type `WritePermission`, with `permission` and `limitedBy`, where a `403` came as `ApplyError`. `validate --remote` reports it as `R9`.

A Webhook, and the create of a Schedule, need no write permission. So the pull-request job, which runs `validate` without `--remote`, still needs no token at all; a job that runs `--dry-run` or `validate --remote` needs one that holds the write permission of every kind it applies — the list is in [apply](./commands/apply.md#write-permission). When `cotctl` cannot read what the token may write, it goes on with a warning tagged `[write-check: …]`, and the server still enforces its permissions (see [apply](./commands/apply.md#write-check)).

## A worked example (GitHub Actions)

This workflow validates on pull requests and deploys on pushes to `main`. The credentials come entirely from repository secrets:

```yaml
name: Deploy Cotalker config

on:
  pull_request:
  push:
    branches: [main]

env:
  COTCTL_NO_UPDATE_CHECK: '1'   # both jobs: no update notice

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm install -g @cotctl/cli@0.19.0
      # Offline — no credentials required
      - run: cotctl validate --dir config/

  deploy:
    if: github.ref == 'refs/heads/main'
    needs: validate
    runs-on: ubuntu-latest
    env:
      COTCTL_TOKEN: ${{ secrets.COTCTL_API_TOKEN }}
      COTCTL_API_URL: https://www.cotalker.com
      COTCTL_COMPANY_ID: ${{ vars.COTCTL_COMPANY_ID }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm install -g @cotctl/cli@0.19.0
      - run: cotctl apply --dir config/ -y
```

Two things to notice. There is **no login step** — the environment credential is the whole of the authentication, and `-c` is absent because the company comes from the token. And `cotctl apply ... -y` skips the interactive confirmation prompts, which is exactly what you want in an unattended job.

`COTCTL_COMPANY_ID` is a plain variable rather than a secret: a company id is not sensitive, and keeping it visible is the point — it is the line a reviewer reads to see which environment this job deploys to.

Both jobs install a **pinned** version, so the version that runs is the one the workflow names — without a terminal `cotctl` never installs an update on its own; the pin is what keeps `npm install` from picking up a newer release. The workflow-level `COTCTL_NO_UPDATE_CHECK` removes the version notice, and keeps a runner that has a terminal but no `CI` variable from ever being offered an update. From 0.16.0 it does not remove the lookup itself, which also brings the [data-loss advisories](./commands/update.md#data-loss-advisories): even the "offline" validate job queries npm once per job on a runner that starts with an empty home directory. See [New cotctl versions in a pipeline](#new-cotctl-versions-in-a-pipeline).

## The CI-oriented flags, and where they live

Most of the flags that make an apply *pipeline-friendly* used to live only on the **entity-scoped** applies. Since **0.14.0** the unified `cotctl apply` has caught up on all but one:

| Flag | On | What it does |
|---|---|---|
| `--json` | `surveys`, `properties`, `workflows` and — new in 0.14.0 — `schedules apply`, and `apply --dir` | Emits results as JSON, one object per line, to stdout. `apply -f` refuses it |
| `--quiet` / `-q` | those, plus `bots` / `routines` / `webhooks apply` and the unified `apply` | Suppresses the advisory warnings on stderr. On `surveys`, `properties`, `workflows` and `webhooks apply` it also drops the `would-create` / `would-update` lines; on the unified `apply`, the per-field diff of a `--dry-run` (the result lines still print). Errors still surface, and **so does every destructive finding** |
| `--diff <off\|compact\|verbose>` | `surveys`, `properties`, `workflows apply` and — new in 0.14.0 — the unified `apply`, `-f` or `--dir` | How much per-field diff a `--dry-run` prints (default `compact`) |
| `--fail-on-destructive` | `surveys apply`, `properties apply`, `workflows apply` **only** | Exits `2` when a `--dry-run` finds a `danger` finding |

`--fail-on-destructive` acts only together with `--dry-run`, and only on a **`danger`** finding: a permission list emptied whole and — since 0.14.0 — the questions a survey update would deactivate, or, where the server merges the update (0.18.0+), remove from the survey; since 0.18.0 also a question the server's dry run announces it removes that `cotctl` did not predict; and since 0.19.0, on a backend that keeps a table's removed columns (`release-5.13.8` or later), a saved `table` column the update removes or a removed one it restores. A `warn` finding never changes the exit code, which is why the flag never changes it on `properties apply`: every finding a property can raise is a warning.

<div className="alert alert--warning">

**The gate is all or nothing.** It cannot accept one finding and keep failing on the rest, so a question you remove on purpose fails it too: check the question the gated dry run names, then apply — a real apply ignores the flag. And an **unmodified export made with 0.13.0 or earlier can fail it**: that export could leave a survey's real question out, so applying it deactivates the question. Re-export with 0.14.0 first.

</div>

The unified `apply` prints the destructive findings in a dry run too, since 0.14.0, but has no `--fail-on-destructive`. So a strict per-resource gate still uses the scoped form:

```bash
# Fail the job if deploying this workflow would destroy anything
cotctl workflows apply -f workflow.yaml -c acme --dry-run --fail-on-destructive
```

A common pattern is: gate each sensitive kind with a scoped `--dry-run --fail-on-destructive`, then deploy the whole set with `apply --dir`.

## Exit codes

`cotctl` maps outcomes to these exit codes. `6`, `7` and `8` come only from `routines test --wait`:

| Code | Meaning |
|---|---|
| `0` | Success — including a clean `--dry-run`, and a prompt answered no with nothing wrong in the run (`login` exits `1` there; `routines test` asks for the code typed back, asks again on any other answer, and exits `1` when cancelled) |
| `1` | The default failure code: an API error, a missing file or profile, a Ctrl-C at a prompt, a document the token cannot write (0.19.0+), and any validation failure not covered by `2` |
| `2` | One of three: a pre-apply **validation refusal** (what was refused was not sent, though other documents of the same run may have been), an **export refusal** (the survey could not be modelled), or a `danger` finding under `--fail-on-destructive` |
| `3` | **Partial apply** — part of the apply was written and the run failed afterwards: resources a Workflow created, or a schedule whose cron an update stopped and whose relaunch failed |
| `5` | **Stopped by a data-loss advisory** (since 0.16.0) — a published advisory names this `cotctl` version and this command, so the command did not run, `--dry-run` included. Update `cotctl` and run it again; see [Data-loss advisories](./commands/update.md#data-loss-advisories) |
| `6` | **The tested run failed** (`routines test --wait`, 0.19.0+) — its log shows an `ERROR` that stopped the run, or under `--strict` any stage that ended in `ERROR`; or, with no log, its Schedule ended as `error` or `canceled` |
| `7` | **The wait ended first** (`routines test --wait`, 0.19.0+) — at `--timeout`, 5 minutes by default, or on a Ctrl-C, before the run was seen to finish. It may still be going: do not launch it again |
| `8` | **The result is unknown** (`routines test --wait`, 0.19.0+) — the run finished, and its log does not tell whether it failed |

`cotctl logs`, which writes nothing to Cotalker, gives `3` its own meaning and adds `4`: `3` when some requested log was not delivered, and `4` when the environment's backend has no log reader yet. See [logs](./commands/logs.md#exit-codes).

`cotctl routines test` reads `0`, `1` and `2` its own way too (0.19.0+). `0`: the test was launched — with `--wait`, the run finished and its log shows no `ERROR` that stopped it, nor, under `--strict`, any stage in `ERROR`. `1`: a failure, a cancelled confirmation, a `-f` or `--context` file it cannot read, or `--context -` without `-y` or `--dry-run`. `2`: it refused and launched nothing — a flag, what the `-f` file holds, the `--context`, 3 or more of your tests still in flight, a problem its checks found under `--fail-on-checks` or, with `--wait`, a result it would not be able to read: a user without `admin-schedules-read`, or a backend older than `release-5.13.0`, which does not serve the log. **An exit `1` after the launch may leave a run behind**: the message says so and prints the command that looks for it — run that before launching again. See [routines test](./commands/routines-test.md#exit-codes) and [An exit 1 after the launch](./commands/routines-test.md#an-exit-1-after-the-launch).

<div className="alert alert--warning">

**`2` carries three unrelated meanings, and none of them is applied uniformly across commands.** Inside one command the code is unambiguous, and that is the case a script is usually in. Across commands it is not: a pipeline that runs `apply` and `surveys export` and branches on a shared `$?` learns that *something* was refused, not whether anything was written. **Pin the exact command, or read the message** — do not carry one command's meaning of `2` over to the next.

</div>

<div className="alert alert--info">

**0.19.0 changed several codes.** If your pipeline tests for specific values, check it against the list below.

- **A document the token cannot write** exits `1` before anything is written, from `--dry-run`, `validate --remote` and the apply alike — where a read-only token's dry run exited `0` — and so does such a document that would change nothing. See [The token must be able to write](#the-token-must-be-able-to-write).
- **`validate --remote` exits `1` when its credential does not work** — a rejected or expired token, a `-c` profile that does not exist, an invalid `COTCTL_TOKEN`, or one of `COTCTL_TOKEN` and `COTCTL_API_URL` without the other — where a document it had nothing to look up for, such as an AccessRole, a JobTitle or a User, read `is valid` and exited `0`. The exception is a file or a directory that holds only Webhooks and Schedules: those kinds need no write permission, so nothing is sent, and a token the server would reject — an expired one included — or a `-c` profile that does not exist goes unnoticed; an invalid `COTCTL_TOKEN`, or one of `COTCTL_TOKEN` and `COTCTL_API_URL` without the other, still exits `1`. Given none of `-c`, `COTCTL_TOKEN` and `COTCTL_API_URL`, it still passes a document it has nothing to look up for. See [validate](./commands/validate.md#remote-credential).
- **The kinds.** `validate -f` and `validate --dir` check Routine, Sla, Schedule, Bot and Webhook documents and exit `0` when they are valid, where they failed them as an unrecognized kind with `1`; `apply -f` applies them, where it exited `1` with `Unknown kind`. A misspelt or empty `kind` makes `apply --dir` write nothing and exit `1` — with `--continue-on-error` it reports that file and applies the others — where it skipped the file and exited `0`. A document with no `kind` is skipped with a warning by `validate --dir`, as `apply --dir` skips it, where it failed the run with `1`. See [apply](./commands/apply.md#unknown-or-missing-kind).
- **An unquoted integer a number cannot hold exactly**, such as `9007199254740993`, makes every command exit `1` before any request, where `validate` exited `0`, a Survey create `2`, and the other applies sent a rounded number. See [Troubleshooting](./troubleshooting.md#inexact-integer).
- **The version check of an update.** Where the backend checks versions, behind a proxy that compresses its answers, an update that finds the entity changed since `cotctl` read it saves nothing and exits `1` with `VERSION_MISMATCH` (`3` when a Workflow apply had already created part of the Workflow), where it overwrote that change and exited `0`; two writes of one apply to the same entity no longer fail with it when nobody else changed the entity (`1` → `0`).
- **`routines test`**: 3 or more of your tests in flight (now `2`, nothing launched — `--allow-over-limit` skips the check); a launch whose answer names no Schedule (`0` → `1`); a Ctrl-C while it launches (now `1`, where the signal ended the process — `130` in most shells); a `COTCTL_COMPANY_ID` mismatch (`1` → `2`); neither a code nor `-f` (`1` → `2`); a `--context` it refuses (`2` even when no Routine is stored under the code, where that exited `1`); and `--wait` adds `6`, `7` and `8`.
- **A Ctrl-C or Ctrl-D at a prompt of `login`** — the `Email:` of `--no-browser`, `Overwrite?` and the unverified company label — **or of `profile delete`** (`0` → `1`). See [login](./commands/login-logout.md#overwriting-an-existing-profile) and [profile](./commands/profiles.md#cotctl-profile-delete).
- **Bots**: a YAML that declares `commands: []`, or a new Bot that leaves `commands` out, is refused with `2` before anything is sent — where a dry run exited `0` and `bots apply` without a terminal `1` — except under `apply --dir -y`, which refuses it when the Bot's turn comes; a pinned `id` that renames a Bot to a name another Bot holds (`1` → `2`).
- **A Routine's `body.version`** other than `"v1"`, `"v2"` or `"v3"`, on a create or on an update that changes it, is refused with `2` before anything is sent, where a create's dry run exited `0` and every other run `1`.
- **Survey permissions**: `validate --remote` checks a Survey's `permissions` and `permissionsV2` (`0` → `1` where the apply would refuse them); a `permissionsV2` code only inactive AccessRoles grant, in a list the apply writes, is refused with `2`; a `permissionsV2` left as stored applies, with a warning per code no active AccessRole grants (`2` → `0`).
- **Workflows**: in a complete Workflow, a transition whose `target` is none of its state machine's states, or a `canChange: survey` without its Survey, fails `validate` and every dry run with `1`, and the apply writes nothing, where all exited `0` and the apply stored it; a transition to a deactivated state the YAML leaves out (`2` → `1`); a state the apply would create on a Property of another PropertyType than its state machine's, or on a deactivated Property, exits `1` before the Workflow's first write (with `apply --dir --yes`, which has no preview, the directory's PropertyTypes and Properties are written first), where the apply exited `3` or `1` after writing what came before it and its dry run `0`; a stored state the YAML reactivates with `isActive: true` on a deactivated Property exits `1` before the Workflow's first write, from the apply and its dry run alike, and fails `validate --remote` under `R5` in a complete Workflow — under `--dir`, unless the directory declares that Property without `isActive` — where the apply wrote it and exited `0`, its dry run exited `0` and `validate --remote` passed it, and a `partial: true` fragment that left out the state's `type` exited `2` with nothing written (see [Troubleshooting](./troubleshooting.md#state-reactivated-on-deactivated-property)); a `partial: true` fragment that names a deactivated state without its `type` applies and exits `0`, its dry run included, with `isActive: true` — `1` on a deactivated Property, as above — or `isActive: false`, where both exited `2`.
- **A saved `table` column a YAML leaves out**, on a backend that keeps a table's removed columns (`release-5.13.8` or later), is removed after a count, where it was refused with `2`: under `-y` or `apply --dir` the apply goes through. Its removal, and a restore of a removed column, are `danger` findings, so `surveys apply --dry-run --fail-on-destructive` exits `2` on them; a count that fails exits `1`. An older backend still refuses the removal with `2`.
- **Tags**: a Survey tag stored as `bot_command` fails `validate` (`1`) and every apply (`2`); a PropertyType `tags` list the server would refuse, which was ignored, fails `validate`, the dry run and the apply (`1`, or `2` from a `partial: true` apply).

**0.18.0 changed several codes.** A data-loss advisory (`COTCTL-2026-002`) stops `apply` and `surveys apply` on 0.16.0 and 0.17.0 with `5`, so a job pinned to either version stops at its first apply: pin 0.18.0 or later. Among the other moves: a Schedule hook with `api: cotalker` and an absolute URL (`0` → `2`), and one with a path (`2` → `0`); a Workflow permission code no AccessRole grants (`--dry-run` `1` → `2`, and an apply under `-y` that sent it now stops with `2`); a bot whose `maxIterations` is above what the webclient's bot builder saves — `10000`, or a higher value the bot already stores (now `2`, every kind with a bot); every refusal of a `partial: true` Workflow or PropertyType (`1` → `2`); a Workflow whose state names a Property that does not exist (`3` → `1`, refused before its first write); a deactivated state or SLA named without `isActive` (`1` → `2`, before any write); a `table` text column above 1000 characters, a `min` or `max` the server refuses, and a raw `exec.filter.filter` that does not parse (`validate` `1`, every apply `2`, where the apply used to fail at the server); `slas get` and `slas export` on an inactive workflow (`1` → `0`), `slas apply` there (`2` → written); a 401 while `slas list` or `slas apply` reads a workflow (`0` or `2` → `1`); `schedules list -l` with anything but a positive integer, and its `COTCTL_COMPANY_ID` mismatch (now `2`); a Schedule update from a profile without `admin-schedules-write`, where the backend enforces it (`0` → `1`, its `--dry-run` included); and a Ctrl-C at a prompt of `routines test`, `mcp install`, `mcp remove`, `skills install`, `skills uninstall` or the late overwrite prompt of `login` (now `1`). Without a terminal, a command that needs an answer now fails at once instead of waiting.

**0.17.0 changed a few codes.** `validate` with `--skip-semantic-validation` on a file or directory holding a kind other than Survey exits `1`, where `validate -f` ignored the flag; a `table` text column whose `min` is above its `max` fails `validate` (`1`) and every apply (`2`, `--dry-run` included); `skills install` and `skills uninstall --all` exit `1` where a newer `cotctl` wrote the scope's record. A step that searches stderr for `[cotctl deprecation]` stops matching: the warnings now contain `(cotctl release-notes `.

**0.16.0 changed a few codes.** A command a [data-loss advisory](./commands/update.md#data-loss-advisories) names exits `5` without running; a `partial: true` Workflow the merge refuses exits `2` from `workflows apply`, `apply -f` and `apply --dir` (`1` → `2`), as a `partial: true` Bot, Routine, SLA or Schedule already did; `slas apply` and `apply --dir` exit `0` on an SLA they created or updated, where every SLA write ended in `1` since 0.12.0 — and `apply --dir` without `--continue-on-error` stopped there, so the files after the first SLA file were never applied: review them, or run the same `apply --dir --dry-run`, before the first run on 0.16.0; `validate --remote` exits `1` on a Survey a Workflow names that the server does not have, as `apply --dry-run` already did; `logs get --parts stage:<key>` exits `1` for a log without that stage (`0` → `1`); and a `COTCTL_COMPANY_ID` mismatch exits `2` from `schedules logs`, `webhooks list` and `webhooks logs` (`1` → `2`). A `-l` that is not a positive integer on `schedules logs`, `webhooks list` and `webhooks logs` now exits `2` before any request.

**0.14.0 changed several codes.** If your pipeline tests for specific values, check it against the list below. Among the moves: a survey refusal from `surveys apply` or `apply -f` (`1` → `2`); an SLA or schedule refusal (`1` → `2`); a partial workflow apply from `apply -f` (`1` → `3`); a Workflow naming a Survey the server lacks (`3` → `1`, refused before its first write); `bots apply --dry-run` on a runtime failure (`2` → `1`); `apply --dir` without `-y` when its preview finds an error (now exits with that error's code, writing nothing); `apply --dir` for a document its own apply command refuses with `2` (`1` → `2`, even after `--continue-on-error` applied the rest); a batch that declares a resource twice (now `2`, where the last document used to win); `users` / `jobtitles apply` on an inactive record whose YAML omits `isActive` (`2` → `0`, and the rest of the YAML is now written); `bots`, `routines`, `users` and `jobtitles apply` on a failure that refuses nothing in the YAML, such as a catalog that cannot be read (`2` → `1`); a system JobTitle code typed back wrong at its prompt in `jobtitles apply` or `apply -f` (`2` → `0`, cancelled like a declined prompt; `apply --dir` stops there with `1`); and a Workflow state machine reusing a deactivated one's `code` (now `2`, before anything is written).

</div>

### Which refusals exit `2`

A kind gets the **same code from its own command as from `cotctl apply`**:

- **Survey, User and JobTitle** exit `2` for what they check before writing — schema, references, a renamed code — through `apply -f` as through `surveys`, `users` and `jobtitles apply`. A check the server keeps them from making (a pinned User `id` it fails to look up, a JobTitle it fails to read) exits `1`.
- **AccessRole, PropertyType, Property and Workflow** exit `1` for theirs, through `apply -f` as through `roles`, `property-types`, `properties` and `workflows apply`. These exit `2` instead: a Workflow state machine whose `code` a deactivated state machine holds, which every command refuses; a refusal of a `partial: true` Workflow (since 0.16.0 for the merge's, since 0.18.0 for the others) or PropertyType (since 0.18.0); and, since 0.18.0, a Workflow permission code no AccessRole grants, a deactivated state named without `isActive`, and a bot whose `maxIterations` is above `10000` or the higher value it already stores. Some refusals of a `partial: true` document keep the `1` they have without the marker. Among them: a write the token cannot make and, for a Workflow, a script-executing stage without `--allow-script-bots` or a reference the apply looks up on the server — a PropertyType, Property or Survey not found, a new state's Property of another PropertyType or deactivated, or a deactivated Property a stored state is reactivated on, whether the fragment writes the state's `type` or not.
- **Webhook, Routine, Bot, SLA and Schedule** exit `2` from their own commands for what the YAML gets wrong: the schema, an SLA whose state machine or states don't resolve, a schedule's invalid `cron`, a bot version or routine the catalog doesn't have. A catalog that cannot be read exits `1`. Since 0.19.0 `apply -f` takes these kinds too, and sends what `apply --dir` sends for the same document; before, it exited `1` with `Unknown kind`.
- **A document the token cannot write** (0.19.0+) exits `1`, whatever its kind and whichever command applies it, dry runs and `validate --remote` included. See [The token must be able to write](#the-token-must-be-able-to-write).
- **`cotctl validate` exits `1` for a validation failure, not `2`** — which surprises most people wiring up their first gate, because `validate` is the command whose whole job is validation.

Four refusals cross the kinds: **an `id` that is not a 24-character hex ObjectId** (since 0.15.0) exits with the kind's own code — `2` for a User or Survey, `1` for an AccessRole, Property, PropertyType or Workflow — dry runs included; **a batch that declares a resource twice** exits `2` from every apply; **a bot stage missing a `data` entry its bot type requires** exits `2` from every command that writes stages, `workflows apply` included; and **a `partial` key no command reads** exits `2` from `apply -f` but `1` from `roles`, `property-types`, `properties` and `workflows apply`.

**`apply --dir` gives each document the code its own command gives it**, and exits with the first of `3`, `2`, `1` it met — even after `--continue-on-error` applied the other files. A file it cannot read at all (a YAML syntax error, an unreadable `file://` reference, a refused `partial` key) exits `1` — and so, since 0.19.0, does a file holding an integer a number cannot hold exactly, or a `kind` `cotctl` does not know.

### `2` from `surveys export` is the odd one

It is not a pre-apply signal at all: `surveys export` exits `2` when the simplified format cannot model the survey, and nothing was ever going to be mutated, because the run is a read.

Read inside that command, though, it is unambiguous and it is actionable. It has exactly one meaning — *this survey cannot be expressed in the simplified format* — and exactly one answer: re-run with `--format raw`, which exports the survey in its stored shape (see [Export & import](./commands/export-import.md)). A script wrapping `surveys export` can branch on `2` and retry without reading the message. (An unknown `--format` value is not that: since 0.14.0 it exits `1` before anything is read.)

### One failure whose code depends on the command you entered through

An inconsistency in the current implementation, not a design. Pin the exact command in a script rather than relying on the code alone.

**Script-bot refusal** — the YAML declares a `PBScript`, `CCJS` or `ESMCode` stage without `--allow-script-bots`. Same refusal and, but for `routines test -f`, the same message — two codes:

| Command | Exit |
|---|---|
| `cotctl bots apply` | `2` |
| `cotctl routines apply` | `2` |
| `cotctl slas apply` | `1` |
| `cotctl schedules apply` | `1` |
| `cotctl workflows apply` | `1` |
| `cotctl apply -f` | the document's own command: `2` for a Bot or a Routine, `1` otherwise. Before 0.19.0 it refused a Bot or a Routine file with `Unknown kind` and exit `1` |
| `cotctl apply --dir` | the document's own command: `2` for a Bot or a Routine, `1` otherwise |
| `cotctl routines test -f` (0.19.0+) | `2`, nothing launched: `Refusing to test: …` |

**A partial apply** no longer depends on the entry point: since 0.14.0 a workflow left half-applied exits `3` from `apply -f`, `apply --dir` and `workflows apply -f` alike — `--rollback` included, since what it deactivates stays on the server, inactive — and a schedule whose cron relaunch failed exits `3` from `schedules apply` and `apply --dir`. What `--rollback` deactivated is reported as `rolled back — created, then deactivated` (`[rolled-back]` under `--dir`, `"action": "rolled-back"` under `--json`), not as created.

## stdout vs. stderr

`cotctl` keeps the two streams disciplined so your pipeline can parse output reliably:

- **stdout** carries the result — the human table, or, under `--json`, the JSON-Lines payload and nothing else. When you pass `--json`, the human banner is suppressed so stdout stays machine-parseable.
- **stderr** carries warnings, progress notes, and prompts. Since 0.14.0 that includes the confirmation prompt and `Apply cancelled.` under `--json` (`surveys`, `workflows`, `properties` and `schedules apply`, and `apply --dir`), so a run without `-y` no longer mixes them into the JSON lines.

So the safe pattern in CI is to **capture stdout for parsing and let stderr flow to the log**:

```bash
cotctl workflows apply -f workflow.yaml -c acme --dry-run --json > result.jsonl
# parse result.jsonl; warnings and progress already went to the job log via stderr
```

## Token lifetime in CI

**An ApiToken does not expire from disuse.** It carries its own expiry date, set when it was issued — or none at all, for a token issued from the webclient's ApiTokens panel — and a pipeline that runs once a quarter is as valid as one that runs hourly. The "7 days of inactivity" rule belongs to the browser session a person logs in with, not to the token a pipeline uses.

What that means in practice: an ApiToken that has an expiry date expires on a date somebody chose, and nothing warns you as it approaches. **Record when each one expires and rotate it before that date** — a pipeline whose only credential has lapsed fails on its next run, which is usually the run you needed.

`cotctl` tells you which token it is refusing: an expired environment credential stops the run naming `COTCTL_TOKEN` before the token is sent, and a `401` names the API URL it was sent to — usually a revoked token, or one from another environment than `COTCTL_API_URL`. The token must be an ApiToken: since 0.15.0 a `COTCTL_TOKEN` without a `type` claim of `api-token` is refused before any request, so replace a session JWT, or an ApiToken old enough to predate the claim, with a fresh ApiToken.

## New cotctl versions in a pipeline

From **0.14.0**, `cotctl` checks for a newer version before every command. In a pipeline that check never prompts and never installs anything: without a terminal, or with `CI` set to any value other than empty, `0`, `false` or `no` — and on any command run with `-y` — it writes a few `[cotctl]` lines to **stderr** (the versions, the release notes link for a breaking update, and the command to update with) and runs the command as usual. stdout is untouched, so `--json` output stays parseable. 0.14.0 is the first version with the check: a job still on 0.13.x never sees a notice.

Two settings make a job predictable:

- **Pin the version you install** — `npm install -g @cotctl/cli@<version>`, as the worked example does. An unpinned install picks up whatever is latest on the next run, breaking releases included: 0.14.0, for one, changed several exit codes a pipeline may branch on. Move the pin when you have read the release notes.
- **Set `COTCTL_NO_UPDATE_CHECK=1`** to turn the update notice off. Any value other than empty, `0`, `false` or `no` turns it off.

**From 0.16.0, one thing the variable does not turn off: [data-loss advisories](./commands/update.md#data-loss-advisories).** When a published advisory names the pinned version and a command the job runs, that command does not run — `--dry-run` included — and exits `5`, after naming the loss and the version that fixes it on stderr. The lookup that brings the advisories still runs at most once every 12 hours while `~/.cotctl` can be written — once per job on a runner that starts with an empty home directory — and waits up to 1.5 seconds where npm cannot be reached. A job that meets exit `5` moves its pin to the fixed version and runs again; to run the affected version anyway, set `COTCTL_ACCEPT_ADVISORY` to the id the message names (several ids separated by commas or spaces). A job pinned to a version before 0.16.0 never meets exit `5`: those versions do not read advisories.

**From 0.17.0, a job can find its checkout changed.** Before every command, `cotctl` brings the Claude Code Skills it installed up to its own version — globally and in the `.claude/skills/` of the working directory. A job whose checkout holds `cotctl` Skills under `.claude/skills/` — a repository that commits them, say — finds it changed after the first command of a new `cotctl` version: the Skills that version changes are rewritten, and `.cotctl-manifest.json` is written next to them even when none changed. `cotctl` names what it did in one `[cotctl]` line on stderr and runs the command as usual, but a later step that requires a clean tree fails. Set `COTCTL_NO_SKILLS_REFRESH=1` when a job must leave the checkout as it found it, such as one that commits what it finds. See [Skills](./skills.md#keeping-the-skills-in-step-with-cotctl).

To move a pinned job forward, change the pin. Outside a pipeline, `cotctl update` installs the latest version on demand — see [update](./commands/update.md).

## Use `--continue-on-error` deliberately

By default, a directory apply stops at the first failure — usually what you want, so a broken deploy halts loudly. Add `--continue-on-error` only when you intentionally want the remaining entities to apply despite one failing; the run still exits non-zero. It exists only on `apply --dir`: `apply -f` refuses it with exit `1`. In an unattended job, which runs with `-y`, the interactive preview never runs — see [apply](./commands/apply.md#one-preview-one-prompt) for what it changes when a person answers the prompt.

## See also

- [validate](./commands/validate.md) — the offline gate to run on every PR
- [apply](./commands/apply.md) — `--dir`, `--dry-run`, and `-y`
- [Authentication](./authentication.md) — how login and profiles work
