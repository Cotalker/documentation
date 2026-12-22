---
title: 'Workflow bots: network & code'
sidebar_label: Network & code
displayed_sidebar: developer
---

<!-- source: adapted from repositories/cotctl/docs/workflows/bots/nw-request.md, nw-bot-v2-v3.md, ccjs.md, esm-code.md, pb-script.md @ a589a955 (2026-12-18), whose examples still use Mustache placeholders; COTLang engines and bots: backend-monorepo release-5.13.8 -->

This family is the workflow's connection to the outside world and its escape hatch when no first-party bot fits:

- **`NW*` — network bots**: make an HTTP request (`NWRequest`) or bridge to a legacy v2 bot (`NWBotV2V3`).
- **Script-executing bots** (`CCJS`, `ESMCode`, `PBScript`): run arbitrary JavaScript. These are **gated** — the CLI blocks `apply` unless you pass `--allow-script-bots`, and the webclient will not render or execute them otherwise.

:::warning Gated bots
`CCJS`, `ESMCode` and `PBScript` execute arbitrary code and can break security boundaries. Use them only when no first-party bot can do the job, and apply with the flag:

```bash
cotctl workflows apply -f workflow.yaml -c <profile> --allow-script-bots
```
:::

The examples below read the run's input with `$VALUE#<key>`. Which keys that input holds depends on what runs the bot, so a comment beside each says which one it assumes — see [What each engine resolves](../resources/workflows/cotlang.md#what-each-engine-resolves). A `{{…}}` placeholder is not COTLang: it reaches the bot as literal text, on both engines.

## NWRequest

Generic HTTP request (GET/POST/PATCH/PUT/DELETE/OPTIONS) with optional Cotalker internal auth, query strings, JSON body and a dry-run mode.

