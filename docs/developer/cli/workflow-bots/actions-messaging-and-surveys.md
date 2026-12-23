---
title: 'Workflow bots: messaging & surveys'
sidebar_label: 'Actions: messaging & surveys'
displayed_sidebar: developer
---

<!-- adapted from: repositories/cotctl/docs/workflows/bots/pb-message.md, pb-bulk-message.md, pb-email.md, pb-send-custom-notification.md, pb-whats-app.md, pb-send-survey.md, pb-copy-survey.md, pb-editable-survey.md, pb-answer-checker.md, pb-action-button.md, pb-template.md @ a589a955 (2026-12-18); trigger inputs and COTLang examples: backend-monorepo release-5.13.8 (5e8eca2ea3) -->

These `PB*` bots are how a workflow **talks** — to channels, inboxes, phones — and how it sends, reopens and inspects surveys. Most share the `SUCCESS`/`ERROR` convention; the exceptions are called out per bot.

Quick routing reminder: `PBMessage` posts to a channel, `PBSendCustomNotification` sends a mobile **push** (plus an optional channel message), `PBEmail` sends email, and `PBWhatsApp` sends a WhatsApp template. For many recipients, `PBBulkMessage` beats a `PBMessage` loop.

The examples below build their dynamic values in COTLang — `$VALUE#<key>` for the run's input, `$OUTPUT#<stage>#<key>` for an earlier stage's result, `$JOIN` for a value inside a text, and `|` for a path — as [Values in `data` are COTLang](./index.md#values-in-data-are-cotlang) explains. Unless a comment says otherwise, an example is a bot on a State transition, whose input is the Task that changed state, at the root: `$VALUE#_id` is its id and `$VALUE#channel` its Channel. Other slots hold other keys — see [What data a bot sees](./index.md#what-data-a-bot-sees-value--data). A `{{…}}` placeholder is not COTLang: it reaches the bot as literal text, on both engines. The one place a `{{…}}` you write is rendered is the `htmlTemplate` of [`PBTemplate`](#pbtemplate) `3.0.0` and [`PBEmail`](#pbemail) `3.0.0`–`3.0.1`.

## PBMessage

Sends a message to one or more channels (one per channel, in series). Supports translations. Version `2.2.0` adds performance tracking.

Key parameters: `content`, `contentType` (`text/plain`, `text/system`, …), `sentBy`, `channelIds` (non-empty array); optionally `joinContentBy`, `contentTranslations` (`{ en?, es?, pt?, fr? }`).

```yaml
- key: s1
  name: PBMessage
  version: "2.2.0"            # pinned: the default version never takes ERROR
  data:
    content: "The task was updated"
    contentType: "text/plain"
    # 2.2.0 refuses a value that does not resolve to an ObjectId.
    sentBy: "6a000000000000000000beef"
    channelIds:
      - "$VALUE#channel"      # the Task's Channel
  next:
    SUCCESS: ""
    ERROR: notify_failure
- key: notify_failure
  name: PBMessage
  version: "2.2.0"
  data:
    content: "The task-update notice could not be posted"
    contentType: "text/plain"
    sentBy: "6a000000000000000000beef"
    channelIds:
      - "6a000000000000000000fa11"       # a channel the team watches
  next:
    SUCCESS: ""
    ERROR: ""                            # the handling stage ends the run either way
```

Gotchas:

- **Pin `2.2.0`.** The default version returns `DEFAULT` whether the send worked or not, so it never takes `ERROR`. `2.0.0`–`2.2.0` accept only `SUCCESS` / `ERROR` in `next` and refuse any `data` key they don't list — see [Give every stage that can fail an error path](../resources/routines.md#give-every-stage-that-can-fail-an-error-path).
- **Pinning an existing stage changes its contracts.** Rename its `DEFAULT` to `SUCCESS`: the pinned versions check the keys of `next` before the bot runs, so a stage that keeps `DEFAULT` never sends — it takes `ERROR` on every run or, with no `ERROR` key, ends the run silently — and `cotctl validate` does not flag it. They also validate `data` where the default barely checks it: an array `content`, for one, is refused.
- Channels are processed in series; one failure stops the run and emits `ERROR`.
- With `contentTranslations`, `text/plain` becomes `multilanguage/plain` (and `text/system` → `multilanguage/system`). Only `en`/`es`/`pt`/`fr` are allowed — any other key throws.
- For broadcasting to many channels, prefer `PBBulkMessage`.

## PBBulkMessage

The bulk version of `PBMessage`: one batched call for many channels (~90% fewer round-trips). Typically chained after `PBBulkTaskUpdate` inside an `FCEachBulk`.

Key parameters: `updatedTaskBatch` (non-empty array of task objects, each with a `channel`; usually from `PBBulkTaskUpdate`), `messageContent`; optionally `contentType` (default `text/system`), `context`, `messageOptions`, `batchSize`, `continueOnError`.

Branches: `SUCCESS` (some/all delivered), `ERROR` (all failed **and** `continueOnError !== true`).

```yaml
- key: s_notify
  name: PBBulkMessage
  data:
    # The updatedTasks of an earlier PBBulkTaskUpdate stage, s_bulk.
    updatedTaskBatch: "$OUTPUT#s_bulk#updatedTasks"
    messageContent: "Task batch processed"
    contentType: "text/system"
    batchSize: 10
    continueOnError: true
  next:
    SUCCESS: ""
    ERROR: ""
```

This bot does **not** iterate by itself — it expects a pre-resolved `updatedTaskBatch`. Results are exposed on `externalData.bulkMessageResults`.

## PBEmail

Renders an HTML template with `content` and sends it via `EmailV2`. Supports attachments downloaded from URLs.

Key parameters: `subject`, `content` (object passed to the template), `targets` (recipient emails); optionally `from` (default `no-responder@cotalker.com`), `attachments` (file URLs), `cc`, `bcc`, `singleRecipient`, and the template: `template` on the default version and `2.0.0`, `htmlTemplate` and `cssTemplate` on `3.0.0` and `3.0.1`.

```yaml
- key: s1
  name: PBEmail
  version: "3.0.1"            # pinned: the default version never takes ERROR
  data:
    subject: "Your PO has been received"
    content:
      title: "PO received"
      messageA: "We will let you know once it is reviewed."
    targets:
      - "requester@example.com"
  next:
    SUCCESS: ""
    ERROR: notify_failure     # the handling stage of the PBMessage example
```

Gotchas:

- **Pin `3.0.1`.** The default version returns `DEFAULT` whether the send worked or not, so it never takes `ERROR`. `3.0.1` accepts only `SUCCESS` / `ERROR` in `next` and refuses any `data` key it doesn't list, the default's `template` included — see [Give every stage that can fail an error path](../resources/routines.md#give-every-stage-that-can-fail-an-error-path).
- All addresses are validated — a single invalid one rejects the whole call. A `{{…}}` placeholder is one: an address that comes from the run is a COTLang expression that resolves to it.
- **`htmlTemplate` is a Mustache template**, the only place a `{{…}}` you write is rendered. `3.0.0` and `3.0.1` render it the way [PBTemplate](#pbtemplate) does, against `img` and `content`, so `{{content.title}}` reads `data.content.title`; `cssTemplate` is inlined as written. Without an `htmlTemplate`, `3.0.0` and `3.0.1` render a default template stored on the server. The default version and `2.0.0` take no `htmlTemplate`: they render a template stored on the server.
- **Pinning an existing stage changes its contracts.** Rename its `DEFAULT` to `SUCCESS`: `3.0.1` checks the keys of `next` before the bot runs, so a stage that keeps `DEFAULT` never sends — it takes `ERROR` on every run or, with no `ERROR` key, ends the run silently — and `cotctl validate` does not flag it. `3.0.1` also validates `data` where the default barely checks it, so a `targets` entry that is not an email address fails every run once pinned.
- `singleRecipient: true` sends one email per recipient (slower, but safer for unsubscribe semantics).
- `cotctl` adds no `dryRun` to a stage, and its own `--dry-run` never runs the bot. On `2.0.0`, `3.0.0` and `3.0.1`, a stage whose `data` holds `dryRun: true` skips the send and still takes `SUCCESS` — for testing only; the default version sends regardless. Every version accepts the key, `3.0.1` included: the engine adds `dryRun` to the keys each bot's `data` schema accepts, without writing it into `data`.

## PBSendCustomNotification

Sends a mobile **push** notification AND a `text/system` channel message. The channel is referenced directly (`channelId`) or resolved from a task (`taskId` + `taskGroupId`).

Key parameters: `content`; `channelId` **or** `taskId` (mutually exclusive; `taskId` requires `taskGroupId`); optionally `userIds` (restrict the push; empty = all members), `quietPushNotification`, `quietChannelNotification`.

```yaml
- key: s1
  name: PBSendCustomNotification
  data:
    content: "$JOIN# #Task#($VALUE#name)#was updated"   # "Task <its name> was updated"
    taskId: "$VALUE#_id"
    taskGroupId: "$VALUE#taskGroup"
  next:
    SUCCESS: ""
    ERROR: ""
```

Gotchas:

- The `sentBy` user depends on the source: for `channelId` it is the first user in `channel.userIds`; for `taskId` it is the `taskGroup.botUser`.
- `userIds` are filtered to active users before the push.
- Use `quietChannelNotification: true` for push-only, or `quietPushNotification: true` for channel-message-only.

## PBWhatsApp

Sends a templated WhatsApp message via Twilio. The phone must be a full international number.

Key parameters: `contractCode` (must equal the exact gated value `contract-addendum-whatsapp-6580129519321951`), `phoneNumber` (e.g. `+56912345678`), `template` (only `default` is implemented), `language` (`en`/`es`), `name`, `first`, `second`.

Branches: `DEFAULT` only (Twilio responded — check `result.status` downstream).

```yaml
- key: s1
  name: PBWhatsApp
  data:
    contractCode: "contract-addendum-whatsapp-6580129519321951"
    phoneNumber: "+56912345678"
    template: "default"
    language: "es"
    name: "Alice"
    first: "PO-12345"
    second: "Aprobada"
  next:
    DEFAULT: ""
```

Gotchas:

- `contractCode` must be exactly the gated value — anything else throws.
- Requires env vars `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN`; the sender phone is hard-coded to Cotalker's business number.
- **No `ERROR` branch catches its failures.** `PBWhatsApp` reports none of them, so adding an `ERROR` key to its `next` does not help: a failed send carries on through `DEFAULT` with `status: "error"` in its result, and an invalid `contractCode`, `phoneNumber` or `language` throws instead of branching. To react to a failed send, follow the stage with an `FCIfElse` whose `left` is `$OUTPUT#<stage-key>#status` and `right` is `"error"`, and point `IF` at a handling stage.

## PBSendSurvey

Sends a survey to a channel in draft (`editMode: true`, the default) or sent mode. Supports prefilled answers and sub-surveys.

Key parameters: `recipientId`, `taskGroupId`; `surveyId` **or** `surveyCode`; `channelId` **or** `taskId`; optionally `senderId`, `editMode`, `prefilled`, `meta`.

```yaml
- key: s1
  name: PBSendSurvey
  version: "3.0.0"
  data:
    surveyId: "00000000aaaaaaaaaaaaaaaa"
    taskGroupId: "$VALUE#taskGroup"
    taskId: "$VALUE#_id"
    recipientId: "$VALUE#assignee"   # the Task's assignee
    editMode: true
  next:
    SUCCESS: ""
    ERROR: ""
```

`prefilled` is keyed by question `identifier`; the value shape depends on the question type and is validated at runtime (a mismatch routes to `ERROR`, typically `'<identifier>' must be a string`):

| Question type | Expected value |
|---|---|
| `textinput` | plain string — **not** an array |
| `textnumber` | numeric string |
| `listquestion` | array of option codes |
| `property` | array of property IDs |
| `person` | array of user IDs |
| `datetime` | array `[date, time]` |

Gotchas:

- cotctl resolves `surveyTriggers[].survey` (a code) to an ObjectId, but **not** `stage.data.surveyId` — pass a real ObjectId there.
- When `taskId` is used, the bot targets `task.channel`.

## PBCopySurvey

Reads all messages of a survey instance on a source channel and re-sends them to a target channel, re-mapping form ids (and optionally minting a fresh answer uuid). Used to clone a survey into a newly-created channel.

Key parameters: `formId` (the `form.id` shared by the source messages), `formChannel`, `targetChannel`; optionally `sentBy`, `createNewAnswer`, `editMode` (default `false`).

```yaml
- key: s1
  name: PBCopySurvey
  version: "2.0.0"
  data:
    # A bot in state.surveyTriggers: the answer that fired it is under sentAnswer.
    formId: "$VALUE#sentAnswer|formId"
    formChannel: "$VALUE#sentAnswer|channel"
    targetChannel: "$OUTPUT#s_channel#channel|_id"   # made by an earlier PBCreateChannel stage
    createNewAnswer: true
    editMode: false
  next:
    SUCCESS: ""
    ERROR: ""
```

An answer's `formId` holds the `form.id` of its messages when the answer was saved with one, and `null` otherwise — check it on a real answer before relying on it.

Nested survey-survey questions have their UUIDs re-mapped so the copy keeps internal references consistent. Timestamps and message `_id`s are stripped before re-sending.

## PBEditableSurvey

Reopens sent survey messages for editing (sets them back to draft) using one of four targeting modes.

Key parameters: `type` (`uuids`/`survey`/`firstSurvey`/`lastSurvey`), `channel`; plus `uuids` (for `type=uuids`) or `surveyId` (for the survey modes).

```yaml
- key: s1
  name: PBEditableSurvey
  version: "2.0.1"
  data:
    type: "survey"
    channel: "$VALUE#channel"
    surveyId: "5e98c2c81d8897202c6668b7"
  next:
    SUCCESS: ""
    ERROR: ""
```

Gotchas:

- `firstSurvey` and `lastSurvey` are declared but **not implemented** — they call back with `'NYI.'` (route to `ERROR`). Avoid them.
- Only looks back 2 years; a survey-survey first question is not captured.

## PBAnswerChecker

Runs an answer query and filters the result with comparison rules — a gate such as "did the user already submit today?".

Key parameters: `query` (object passed to the answers API), `check` (array of `{ comparison, identifier, value? }`).

Supported `comparison`: `TIME-TODAY` (the datum's `process[0]` epoch ms falls within today).

Branches: `FOUND`, `NOT-FOUND`, `ERROR`.

```yaml
- key: s1
  name: PBAnswerChecker
  version: "2.0.0"
  data:
    query:
      channel: "$VALUE#channel"
      user: "$VALUE#assignee"      # did the Task's assignee already submit today?
    check:
      - comparison: "TIME-TODAY"
        identifier: "submission_date"
  next:
    FOUND: ""
    NOT-FOUND: s_next
    ERROR: ""
```

`query` is sent as-is — you own its correctness. Every `check` must match (`.every`). For richer comparisons you currently fall back to `CCJS` (gated).

## PBActionButton

Appends a link/URI button to a channel's `actionButton` array (via RFC 6902 JSON Patch).

Key parameters: `channelId`, `actionType` (only `uri` is implemented); optionally `isActive`, `accessRoles`, `channelProperties`, `uri`, `queryParams`, `windowConfig`, `windowName`, `openMode` (default `window`).

```yaml
- key: s1
  name: PBActionButton
  version: "2.0.0"
  data:
    channelId: "$VALUE#channel"
    actionType: "uri"
    uri: "$JOIN##https://example.com/po/#($VALUE#_id)"   # empty separator: the URL, then the id
    windowName: "PO Detail"
    openMode: "window"
  next:
    SUCCESS: ""
    ERROR: ""
```

Only `actionType: "uri"` produces a real button today; other values log a warning and patch with no `uriSettings`. If `actionButton` does not exist it is created first.

## PBTemplate

Renders an HTML document from a template + `content` and writes it into the workflow's runtime FS, returning the `filePath` — typically consumed next by `PBPdf`.

Key parameters: `content` (object passed to the template); `fileName` (required on the default version and `2.0.0`; optional on `3.0.0`, default `template.html`); and optionally the template: `template` on the default version and `2.0.0`, `htmlTemplate` and `cssTemplate` on `3.0.0`.

```yaml
- key: s_html
  name: PBTemplate
  version: "3.0.0"
  data:
    content:
      title: "Invoice"
      amount: "$25.000"
      task: "$VALUE#name"     # COTLang, resolved before the template renders
    # Mustache, not COTLang: rendered against content and img.
    htmlTemplate: "<h1>{{content.title}}</h1><p>{{content.task}}: {{content.amount}}</p>"
    fileName: "invoice.html"
  next:
    SUCCESS: s_pdf     # feed filePath into PBPdf.localFile
    ERROR: ""
```

`htmlTemplate` is the one place a `{{…}}` you write is rendered. `3.0.0` renders it with Mustache against two keys: `img`, a fixed image URL, and `content`, the stage's `data.content`. So `{{content.title}}` reads `data.content.title`, while anything else, such as `{{task._id}}`, renders empty: put the run's values into `content` with COTLang, as `task` does above. Without `htmlTemplate`, `3.0.0` renders a default template stored on the server. The default version and `2.0.0` take no `htmlTemplate`; their `template` names a template stored on the server.

The two COTLang engines treat these templates differently. COTLang v3 leaves `htmlTemplate` and `cssTemplate` as written, while v2 reads them as COTLang before Mustache sees them, so on v2 a `|` outside parentheses or brackets in either breaks the template, and a `)` that closes nothing crashes the engine and fails the whole run — see [What each engine resolves](../resources/workflows/cotlang.md#what-each-engine-resolves).

The output `filePath` is rooted at `/` and lives in the workflow's `iContext.files` virtual FS. Chain it into `PBPdf.localFile` — `$OUTPUT#s_html#filePath` — to produce a PDF (see [Data & integrations](./actions-data-and-integrations.md#pbpdf)).
