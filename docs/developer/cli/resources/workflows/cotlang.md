---
title: COTLang in workflows
sidebar_label: COTLang
displayed_sidebar: developer
---

<!-- source: adapted from repositories/cotctl/docs/workflows/cotlang.md @ a589a955 (2026-12-18); engine and bot behavior: backend-monorepo release-5.13.8 -->

**COTLang** is the small expression language Cotalker uses to interpolate runtime values into a bot's configuration. When a bot fires, the strings in its stages' `data` are parsed as COTLang and resolved against the run — the commands of its grammar, such as `$VALUE#…`, `$OUTPUT#<stage>#…` and `$JOIN#…`, and, on COTLang v3 only, `$INPUT#…`.

A bot runs on one of two engines, **COTLang v2** and **COTLang v3**. They differ in what they resolve and in which characters break a plain text, so most of this page comes in two columns.

`{{…}}` is not one of those expressions: a Mustache placeholder in `data` reaches the bot as literal text, on both engines. Mustache renders only the `htmlTemplate` of a `PBTemplate` 3.0.0 stage or a `PBEmail` 3.0.0 or 3.0.1 stage, against `img` and `content`, the stage's `data.content`: `{{content.x}}` works there, while `{{task._id}}` renders empty. Their older versions take no `htmlTemplate`: they render a template file of the server as a JavaScript template literal.

You'll meet COTLang mainly in the `data` values of the bots you attach to transitions, StartForms, and survey triggers, and in the bots of SLAs, Schedules, Routines and Bots. Most of the time it just works. This page is about the ways it surprises people.

## Which engine runs a bot

On this page, the **engine** is the `version` of a bot — the graph of `start` and `stages` that a kind runs — and it is either COTLang v2 or COTLang v3. Each kind keeps it in its own field:

