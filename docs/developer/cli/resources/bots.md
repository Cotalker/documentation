---
title: Bots (YAML)
sidebar_label: Bots
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/bots.ts, src/commands/apply.ts, src/commands/validate.ts, src/schemas/bot-admin.schema.ts, src/resources/bot.resource.ts, src/lib/stored-bot.ts, src/lib/apply-helpers.ts (applyBot), src/lib/kind-applier.ts, src/lib/directory-applier.ts, src/lib/kinds.ts, src/lib/write-permissions.ts, docs/bots/ @ a589a955 (2026-12-18); bot runtime, bot user and create validation: backend-monorepo release-5.13.8 (svc-core bot.model.ts, bot.new.ts, bot.controller.ts, bot-validators.ts, message.bot.controller.ts); admin bot form: cotalker-webclient main (admin-bot.component.ts) -->

A **bot** is the entity behind the slash-commands operators trigger from the chat (`/hola`, `/registrar`). Each bot owns a list of `commands`, and — optionally — an embedded automation graph (a **ParametrizedBot**) that runs when a command fires. Because a bot can invoke almost anything in the platform, a [directory apply](../commands/apply.md#directory-mode) applies bots after every resource they might reference: eleventh of the twelve kinds, before only Webhooks.

<div className="alert alert--primary">

**`bots` is not `bot-types`.** `cotctl bots` manages these Bot *entities* — the things with a `name` and `commands[]`. `cotctl bot-types` lists the *catalog* of ParametrizedBot building blocks (`PBMessage`, `PBCreateTask`, …) you reference inside `stages[].name`. They're different surfaces — see [Bot types](./bot-types.md), and the [migration note](#a-recent-rename) below if you used an older `cotctl`.

</div>

## The shape of a bot

```yaml
# id: 6a00000000000000000b0a75     # bots export writes the id here; uncomment it to pin the Bot
kind: Bot
name: "Saludo Bot"                 # finds the Bot when no id is pinned — unique per company, 1..80 chars
description: "Bot que saluda con /hola"
isActive: true
global: false

commands:
  - description: "Saluda al usuario"
    isSlash: true
    slashCmd: "hola"               # the literal an operator types (no leading slash)
    isActive: true

parametrizedBot:                   # the automation that runs when a command fires
  start: send
  stages:
    - key: send
      name: PBMessage
      version: "2.2.0"               # pinned: the default version never takes ERROR
      data:
        content: "Hola"
        contentType: "text/plain"
        sentBy: "6a000000000000000000beef"   # the user shown as the sender
        channelIds:
          - "6a000000000000000000abcd"
      next:
        SUCCESS: ""
        ERROR: notify_failure
    - key: notify_failure            # the error path of the stage above
      name: PBMessage
      version: "2.2.0"
      data:
        content: "El bot de saludo no pudo responder."
        contentType: "text/plain"
        sentBy: "6a000000000000000000beef"
        channelIds:
          - "6a000000000000000000fa11"       # a channel the team watches
      next:
        SUCCESS: ""
        ERROR: ""                    # the handling stage ends the run either way
```

| Field | Required | Notes |
|---|---|---|
| `kind` | Yes | Always `Bot` |
| `id` | No | The Bot's `_id`, 24 hexadecimal characters. `cotctl bots export` writes it as a comment; uncomment it to pin the Bot, and a different `name` then renames it. See [Which Bot a document reaches](#which-bot-a-document-reaches) |
| `name` | Yes | Finds the Bot when no `id` is pinned. Unique per company, inactive bots included. 1–80 characters, not all of them whitespace; no other format rules |
| `description` | No | Free text |
| `isActive` | No | Defaults to `true` on create; an update that omits it keeps the stored value. Soft-delete by re-applying with `isActive: false` |
| `global` | No | Defaults to `false`. When `true`, the bot answers its slash-commands in every Channel of its own company; `true` is common in production and applies with no warning. When `false`, it runs only in the Channels whose `bots` list includes it; no `cotctl` command adds it there |
| `process` | No | A legacy field. A bot created without it stores `none`, and `cotctl bots export` writes that back. Passed through as written, no warning |
| `commands` | For a new Bot | Slash-commands and survey-commands. A new Bot must declare at least one, and `commands: []` is refused. See the [three-way rule](#commands) below |
| `parametrizedBot` | No | The automation graph, same shape as bots embedded in [workflows](./workflows.md). A company with `enableSecurity` on refuses to *create* a bot without one. Neither `cotctl validate` nor the dry run checks it, so both pass, and the create fails with the server's error and exit `1` |
| `extraData` | No | Free-form feature flags (`messages`, `messagesWithSubsurveys`). Omit it to keep the stored list; since 0.14.0 `extraData: []` empties it |

`cotctl` never exposes the bot's top-level `version`, and a Bot YAML that declares it fails the schema. That field is not the COTLang engine, which `parametrizedBot.version` picks (see [Which engine runs a bot](./workflows/cotlang.md#which-engine-runs-a-bot)): it decides whether the bot runs its `parametrizedBot` at all. `cotctl` sends `3` when it creates a bot, the only value the admin webclient saves, and leaves the stored value alone on an update.

## Which Bot a document reaches

A bot has no `code`. A document reaches a stored Bot in one of two ways:

- **By `name`**, when the YAML pins no `id`: the bot whose name matches exactly, inactive bots included. No match creates a new Bot.
- **By a pinned `id`**, since 0.19.0: the Bot with that `_id`, whatever its name — so a `name` that differs from the stored one **renames** that Bot. An `id` that no Bot of the company has falls back to the `name`, so a stale `id` does not have to be removed first.

`cotctl bots export` writes the `id` as a comment on the file's first line (`# id: …`), so an exported file pins nothing until you uncomment it. Before 0.19.0, `cotctl` did not find a Bot by its pinned `id` and looked it up by `name` instead: a pinned `id` under a new `name` created a second Bot beside the stored one. To create another Bot from a YAML that pins an `id`, remove the `id` or leave it commented.

### Renaming a bot

Pin the Bot's `id` and write the new `name`. The preview says so before anything is written:

- `cotctl bots apply` adds `(renamed from "<old name>")` to its `Would UPDATE` line and to its confirmation prompt.
- `cotctl apply -f` and `cotctl apply --dir` list `name: "<old>" → "<new>"` among the fields the update changes. `--diff off` and `-q` leave it out, and so does the JSON of `apply --dir --json`.

Both add a line saying that the bot's user keeps the email it was created with — see [The bot's user](#the-bots-user). A run with `-y` and without `--dry-run` has no preview, so neither line prints.

A rename is refused with exit `2`, before anything is sent and with `--dry-run` too, when:

- **Another stored Bot holds the new name**, inactive bots included: a Bot name is unique per company. Rename that Bot first, or choose another name.
- **Another document of the same run frees the name.** The run reads who holds each name before its first rename, so a freed name counts as taken until the run ends. A rename chain — one document renames a Bot away from a name, another renames a different Bot onto it — takes two runs: the first refuses the document that takes the name, and the next one applies it. `apply -f` without `-y`, and `apply --dir` without `-y` unless `--continue-on-error`, apply nothing while their preview refuses a document: with them, apply the document that frees the name on its own first.

`apply --dir -y` has no preview: it refuses such a Bot when the Bot's turn comes, after the directory's earlier kinds — AccessRole through User — are written. Without `-y`, the directory's preview shows the refusal before anything is written.

### One document per Bot

Since 0.19.0, a run refuses two documents that reach the same stored Bot — one by its pinned `id`, the other by its `name`, or both by their `id` — with exit `2`, before either is sent and with `--dry-run` too. Applied in turn, the second would write over the first, or create another Bot once the first renamed it.

- `cotctl apply --dir` checks the whole directory, across files, before its first write of any kind, and writes nothing — unless `--continue-on-error`, which refuses every Bot document of the files that hold them and applies the rest.
- `cotctl bots apply` and `cotctl apply -f -y` refuse those documents and apply the rest of the file. `cotctl apply -f` without `-y` previews the file and applies nothing while a document is refused.

Two documents with the same `name` are refused before anything is written, as for every kind — see [One document per resource](../commands/apply.md#one-document-per-resource).

## Commands

Each entry in `commands[]` is one action an operator can trigger. A command can be a pure slash-command, a survey-command, or both:

```yaml
commands:
  # pure slash-command: operator types /hola, the bot runs
  - description: "Saluda"
    isSlash: true
    slashCmd: "hola"

  # survey-command: operator types /registrar, a Survey is presented,
  # then the bot runs after it's answered
  - description: "Inicia el registro"
    isSlash: true
    slashCmd: "registrar"
    isSurvey: true
    surveyIds:
      - "6a000000000000000000abcd"   # a Survey ObjectId — NOT a survey code
```

A few things trip people up:

- **`slashCmd` is the literal text**, without the leading slash — the chat prepends it. There are no format rules; whitespace and accents are matched as-is. It's required whenever `isSlash: true`.
- **`surveyIds` takes Survey ObjectIds, not codes.** Codes aren't resolved here. Find the `_id` with `cotctl surveys list -c <profile>`. The field is a list because one command can present several surveys, though in practice it's usually one. With `isSurvey: true` it must hold at least one.
- **`showHelp`** (default `true`) controls whether the command appears in the chat's auto-help. **`isActive`** on a command (default `true`) hides just that one slash while keeping the bot live — both the bot's and the command's `isActive` must be `true` for a command to be reachable.
- **`arguments[]`** exists for slash-command parsing but is exotic — essentially unused in production. Treat it as a rarely-needed escape hatch.

<div className="alert alert--primary">

**A declared `commands` list is the complete list — and its absence means "keep".** This is the single most important operational rule for bots. When you apply:

| YAML | Result |
|---|---|
| `commands` omitted | On an update, the existing array is **kept** untouched. On a create, **refused** with exit `2`: a new Bot must declare at least one command |
| `commands: [ … ]` | The list you write is the bot's list: every stored command **not in it is deleted**, and `apply` names each one on stderr before the write — before the prompt without `-y`, so declining still keeps them |
| `commands: []` | **Refused** with exit `2`, `--dry-run` and `-y` included — see [A bot keeps at least one command](#a-bot-keeps-at-least-one-command). To retire a bot, set `isActive: false` instead |

Since 0.14.0 each command you declare is **paired with its stored version** — by `slashCmd`, or by `surveyIds` for a survey command — and each of its `arguments` by `name`, so a key it omits keeps its stored value: a command that omits `isActive: false` stays deactivated. A survey command whose `surveyIds` you change is a different command to `cotctl` (the stored one is deleted and named in the warning), and a command that is neither a slash nor a survey command travels as written, with a warning naming the stored keys it loses.

</div>

### A bot keeps at least one command

Since 0.19.0, `cotctl` refuses to leave a bot without commands: the admin webclient does not save a bot without commands, and its form has no way to add one.

| The YAML | `cotctl validate` | `bots apply`, `apply -f`, `apply --dir` |
|---|---|---|
| `commands: []` | Fails with exit `1`, without reading the server | Refused with exit `2`, before anything is sent |
| A new Bot that leaves `commands` out | Not caught: `validate` never looks a bot up, so it can't tell a new Bot from a stored one | Refused with exit `2`, before anything is sent |

Both refusals hold with `--dry-run` and with `-y`, except under `apply --dir -y`, which has no preview: it refuses the bot when the Bot's turn comes, after the directory's earlier kinds — AccessRole through User — are written. Without `-y`, the directory's preview shows the refusal before anything is written.

- **Under [`partial: true`](../commands/apply.md#partial-documents-partial-true), `commands: []` is accepted**: it names no command, so it deletes none.
- **A bot already stored with no commands** exports as `commands: []`, and `cotctl bots export` warns on stderr that the YAML does not re-apply as exported. Before re-applying, list a command, or remove the `commands` key to keep the stored list as it is.

<div className="alert alert--warning">

**This changed in 0.19.0.** Before, `cotctl bots apply` asked you to type the bot's name back and then emptied its stored commands (and exited `1` without a terminal), and `cotctl apply --dir` emptied them once the run was confirmed or under `-y`. A create with `commands: []` stored a bot with none, and so did one that left `commands` out, except on a company with `enableSecurity` on, whose server refused that one. A script that read exit `1` from `bots apply` without a terminal, or `0` from a dry run, now gets `2`.

</div>

### Adding a command to a bot

Export the bot, append the entry, and re-apply:

```bash
cotctl bots export "Saludo Bot" -c acme -o bot.yaml
# edit bot.yaml — append to commands[]
cotctl bots apply -f bot.yaml -c acme
```

Or, since 0.14.0, apply a [`partial: true`](../commands/apply.md#partial-documents-partial-true) document that names only the commands it adds or changes — the stored ones it leaves out are kept. A partial document edits a stored bot only: one whose Bot does not exist is refused.

```yaml
kind: Bot
name: "Saludo Bot"
partial: true
commands:
  - slashCmd: "adios"
    isSlash: true
    description: "Se despide"
```

## The automation: `parametrizedBot`

`parametrizedBot` is the graph that runs when a command fires. It's the same shape as the bots you embed in workflow states, SLAs, and schedules — a `start` stage and a list of `stages[]`, each with a `name` (the bot type), a `data` payload, and `next` branches. For the full ParametrizedBot reference, see [Workflows](./workflows.md).

The one thing worth calling out here: a stage can invoke a standalone [Routine](./routines.md) (PBScript). This is the most common pattern in production bots:

```yaml
parametrizedBot:
  start: invoke_routine
  stages:
    - key: invoke_routine
      name: PBScript
      data:
        code: rutina_calcular_riesgo   # must be a real Routine code
        data: {}                       # the routine's input — {} when it takes none
      next:
        SUCCESS: send_message
        ERROR: notify_failure          # only when the routine returns no result
```

The `PBScript` stage takes `ERROR` only when the routine returns no result: a routine whose own stage fails onto `ERROR: ""` still finishes, and the stage carries on through `SUCCESS`, while a crash inside the routine stops the run as `UNHANDLED_ERROR` without taking any branch. Handle a failure inside the routine that has it.

The routine's input goes **under `data.data`**, one key per entry of its `dataType` — the only part of the stage's `data` that `PBScript` passes on. `data.data` is required even when the routine takes no input: since 0.14.0 every apply refuses a new `PBScript` stage without it (see [Required `data` entries](../workflow-bots/index.md#required-data-entries)).

When your YAML declares a `PBScript` stage, `cotctl` checks that the routine code actually exists in the profile before applying — so a typo fails at apply time with a "did you mean…?" suggestion, not silently at runtime. It also validates that `start` points to a real stage and that every `next` branch lands on a real stage or the empty string (a terminal branch).

## The bot's user

The backend gives each new bot a dedicated user account when the bot is created. Its email is made from the bot's name — lowercased, with accents dropped and every character outside `a`–`z` and `0`–`9` removed — and the company subdomain: `saludobot.acme.bot@cotalker.com` for "Saludo Bot" in `acme`. It's flagged `system: 'bot'`, and it gets the `bot-default` role. If the company already has a user with that email, the backend creates none.

**A rename changes the bot's name only.** The backend sets the user up once, when the bot is created, so after a rename the user keeps the email it got then — made from the name the bot was created under, which is the old name unless the bot was renamed before. Because the email keeps only the letters and digits of a name, a bot created later under any name that yields the same email — that name, or one that differs from it only in case, accents, spaces or punctuation — finds that user and gets no user of its own. A bot that is not global and has no user of its own never runs: the server logs that the bot has no user assigned. Before creating a bot, choose a name whose email no other bot's user has.

<div className="alert alert--secondary">

**You don't manage the bot user through `cotctl bots`.** It never appears in the YAML — not on create, not on export (the export's only comment is the bot's own `id`). Because `cotctl` never reads or writes it, any edits you make to it from the admin webclient (roles, phone, avatar) **survive re-applies**. The flip side: `cotctl` can't revert those edits either. To change the bot user, edit it directly with `cotctl users apply` or the admin UI. You'll also find it listed among [users](./users.md) — it's the one carrying `system: 'bot'`.

</div>

## Working with bots

```bash
# Read
cotctl bots list                          # active bots (default)
cotctl bots list --all                    # include inactive
cotctl bots list --search "greet"         # names containing "greet", in any case
cotctl bots list --global-only            # only global: true
cotctl bots get "Saludo Bot"
cotctl bots export "Saludo Bot" -o bot.yaml

# Check offline
cotctl validate -f bot.yaml

# Write
cotctl bots apply -f bot.yaml --dry-run   # preview
cotctl bots apply -f bot.yaml -y
```

`apply` takes `-f/--file` (required), `--dry-run`, `-y/--yes`, `-q/--quiet`, and `--allow-script-bots` (required when `parametrizedBot` has a `PBScript`, `CCJS` or `ESMCode` stage), and handles multi-document files; a document of another kind in the file is skipped, with a warning unless `-q`. As always, `--dry-run` first — especially against production — to see the create/update plan and any validation errors before anything is written.

`bots apply` exits `2` when a document is refused — by the schema or by a check on this page other than the write permission — and `1` on a runtime error: one the server returns, a stored bot that cannot be read, or a token without the write permission. A run with both exits `2`. A document the schema refuses stops the whole file before anything is sent, while a check against the stored bot refuses only its own document.

- **Since 0.19.0, `cotctl apply -f` takes Bot files too**, as `cotctl apply --dir` already did. Both send the same request as `bots apply`, and `apply -f` without `-y` previews the file and asks before writing. Under `apply -f -y`, unlike `bots apply`, a document the schema refuses does not stop the others: it is refused alone, and the rest of the file is applied.
- **Since 0.19.0, `cotctl validate` checks Bot files** against their schema, with `-f` and with `--dir` — see [the kinds `validate` checks](../commands/validate.md#kinds). It reads no bot from the server, so a check that needs the stored bot, such as a new Bot without `commands` or a rename onto a taken name, runs only in the dry run and the apply.
- **The token you apply with needs `admin-bots-write`.** Since 0.19.0, a token without it is refused with exit `1` before anything is written, `--dry-run` included — see [Write permission](../commands/apply.md#write-permission).

<div className="alert alert--info">

**No `deactivate`, `test`, or `logs` subcommand.** There's no `cotctl bots deactivate` (soft-delete with `isActive: false` instead) and no `cotctl bots test` — the backend has no consolidated endpoint for it yet. There's no `cotctl bots logs` either: a bot's runs are read with [`cotctl logs`](../commands/logs.md), for example `cotctl logs list --bot "<bot name>" --since 24h`.

</div>

## A recent rename

If you've used an older `cotctl`, the `bots` namespace changed meaning:

- **`cotctl bots list`** used to list the *type catalog* (`PBMessage`, …). It now lists your Bot *entities*. **There is no alias** — scripts that expected the catalog must move to `cotctl bot-types list`.
- **`cotctl bots versions <BotType>`** still works but is **deprecated**: it prints a warning and delegates to `cotctl bot-types versions <BotType>`. It's slated for removal in `cotctl` 1.0.0.

See [Bot types](./bot-types.md) for the catalog commands.

## See also

- [Bot types](./bot-types.md) — the catalog of stage building blocks (`bots` ≠ `bot-types`)
- [Routines](./routines.md) — the PBScripts a `PBScript` stage invokes
- [Workflows](./workflows.md) — the full ParametrizedBot reference
- [Surveys](./surveys.md), [Users](./users.md) — what a bot references
- [apply](../commands/apply.md) — the order a directory apply follows, and the write permission each kind needs
- [validate](../commands/validate.md) — the offline check of a Bot file
