---
title: Troubleshooting
sidebar_label: Troubleshooting
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/lib/validate-bot-versions.ts, src/lib/validate-cron.ts, src/commands/bots.ts, src/commands/bot-types.ts @ a9168d68 (2026-10-23) -->
<!-- the Skills entries, the table column min and the Survey-only flags: repositories/cotctl/src/lib/skills-refresh.ts, src/lib/skills-manager.ts, src/lib/survey-validator.ts, src/lib/survey-only-flags.ts, docs/troubleshooting.md @ acc260a9 (2026-11-14) -->
<!-- 0.19.0 (write permission and [write-check], login's prompts, an integer a number cannot hold, the Workflow transitions and new States, VERSION_MISMATCH, routines test, the table columns): repositories/cotctl/src/lib/{write-access,write-check-notice,token-access,document-write-access,profile-overwrite,confirm-prompt,yaml-parse,keyed-patch,routine-test-report,log-get,table-column-removal,apply-helpers,validate-remote,offline-checks}.ts, src/schemas/workflow.schema.ts, src/commands/{login,routines}.ts, docs/troubleshooting.md, CHANGELOG.md @ 6eac7798 (2026-12-22); the transitions before 0.19.0: src/lib/workflow-activation.ts, src/resources/state-machine.resource.ts @ release-0.18.0 -->
<!-- what the server refuses, and the releases that carry its version check: repositories/backend-monorepo/packages/svc-core/server/api/v1/task/validation/sm-state-machine.validate.ts and the tags release-5.13.6, release-5.13.7 @ 5e8eca2ea3 -->

Most `cotctl` errors are clear and tell you how to fix them. This page collects the ones you're most likely to hit, organized as **symptom → cause → fix** so you can scan for yours quickly.

## Installation & setup

### `cotctl: command not found` after a global install

- **Cause:** the npm global bin directory isn't on your `PATH`.
- **Fix:** confirm where npm installs global binaries with `npm bin -g`, and add that directory to your `PATH`. As a quick workaround, you can always run the tool via `npx @cotctl/cli <command>`.

### `It was not installed automatically: …` / `cotctl cannot update itself here: …`

- **Cause:** this copy of `cotctl` can't update itself (from 0.14.0), so it didn't try: there is no write permission on npm's global directory, it is a standalone binary, it was not installed with `npm install -g`, or it runs on Windows. The first message comes from the automatic update, the second from `update` at the prompt or `cotctl update`.
- **Fix:** run the update command the message prints, with whatever permissions npm's global directory needs — `cotctl` never runs `sudo`. On an update without breaking changes your command still ran, on the current version; from the prompt or `cotctl update` it exited `1` without running anything. See [When cotctl can update itself](./commands/update.md#when-cotctl-can-update-itself).

### `Could not update cotctl to <version>: …`

- **Cause:** the update was attempted and npm failed — no network, a registry that didn't answer in time — or `npm root -g` points somewhere other than where this `cotctl` lives, as happens when several Node installations (nvm, Volta) each have their own `npm`.
- **Fix:** run the `npm install -g` command the message prints, with the `npm` of the Node installation `cotctl` runs from. On an update without breaking changes your command still ran, on the current version, and `cotctl` will not retry that version for 12 hours; after choosing `update` at the prompt, it stopped without running the command.

### `Another cotctl process is installing an update right now.`

- **Cause:** a `cotctl` in another terminal or script is installing the new version at that moment. Nothing failed.
- **Fix:** on an update without breaking changes your command ran anyway, on the current version. After `update` at the prompt, or from `cotctl update`, it exited `1` without running anything — `5` when the prompt was offering the fix for a [data-loss advisory](./commands/update.md#data-loss-advisories). Run it again once that install finishes, and do **not** run `npm install -g` meanwhile: two installs at once can break the global installation.

### `` cotctl <version> has a known data loss in `cotctl <command>` (<id>): … ``

- **Cause:** from 0.16.0, a published advisory names this version of `cotctl` and this command, so the command did not run — `--dry-run` included — and the exit code is `5`.
- **Fix:** update `cotctl` with `cotctl update`, or with the command the message prints, and run the command again. To run this version anyway, set `COTCTL_ACCEPT_ADVISORY=<id>` with the id the message names; `COTCTL_NO_UPDATE_CHECK` does not turn it off. See [Data-loss advisories](./commands/update.md#data-loss-advisories).

### `[cotctl] Warning: Could not update the Claude Code skills in <dir> (<reason>); set COTCTL_NO_SKILLS_REFRESH=1 to stop trying.`

- **Cause:** from 0.17.0, before every command `cotctl` brings the Claude Code Skills it installed up to its version, and this time it failed in that directory. The reason is an error code such as `EIO`, followed by the file or folder it happened on. A directory `cotctl` cannot write to is skipped without this line.
- **Fix:** nothing stopped — the command ran anyway — but the line comes back before every command until what it names is fixed. `cotctl skills update` reports the failure per directory, with exit `1`. Fix what it names, or set `COTCTL_NO_SKILLS_REFRESH=1` to stop the attempt. See [Skills](./skills.md#keeping-the-skills-in-step-with-cotctl).

### `Warning: Not updated because it was edited: <skills> in <dir>; …`

- **Cause:** someone edited those Skills after `cotctl` installed them — or put a symbolic link in place of one of their files or folders — so the update to this `cotctl` version left them as they were. It is said at each new version that ships for them something other than what `cotctl` last wrote there.
- **Fix:** nothing failed. To take this version's content, run the command the line names (`cotctl skills update --<scope> --force`): it copies the edited Skills to `~/.cotctl/skills-backup/` first. To keep the edits, do nothing.

### `<dir>/.cotctl-manifest.json was written by a newer cotctl, so nothing was installed; …`

- **Cause:** `cotctl skills install`, or `cotctl skills uninstall --all` (`… nothing was uninstalled`), found the record a newer `cotctl` keeps of the Skills in that directory, so it changed nothing and exited `1` (0.17.0+).
- **Fix:** run `cotctl update`, then the same command again. `cotctl skills uninstall <name>` still removes a single Skill there.

## Authentication & profiles

### `--company/-c is required`

- **Cause:** the command needs to know which company to act on and you didn't say. There's no default profile, by design.
- **Fix:** add `-c <profile>`. Run `cotctl profile list` to see the available names.
- **In a pipeline:** export an [environment credential](./authentication.md#running-without-a-profile-the-environment-credential) instead — `COTCTL_TOKEN` plus `COTCTL_API_URL` — and `-c` becomes unnecessary. Since 0.12.0 the error also tells you **which of the two variables is missing** if you exported only one.

### `Profile '<name>' not found`

- **Cause:** that profile doesn't exist locally (typo, or you never logged in to it).
- **Fix:** check `cotctl profile list`; run `cotctl login` if it's missing.

### `Session expired for profile "<name>"` / `Failed to refresh token`

- **Cause:** the token is more than 7 days old, or it was revoked server-side. Since 0.18.0 the automatic re-login asks for the password only when stdin and stderr are terminals, so a run with stderr redirected stops here at once, exit `1`.
- **Fix:** run `cotctl login` again for that environment.

### `Network error: <METHOD> <url> got no response (<cause>)`

- **Cause:** the request never got an answer — the cause carries the system code, such as `ECONNREFUSED`, `ECONNRESET` or `ENOTFOUND`. Before 0.18.0 this read `Error: fetch failed`, and a session refresh that got no response asked for a new login. Since 0.18.0 a read, a dry run and the session refresh are sent again, up to twice, with a line on stderr before each retry; a write is never sent again, and its error adds that it may or may not have been applied.
- **Fix:** check the network or the API URL of the profile. After a failed write, read the entity back — `cotctl <kind> get` — before re-running.

### `This apply needs a confirmation, and there is no terminal to answer it on: …` — or `This command needs a confirmation` / `an answer`

- **Cause:** since 0.18.0 a command asks only when stdin, stdout and stderr are terminals and `CI` is unset, empty, `0`, `false` or `no`. A run in a CI step, an agent's shell, or with its output piped or redirected (`| tee`, `> file`, `--json | jq`) fails at the question, exit `1` (`2` when the same apply already refused a document as invalid input), and an answer piped into stdin (`echo y | …`) is no longer taken for one. Outside an apply the message starts `This command needs a confirmation`, or `This command needs an answer` for a question that is not a yes or no.
- **Fix:** pass the flag the message names — `-y` once a person has confirmed the change, or `--dry-run` for an apply; `--no-mcp` for `skills install` and `skills uninstall --all`; `--token @<path>` or `--token -` for `login`. See [CI/CD](./ci-cd.md).

### `API Error 401`

- **Cause:** the token is invalid.
- **Fix:** re-authenticate with `cotctl login`.
- **With `COTCTL_TOKEN`:** the message names the API URL the token was sent to. `cotctl` checks the token's expiry before sending it, so a `401` here usually means a revoked token, or one issued by another environment than `COTCTL_API_URL`. Mint a fresh ApiToken and update the variable.

### `… is not recognized as an ApiToken` / `… is a user session JWT`

- **Cause:** since 0.15.0, `cotctl login --token`, `--paste-token` and `COTCTL_TOKEN` accept only a token whose `type` claim is `api-token` and that carries `_id` and `company` claims. A session JWT copied from the browser has none of that, and neither does an ApiToken old enough to predate the claim.
- **Fix:** mint an ApiToken with `cotctl login`, or have an admin issue one from the webclient's ApiTokens panel, and use that one.

### `API Error 404` on every request, with `/api/api/` in the URL

- **Cause:** before 0.15.0, an `--api-url` or `COTCTL_API_URL` ending in `/api` doubled the prefix.
- **Fix:** update `cotctl`. It now drops a trailing `/api`, with a notice; or remove it from the value yourself.

### `API Error 403` / `Forbidden (HTTP 403)`

- **Cause:** the logged-in user lacks a permission the request needs — for a Survey, usually the survey administration permission. Since 0.14.0, `routines get`, `routines export`, `routines test`, and an apply of a Routine without `id` that already exists also need **`admin-pbscripts-read`** — the permission `routines list` already needed. Which of the two messages you get depends on the kind; see [apply](./commands/apply.md#a-word-on-rate-limits-and-permissions).
- **Fix:** this is a Cotalker permissions matter — ask the company's administrator to grant the user the needed permissions, then retry.
- **Since 0.19.0** an apply, its `--dry-run` and `validate --remote` check the write permission before sending anything, so a write the token cannot make usually fails with [`the token lacks <permission>`](#token-lacks-permission) instead of a `403`.

### `the token lacks <permission>, which this write needs. …` {#token-lacks-permission}

- **Cause:** since 0.19.0, a document the token cannot write is refused before anything is written, with exit `1`, by `--dry-run`, by `validate --remote` (as `R9`) and by the apply alike — a document that would change nothing included. With a read-only token the dry run used to announce `Would UPDATE` and exit `0`, and the apply then failed with a `403`. The rest of the message says what limits the token: `No AccessRole of its User grants it` or, for an ApiToken with its own list of permissions, that either that list or its User's AccessRoles may. `apply --dir` checks the whole directory first, so the run stops before any kind is written; under `--json` the error has the type `WritePermission`.
- **Fix:** do what the message says — ask an admin for an AccessRole that grants the permission, or use another profile; for an ApiToken with its own list, use one without a list whose User holds it. To check the YAML with no token at all, run `cotctl validate` without `--remote`. A Webhook, and the create of a Schedule, need no write permission. See [apply](./commands/apply.md#write-permission).

### `Could not check whether this token can write (…) [write-check: <cause>]. …` {#write-check}

- **Cause:** a warning, since 0.19.0: `cotctl` could not read what the token may write — or, for a Workflow, the stored Group that decides it — so it could not run the check above. The cause is `network`, `unexpected-shape` or `http-<status>`. The read of what the token may write waits 10 seconds at most; the read of a Workflow's stored Group has no limit of its own.
- **Fix:** nothing stopped: the run goes on, and the server still enforces its permissions, so it may refuse a write that a preview announced. If the warning comes back, check the network or the API URL. See [apply](./commands/apply.md#write-check).

### `Attempted to modify a read-only field (path: …)`

- **Cause:** the server refused a field `cotctl` sent in a JobTitle, User or Routine (`routines apply`) update.
- **Fix:** report it as a bug — `cotctl` should not send that field.

### `Could not discover API URL from <url>`

- **Cause:** the webclient URL is wrong, or (common on-premise) the webclient doesn't serve the variables file `cotctl` reads to find the API.
- **Fix:** double-check the `--url`. On-premise, pass the API explicitly with `--api-url https://api.empresa.com`.

### `COTCTL_COMPANY_ID=<id> does not match the company of COTCTL_TOKEN`

- **Cause:** the pipeline secret holds a token for another company than the one `COTCTL_COMPANY_ID` asserts.
- **Fix:** check which token the secret holds. The run stops before sending anything and exits non-zero; the code depends on the command — see [Asserting which company the job expects](./authentication.md#company-mismatch-exit-codes) — so a script should test for non-zero.

### `Login cancelled — the existing profile "<name>" was not overwritten.`

- **Cause:** `cotctl login` was about to save a profile under a name that already exists, and the answer to `Overwrite? (y/N)` was not `y` — since 0.19.0 a Ctrl-C or Ctrl-D there too, which exited `0` with nothing printed. Since 0.16.0 the name can come from `-c` as well as `--profile` (see [Naming the profile](./commands/login-logout.md#naming-the-profile)), and the question normally comes before authenticating, so nothing was minted — except when another process created the profile while `login` ran, where the message names the token left behind. With no terminal and no `--yes`, it exits `1` before any request with `Profile "<name>" already exists, so overwriting it needs a confirmation, and there is no terminal to answer it on: …` instead, followed by `Re-run with --yes to overwrite it once a person has confirmed it, or with --profile <name> to save under a different name.`
- **Fix:** pick another name with `-c` or `--profile`, or pass `--yes` to overwrite — after checking that the name is the profile you mean to replace.

### `Login cancelled.` — or `Login cancelled — the company behind this token could not be confirmed.` {#login-cancelled}

- **Cause:** the first comes from a Ctrl-C or Ctrl-D at the `Email:` prompt of `login --no-browser`. The second, from an answer other than `y` to `Save the profile with an unverified company label? (y/N)`, which `login` asks when the environment cannot confirm which company the token belongs to. Both exit `1` and save nothing; since 0.19.0 a Ctrl-C or Ctrl-D there does too, where it exited `0` with nothing printed.
- **Fix:** run `login` again. For the company label, check `--url` and `--subdomain` first; pass `--allow-unverified-company` only where the company request fails or answers no company, since `--yes` does not answer that question. See [login](./commands/login-logout.md#overwriting-an-existing-profile), and its [Email/password flow](./commands/login-logout.md#emailpassword-flow) for the `Email:` prompt.

### `Token does not belong to the specified company`

- **Cause:** the token was issued for a different company than the subdomain/URL you specified.
- **Fix:** verify the `--subdomain` and `--url` match the environment you intend.

## YAML & validation

### `YAML parse error`

- **Cause:** invalid YAML syntax — usually indentation or a stray character. Since 0.19.0, also [an integer a number cannot hold exactly](#inexact-integer).
- **Fix:** check indentation (spaces, not tabs) and formatting. Running `cotctl validate -f <file>` points at the problem line.

### `… is an integer a number cannot hold exactly — it would load as …` {#inexact-integer}

- **Cause:** since 0.19.0, every command refuses a YAML file that holds an unquoted integer a number cannot hold exactly, such as `9007199254740993`, in any kind and any field, when it loads the file — before any request, with exit `1`, dry runs included. YAML used to load it as its neighbour without a word, so another number was sent: a Survey's `max: 9007199254740993` became `9007199254740992`. The message names the line: `line <N>: <integer> is an integer a number cannot hold exactly — it would load as <number>, so cotctl refuses the file rather than send another number.` An integer too large for any number reads `… — no number holds it, so cotctl refuses the file …` instead, and a literal longer than 40 characters is shown by its first 40, followed by `…`. `validate -f`, `apply -f` and each kind's `apply` prefix it with `YAML parse error in <file>:`, `validate --dir` with `YAML parse error:`, and `apply --dir` prints it under the file's entry.
- **Fix:** write an integer within ±9007199254740991, or quote it where the field takes text. A YAML export from 0.19.0 writes such a stored integer with the digits that load back exactly; an export made earlier is refused until you write those digits — see [Export & import](./commands/export-import.md#integers-a-number-cannot-hold-exactly).

### `file:// path escapes YAML directory: <path>`

- **Cause:** a `file://` reference leaves the YAML file's directory — through `..`, an absolute path, or a symlink that leads outside it (the message names where). Since 0.14.0 every kind's script fields are read, and the limit is each YAML file's own directory, not the root of `--dir`.
- **Fix:** copy the file, or the folder, under the YAML file's directory, or write the script inline. See [`file://` references](./commands/validate.md#file-references).

### `Cannot read file referenced by file://<path>` / `file:// reference is not a regular file`

- **Cause:** the file a script field names doesn't exist, can't be read, or is a directory. Since 0.14.0 a `CCJS` or `ESMCode` stage's `data.src` is read too — before, it was sent as the literal path, so a reference that never resolved now fails.
- **Fix:** create the file or fix its permissions, point the reference at a file, or write the content inline.

### `… would be written without data.<key>, which its bot type requires`

- **Cause:** a bot stage lacks an entry the live bot catalog marks required for its type and version — most often a new `PBScript` stage without `data.data`. Since 0.14.0 every apply refuses it with exit `2`, its `--dry-run` too.
- **Fix:** give the entry a value. A `PBScript` stage carries its routine's input under `data.data`, and `data: {}` when the routine takes none. See [Required `data` entries](./workflow-bots/index.md#required-data-entries).

### Identifier conflict on remote validation / `Duplicate key error`

- **Cause:** a question `identifier` already exists in another survey in the company — identifiers are unique company-wide, not per survey.
- **Fix:** rename the identifier, prefixing it with the survey code (e.g. `re_nombre` instead of `nombre`).

### An exec hook doesn't run, or `Illegal return statement`

- **Cause:** the script's `src` is missing its `function run()` wrapper, so a top-level `return` is invalid.
- **Fix:** wrap the logic in `function run() { ... }` (or `async function run()`).

### `filters must be a list`

- **Cause:** a `property` question's `filters` is written as a map — a single filter missing its leading `- `. Before `0.13.0` this passed validation and then broke the apply.
- **Fix:** start each filter with `- `. See [`property`](./resources/surveys/question-types.md#property--pick-a-property).

### `jobs must be a list, or "*" for every job title`

- **Cause:** a `person` question with `personFilter.allow: jobTitle` has `jobs` as a single code (`jobs: mgr`) instead of a list. Before `0.13.0` this passed validation, and the apply looked up one JobTitle per character of the value. Before 0.16.0 the message read `jobs must be a list`.
- **Fix:** write it as a list, even for one code: `jobs: [mgr]`. For every job title, write the string `jobs: "*"`. A missing `jobs` fails with `jobs is required when allow is "jobTitle": …`. Under any other `allow`, `jobs` is not read. See [`person`](./resources/surveys/question-types.md#person--pick-a-user).

### `Identifier "<id>" cannot be reused`

- **Cause:** a question of the company already holds `<id>` — or `<id>_label`, the name `cotctl` gives `<id>`'s title question — typically a question some survey stopped declaring, which the server keeps. The remote check refuses it first; under `--skip-remote-validation` the server does. Since 0.14.0 this exits `2` with that hint, instead of `1` and the server's raw `500`. Since 0.18.0, where the backend supports it and the server merges the update, a question listed again after it was removed, or a stored question no survey lists, is relinked instead of refused — see [Relinking a removed question](./resources/surveys.md#relinking-a-removed-question); the refusal remains on older backends and for an update that writes the whole survey, and a question another survey lists is refused by the server (`IDENTIFIER_IN_USE`, exit `2`), naming that survey.
- **Fix:** declare the question with another identifier, e.g. with the survey code as prefix.

### `max must be at least 1 row — remove it to keep the 50-row cap`

- **Cause:** a `table` question's `max` is below 1 — also in a survey exported from a table saved with `max: 0`. Refused since 0.14.0.
- **Fix:** remove the `max`; the table then takes up to 50 rows. See [`table`](./resources/surveys/question-types.md#table--a-grid-of-repeating-rows).

### A `table` text column's `min` or `max` above 1000

- **Cause:** since 0.18.0 `validate` (exit `1`) and every apply, `--dry-run` included (exit `2`), refuse a `textinput` column of a `table` whose `min` or `max` is above 1000, which the server refuses to save — earlier versions sent it and failed with the server's `500`. `--skip-semantic-validation` does not turn it off, and an export of a survey that stores such a column fails the same way.
- **Fix:** lower the column's `max` to 1000 or less, or remove it, and keep its `min` at 1000 or less; move a longer text to a standalone `textinput` question. See [`table`](./resources/surveys/question-types.md#table--a-grid-of-repeating-rows).

### `Table "<identifier>": This table has 500 or more answers with data, so its saved columns can no longer be reordered.`

- **Cause:** since 0.18.0 an update that moves the saved columns of a stored `table` asks the server how many answers have data in it, and from 500 refuses the survey before anything is sent, exit `2`: after a reorder, the next edit of each such answer stores a full copy of the table in its history, which is never deleted. When the server refuses the reorder itself as it saves (`TABLE_COLUMN_REORDER_LOCKED`), the apply reports it the same way.
- **Fix:** keep the stored column order; add a new column at the end instead of moving one.

### `column "<identifier>": min (<min>) exceeds …`

- **Cause:** a `table`'s `textinput` column has a `min` above its `max` — in the simplified format, above the 1000 the column is sent with when it leaves out `max`. Refused since 0.17.0 by `validate` (exit `1`) and by every apply (exit `2`, `--dry-run` included), also in a survey exported as stored: the webclient could not fill such a cell with any text.
- **Fix:** lower the `min` to the column's `max` or below — to 1000 when the column declares no `max` — or, for a `min` of 1000 or less, raise the `max` to it. See [`table`](./resources/surveys/question-types.md#table--a-grid-of-repeating-rows).

### `--skip-semantic-validation / --skip-remote-validation are Survey-only.`

- **Cause:** the flag was given with a file or a directory that holds a kind other than Survey. `apply` always refused it; since 0.17.0 `validate` refuses it too, with the same error and exit `1`, where `validate -f` used to accept it and ignore it.
- **Fix:** remove the flag, or validate and apply the Surveys on their own.

### `dateMode must be "date" or "date_time"`

- **Cause:** another value on a `datetime` question or table column — `time`, `datetime`, or an empty `dateMode:`. Refused since 0.14.0; such a value used to be saved as a date only.
- **Fix:** `date_time` for a date and a time of day; `date`, or no `dateMode`, for a date only. There is no time-only mode.

### `Survey with code "<code>" not found`

- **Cause:** no survey in the company — active or inactive — carries that code. On a `survey`-type question it means the child survey hasn't been applied yet.
- **Fix:** check the code with `cotctl surveys list --code <code> -c <profile>`, which looks up the exact code and includes inactive surveys. For a `survey` reference, apply the child first; with `apply --dir`, put it in a file that sorts before the parent's, or earlier in the same file — surveys are applied in path order, not in reference order.

### `Unrecognized key at the workflow root: "<key>"`

- **Cause:** a key the workflow root doesn't declare — usually a state-machine field written one level too high, such as `cardLabels`. Refused since 0.14.0; it used to be dropped without a word.
- **Fix:** move it under its state machine (`stateMachines[].<key>`), or remove it. At the root, `code` is `nameCode` and `name` is `nameDisplay`.

### `asset.property must name one Property on a generic asset`

- **Cause:** a state machine's `generic` asset has no `asset.property`, or `property: []` — or (`asset.property takes one Property code`) it lists more than one. Refused since 0.14.0, before anything is written; the server refuses to save such an asset.
- **Fix:** declare the asset's one Property code as a one-entry list. `cotctl workflows export` writes it.

### `…: survey with code "<code>" not found. Apply the survey first.`

- **Cause:** the workflow names a survey the server doesn't have — in a transition's `requiredSurvey`, a StartForm's `requiredSurvey.surveyCode` or a state's `surveyTriggers[].survey`. Since 0.14.0 it is refused before the first write (exit `1`), `--dry-run` included.
- **Fix:** apply the survey first, or add it to the `--dir` directory, which applies surveys before workflows.

### `Transition target "<code>" is not a state of its state machine: …` {#transition-target-not-a-state}

- **Cause:** a transition's `target` is not one of the states its state machine declares — a code no Property has, a Property none of its states holds, or a deactivated state the YAML leaves out. Its sibling, ``Transition target "<code>" is a state this YAML deactivates (`isActive: false`)…``, names a state the same YAML declares `isActive: false`. Since 0.19.0 `validate` fails both in a complete Workflow (`S3`), and every dry run and apply refuses them with exit `1` before anything is written. Before, `validate` passed them with exit `0`; the apply refused a deactivated state the YAML left out with `2` and failed one it deactivates with `1`, and it sent a code that is no state, which the server refused (`next smStates not found`) after the writes before it. A `partial: true` fragment is checked merged with the stored Workflow by the dry run and the apply, which refuse it with exit `2`.
- **Fix:** name one of the state machine's `states[].property` as the target. To reach a deactivated state, declare it with `isActive: true`, which [needs its Property active](#state-reactivated-on-deactivated-property); to deactivate one, remove the transitions to it in the same document. See [Workflows](./resources/workflows.md#transitions).

### `Transition to "<code>" has canChange "survey" and no requiredSurvey: …` {#survey-gate-without-survey}

- **Cause:** a transition declares `canChange: survey` and leaves `requiredSurvey` out, empty or `null` — a gate the webclient's state editor does not save. Since 0.19.0 `validate` fails it (`S3`), and every dry run and apply refuses it with exit `1` before anything is written. The same refusal, prefixed with `State machine "<sm>", state "<state>":`, comes from the dry run and the apply of a complete document for `requiredSurvey: null` written without `canChange` over a stored `survey` gate that has a Survey (a `partial: true` fragment gets it with exit `2`, as its merged document, and `--legacy-replace-workflows` sends the omitted `canChange` as `manual` instead); `validate`, which does not read the stored gate, only warns of it (`S16`). A `partial: true` fragment that writes `requiredSurvey: null` beside `canChange: survey` is refused by the dry run and the apply with exit `2`; one that leaves `requiredSurvey` out, or writes it `""`, keeps the Survey the stored transition has.
- **Fix:** write the code of the Survey that gates the transition, or, to drop the gate, write `canChange` — `manual` or `none` — beside `requiredSurvey: null`.

### `Property "<code>" is of PropertyType "<type>", not "<type>", the PropertyType of StateMachine "<sm>": …` {#state-property-of-another-property-type}

- **Cause:** a state the apply would create names a Property of another PropertyType than its state machine's, and the server creates a State only on a Property of its state machine's PropertyType. Since 0.19.0 it is refused before the prompt and before the Workflow's first write, with exit `1`, its dry run included, and `validate --remote` fails it under `R5`. The server used to refuse it with an HTTP 500 ending in `Property not found`, after the apply had written what came before it. A state the server already holds keeps its Property and is not refused.
- **Fix:** give the state a Property of its state machine's PropertyType. See [Immutability & versioning](./resources/workflows/immutability-and-versioning.md#the-property-of-a-new-state).

### `Property "<code>" is deactivated: the server creates a State only on an active Property` {#state-property-deactivated}

- **Cause:** a state the apply would create names a deactivated Property — or one the same directory sets `isActive: false`. Since 0.19.0 it is refused before the prompt and before the Workflow's first write, with exit `1`, its dry run included; under `apply --dir`, the dry run and the apply also refuse it on a Property the directory writes without `isActive` while the server stores it deactivated. `validate --remote` fails it under `R5` — except, under `--dir`, on a Property the directory declares without `isActive`, which `R5` does not look up — and `validate --dir` under `X4` when the directory deactivates the Property. The server used to refuse it with an HTTP 500 after the apply had written what came before it.
- **Fix:** reactivate the Property first, or give the state an active one. See [Immutability & versioning](./resources/workflows/immutability-and-versioning.md#the-property-of-a-new-state).

### `State "<code>" of StateMachine "<sm>" is reactivated on its Property, which is deactivated, and the webclient cannot edit a State on a deactivated Property: …` {#state-reactivated-on-deactivated-property}

- **Cause:** the YAML declares `isActive: true` on a state the server holds deactivated, and that state's Property is deactivated. The webclient cannot create a state on a deactivated Property, shows such a state without a name and cannot save it. Since 0.19.0 the dry run and the apply of `workflows apply`, `apply -f` and `apply --dir` refuse it before the prompt and before the Workflow's first write, with exit `1`, in a `partial: true` fragment too, with or without the state's `type`. Under `apply --dir`, a Property the directory writes with `isActive: true` counts as active, and one whose YAML leaves `isActive` out as the server stores it. In a complete Workflow, `validate -f --remote` and `validate --dir --remote` fail it under `R5`, with `… → Property "<code>" is deactivated, and the YAML reactivates its stored State on it: …` — except, under `--dir`, on a Property the directory declares without `isActive`, which `R5` does not look up. Before, the apply reactivated the state and exited `0`, and a `partial: true` fragment that left out the state's `type` was refused with exit `2`.
- **Fix:** reactivate the Property first — in an `apply --dir` directory, with `isActive: true` on it — or declare `isActive: false` on the state to leave it deactivated. See [Immutability & versioning](./resources/workflows/immutability-and-versioning.md#the-property-of-a-new-state).

### `editable is not a schema node field`

- **Cause:** a property type's schema node declares an `editable` block, which the platform drops. Refused since 0.14.0.
- **Fix:** remove it; use `isNonEditable: true` for a field users can't edit.

### `<Kind> "<identifier>" is deactivated, and an update does not reactivate it.`

- **Cause:** since 0.18.0 a YAML that names a deactivated state, SLA or state machine without `isActive` is refused by every apply, `--dry-run` included, with exit `2` before any write. Earlier versions tried to create it again, and the server refused the duplicate after the writes before it.
- **Fix:** declare `isActive: true` to reactivate it and write the YAML's changes — for a state, once its Property is active: see [above](#state-reactivated-on-deactivated-property) — or `isActive: false` to leave it as stored; a deactivated state can also be left out of the YAML. See [SLAs](./resources/slas.md#activating-and-deactivating) and [Immutability & versioning](./resources/workflows/immutability-and-versioning.md#states-are-permanent).

### `VERSION_MISMATCH` — or an update that asks you to re-run the command

- **Cause:** where the backend checks versions — from `release-5.13.6`, and for a Schedule from `release-5.13.7` — a write of `cotctl` 0.18.0 or later carries the version of the entity as `cotctl` read it, and the server saves nothing when the entity changed since — another client edited it, often in the webclient while the prompt was open. The message reads `<Entity> "<key>" changed on the server after cotctl read it (VERSION_MISMATCH). The update wrote nothing.` The first update of each kind in a run is not checked, unless the server answered a dry run of one before it — so an update under `-y`, which previews nothing, may not be. Since 0.19.0 the check is also made behind a proxy that compresses the server's answers, where `cotctl` took such a server for one without the check, wrote over the other change and exited `0`; and two writes of one apply to the same entity no longer fail with `VERSION_MISMATCH` when nobody else changed it.
- **The second form**, on a Survey (0.18.0+): `Survey "<code>" was not updated (VERSION_MISMATCH): the server versions it as …, which is not the version this cotctl sends, …`. The server's Survey route builds its versions otherwise than this `cotctl` does, because it is older than this `cotctl` expects — so a re-run fails the same way until the server is updated. The Survey route and the versions this `cotctl` expects from it first shipped together, in `release-5.13.6`, so this form comes from a backend built between the two changes, not from a release up to `release-5.13.8`.
- **What was written:** the refused update writes nothing, and the apply exits `1` — `3` when a Workflow apply had already created part of the Workflow. What the apply wrote before it stays — the documents before it and, for an SLA the apply reactivates, the reactivation when the check comes after it, which the error names.
- **Fix:** on the first form, re-run the command: it reads the stored entity again. On the second, make the change in the webclient's Survey editor until the server is updated.

### `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`, `SELECTOR_MISMATCH`, `INVALID_BODY`

Server error codes an update can get where the backend returns them (0.18.0+). Nothing is written, and the apply exits `1`; the text output prints the code and the server's message.

- **`PAYLOAD_TOO_LARGE`** — the update passes one of the server's caps — the body's size, its list elements or its number of changes — and the message names the limit and what the body measured. A list that changes is sent whole, so split the change across several applies, each changing less.
- **`UNSUPPORTED_MEDIA_TYPE`** — the server read the body as another content type than the `application/json` `cotctl` sends, so something between them, such as a proxy, changed it. Re-run without it, or have it pass the `Content-Type` through.
- **`SELECTOR_MISMATCH`** — the update selected the entity by its id and the stored entity has another natural key. `cotctl` sends no id there, so it is a bug: report it with the whole message.
- **`INVALID_BODY`** — the server refused the body before looking the entity up, on any kind. A key name the server refuses at any depth, such as `__proto__`, is named with where it sits in the YAML: rename it, then re-run.

### `<Kind> "<identifier>": could not confirm the write: …`

- **Cause:** the server answered a create or an update with a success code but no document, so `cotctl` cannot tell whether anything was written. On an update, the target may have been deleted, or belong to another company. Before 0.16.0 the message read `the backend accepted the write but answered with no <kind> document, so nothing was written`, which `cotctl` could not know.
- **Fix:** read the entity back (`get` or `export`) before re-running the apply. The run exits `1`.

## Surveys: orphaned questions

This one is worth understanding because it's easy to avoid and annoying to undo.

- **Symptom:** after applying a survey with `questions: []`, you can no longer re-create questions with the same identifiers.
- **Cause:** applying an *empty* questions array leaves the old questions behind as orphaned records, and their identifiers (unique per company) now block re-creation.
- **Fix / prevention:** never apply `questions: []` to "clear" a survey. To deactivate a survey, set `isActive: false` *without* touching the questions section — `cotctl` preserves existing questions automatically when the section is absent. Once it has happened, neither `cotctl` nor the public API can delete a stored question, which keeps its identifier. Where the backend supports it (0.18.0+), listing the question again relinks it, keeping its answers; elsewhere, declare the question with **another identifier**, as the `Identifier "<id>" cannot be reused` hint says. Prevention is the play here.

## Bots, schedules & routines

These resources arrived in the 0.9–0.11 releases and have a few failure modes worth knowing.

### `version must be specified` / `is not a registered version`

- **Cause:** the bot type in your YAML pins a `version` the backend hasn't registered, or omits `version` for a type that has no default. `cotctl` validates bot versions at apply time against the **live** catalog, and an unknown version is an error (exit `2`) — the message lists the versions that *are* registered.
- **Fix:** consult the live catalog and pin a real version. `cotctl bot-types versions <BotType>` shows every registered version and the default for one type; `cotctl bot-types list` shows the whole catalog. (An unrecognized bot *type* — as opposed to version — is only a warning, since the catalog may not list a brand-new backend bot yet.)

### `looks like a Quartz-style expression` / invalid cron

- **Cause:** a Schedule's `cron` field isn't a valid **UNIX** cron expression. The most common trap is a **Quartz** expression (6 or 7 fields) — the webclient's Advanced tab pre-fills Quartz examples, and copying one as-is fails, because `cotctl` (and the scheduler) expect 5 fields: `minute hour day-of-month month day-of-week`.
- **Fix:** drop the seconds and year fields to get a 5-field UNIX expression. `cotctl` validates the cron client-side at apply time, so you see this before the schedule lands (an invalid cron would otherwise just silently never fire); since 0.19.0 `cotctl validate` checks it too, as `S12`. An unparseable time-zone string fails the same check — verify the `tz`/timezone value.

### `bots list` doesn't show the bot-type catalog anymore

- **Cause:** a **breaking rename**. `cotctl bots` now manages **Bot admin** entities — the slash-commands (`/command`) users run in chat — so `cotctl bots list` lists those, not the ParametrizedBot type catalog it used to.
- **Fix:** the type catalog moved to its own command group. Use `cotctl bot-types list` and `cotctl bot-types versions <BotType>`. The old `cotctl bots versions <BotType>` still works as a **deprecated alias** — it prints a warning and delegates to `bot-types versions` — but it will be removed in `cotctl` 1.0.0, so update your scripts now.

### `routines test`

Since 0.19.0 `cotctl routines test` refuses before it launches, can wait for the run, and exits `6`, `7` or `8` under `--wait`. These are the messages you are most likely to meet; [routines test](./commands/routines-test.md#exit-codes) has every exit code.

| Symptom | Cause | Fix |
|---|---|---|
| `Nothing was launched. You have <n> tests in flight: <codes>. …` (exit `2`) | `routines test` found 3 or more tests of your user still queued or running, those launched from the web app included. With `COTCTL_TOKEN`, or a profile that does not record its user, it cannot tell whose they are: it warns and launches | Wait for one to finish. Next time, launch with `--wait`, so each test ends before the next. Pass `--allow-over-limit` only once a person has approved it. See [Tests in flight](./commands/routines-test.md#tests-in-flight-the-limit-of-3) |
| `Nothing was launched. Reading logs needs the admin-schedules-read permission, …` (exit `2`) | `--wait` reads the run's log, and your user lacks `admin-schedules-read` | Grant the permission, or drop `--wait` and read the run later with `cotctl schedules logs <TEST_code>` |
| `Nothing was launched. This environment's backend has no log reader yet: …` (exit `2`) | `--wait` on a backend older than `release-5.13.0`, which does not serve the log | Drop `--wait` and read the run with `cotctl schedules logs <TEST_code>` until the backend is updated. Without `--wait` the test launches on any backend |
| `The run may exist: do not launch it again before looking for it. …` (exit `1`) | The answer to the launch was unclear: a `5xx`, no answer, an answer that named no Schedule, or a Ctrl-C before the answer | Run the `Look for it:` command it prints — `cotctl schedules list --type all --code-prefix TEST_<userId>_ --limit 5`. Launch again only if the run is not there. See [An exit 1 after the launch](./commands/routines-test.md#an-exit-1-after-the-launch) |
| `Stopped waiting … do not launch it again. Its log appears when it ends.` (exit `7`) | `--timeout`, 5 minutes by default, or a Ctrl-C ended the wait before the run was seen to finish. It may still be going | Do not launch it again. `cotctl schedules get <code>` shows its status, and the `Inspect logs:` command it prints reads the log once the run ends. Raise `--timeout` next time. See [Waiting for the result](./commands/routines-test.md#waiting-for-the-result) |
| `The result of the run is unknown. …` (exit `8`) | The run finished, but its log is missing or incomplete, is in a form `cotctl` does not read, could not be read in the time the wait gives it, or does not say how a stage ended — often inside a called Routine. A read the API refuses exits `1` instead, with `The run finished, and its log could not be read.` | Read the log yourself with the `Inspect logs:` command it prints: `cotctl logs get <logId> --parts results --stdout`, or `cotctl logs list --schedule <code>` when no log was found |
| `Refusing to test: YAML declares script-executing bot type(s). …` (exit `2`) | The `-f` file has a `PBScript`, `CCJS` or `ESMCode` stage, which the test would run at once | Re-run with `--allow-script-bots` once a person has approved running that code |
| `--context - reads the context from stdin, which leaves no terminal to confirm the run: …` (exit `1`) | `--context -` without `-y` or `--dry-run`: the pipe leaves no terminal to confirm the run on | Save the context to a file and pass `--context <file>`, or add `-y` once a person has approved the run, which acts on real records. See [The context](./commands/routines-test.md#the-context) |

### A scoped apply exits `2` on a "destructive" change

- **Cause:** you ran `cotctl surveys apply` or `cotctl workflows apply` with `--dry-run --fail-on-destructive`, and the dry-run found a `danger` finding: a permission list emptied whole, or — since 0.14.0 — questions the survey update would deactivate (reported under `--json` as `survey.questions-deactivated`), or — since 0.19.0, on a backend that keeps a table's removed columns (`release-5.13.8` or later) — a saved `table` column the YAML leaves out, which the apply removes, or a removed column it declares again, which the apply restores (`survey.table-column-removed`, `survey.table-column-restored`; see [Removing and restoring saved columns](./resources/surveys/question-types.md#removing-and-restoring-saved-columns)). That's the flag doing its job: exit code `2` means "a destructive change was detected", distinct from `1` (runtime error) and `0` (success). A `warn` finding, such as a deactivation, never changes the code.
- **Fix:** if the change is intentional, apply without the gate — a real apply ignores the flag. If it isn't, you just caught a mistake before it reached the environment — review the diff. An unmodified export made with 0.13.0 or earlier can trip it: re-export first. This gate exists only on the entity-scoped applies, not on the unified `cotctl apply`.

## Still stuck?

- Re-run the command — many errors include a precise hint about the fix.
- For schema questions, export a working example of the same resource and compare:
  `cotctl <entity> export <code> -c <profile> -o example.yaml`
- See the [command reference](./commands/apply.md) for the exact options and behavior of each command.
