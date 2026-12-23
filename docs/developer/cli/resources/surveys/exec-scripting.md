---
title: Survey exec scripting
sidebar_label: Exec scripting
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/docs/surveys/exec-hooks.md, exec-contexts.md, exec-commands.md, exec-network-request.md, src/schemas/survey.schema.ts, src/lib/survey-validator.ts @ a9168d68 (2026-10-23) -->
<!-- 0.19.0: a stage's context in the raw format, and the update notice of a stage without one — repositories/cotctl/src/transformers/raw.transformer.ts, src/transformers/simplified.transformer.ts, src/lib/survey-stage-context.ts, src/lib/apply-helpers.ts @ a589a955 (2026-12-18) -->

Exec scripting is how a survey does things a static form can't: pre-fill a field from the current user, validate an answer against a business rule, call an external API when a button is pressed. Each question can carry an `exec` block with small JavaScript functions that run at defined points in its lifecycle.

The code runs in the **frontend, inside a Web Worker**, with a **60-second timeout**. Every script is a `function run()` (or `async function run()`) that **always returns an array of commands** — even an empty one.

## The six lifecycle hooks

```yaml
- type: textinput
  identifier: re_email
  label: "Email"
  exec:
    preload:
      context: "user#me"
      src: |
        function run() {
          const email = context['user#me'].email;
          return [{ cmd: 'SET_RESPONSES', value: [email] }];
        }
```

| Hook | Fires | Typical use |
|---|---|---|
| `preload` | When the survey is created/loaded | Pre-fill fields, load remote data |
| `onDisplay` | When the survey is opened for editing | Adjust the UI, set required/read-only conditionally |
| `onPlay` | When the user presses a custom button | Searches, user-triggered lookups |
| `validate` | Before submit | Custom validation — **must return a `RESULT`** |
| `postsave` | After saving | Post-processing, logging |
| `onSubmitSuccess` | After a successful submit | Webhooks, external notifications |

The order over a session is: `preload` → (user opens it) `onDisplay` → (button) `onPlay` → (submit) `validate` → `postsave` → `onSubmitSuccess`.

A stored question can carry three more stages — `onChange`, `presave` and `filter` — but **the webclient never runs them**. `validate` and every survey apply, dry run included, warn about them without refusing the file:

- **Both formats send and store it as written**, and both exports write it back, so an export of a question that has one re-applies unchanged. Its `src` is not asked for a `function run()`, since nothing runs it. Before 0.16.0 the simplified format never sent it, so re-applying a simplified export erased it from every question and `table` column that stored it.
- **The server parses its `src` as JavaScript when it saves the question**, so since 0.16.0 `validate` and the apply refuse a syntax error there in the simplified format too, as well as in the `filter` stage's `filter`. It is a semantic check, so `--skip-semantic-validation` turns it off. On a `table` column the server never parses the exec, so the simplified format only warns (see [Exec on a table column](#exec-on-a-table-column)).
- In the simplified format a stage is an **object** — `src` and `context`, plus `filter` on the `filter` stage. Any other value fails `validate`.
- **Saving the survey from the webclient's survey builder removes the three stages from every question**, whatever else the save edits, and the next dry run announces that the apply writes them back; the warning on a question says so. On a `table` column, opening or editing the column, or editing its table, in the builder may remove them.

If `validate` names a syntax error in one of these stages, fix the JavaScript at the path it gives, or remove the stage: the webclient never runs it, and the apply then erases it from the question.

Each hook accepts three fields:

- `src` — inline JavaScript, or a `file://` path relative to the YAML file, which must stay inside that file's directory (`cotctl` inlines it on apply). Must define `function run()`.
- `context` — a comma-separated string of the contexts to inject (see below).
- `button` — **only valid on `onPlay`** — configures the trigger button.

### A stage with a `src` needs a `context`

The webclient's survey builder reads the `context` of every stage that has a `src`, and cannot open a question or `table` column whose stage lacks one — an empty `context: ''` is enough. Separately, a question's `preload` or `onDisplay` with a `src` and no `context`, or an empty one, never runs, because the webclient does not register it; `validate` warns about that one.

