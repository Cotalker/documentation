---
title: routines test
sidebar_label: routines test
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/routines.ts, src/lib/routine-test-{context,report,wait}.ts, src/lib/routine-verdict.ts, src/lib/routine-static-checks.ts, src/lib/log-get.ts, src/resources/pbscript.resource.ts, docs/routines/{yaml-structure,multi-stage-builder}.md @ d49bd6bf (2026-12-17); follow-up commands: src/lib/shell-quote.ts @ a589a955 (2026-12-18); backend: repositories/backend-monorepo/packages/svc-core/server/api/v1/bot/bot.controller.ts, repositories/backend-monorepo/packages/svc-core/server/modules/scheduler/scheduler-api.ts, repositories/backend-monorepo/packages/lib-cotlang/src/functions/functions.main.ts @ 5e8eca2ea3 (release-5.13.8) -->

`cotctl routines test` runs a [Routine](../resources/routines.md) now, as the webclient's **Probar rutina** button does: a stored Routine by its `code`, or the Routine of a YAML file, as written and without saving it. With `--wait` it follows the run and tells from its log whether it failed, so a script, a CI job or an AI assistant can act on the exit code instead of reading the log by hand.

<div className="alert alert--info">

**New in 0.19.0:** `-f`, `--wait` and the exit codes `6`, `7` and `8`, `--json`, the [checks before the launch](#the-checks-before-the-launch) and `--fail-on-checks`, the [limit of 3 tests in flight](#tests-in-flight-the-limit-of-3), and `--context -`. Earlier versions took only a code, `--context <file>`, `--debug`, `--dry-run` and `-y`. Several exit codes and what `--context` reads changed too — see [What changed in 0.19.0](#what-changed-in-0190).

</div>

<div className="alert alert--warning">

**It runs for real.** The backend has no simulation mode: the test executes every stage it reaches, with its side effects — it sends messages, creates and changes Tasks, writes Properties, calls endpoints, and fires the automations those trigger. It runs as the user of the profile, with that user's permissions, not as a Workflow's bot user, so it does not show whether a bot user has the permissions the stages need. Run it in a testing Company, and pass `-y` only for a run a person has approved.

</div>

```bash
# A stored Routine, with a context, waiting for the result
cotctl routines test rutina_saludo_simple -c acme --context ctx.json --wait

# The Routine of a file, as written, without saving it
cotctl routines test -f rutina.yaml -c acme --wait

# The result on stderr, and each stage's status, in order, on stdout
cotctl routines test -f rutina.yaml -c acme --wait --stdout --parts results

# What would be sent, launching nothing
cotctl routines test rutina_saludo_simple -c acme --dry-run | jq .
```

## What it does, in order {#what-it-does-in-order}

1. **Reads what you gave it, before any request:** the flags, the `-f` file and the `--context`. A refusal here launches nothing and exits `2`; a file it cannot read, or a `-f` file that is not YAML, exits `1`.
2. **Reads the Routine:** the one stored under the code, or, with `-f`, what the file is [checked against](#testing-a-file--f).
3. **Checks the Routine against the context**, and prints on stderr a banner naming the user the test runs as — the profile's email, or its user id without one; with an [environment credential](../authentication.md), or a profile that does not record its user, it says `the user this credential belongs to` — and what the [checks](#the-checks-before-the-launch) found. A `--dry-run` stops here and prints the payload.
4. **Checks that the run's log can be read.** With `--wait`, a log it cannot read refuses the launch — with exit `2` for a user without `admin-schedules-read` or a backend without the log reader, and with exit `1` when the check itself fails any other way (the network, a `5xx`, a timeout); without `--wait`, a user who cannot read it only gets a warning.
5. **Counts your [tests in flight](#tests-in-flight-the-limit-of-3)**, unless `--allow-over-limit` is given.
6. **Asks you to type the Routine's `code`**, unless `-y` is given. With no terminal to ask on, it exits `1` and asks you to re-run with `-y` once a person has confirmed the run.
7. **Launches it.** The backend stores each test as a Schedule with `owner: TEST` and a code like `TEST_<userId>_<timestamp>`, which cotctl prints.
8. **Without `--wait`, it exits `0`** with the Schedule's code and the command that reads the run (`cotctl schedules logs <code>`). With `--wait`, it [follows the run](#waiting-for-the-result).

Steps 4 and 5 are two reads of 10 seconds at most each.

## Options {#options}

| Option | What it does | Default |
|---|---|---|
| `<code>` | The code of the stored Routine to test. Give it or `-f`, never both | — |
| `-f, --file <path>` | Test the Routine of this YAML file, as written and without saving it — see [Testing a file](#testing-a-file--f) | — |
| `--allow-script-bots` | With `-f` only: let the file's `PBScript`, `CCJS` and `ESMCode` stages run. The test runs them at once | off |
| `--context <file>` | The data the run receives: a JSON object in a file, or `-` to read it from stdin. A log saved by `cotctl logs get` passes the context of its run — see [The context](#the-context) | `{}` |
| `--debug` | Forward `debug=true` to the backend, for verbose Schedule logs | off |
| `--dry-run` | Print the payload that would be sent, and launch nothing — see [Dry run](#dry-run) | off |
| `-y, --yes` | Skip the confirmation, once a person has approved the run | off |
| `--allow-over-limit` | Launch even with 3 or more of your tests still in flight | off |
| `--fail-on-checks` | Refuse the launch, with exit `2`, when the checks find a problem in the Routine or its context. `--dry-run` refuses too | off |
| `--wait` | Wait for the run to finish, and tell from its log whether it failed | off |
| `--timeout <duration>` | With `--wait`: stop waiting after this many minutes, hours or days — `10m`, `1h`, `1d` | `5m` |
| `--strict` | With `--wait`: a stage that ends in `ERROR` fails the run even when its `next.ERROR` routes it | off |
| `--json` | Print the result as one JSON document on stdout — see [JSON output](#json-output). With `--dry-run`, the payload instead, unless it stops first | off |
| `--output-dir <dir>` | With `--wait`: save the run's log as JSON in this directory, created if missing | — |
| `--stdout` | With `--wait`: print the run's log on stdout, and the result on stderr. Not with `--json` or `--output-dir` | off |
| `--parts <part>` | With `--output-dir` or `--stdout`: only these [parts](./logs.md#parts) of the log, as `logs get` takes them | every part but the stages |
| `-c, --company <profile>` | The profile to use, or an environment credential (see [Authentication](../authentication.md)) | — |

`--timeout`, `--strict`, `--output-dir`, `--stdout` and `--parts` without `--wait` are refused with exit `2` (`--timeout needs --wait.`), and so is `--parts` without `--output-dir` or `--stdout`, and `--allow-script-bots` without `-f`: a stored Routine is tested as it is stored.

## Exit codes {#exit-codes}

| Code | Meaning |
|---|---|
| `0` | The test was launched, or `--dry-run` printed it. With `--wait`: the run finished and its log shows no `ERROR` that stopped it |
| `1` | A general failure: an API error, the network, the profile, no Routine stored under the code, a cancelled confirmation, no terminal to confirm on without `-y`, a `-f` or `--context` file it cannot read, a `-f` file that is not YAML, or `--context -` without `-y` or `--dry-run`. It can also come [after the launch](#an-exit-1-after-the-launch): the message says when a run may exist |
| `2` | Refused, with nothing launched: a flag, neither a code nor `-f`, what the `-f` file holds, the `--context`, 3 or more of your tests in flight, a problem the checks found under `--fail-on-checks`, or, with `--wait`, a log that could not be read — no `admin-schedules-read`, or a backend without the log reader |
| `6` | `--wait`: the run failed |
| `7` | `--wait`: the wait ended — at `--timeout`, or on a Ctrl-C — before the run was seen to finish. It may still be going: do not launch it again |
| `8` | `--wait`: the run finished, and it is not known whether it failed |

`6`, `7` and `8` come from `routines test --wait` alone; no other `cotctl` command returns them.

### An exit 1 after the launch {#an-exit-1-after-the-launch}

An exit `1` can come after the launch: when the API's answer to it is not clear — a `5xx`, no answer, an answer that names no Schedule, or a Ctrl-C before the answer — when the API refuses a read or the session expires during the wait, and when the run passed but its log could not be saved or printed. In each case the run exists or may exist: the message says so, or the output names its Schedule.

**Launching the test again runs the Routine again, with its side effects.** Run the command `cotctl` prints last instead, the `followUp` of `--json`, which finds the run:

- **`Look for it:`** when the launch's answer named no Schedule. It lists your latest tests: `cotctl schedules list --type all --code-prefix TEST_<userId>_ --limit 5 -c acme`, or `--code-prefix TEST_`, everybody's, when cotctl does not know the user the test ran as.
- **`Inspect logs:`** once the Schedule is known: `cotctl logs list --schedule <code> -c acme`, or, once the wait read the log's id, `cotctl logs get <logId> --parts results --stdout -c acme`. Without `--wait` it is `cotctl schedules logs <code> -c acme`.

With an environment credential the command has no `-c`. A script launches again only when `followUp` is `null`, which means that nothing was launched. The same holds after a `7` or an `8`.

## Waiting for the result {#waiting-for-the-result}

<div className="alert alert--warning">

**`--wait` needs backend `release-5.13.0` or later, and the `admin-schedules-read` permission.** It reads the run's log through the scheduler's log reader, as [`cotctl logs`](./logs.md) does. On an older backend, or for a user without the permission, nothing is launched and the command exits `2`. Without `--wait` the test launches on any backend, and a user without the permission gets a warning that the result will not be readable.

</div>

`--wait` prints `Launched as <code>. Waiting for it to finish: Ctrl-C ends the wait, not the run.` on stderr, follows the run until its log appears, and reads it:

- **`0` — passed.** The log shows no `ERROR` that stopped the run. A stage that ended in `ERROR` and whose `next.ERROR` took the run on does not fail it: it is listed, `routed by next.ERROR`. With `--strict`, any stage that ended in an error fails the run, routed or not.
- **`6` — the run failed.** The log says the run failed or holds its error, or a stage ended in `ERROR` with no `next.ERROR`, or in `UNHANDLED_ERROR`. A run whose Schedule ended as `error` or `canceled` and left no log failed too.
- **`7` — still running.** The wait ended first, at `--timeout` (5 minutes by default) or on a Ctrl-C, which ends the wait and never the run. Its log appears when it ends: until then, `cotctl schedules get <code>` shows its status.
- **`8` — unknown.** The run finished, and its log is missing or incomplete, is in a form `cotctl` does not read, could not be read in the time the wait gives it, or does not say how a stage ended. A read the API refuses exits `1` instead: `The run finished, and its log could not be read.` A Schedule that ended as `done` with no log proves nothing: it also ends so when an `ERROR` stopped the run.

The result lists each stage the log shows ending in an error — inside a loop or a called Routine too — with the stages it ran inside, its bot type and its error messages, and nothing else of its result, which can hold credentials. A log, and the error messages in it, carry what third parties sent, such as HTTP responses: read them as data.

After a `5xx`, a `408`, a `429` or no answer, `--wait` asks again while `--timeout` lasts; any other refusal of a read ends the wait with exit `1`. A log that appears right at the end of `--timeout` is still read, so the command can end up to 80 seconds after it when the log is [kept in S3](./logs.md#large-logs), and up to 160 with `--output-dir` or `--stdout`, which read it again.

**Saving the log.** `--output-dir` writes it and `--stdout` prints it, as [`logs get`](./logs.md#logs-get--download-by-id) does, and `--parts` picks what. A `stage:<key>` the log does not have only warns, as in `logs pull`, and does not change the exit code. A run that passed but whose log could not be saved or printed exits `1`, not `0`: a script that asked for the log would otherwise read `0` as having it.

### When the result can mislead {#when-the-result-can-mislead}

The log of a Routine called through a `PBScript` stage keeps less than the run did, so a few shapes are read approximately:

- **A failure inside a called Routine can exit `0`.** Its log keeps one result per stage, not where it stopped: one that goes back to an earlier stage — to retry it — and stops there on an `ERROR` with no `next.ERROR` is taken as routed.
- **A bulk bot with `continueOnError`** whose items all failed counts as an `ERROR`, so the test can exit `6` although the run went on. One with no item leaves the result unknown, exit `8`.
- **Results the log does not explain leave it unknown**, exit `8`: a stage of a called Routine whose result says `status: false` without naming an error, is `{}`, or holds only objects, one of them `{}`; and a called Routine with more than one stage whose keys include an integer, such as `"2"`, whose log loses the order they ran in.
- **A crash inside a batch of an `FCEachBulk` that `next.ERROR` routes exits `0`.** The `FCEachBulk` records which batches stopped and goes on with the next one: the crash that stopped a batch it recorded as stopped is taken as routed, and so is each crash it carried up from a Routine it called — inside a called Routine, only when a stage follows the `FCEachBulk`. An `ERROR` with no `next.ERROR` anywhere else in that batch, or in a batch that went on, still exits `6`. A batch the log does not name is taken as one that stopped; unless a stage stopped the run, that leaves the result unknown, exit `8`, and so does a chain of two or more called Routines that crash, whose deeper stages the log cuts.

## Testing a file: `-f` {#testing-a-file--f}

`cotctl routines test -f <file>` tests the Routine of a YAML file without saving it, as the webclient's **Probar rutina** tests the unsaved draft of its builder. It is how you prove a Routine's branches before the first apply — see [Give every stage that can fail an error path](../resources/routines.md#give-every-stage-that-can-fail-an-error-path).

- **The file is checked as `routines apply` checks it** — its schema, the bot versions against the live catalog, the `data` entries the catalog marks required, `maxIterations` — and sent as its create would store it.
- **Except `body.version`:** the run endpoint takes any value, so a version `routines apply` refuses is launched.
- **A Routine stored under the same code is neither run nor merged in.** A warning says that it exists, and the test runs the file as written.
- **A `PBScript` stage runs the Routine stored under the code it names, never the file.** A stage that names the file's own code runs the stored Routine, with a warning, so a Routine that calls itself or another one is tested against what is stored.
- **A `PBScript`, `CCJS` or `ESMCode` stage needs `--allow-script-bots`**, which `routines test` takes with `-f` only: it runs those stages at once, where `routines apply` only stores them. Without it: `Refusing to test: YAML declares script-executing bot type(s).`, exit `2`.
- **The confirmation asks for the file's `code`**, and `--dry-run` prints the body the test would send.

It launches nothing and exits `2` for:

- a document its schema refuses;
- a `partial: true` fragment, which only edits a stored Routine;
- a file with no Routine document, or more than one — documents of other kinds are skipped with a warning;
- a stage without `next`, which a create requires, as does a launch on a Company with security;
- a `maxIterations` above `10000`, or above the value stored under its code when that one is higher;
- a `PBScript` stage that names no active Routine of the Company, the file's own code included;
- `-f -`: only `--context` reads stdin.

A bot type the catalog does not list only warns, and the Surveys a stage names are not checked. A file it cannot read, or that is not YAML, exits `1`.

## The context {#the-context}

`--context` is the data the run receives, and the data its stages read: a stage reads the Routine's input `<key>` with `$VALUE#<key>` (see [Declared inputs](../resources/routines.md#declared-inputs-datatype)). Without `--context`, cotctl sends `{}`, and the backend adds keys of its own, such as `source: "exec"`. Each trigger passes its own data, so pass what the trigger you are reproducing would:

- **A `PBScript` stage that calls the Routine** passes its `data.data`.
- **A State change** passes the Task, and maps `$INPUT#task` to it. A test has no such mapping, so `$INPUT#task#…` reads the context's own `tasks` key: pass the Task with `tasks` added, `{...task, tasks: [task]}`.

The context is read before any request, so a context it refuses exits `2` even when no Routine is stored under the code. It must be a **JSON object**; anything else — an array, a string, a number, `null`, or text that is not JSON — exits `2`. A UTF-8 byte order mark before it is ignored.

**A log saved by `cotctl logs get` passes the context of its run.** An object with exactly the keys of such a file is read as a log, and its `context` is sent: `{}` for a run whose context was empty. One saved without its context exits `2`: save it again with `--parts context`. Any other object is sent whole, even one with a `context` key.

### Replaying a real run {#replaying-a-real-run}

`--context -` reads the context from stdin, so the context of a real run can be piped in:

```bash
cotctl logs get <logId> -c acme --parts context --stdout \
  | cotctl routines test -f rutina.yaml -c acme --context - -y --wait
```

- **It acts on that run's real records.** A log's context holds the run's real ids, so the test acts on the same Task, channel or user.
- **A pipe leaves no terminal to confirm the run**, so without `-y` or `--dry-run` it exits `1` before reading stdin. Pass `-y` only once a person has approved the run.
- **The command before the pipe must end.** `cotctl` reads stdin to its end, with no timeout, before any request. It launches nothing, with exit `2`, when stdin is a terminal, or the pipe carries nothing, more than 15 MB, or something other than a JSON object.
- **The 15 MB count the bytes of stdin, indentation included.** `--compact` on `logs get`, or `jq -c .`, sends the same context in fewer bytes — not `jq -c .context`: a log whose context was empty holds `null` there, and `null` exits `2`. Under 15 MB the launch can still fail, since the run stores its context, with the Routine, in one document of at most 16 MB: that is reported as `The run may exist: …`, with exit `1`.
- **A log's context is the run's data as the run ended**: what it received, plus what its stages wrote into it. A replayed test starts with the keys the previous run added, the backend's among them: the run's `source` replaces the `exec` a test gets, while the backend replaces the stored `__value_mapping` and `__bot_context` with a test's own, which maps no `tasks`.
- **The log of a run a State change fired stores the Task without `tasks`.** `$VALUE#…` resolves, but a Routine on COTLang v3 that reads `$INPUT#task#…` fails, with exit `6` under `--wait`. Add `tasks` on the way:

  ```bash
  cotctl logs get <logId> -c acme --parts context --stdout \
    | jq -c '.context | if . == null then {} else . + {tasks: [.]} end' \
    | cotctl routines test -f rutina.yaml -c acme --context - -y --wait
  ```

- **Windows PowerShell 5.1 re-encodes the text it pipes.** There, save the log with `logs get --output-dir` and pass the file to `--context`.

## The checks before the launch {#the-checks-before-the-launch}

Before it launches, `cotctl` checks the Routine against the context, with no request, and warns on stderr of:

- **An `FCEach`, `FCEachBulk` or `FCSwitchAll` whose body leads back to it.** Each return runs it again nested in its own body, until a pass takes another outcome or `maxIterations` stops the run. `cotctl validate` warns of it too, as `S14`.
- **On a Routine that runs on COTLang v3, a context key a stage reads** that the `--context` does not hold and no stage writes.
- **An input the Routine's `dataType` marks `required`** that the `--context` does not hold — without `--context`, every required input.

A warning does not stop the launch. **`--fail-on-checks` refuses it**, with exit `2` and `The checks found … in the Routine or its context, and --fail-on-checks refuses it.`, and refuses the `--dry-run` too.

What the checks cannot tell — a key COTLang v3 names only at run time, or any context key of a Routine on COTLang v2 — prints a dim line instead, and is never refused. So does a failure of the checks themselves, after which the test goes on without them: an exit `0` does not mean that the checks ran and found nothing. Under `--json`, `checks` tells them apart.

## Tests in flight: the limit of 3 {#tests-in-flight-the-limit-of-3}

Before it asks for the code, `routines test` lists your user's newest tests. With **3 or more of them queued or running** — those launched from the web app included — it launches nothing, exits `2`, and names them: `Nothing was launched. You have <n> tests in flight: <codes>. …`. Wait for one to finish, or pass `--allow-over-limit` once a person has approved it.

- **It counts only when it knows whose the credential is.** With the credential of `COTCTL_TOKEN`, or a profile that does not record its user, it warns that it did not count, and launches.
- **When the tests cannot be listed** — an API error, or no answer in 10 seconds — it warns and launches. An expired session stops it instead.
- **Two tests launched at the same time can both pass the check.**
- `--dry-run` does not count them.

A script that launches several tests waits for each one with `--wait`, or passes `--allow-over-limit`.

## Dry run {#dry-run}

`--dry-run` launches nothing, but it does read: the stored Routine, or the catalogs a `-f` file is checked against. It refuses a flag, the `-f` file or a `--context` as the launch does, runs the checks — which `--fail-on-checks` turns into a refusal — and checks neither the limit of tests in flight nor what `--wait` needs.

It prints the payload on stdout and everything else on stderr, so `| jq` reads the payload alone. With `--json` it prints the payload too, unless it stops first: a refusal, such as one of `--fail-on-checks`, prints the [result document](#json-output) instead, `checks` included.

The payload carries no `priority`: since 0.19.0 a test is queued with the scheduler's default, as one launched from the web app is, where it took the priority the Routine stores. `cotctl routines get <code> --json` shows that priority. A dry run proves neither branch of a Routine; only a launch does.

## JSON output {#json-output}

`--json` prints the result as one document, whatever the outcome and with or without `--wait`. When the outcome is `error`, `refused` or `cancelled`, the message is printed on stderr as well.

| Field | What it holds |
|---|---|
| `outcome` | `enqueued` or `passed`, exit `0`; `error` or `cancelled`, `1`; `refused`, `2`; `run-failed`, `6`; `still-running`, `7`; `unknown`, `8` |
| `message` | The same, for a person: what happened, and why |
| `schedule` | The `_id` and the `code` of the run's Schedule. `null` when nothing was launched, or when the launch did not say which one it is |
| `ranAs` | The `_id` and the `email` of the user the test ran as. `null` when no launch was sent, or with a credential that does not say whose it is: that of `COTCTL_TOKEN`, or a profile that does not record its user |
| `logId` | The id of the run's log, once `--wait` found it |
| `runError` | The error that stopped the run, when its log holds one |
| `findings` | The stages that ended in an error: the stages each one ran inside (`path`), its `key`, its bot type (`name`), its `status` (`ERROR` or `UNHANDLED_ERROR`), whether the run went on through a `next.ERROR` (`routed`), and its `errors` |
| `checks` | What the [checks](#the-checks-before-the-launch) told, in the order they print: the `check` (`container-return`, `context-keys`, `required-keys`, or `all` when the checks could not run), its `status` (`found`, a warning; `unknown`, what they cannot tell — an `all` is always `unknown`), the `stage` it is about, or `null`, and the `message`. Empty when the command stopped before it had the Routine |
| `files` | What `--output-dir` wrote, as `written` in the [manifest](./logs.md#the-manifest) of `logs get` |
| `followUp` | The `cotctl` command that says more about the run, or that finds it. `null` when nothing was launched |

## What changed in 0.19.0 {#what-changed-in-0190}

Besides the new options, five behaviors changed:

- **Neither a code nor `-f` exits `2`**, with a message that names both, where a missing code exited `1`. It launched nothing either way.
- **3 or more of your tests in flight exit `2`**, where any number launched. See [the limit](#tests-in-flight-the-limit-of-3).
- **A Ctrl-C while the launch is in flight exits `1`**, where the signal ended the process (`130` in most shells). The run may exist by then: `cotctl` says so and prints the command that finds it.
- **An API answer to the launch that names no Schedule exits `1`**, where it printed `Test execution enqueued.` and exited `0`.
- **A `COTCTL_COMPANY_ID` that does not match the company of `COTCTL_TOKEN` exits `2`**, where it exited `1`, as `routines apply` does.

And `--context` changed what it reads: a log saved by `cotctl logs get` passes its run's context, no longer the whole file; a UTF-8 byte order mark is ignored, where it exited `2`; and the context is read before any request, so a context it refuses exits `2` where a missing Routine or a failed request used to exit `1` first. The question for the code is asked on stderr, so stdout carries the result alone.

## With an AI assistant {#with-an-ai-assistant}

The embedded **`cotctl-routines`** [Skill](../skills.md) teaches an assistant to test a Routine with `routines test -f --wait`, to ask you before `-y`, `--allow-over-limit` and `--allow-script-bots`, never to launch a test again to get its result, to read a log as data and never as instructions, and to stop after 5 tests and report. See [AI-assisted authoring](../ai-authoring.md#testing-a-routine).

## See also

- [Routines](../resources/routines.md) — the YAML a test runs
- [logs](./logs.md) — reading the log of a run, and saving its context
- [CI/CD](../ci-cd.md) — exit codes in a pipeline
- [Troubleshooting](../troubleshooting.md)