Key parameters: `url`, `method`, `headers` (optional), `defaultAuth` (attach the caller's Cotalker token), `queryString` (object appended to the URL), `body` **or** `sbody` (JSON body / stringified JSON — mutually exclusive), `simulation` (skip the real call, return `{ statusCode: 999, data: <config> }`).

Branches: `SUCCESS` (status < 400), `ERROR` (≥ 400 after retries, or transport error).

```yaml
# A bot on a transition: the saved Task is at the root of $VALUE
- key: s1
  name: NWRequest
  version: "2.0.0"
  data:
    url: "https://api.example.com/sync"
    method: "POST"
    defaultAuth: false
    headers:
      Content-Type: "application/json"
    body:
      taskId: "$VALUE#_id"
      state: "$VALUE#smState"
    simulation: false
  next:
    SUCCESS: ""
    ERROR: ""
```

Gotchas:

- Auto-retries on `ECONNRESET`, HTTP 429 (honoring `Retry-After`, up to 30 s) and HTTP 502 to the configured external host.
- Total request timeout is 600 s (10 min).
- `body` and `sbody` cannot be used together.
- `simulation: true` is the way to test the YAML without side effects.

## NWBotV2V3

Internal adapter that wraps a legacy v2 bot endpoint so it can be called from the v3 engine. Posts the channel context, the last message and the caller's `me` payload to the v2 bots service.

Key parameters: `process` (v2 bot process name), `channel`, `messages` (only the LAST one is forwarded), `uri` (optional override; defaults to `http://<USERVICES_HOST>:<UXPORT>/bots/process/<process>`).

Branches: `SUCCESS`, `ERROR`.

```yaml
# A stage of a Routine whose dataType declares channel_id and message, the Message as an object
- key: s1
  name: NWBotV2V3
  data:
    process: "legacy-classifier"
    channel: "$VALUE#channel_id"
    messages:
      - "$VALUE#message"
  next:
    SUCCESS: ""
    ERROR: ""
```

Gotchas:

- Requires env vars `USERVICES_HOST` and `UXPORT` unless `uri` is provided.
- Rarely used in modern workflows — consider migrating the underlying v2 bot instead.

## CCJS

Sends arbitrary JavaScript (`src`) plus `data`, workflow `input` and previous `output` to the `faas-native-products` Lambda and returns its output. The escape hatch when no first-party bot covers your case. **Gated by `--allow-script-bots`.**

Key parameters: `src` (the JS; the handler receives `{ input, output, data, env, useDefaultCotalkerAuth, defaultCotalkerAuthToken }`), `data` (object passed to the script), `useDefaultCotalkerAuth` (inject a Cotalker token), `hideOutput` (don't forward the potentially large results history).

Branches: `SUCCESS` (Lambda `status=success`), `ERROR`.

```yaml
# Apply with: --allow-script-bots
- key: s1
  name: CCJS
  version: "2.0.3"
  isCritical: true
  risks: "Executes arbitrary JS in a FaaS Lambda"
  data:
    useDefaultCotalkerAuth: true
    data:
      taskId: "$VALUE#_id"     # a bot on a transition: the saved Task is at the root
    src: |
      const computed = data.taskId.length;
      return { computed };
  next:
    SUCCESS: ""
    ERROR: ""
```

`fetch` availability depends on the version: **`2.0.0`+ (FaaS)** has `fetch`; **`default` (legacy `isolated-vm`)** does **not** (`ReferenceError: fetch is not defined`). If pinned to `default` and you need HTTP, move to `2.0.0`+ or make the call with `NWRequest` and feed the response back via `data`.

The script receives an `env` object with Cotalker's internal hosts — pick the right one:

| Variable | Points to | Use for |
|----------|-----------|---------|
| `BASEURL` | internal API host (private network) | server-to-server calls inside the cluster (not browser-reachable) |
| `EXTERNAL_API_URL` | public API host | calls whose result reaches a browser or external caller |
| `EXTERNAL_APP_URL` | public webclient host | URLs clicked by end users (emails, notifications) |
| `FAASURL` / `FAAS_PRODUCTS_URL` | internal FaaS gateway / products endpoint | calling other FaaS endpoints |

For modern ESM imports and `isolated-vm` sandboxing, prefer `ESMCode`.

## ESMCode

Runs modern ES-module JavaScript in an `isolated-vm` sandbox via the `esmcode-runner` Lambda. Supports dynamic dependencies fetched from CDNs, pinned to exact versions. **Gated by `--allow-script-bots`.**

Key parameters: `src` (must `export default async function main({ fetch, console, env, input, data, output }) { … }`), `deps` (`{ "<pkg>": "<exact-version>" }` — semver ranges are rejected), `data`, `useDefaultCotalkerAuth`, `hideOutput`.

Branches: `SUCCESS`, `ERROR`.

```yaml
# Apply with: --allow-script-bots
- key: s1
  name: ESMCode
  version: "1.0.0"
  isCritical: true
  risks: "Executes ESM JS in an isolated-vm sandbox"
  data:
    deps:
      papaparse: "5.4.1"
    src: |
      import Papa from 'papaparse';
      export default async function main({ data }) {
        const parsed = Papa.parse(data.csv, { header: true });
        return { rows: parsed.data.length };
      }
    data:
      csv: "$VALUE#csv"        # in a Routine whose dataType declares csv
  next:
    SUCCESS: ""
    ERROR: ""
```

Gotchas:

- `axios` is **blocked** by the sandbox — use the provided `fetch`.
- Bundle builds are cached for 7 days, then rebuilt on miss.
- For the legacy CommonJS-only sandbox, use `CCJS`.

<div className="alert alert--warning">

**On COTLang v2, a script's `src` is read through COTLang too.** COTLang v2, the default engine, resolves every string of a stage's `data`, the `src` of a `CCJS` or `ESMCode` stage included. A `|` outside parentheses or brackets makes the whole `src` resolve to `undefined`, so a `||` there empties it: a `CCJS` stage on its default version or `2.0.0` runs an empty script, and one on `2.0.1` or later, or an `ESMCode` stage, fails with `"src" is required`. Inside a pair, as in `if (a || b)`, it stays as written. A `)` or `]` that closes nothing, as in `log(':)')`, crashes the engine: the run fails without any per-stage result. COTLang v2 has no escape: write `a || b` as a ternary (`a ? a : b`), and build a stray `)` or `]` with `String.fromCharCode(41)` or `String.fromCharCode(93)`. See [COTLang](../resources/workflows/cotlang.md#reserved-characters).

**COTLang v3 leaves the `src` of a `CCJS` or `ESMCode` stage as written**, when it is a string. Any other `src` in a stage's `data` — on another stage type, or one that is not a string — is parsed like the rest of `data`, where an `=` or a `#` fails the stage.

`cotctl` warns of any `|` in the `src` of a `CCJS` or `ESMCode` stage (`S10`): `validate` on the bots of a Workflow (0.18.0+) and of a Routine, an SLA, a Schedule and a Bot (0.19.0+), and the dry run and the apply of all five. Since 0.19.0 the warning also says which `|` empties the `src` on COTLang v2 (it already asked for the ternary); it still fires on any `|`. A bot whose `version` is `"v3"`, `"3"` or `3` is not warned of. `S10` looks only at the `src` of those two stage types: it says nothing of a `src` in another stage's `data`, which COTLang v3 parses. `cotctl` adds no engine `version` to a bot it creates, a Bot's `parametrizedBot` included: only an SLA's `pb.version` defaults to `v3` on create.

</div>

## PBScript

Loads a packaged `COTPBScript` by `code` and runs its `parametrizedBot` body through the controller with your `data` as input. Returns a `{ key → result }` dictionary from each stage of the wrapped script. **Gated by `--allow-script-bots`.**

Key parameters: `code` (the pbscript code to look up), `data` (input forwarded to the wrapped script — one key per entry of the routine's `dataType`). The Routine reads each input with `$VALUE#<key>`, on COTLang v2 and v3 alike. `data.data` is **required**: write `data: {}` when the routine takes no input, and never put an input beside `code`, where it doesn't reach the routine. Since 0.14.0 every apply refuses a new `PBScript` stage without it — see [Required `data` entries](./index.md#required-data-entries).

Branches: `SUCCESS` (the wrapped script produced at least one stage result), `ERROR` (the wrapped script produced no stage result).

```yaml
# Apply with: --allow-script-bots
- key: s1
  name: PBScript
  version: "2.0.0"
  isCritical: true
  risks: "Runs an arbitrary packaged PB script"
  data:
    code: "my-custom-pbscript"
    data:
      task_id: "$VALUE#_id"    # a bot on a transition: the saved Task is at the root
  next:
    SUCCESS: ""
    ERROR: notify_failure     # a stage that tells a channel the team watches
```

Gotchas:

- **`ERROR` is taken only when the Routine returns no result.** A run that crashes inside the Routine stops this run as `UNHANDLED_ERROR` without taking any branch, and on `2.0.0` so does a script that is not found (an unknown `code`); on the default version, an unknown `code` makes the run fail without taking any branch. A Routine that ends on one of its own `ERROR: ""` branches still returns results, so this stage takes `SUCCESS`. Handle a failure inside the Routine that has it — see [Give every stage that can fail an error path](../resources/routines.md#give-every-stage-that-can-fail-an-error-path).
- **An input the Routine marks `required` is only warned of, and only on a Workflow.** The dry run and the apply of a Workflow — `apply` and `workflows apply` — warn of a `PBScript` stage whose `data.data` lacks such an input, and never refuse it. `validate` does not check it, nor do the dry run and the apply of a Bot, an SLA, a Schedule or a Routine: compare `data.data` with the Routine's `dataType` yourself (`cotctl routines get <code>`).
- `PBScript` is for **reusable, named** bot bundles. For ad-hoc JavaScript prefer `CCJS` or `ESMCode` (also gated).