- **What `cotctl` sends.** The simplified format sends `context: ''` for a stage whose YAML leaves it out, except a stage that keeps the `src` of a stored stage without a `context`, so it replaces a stored `context` the YAML leaves out with `''`. Since 0.19.0 the raw (`chat`) format sends `context: ''` too, for a stage that is new or whose `src` changes, and keeps a stored `context` the YAML leaves out, which an update that wrote the whole survey used to erase. `--legacy-replace`, which keeps nothing stored, sends `context: ''` for every stage with a `src` that leaves it out. To clear a stored `context`, write `context: ''`.
- **What an update tells you** (0.19.0+). A survey update names each `exec` stage left with a `src` and no `context`, as stored, in the questions and `table` columns it changes, and says which `context` to declare: `"user#me"` when a question's `preload` or `onDisplay` is among them, `''` otherwise. The dry run prints it, and so does the apply, before it asks for confirmation; `-q` drops it.

### The `onPlay` button

```yaml
    onPlay:
      context: "responses#self,user#me"
      src: "file://./scripts/lookup.js"
      button:
        label: "Search"
        type: flat          # flat | stroked | default
        theme: primary      # basic | basic-light | primary | accent | warn | white
        debounceTime: 2000  # milliseconds, minimum 1000 in the simplified format
```

Every key of `button` is optional, as the server stores them, and in the raw format the button may also be `null`. Since 0.16.0 a raw button saved without some of them — as older surveys hold one — exports and re-applies as stored; before, the raw format required all four keys and `surveys export --format raw` wrote a file its own `validate` refused. Since 0.18.0 the raw format refuses a `type` or `theme` outside the values above, as the simplified format already did — the server refused them anyway, on the button of any stage — and the webclient's `basic` and `basic-light` themes no longer draw a warning; `white` still does.

A `button` written on any stage other than `onPlay` is warned about in both formats since 0.18.0 — `"button" is ignored: the webclient shows a button only on exec.onPlay, not on exec.<stage>.` — on a question or a table column; the simplified format sends none, and the raw format still sends it, except on `exec.filter`.

## Contexts: what a script can read

A script only sees the data you declare in its `context` field. Declare the contexts as a comma-separated string, then read each one by key: `context['user#me']`.