| Kind | Engine field |
|---|---|
| Workflow | The `version` of the bot in a `bots` list |
| SLA | [`pb.version`](../slas.md#pbversion-the-cotlang-engine) |
| Schedule | `body.version` |
| Routine | `body.version` |
| Bot | `parametrizedBot.version` |

`"v3"`, `"3"` or `3` runs COTLang v3. Any other value — `"v1"` or `"v4"` included — or none runs COTLang v2, the default engine. `"v1"`, `"1"` or `1` also makes the runner read the bot in an older format, a `config` map, so a bot with only `stages` stops with `Body not found`.

A Routine takes only `"v1"`, `"v2"` or `"v3"`: the Routine API refuses any other value, `"3"` and `3` included, and `cotctl` refuses a create, or an update that would write such a value, before it sends anything.

Three other `version` fields are not the engine:

- **A stage's `version`** (`"2.0.0"` on a `PBScript` stage, say): the version of that stage's bot type.
- **A Schedule's `runVersion`.**
- **A Bot's top-level `version`**, beside its `parametrizedBot`. It decides whether the Bot runs its `parametrizedBot` at all, whatever engine `parametrizedBot.version` names. On a Bot added to a Channel, `3` runs the `parametrizedBot`, `2` a deprecated older kind of bot, and any other value nothing: the server logs `BOT Version NYI`. A Bot with `global: true` is looked up only when its top-level `version` is `3` or higher, and `3` and `4` run the `parametrizedBot`; a higher value logs `BOT Version NYI`. A Bot YAML does not carry this field: `cotctl` sends `3` when it creates a Bot, and leaves the stored value alone on an update.

On an SLA, `cotctl` sends `pb.version: v3` when the YAML of a create leaves it out, and leaves the stored value alone on an update. It adds no engine `version` to the other bots it creates.

## What each engine resolves

| | COTLang v2 | COTLang v3 |
|---|---|---|
| `$VALUE#<key>` | Resolved, in `data` | Resolved, in `data`, `next` and `variables` |
| `$INPUT#…` | Not a command: the text stays as written | A command — see below |
| `$VAR`, `$IFNULL` | Not commands: the text stays as written. There are no `variables` | Commands |
| A stage's `next` | Never parsed | Parsed like `data` |
| Errors | A command that fails resolves to `undefined`, and the stage does not fail | A syntax error in `data` or `next` fails the stage as `UNHANDLED_ERROR` and stops the run: no branch catches it, `ERROR` included. One in `variables` escapes the engine, as a v2 `)` that closes nothing does: the whole run fails without any per-stage result |
| The `src` of a `CCJS` or `ESMCode` stage | Resolved like the rest of `data` | Left out of COTLang, when it is a string |
| The `htmlTemplate` and `cssTemplate` of a `PBEmail` or `PBTemplate` stage | Resolved like the rest of `data` | Left out of COTLang |

Any other `src` — on another stage type, or one that is not a string — is parsed on COTLang v3 like the rest of `data`.

**`$VALUE#<key>` reads the run's input, on both engines.** What that input holds depends on what runs the bot:

- **A Workflow bot fired by a state change**, such as a transition's `bots`: the Task as saved, with its fields at the root — `$VALUE#_id`, `$VALUE#channel`, `$VALUE#smState`.
- **A StartForm's bot** (`requiredSurvey.bots` of a state machine): `answer`, `task`, and `meta`, which holds `parentTask` and `taskGroup`.
- **A survey trigger's bot** (`surveyTriggers[].bots`): the Task with its fields at the root, plus `sentAnswer`, the answer that fired it.
- **An SLA:** only `taskGroupId`, `taskId` and `channelId` — the ids, not the Task, its TaskGroup or its Channel.
- **A Schedule:** its `body.data`.
- **A Routine run by a `PBScript` stage:** the `data.data` of that stage — one key per input the Routine declares.
- **A Bot:** the data its trigger passes.

A path into the input is written with `|`, not with a dot: `$VALUE#task|_id` reads the `_id` of `task`, while `$VALUE#task._id` looks for a key named `task._id` and resolves to `undefined`, on both engines.

**`$INPUT` is a COTLang v3 command.** It reads the run's context: its context mapping, or else the run's input. Its first argument names what it reads — `task` or `tasks`, `taskGroup` or `taskGroups`, `answer` or `answers`, `channel` or `channels`, `message` or `messages`, `slash`, `custom` or `parentTask`; any other fails with `Unknown $INPUT key`, and one the input does not hold with `Direct Mapping Failed`. With fewer than two arguments or more than three it fails with `Unknown $INPUT format`. In an SLA it always throws — with `NYI` for `task`, `taskGroup` or `channel`, singular or plural, whose ids an SLA's input holds but `$INPUT` does not fetch, and with `Direct Mapping Failed` for any other — so the stage fails unless the expression is wrapped in `$IFNULL`. On COTLang v2 it is not a command, and the text stays as written.

## Reserved characters

A plain text in `data` — a value that is not a command — is parsed too, and a few characters mean something to the grammar. Which ones, and what happens, depends on the engine:

| Character | COTLang v2 | COTLang v3 |
|---|---|---|
| `=` | Plain text. It means something only inside a `[fn=>k=v]` argument, where the first `=` ends the key and the rest is the value | Outside a `[fn=>k=v]` function, a parse error: `a=b`, `?a=b` and `$VALUE#a=b` fail the stage. Inside one, a single `=` separates the key from the value |
| `#` | Separates a command's arguments: `$VALUE#a#b` logs a format error and resolves to `undefined`. Plain text anywhere else | Separates a command's arguments; anywhere else a parse error, as in `Issue #5` or `$VALUE#a#b` |
| <code>&#124;</code> | A value that is not a command is split at a <code>&#124;</code> outside parentheses or brackets and read as a path: <code>a&#124;b</code> resolves to `undefined` | The pipe operator: <code>a&#124;b</code> resolves to `undefined`, and <code>abc&#124;0</code> to `a` |
| `)` | One that closes nothing crashes the engine with a `TypeError`, as in `Hola :)`: the whole run fails without any per-stage result, those of the stages before it included. A closed pair stays as written | A parse error, as in `Hola :)`, and so is a closed pair inside a text, as in `Precio (USD)` |
| `]` | Like `)`: one that closes nothing crashes the engine and fails the run, and a closed pair stays as written (`see [x]`) | A parse error, as in `see [x]`: `[…]` is valid only as a function in a pipe |

On COTLang v3 a parse error fails the stage, with `Unexpected end of input`, or with `Cannot resolve expression` when nothing in the value parses, as with `[x]`. On COTLang v2, a Routine that crashes this way while a `PBScript` stage runs it fails its caller's run too.

### Escaping on COTLang v3

COTLang v3 has two ways to make a reserved character plain text:

- **A backslash** before `=`, `#`, `|`, `(`, `)`, `[`, `]` or a backtick. v3 drops the backslash: `company\=acme` resolves to `company=acme`, and `Issue \#5` to `Issue #5`. v3 also accepts `\\`, `\/`, `\b`, `\f`, `\n`, `\r`, `\t` and `\u` with four hex digits, but keeps each as typed, backslash included.
- **A raw literal**: the value between triple backticks. Nothing inside it is evaluated; only an escaped backtick is unescaped. It must be the whole value, a whole argument of a command, or sit inside parentheses: text right before or right after it fails to parse.

In YAML, write the backslash inside single quotes (`'company\=acme'`) or doubled inside double quotes (`"company\\=acme"`), since `"company\=acme"` is not valid YAML, and quote a value that starts with backticks.

### No escape on COTLang v2

COTLang v2 has neither form: a backslash and backticks are part of the text, so write them only in a bot that runs on v3. Its only protection is grouping: a pair of parentheses or brackets stops `#` and `|` from splitting what it holds, and in a command's arguments one outer pair is stripped — `$JOIN# #(a#b)#c` resolves to `a#b c`.

### The classic break: a URL with a query string

```yaml
data:
  # Fails to parse on COTLang v3: there the `=` in the query string is reserved.
  url: "https://example.com/api?company=acme&token=abc"
```

On COTLang v2 this URL passes as written, since `=` is plain text there. On v3, escape each `=`:

```yaml
data:
  url: 'https://example.com/api?company\=acme&token\=abc'
```

…or wrap the whole URL in a raw literal:

````yaml
data:
  url: '```https://example.com/api?company=acme&token=abc```'
````

## Working around it

| You need | On COTLang v2 | On COTLang v3 |
|---|---|---|
| An `=`, as in `?foo=bar` or `Bearer token=…` | Write it as is | Escape it with a backslash, or use a raw literal |
| A `#`, as in `#tag` or `Issue #5` | Write it as is outside a command. Inside a command's argument, put it in a pair of parentheses: `(a#b)` | Escape it with a backslash, or use a raw literal |
| A <code>&#124;</code> | Keep it inside a closed pair of parentheses or brackets | Escape it with a backslash, or use a raw literal |
| A `)` or `]` that closes nothing | No escape exists: close the pair, or leave the character out | Escape it with a backslash, or use a raw literal |
| A closed pair inside a text, as in `Precio (USD)` | Write it as is | Escape each parenthesis or bracket with a backslash, or use a raw literal |

When a bot takes the query of a URL as an object — the `queryString` of an `NWRequest` stage — prefer it over a hand-built URL: the `=` then never appears in the text.

On COTLang v3, a `CCJS` or `ESMCode` stage can also assemble the value: v3 leaves the `src` of those two stage types as written, so the script can hold an `=` or a `#` itself; return the assembled string. On COTLang v2 their `src` is read through COTLang like the rest of `data` — see [Network & code](../../workflow-bots/network-and-code.md#esmcode).

## Moving a bot from COTLang v2 to v3

COTLang v3 parses every string of a stage's `data`, `next` and `variables` — except the `src` of a `CCJS` or `ESMCode` stage and the templates of `PBEmail` and `PBTemplate` — and a syntax error in `data` or `next` fails the stage as `UNHANDLED_ERROR`, which stops the run without taking `ERROR`; one in `variables` escapes the engine and fails the whole run without any per-stage result, as a v2 `)` that closes nothing does. COTLang v2 never parses `next`, and a command that fails resolves to `undefined` without failing the stage. So a bot that works on v2 can break on v3 from plain text alone: a URL with `?a=b`, a `#` heading, a `(…)`. Check its texts against [Reserved characters](#reserved-characters) before you change its `version`.

## Debugging tip

If a stage fails on COTLang v3 with `Unexpected end of input` or `Cannot resolve expression`, or a run on v2 fails without any per-stage result, suspect a reserved character. Temporarily replace the suspect value with a hardcoded `"ok"`; if the bot then reaches the next stage, the original string was the problem — escape the character on v3, or rework the text on v2 as [Working around it](#working-around-it) shows.

## See also

- [Workflows](../workflows.md) — where bots attach
- [SLAs](../slas.md#pbversion-the-cotlang-engine) — choosing an SLA's engine
- [Network & code](../../workflow-bots/network-and-code.md) — what COTLang v2 does to a script's `src`
- [Merge semantics](./merge-semantics.md) — how bot `data` is preserved across applies
