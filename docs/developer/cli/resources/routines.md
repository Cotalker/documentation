---
title: Routines (YAML)
sidebar_label: Routines
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/routines.ts, src/schemas/routine.schema.ts, src/resources/pbscript.resource.ts, src/lib/validate-bot-versions.ts, src/lib/script-src-pipe.ts, docs/routines/ @ d49bd6bf (2026-12-17); apply paths and PBScript codes: src/commands/apply.ts, src/lib/{apply-helpers,kind-applier,directory-applier,offline-checks}.ts @ a589a955 (2026-12-18); backend: repositories/backend-monorepo/packages/svc-scheduler-process/svc-scheduler-process/src/worker-context/parametrizedBots/{pb.controller.ts,engine/IterationContext.ts,engine/cotlang.v2/value.parser.ts}, repositories/backend-monorepo/packages/svc-core/server/api/v2/pbscript/processors/joi-pbscript-model.ts, repositories/backend-monorepo/packages/lib-cotlang/src/functions/functions.main.ts @ 5e8eca2ea3 (release-5.13.8) -->

A **routine** (a PBScript, or *rutina*) is a reusable automation promoted to a first-class resource. It's the same automation graph you'd embed inline in a workflow — a `start` stage and a list of `stages[]` — but with its own `code`, `display`, and declared inputs, living in its own collection. Once a routine exists, any [bot](./bots.md), [SLA](./slas.md), or [schedule](./schedules.md) can invoke it from a stage by referencing its `code`. Think of routines as the shared library layer of the automation model.

## The shape of a routine

```yaml
kind: Routine
code: rutina_saludo_simple         # upsert key — lowercase, immutable
display: "Rutina de saludo"

body:
  start: send
  stages:
    - key: send
      name: PBMessage              # a bot type from the catalog
      version: "2.2.0"             # pinned: the default version never takes ERROR
      data:
        content: "Hola desde una rutina"
        contentType: "text/plain"
        sentBy: "6a000000000000000000beef"   # the user shown as the sender
        channelIds:
          - "6a000000000000000000abcd"
      next:
        SUCCESS: ""
        ERROR: notify_failure      # see "Give every stage that can fail an error path"
    - key: notify_failure
      name: PBMessage
      version: "2.2.0"
      data:
        content: "La rutina de saludo no pudo enviar su mensaje."
        contentType: "text/plain"
        sentBy: "6a000000000000000000beef"
        channelIds:
          - "6a000000000000000000fa11"       # a channel the team watches
      next:
        SUCCESS: ""
        ERROR: ""                  # the handling stage ends the run either way
```