| Context | Gives you |
|---|---|
| `user#me` | The responding [User](../../data-models.md#user) object |
| `user#company` | The company ID as a **string** (`user.company._id`) |
| `channel#self` | The [Channel](../../data-models.md#channel) running the survey |
| `task#self` | The [Task](../../data-models.md#task) linked to the channel |
| `message#self` | The [Message](../../data-models.md#message) that triggered the survey |
| `property#channel` | The channel's properties (an **array**) |
| `property#user` | The user's properties (an **array**) |
| `responses#self` | This question's current answer |

You can also read other answers in the same survey with `responses#<identifier>`, a parent survey's answers with `responses#parent#<identifier>`, and a sub-survey's answers with `responses#<identifier>@<sub_survey_code>`.

### Exec on a table column

A `table` column's `exec` runs in each cell, once per row, and differs from a question's in two ways:

- **Only `preload` and `validate` run in a cell.** The webclient never runs a column's `onDisplay`, `onPlay`, `postsave` or `onSubmitSuccess`. Both formats still send them, so `validate` and every apply warn about each one that carries code or a context. Since the server never parses a column's exec either, the simplified format only **warns** about a syntax error in any stage a cell never runs — these four and `onChange`, `presave`, `filter` — and still refuses one in `preload` or `validate`; the raw format refuses a syntax error in every stage of a column. A cell runs the column's `preload` with `src` alone, so it needs no `context` to run and `validate` does not warn about a missing one — though the survey builder still needs one to open the column (see [A stage with a `src` needs a `context`](#a-stage-with-a-src-needs-a-context)).
- **The `context` sees only the cell's own row.** `responses#self` is the cell, `responses#<identifier>` names another column of the same table, and `responses#parent#<identifier>` is looked up inside the row too. A root question, the table itself, or a column of another table resolves empty in the cell, and each gets its own warning. The reverse holds too: on a question outside the table, `responses#<column>` resolves empty, since a question's context sees the table as one question and never its rows; `validate` and every apply warn about it, naming the table the column belongs to. The static contexts (`user#me`, `task#self`, …) work as on a question.

None of these warnings changes the exit code.

<div className="alert alert--secondary">

**In a transition survey, `task#self` is not populated.** When a survey opens from a state-change transition (`canChange: survey`), only the channel-side contexts (`channel#self`, `property#channel`) carry data — the task isn't attached yet. Read what you need from those or from `responses#self` instead.

</div>

## Commands: what a script returns

`run()` returns an array of command objects that tell the survey what to do.

| Command | Shape | Effect |
|---|---|---|
| `SET_RESPONSES` | `{ cmd: 'SET_RESPONSES', value: [...], target?: 'self' \| <identifier> }` | Sets the saved answer (of this question, or another via `target`) |
| `SET_READONLY` | `{ cmd: 'SET_READONLY', value: 'true' \| 'false' }` | Locks/unlocks editing |
| `SET_REQUIRED` | `{ cmd: 'SET_REQUIRED', value: 'true' \| 'false' }` | Toggles required |
| `RESULT` | `{ cmd: 'RESULT', result: true \| false, value: 'message' }` | Controls validity (see below) |

Note that `SET_READONLY` and `SET_REQUIRED` take the **strings** `'true'`/`'false'`, not booleans.

### Validation with `RESULT`

In a `validate` hook, `RESULT` is **required**. If your array doesn't contain one, the survey treats the question as invalid and blocks submission. A `result: false` blocks submit and shows `value` as the message — and short-circuits, so no other commands in the array run. A `result: true` lets submission proceed.

```yaml
    validate:
      context: "responses#self"
      src: |
        function run() {
          const value = context['responses#self'];
          if (!value || Number(value) < 0) {
            return [{ cmd: 'RESULT', result: false, value: 'Must be zero or greater' }];
          }
          return [{ cmd: 'RESULT', result: true }];
        }
```

In other hooks `RESULT` is optional and there's no short-circuit — the remaining commands always run.

## Network requests

Every script has a global `networkRequest` for authenticated HTTP calls, plus `baseURL` for building internal URLs.

```javascript
async function run() {
  const data = await networkRequest(
    `${baseURL}/api/users`,
    { method: 'GET', headers: { 'Content-Type': 'application/json' } },
    { token: true }   // injects the current user's Bearer token
  );
  if (!data) return [];                       // undefined on failure — always null-check
  const name = data.data?.[0]?.name?.names ?? 'No data';
  return [{ cmd: 'SET_RESPONSES', value: [name] }];
}
```

Key behaviors:

- **It never throws.** On any failure — network error, 4xx, 5xx — it returns `undefined`. Guard with `if (!data) return [];`.
- Pass `{ token: true }` to attach the current user's JWT. **Never hardcode a token.**
- A `body` object is auto-serialized with `JSON.stringify` — don't pre-stringify it.
- There's no automatic retry and no request limit, but the 60-second worker timeout still applies.

## Editing scripts as files

Inline JavaScript inside YAML is awkward to write and review. Export with `--extract-scripts` to pull each script into its own `.js` file, referenced with `file://`:

```bash
cotctl surveys export my_survey -c acme -o my_survey.yaml --extract-scripts ./scripts/
```

On the next `apply`, `cotctl` inlines the file contents back in — so you get real editor tooling and clean diffs while the survey stays a single portable resource.

Two rules decide whether a reference is read (both since 0.14.0):

- **Only in a survey's script fields** — the `src` of a hook on a question or a table column, and the survey's own `src`, `editable.src` and `hidden.src`. A `file://` in any other `src` — an `exec` block at the survey's root, say, or a key that names no hook — keeps its text and is sent as written, with a warning.
- **Only inside the YAML file's directory.** `file://../…`, an absolute path elsewhere, or a symlink that leads outside it is refused, exit `1`. Keep the scripts folder under the folder that holds the YAML.

See [`file://` references](../../commands/validate.md#file-references) for the full rules.

## See also

- [Surveys](../surveys.md) — the survey landing
- [Logic & validation](./logic-and-validation.md) — declarative alternatives (conditional display, scoring)
- [Data models](../../data-models.md) — the shape of the context objects your scripts read