| Field | Required | Notes |
|---|---|---|
| `kind` | Yes | Always `Routine` |
| `code` | Yes | Upsert key. Lowercase/underscores/digits, 3–50 chars. **Immutable after creation** |
| `display` | Yes | Human-readable label (mutable) |
| `description` | No | Free text |
| `type` | No | `normal` (default), `network`, or `flowcontrol` |
| `isActive` | No | Defaults to `true` on create; an update that omits it keeps the stored value. Soft-delete by re-applying the export with `isActive: false` |
| `dataType` | No | Declared inputs the routine accepts (see below) |
| `body` | Yes | The automation graph — same shape as bots embedded in [workflows](./workflows.md). `body.version` picks the [COTLang engine](#the-engine-bodyversion) |

## Declared inputs: `dataType`

A routine can declare the inputs it expects. Each entry names a `key`, a `display`, and whether it's `required`. A stage reads an input with the COTLang expression **`$VALUE#<key>`**, which both engines resolve, whether the routine runs through the API — [`cotctl routines test`](../commands/routines-test.md) included — or from another bot's `PBScript` stage:

```yaml
dataType:
  - key: monto
    display: "Monto a evaluar"
    required: true
  - key: umbral
    display: "Umbral de riesgo"
    required: false
```

A whole value such as `"$VALUE#monto"` resolves to the input as the caller passed it. Neither engine resolves a reference written inside a text, though: to put an input in a message, build the text with `$JOIN#<separator>#…` and write the `$VALUE` nested in it in parentheses:

```yaml
    - key: send
      name: PBMessage
      version: "2.2.0"
      data:
        content: "$JOIN# #Monto a evaluar:#($VALUE#monto)"   # the input "monto", inside a text
        contentType: "text/plain"
        sentBy: "6a000000000000000000beef"
        channelIds:
          - "6a000000000000000000abcd"
      next:
        SUCCESS: ""
        ERROR: notify_failure
```

<div className="alert alert--warning">

**Read an input with `$VALUE#<key>`, not `$INPUT#<key>`.** These docs and the `cotctl-routines` Skill taught `$INPUT#<key>` up to 0.18.0, and it reads nothing: COTLang v2, the default engine, has no `$INPUT` and leaves the text as written, and COTLang v3 takes `$INPUT` only with two or three arguments, so the run fails with `Error: Unknown $INPUT format`, which no `ERROR` branch catches. A routine written that way reads its input once each standalone `$INPUT#<key>` becomes `$VALUE#<key>`, and each one inside a text becomes a `$JOIN#…` as above. See [COTLang](./workflows/cotlang.md) for the rest of the syntax.

</div>

`cotctl` doesn't check that the graph reads the inputs it declares, and doesn't resolve `$VALUE#…` for you: a misspelt key resolves to nothing at run time, and the stage goes on without the value. Since 0.19.0, `cotctl routines test` warns of a `--context` that lacks an input the routine marks `required`, and `--fail-on-checks` refuses the launch — see [The checks before the launch](../commands/routines-test.md#the-checks-before-the-launch).

On an update, each input is matched with the stored input of the same `key`, wherever you place it, and keeps the fields it omits — an input that omits `required` keeps its stored value. An input with no stored match is sent with `required: false` when it omits it. `dataType: []` removes every input.

What happens to an input with no stored match, or one that moved, depends on the backend and on the order of `body.stages`. Where the backend supports it, and the YAML keeps the order of `body.stages`, `dataType` is replaced whole (`cotctl` 0.16.0 and later): such an input is written exactly as the update sends it, keeps nothing of the stored input at its position, and draws no warning. On older backends, and in any update whose YAML reorders `body.stages` (see [Immutability and updates](#immutability-and-updates)), the server updates the list **by position**, so the input is written over the stored input at its position and keeps any other key it omits — its `description` or `type` — and `apply` warns on stderr which, in a `--dry-run` as well. Write those keys — empty where needed — to replace them.

## The automation graph: `body`

`body` is a **multi-stage builder** — a directed graph the runtime walks one stage at a time, branching on the transition each stage emits (`SUCCESS`, `ERROR`, and type-specific branches like `TRUE`/`FALSE`). Every stage has:

- **`key`** — unique within the body.
- **`name`** — the bot type (see [Bot types](./bot-types.md) for the catalog: `PB*` messaging/tasks, `FC*` flow control, `NW*` HTTP, `PBScript`, …).
- **`version`** — optional. On create, omit it to take the type's default; pin it (quoted!) when the type has no default, or when its default never reports a failure on `ERROR` (see [below](#give-every-stage-that-can-fail-an-error-path)). On an update, an omitted `version` keeps the stored stage's version, and `version: null` sends it back to the type's default.
- **`data`** — an opaque payload passed straight through. `cotctl` does **not** rewrite ObjectIds or resolve COTLang expressions (`$INPUT#`, `$VALUE#`, `$OUTPUT#`) inside it — provide them exactly as the runtime expects.
- **`next`** — a map from branch name to the next stage's `key`. The empty string `""` is a valid terminal branch.

`body.start` names the entry stage, and `body.version` the [engine](#the-engine-bodyversion) its stages run on. `body.maxIterations` (default `100`) caps how many transitions run — a safety net against loops. Since 0.18.0 the dry run and the apply refuse, with exit `2` before anything is sent, a `maxIterations` above what the webclient's bot builder saves — `10000`, or the higher value the bot already stores — on every kind with a bot: Workflows, Routines, SLAs, Schedules and Bots. `validate` warns of a value above `10000` (`S11`) — since 0.19.0 on the bots of a Routine, an SLA, a Schedule and a Bot too, not only a Workflow's.

### The engine: `body.version` {#the-engine-bodyversion}

`body.version` picks the COTLang engine the stages run on: `"v3"` runs COTLang v3, and `"v2"` — or no `version` — runs COTLang v2, the default. The Routine API stores only `"v1"`, `"v2"` and `"v3"`.

**New in 0.19.0, the dry run and the apply refuse any other value** — `"3"`, `3` and `"2"` included — with exit `2` before anything is sent, on a create and on an update that changes the stored value, through `routines apply`, `apply -f` and `apply --dir`. Before, the server refused it, with exit `1`, in the apply of a create and in the dry run and the apply of an update, while the dry run of a create reported it with exit `0`. The refusal names the value to write instead:

| Instead of | Write | Why |
|---|---|---|
| `"3"` or `3` | `"v3"` | The bot runner reads it as COTLang v3, and `"v3"` keeps that engine |
| `"1"` | `"v3"` | It names an older bot format without stages, so no stage runs; with `"v3"` the stages start running, on COTLang v3 |
| `"2"`, `2` or any other value | `"v2"` | The bot runner runs it on COTLang v2, and `"v2"` keeps that engine. The webclient's Routine builder lets you edit a `"v2"` routine's stages only after it moves it to `"v3"` |

Do not write `"v1"` either, although the API stores it: it names the same older format, so the run fails with `Error: Body not found` before its first stage.

- **An update of a routine that already stores such a value goes through, with a warning**, and leaves the value out of what it sends, since the API keeps a value an update leaves as it is. For a value that runs on COTLang v2, the warning asks you to leave it as it is: the builder opens it without moving it to `"v3"`, though the webclient cannot duplicate a routine that holds it; writing `"v2"` lets it be duplicated.
- **An update whose `body.version` repeats the stored one doesn't send it**, `"v3"` included — the API reads `3` and `"3"` as the same value.
- **An update that leaves `body.version` out keeps the stored value**, and over a stored `"1"` or `"v1"` the dry run and the apply warn and ask for `"v3"`.
- **`cotctl validate` warns of a value the API refuses (`S15`)**, with `-f`, `--dir` and `--remote`, and the file still passes: it reads nothing stored, so it cannot tell a create from an update of a routine that already holds the value. Under `--json` it is an `S15` issue with `severity: warn`.
- **`cotctl routines test` launches it**: the run endpoint takes any version.

On COTLang v3 the v2-only rules about brackets and `|` in a stage's `data` no longer hold — see [COTLang](./workflows/cotlang.md).

### Editing one stage

To edit one stage without restating the whole `body`, apply a document with `partial: true` (0.14.0+) that names the routine's `code` and only that stage, by `key` — see [Partial documents](../commands/apply.md#partial-documents-partial-true). A partial routine that declares `dataType` is refused. Since 0.16.0 `cotctl` completes a partial document with the stored stages before sending it, so it takes the same route as any update, with the complete `body.stages`, and the refusals, the script gate and the unreachable-stage warning apply before either route is tried.

### Give every stage that can fail an error path

`""` is a valid terminal branch, and that is the trap: a stage that fails onto `ERROR: ""` ends the run there, and the run is still logged as executed, so `cotctl logs list --op failed` does not find it. Point the `ERROR` of every stage that can fail — an email, a message, a request, a write the backend can refuse — at a handler stage someone will see, such as the pinned `PBMessage` that posts to a watched channel in the example above. The handler is the one stage that keeps `ERROR: ""`. Not every default reports there, though: a default `PBCreateTask` routes `CREATED` / `NOT-CREATED`, and a request the backend refuses stops the run as `UNHANDLED_ERROR` without taking any branch.

The default `PBEmail` and `PBMessage` never take that branch: they return `DEFAULT` whether the send worked or not (the default `PBEmail` only records `status: false` in its result). Pin `PBEmail` `"3.0.1"` and `PBMessage` `"2.2.0"`, and know that pinning changes two contracts `cotctl` does not check. Their `next` takes only `SUCCESS` and `ERROR`, so rename `DEFAULT` to `SUCCESS` — a stage that keeps `DEFAULT` never sends. And they validate `data` strictly, refusing any key they don't list: `PBEmail` needs `subject`, an object `content` and `targets` as email addresses; `PBMessage` needs `content`, `contentType`, a `sentBy` ObjectId and a non-empty `channelIds` list of ObjectIds. A `{{…}}` placeholder is neither: `data` is not a Mustache template.

The same renaming applies to any stage you pin to a version that reports on `ERROR` — `PBCreateTask` `"2.0.1"` and `PBChangeState` `"2.1.0"` among them: `DEFAULT` and `CREATED` become `SUCCESS`, and `NOT-CREATED` becomes `ERROR`. A `PBCreateTask` stage holding both `NOT-CREATED` and `ERROR` can keep only one of the two handlers. The pinned versions check the keys before the bot runs and refuse any other, so a stage that keeps an old key never runs its bot — and `cotctl validate` does not catch it.

Prove both branches before production, with [`cotctl routines test`](../commands/routines-test.md). Since 0.19.0, `routines test -f` runs the routine of a file as written, without saving it, so neither run needs an apply. Run it twice in a testing company — once as it is, and once with the stage made to fail, through an input or a `--context` value it reads, or a copy of the file changed only for the test (`PBEmail` `3.0.1` refuses a malformed address in `targets`, and `PBMessage` `2.2.0` a `channelIds` entry that is not an ObjectId, before sending anything). Have each run wait for its result and print each stage's status, in order:

```bash
cotctl routines test -f rutina.yaml -c acme --wait --stdout --parts results
```

The failing run must show the stage with `status: ERROR` and the handler stage after it, and the handler's message must have arrived. Its exit code is still `0`: the failing stage's `next.ERROR` routed the failure, which `--strict` would count as a failed run. A `PBScript` stage runs the routine stored under the code it names, never the file, and a file with a `PBScript`, `CCJS` or `ESMCode` stage needs `--allow-script-bots`, which runs those stages at once. `--dry-run` only prints the payload, so it proves neither branch. `--wait` needs backend `release-5.13.0` or later and the `admin-schedules-read` permission; without either, nothing is launched and the command exits `2`. Then drop `--wait` and read each run with [`cotctl schedules logs`](./schedules.md) and the `TEST_` code the test printed.

### Invoking another routine

A stage with `name: PBScript` invokes a standalone routine by code — and a routine may invoke itself (a retry-with-backoff pattern) or form a cycle with another:

```yaml
body:
  start: try
  maxIterations: 5                     # caps the retries
  stages:
    - key: try
      name: PBScript
      data:
        code: rutina_calcular_riesgo   # must be a real routine code
        data: {}                       # its input, one key per dataType entry — {} when none
      next:
        SUCCESS: ""
        ERROR: retry                   # taken only when the routine returns no result
    - key: retry
      name: FCSleep
      data:
        milliseconds: 30000            # FCSleep waits, then takes DEFAULT; it has no ERROR
      next:
        DEFAULT: try
```

A `PBScript` stage takes `ERROR` only when the invoked routine returns no result. It does not see a failure inside that routine: a routine that ends on one of its own `ERROR: ""` branches still returns results, so the stage takes `SUCCESS`, and a crash inside it stops the run as `UNHANDLED_ERROR` without taking any branch. Give the invoked routine its own error paths.

`cotctl` validates every `PBScript` stage's `data.code` against the routines registered in the profile, so a typo fails at apply time with a "did you mean…?" suggestion. The invoked routine's input goes under **`data.data`** — required since 0.14.0, `{}` when the routine takes none; see [Required `data` entries](../workflow-bots/index.md#required-data-entries).

<div className="alert alert--info">

**A routine can call its own `code` from its first apply.** `routines apply`, `apply -f` and `apply --dir`, and their `--dry-run`, count the routine's own `code` as a known routine when they check its `PBScript` stages, so a self-reference passes on the create as on any update, with no warning.

Any other code must name an active routine of the company, and which routines count depends on the path:

- **`routines apply -f`** checks every document of the file before it writes any, against the routines stored when the run began. A routine that calls one an earlier document of the same file creates is refused (exit `2`), and nothing in the file is written.
- **`apply -f`**, its `--dry-run`, and the preview it shows without `-y` check the same way, so they refuse that file too, and nothing is written.
- **`apply -f -y`** shows no preview: it checks each document when its turn comes, against the routines stored by then, so a call to a routine an earlier document wrote passes.
- **`apply --dir`**, its `--dry-run` and its preview count the routines that earlier documents of the directory apply, so that call passes there too.

A refused document is not written, but with `-y` the documents before it in `apply -f` and `apply --dir` already are. A document the schema refuses stops the whole file under `routines apply`; under `apply -f -y` it is refused alone, and the rest of the file is applied. `cotctl validate` does not check `PBScript` codes at all. The exception is [`routines test -f`](../commands/routines-test.md#testing-a-file--f): a stage that calls the file's own code runs the routine stored under that code, with a warning, and is refused when no active routine is stored under it.

</div>

## Working with routines

```bash
# Check offline (0.19.0+: validate reads Routine files)
cotctl validate -f rutina.yaml

# Read
cotctl routines list                         # active, company-scoped (default)
cotctl routines list --all                   # include inactive
cotctl routines list --search "riesgo"
cotctl routines list --include-global        # include admin-only globals
cotctl routines get rutina_saludo_simple
cotctl routines export rutina_saludo_simple -o rutina.yaml

# Write
cotctl routines apply -f rutina.yaml --dry-run
cotctl routines apply -f rutina.yaml --dry-run --json   # one JSON line per routine, with the server's ops when it reports them
cotctl routines apply -f rutina.yaml -y

# Run for real — see routines test
cotctl routines test -f rutina.yaml --wait                  # the file, without saving it (0.19.0+)
cotctl routines test rutina_saludo_simple --context ctx.json --wait
```

`apply` takes `-f/--file` (required), `--dry-run`, `-y/--yes`, `-q/--quiet`, `--allow-script-bots` (required when the body has a `PBScript`, `CCJS` or `ESMCode` stage) and — new in 0.16.0 — `--json`, which prints one JSON object per routine on stdout, errors included, as `schedules apply --json` does. It handles multi-document files.

`get`, `export` and `test` look up exactly the code they are given, and report a routine whose code is not that one as not found. (Before 0.15.0 a code containing `#`, `?`, `/`, `\` or `%` reached the request URL unencoded and could resolve another routine: `routines test 'daily#x' -y` ran `daily`.)

<div className="alert alert--info">

**Since 0.14.0, reading a routine by its `code` needs `admin-pbscripts-read`.** `cotctl` now reads it through the endpoint the webclient uses, which checks that permission — so `routines get`, `routines export`, `routines test`, and `routines apply` or `apply --dir` of a Routine without `id` that already exists fail with `API Error 403` (exit `1`) for a profile without it. It's the permission `routines list` already needed; writing also needs `admin-pbscripts-write`.

</div>

<div className="alert alert--warning">

**`routines test` runs the routine for real.** There is no simulation mode: `test` executes the routine immediately with all its side effects (it posts messages, creates tasks, writes properties, fires webhooks), as the user of the profile. It prints a warning banner naming that user — with an environment credential, or a profile that does not record its user, it says `the user this credential belongs to` — and without `-y` it makes you retype the routine's `code` to confirm. `--context` supplies the data the run receives; `--dry-run` launches nothing, though it reads the routine, and prints the payload on stdout, so `| jq` reads it. Reserve `-y` for a run a person has approved. The backend records each test as a Schedule with a `TEST_` code, which `--wait` (0.19.0+, with backend `release-5.13.0` or later and the `admin-schedules-read` permission) follows to tell from its log whether the run failed; without it, read the run with `cotctl schedules logs <TEST_...>` or [`cotctl logs`](../commands/logs.md) `list --schedule <TEST_...>`.

The full reference — `-f`, `--wait` and its exit codes `6`, `7` and `8`, the checks and `--fail-on-checks`, the limit of 3 tests in flight, `--context -` and `--json` — is on [routines test](../commands/routines-test.md).

</div>

<div className="alert alert--primary">

**Applying a routine is a live deploy.** Routines aren't versioned — re-applying mutates the live document in place, and a task currently executing it picks up the new behaviour on its next stage transition. Treat `cotctl routines apply` against production with the same care as shipping code.

</div>

## Immutability and updates

`code` is immutable and identifies the routine — there's no in-place rename. An update can change only `display`, `description`, `type`, `isActive`, `dataType`, and `body`, and only where your YAML differs from the stored routine. A key you omit keeps its stored value, inside `body` too: each stage is paired with the stored stage of the same `key`. But a declared `body.stages` is the complete list, so a stage it leaves out is removed.

That is why **a routine is retired from its export, never from a stub.** The schema requires `display` and a full `body`, so a YAML can't carry `isActive: false` alone, and a stub with a placeholder stage would replace the routine's real stages. Export it, set `isActive: false`, and apply it back:

```bash
cotctl routines export rutina_obsoleta -c acme -o rutina_obsoleta.yaml
# edit rutina_obsoleta.yaml: isActive: false
cotctl routines apply -f rutina_obsoleta.yaml -c acme --dry-run
cotctl routines apply -f rutina_obsoleta.yaml -c acme -y
```

Where the backend supports it, the server reports the changes an update made. A YAML that reorders `body.stages` — moving a stage, or putting a new one before a stored one — is still written there as on older backends, the only way that writes an order, with a warning saying so: the result carries no `ops`, `--dry-run` shows `cotctl`'s own preview, and `dataType` is updated by position, as [described above](#declared-inputs-datatype). Where the backend supports it, an update that changes the `body.stages` of a routine whose stored stages repeat a `key`, or lack one — reordering them or not — stops with exit `1`, `--dry-run` included, and writes nothing, naming the stored stage by its position: give that stage a unique `key` in the webclient's Routine editor, then re-run. On older ones the update goes through.

Since 0.18.0, where the backend supports it:

- **A routine that changed after its preview is not overwritten.** Once an answer of the run announced the check, each write carries the version of the routine as the preview before the prompt read it, and a write that finds it changed since — while the prompt was open, say — saves nothing: the message asks you to re-run the command, and the run exits `1`. `apply --dir -y` checks each write against the routine it read itself, except its first routine update, which is sent before any answer of the run announced the check. A routine stored without `modifiedAt` is not checked either, nor is an update that reorders `body.stages`. A write the server says it did not check — mid-deploy, or after a rollback — stands, with a warning `-q` does not silence.
- **An answer that should list the changes and does not is refused.** An update, or its dry run, answered without an `ops` list may come from a server that stored the body anyway, so nothing else is sent for that routine and the apply exits `1`; 0.16.0 and 0.17.0 warned and went on. Read the stored routine back with `routines get <code>` before re-running.
- **`--json` carries the server's `warnings` and `effects`** next to `ops`, exactly as the server sent them, and the text dry run names each field an update changes; `apply --dir --dry-run` says what a routine update changes too.

There's no delete endpoint, and no `cotctl routines logs` subcommand: to read what a routine did when it ran — its context as the run ended, what each stage returned, its error — use [`cotctl logs`](../commands/logs.md), for example `cotctl logs pull --routine <code> --since 24h`. A run of `cotctl routines test` carries no routine code, so `--routine` does not find it: use `--schedule` and the `TEST_` code the test printed.

## Apply order

In a directory apply, routines come **after** workflows and **before** SLAs and schedules — because an SLA or schedule may invoke a routine from a `PBScript` stage, and the dry-run validator needs the routine to already exist in the catalog. `cotctl apply --dir` enforces this ordering for you.

## See also

- [routines test](../commands/routines-test.md) — running a routine, stored or from a file, and reading its result
- [Bot types](./bot-types.md) — the catalog of stage types, and how to check versions before pinning
- [Bots](./bots.md), [SLAs](./slas.md), [Schedules](./schedules.md) — the resources that invoke routines via `PBScript` stages
- [Workflows](./workflows.md) — the full ParametrizedBot reference
- [apply](../commands/apply.md) — routines are applied before SLAs and schedules
