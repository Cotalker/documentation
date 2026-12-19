---
title: 'Workflow bots: tasks & channels'
sidebar_label: 'Actions: tasks & channels'
displayed_sidebar: developer
---

<!-- adapted from: repositories/cotctl/docs/workflows/bots/pb-create-task.md, pb-update-task.md, pb-duplicate-task.md, pb-bulk-task-update.md, pb-change-state.md, pb-task-add-editor.md, pb-channel-to-task-se.md, pb-create-channel.md, pb-update-channel.md, pb-channel-add-user.md, pb-clean-channel.md, pb-hide-messages.md, pb-get-channel-messages.md @ a589a955 (2026-12-18); trigger inputs and COTLang examples: backend-monorepo release-5.13.8 (5e8eca2ea3) -->

These `PB*` bots create and modify the two core objects of a workflow — **tasks** and **channels** — plus their editors, members and message history. They all share the `SUCCESS`/`ERROR` branch convention unless noted.

A recurring theme: several of these bots **replace** a list wholesale (`editors`, `userIds`, …). When you only want to add or remove one member, reach for the additive bot (`PBTaskAddEditor`, `PBChannelAddUser`) instead.

The examples below build their dynamic values in COTLang — `$VALUE#<key>` for the run's input, `$OUTPUT#<stage>#<key>` for an earlier stage's result, `$JOIN` for a value inside a text, and `|` for a path — as [Values in `data` are COTLang](./index.md#values-in-data-are-cotlang) explains. Unless a comment says otherwise, an example is a bot on a State transition, whose input is the Task that changed state, at the root: `$VALUE#_id` is its id and `$VALUE#channel` its Channel. Other slots hold other keys — see [What data a bot sees](./index.md#what-data-a-bot-sees-value--data). A `{{…}}` placeholder is not COTLang: it reaches the bot as literal text, on both engines.

## PBCreateTask

Creates a task in a `taskGroup`, optionally resolving the parent by bound channel or property code.

Key parameters: `name` (array of strings, joined with spaces), `taskGroup`; optionally `user` (default owner/assignee/editor), `assignee`, `editors`, `followers`, `visibility`, `channel`, `parent`, `parentChannel` (resolve parent by bound channel), `parentAsset` (resolve parent by property code), `status1…status5`, `startDate`, `endDate`, `extensions`.

```yaml
- key: s_create
  name: PBCreateTask
  version: "2.0.1"
  data:
    taskGroup: "5d23a26435513c1230fc671d"
    name: ["Review Purchase Order"]
    user: "5e7548ae1d8897202c6668b7"
    # Literal ObjectIds: `data` is not a Mustache template, and 2.0.1 refuses
    # a non-ObjectId here. A dynamic id is a COTLang expression.
    parent: "5d23a26435513c1230fc6720"
    status1: "5d2fd97cb448357a12fe59ac"
  next:
    SUCCESS: ""
    ERROR: notify_failure     # a stage that tells a channel the team watches
```

Gotchas:

- **Pin `2.0.1`.** The default version reports a task it did not create on `NOT-CREATED`, not `ERROR`, and when the backend refuses the request the stage throws: the run stops as `UNHANDLED_ERROR` without taking any branch. Its `ERROR` catches only a missing or empty `name` or `taskGroup`. With `2.0.0` and `2.0.1`, a refusal takes `ERROR` — see [Give every stage that can fail an error path](../resources/routines.md#give-every-stage-that-can-fail-an-error-path).
- **Pinning an existing stage changes its contracts.** Rename `CREATED` to `SUCCESS` and `NOT-CREATED` to `ERROR`: the pinned versions check the keys of `next` before the bot runs, so a stage that keeps the old keys never creates the task — it takes `ERROR` on every run or, with no `ERROR` key, ends the run silently — and `cotctl validate` does not flag it. A stage holding both `NOT-CREATED` and `ERROR` can keep only one of the two handlers. The pinned versions also validate `data` strictly: `name` a non-empty list of strings, and `taskGroup`, `user`, `parent`, `parentChannel`, `assignee` and `status1`…`status5` ObjectIds.
- `name` must be a non-empty array of strings.
- If `user` is set and `assignee`/`editors` are not, `user` is used for both.
- `parentChannel`/`parentAsset` trigger extra lookups — prefer `parent` when you already have the ObjectId.
- Fails when the target `taskGroup` is inactive.

## PBUpdateTask

Patches an existing task: status fields, assignee, editors/followers/visibility/validators, dates, channel, extensions, `isActive`. Version `2.2.0` adds performance-trace tracking.

Key parameters: `_id`, `taskGroup` (both required); optionally `name`, `smState`, `status1…status5`, `assignee`, `editors`, `followers`, `visibility`, `validators`, `isActive`, `startDate`, `endDate`, `channel`, `parent`, `info`, `extensions`, `quiet`.

```yaml
- key: s1
  name: PBUpdateTask
  version: "2.2.0"
  data:
    _id: "$VALUE#_id"
    taskGroup: "$VALUE#taskGroup"
    status1: "5d2fd97cb448357a12fe59ac"
    info: "Patched by intake workflow"
    quiet: true
  next:
    SUCCESS: ""
    ERROR: ""
```

Gotchas:

- `editors`, `followers`, `visibility`, `validators` **replace** the existing list. To add/remove one user use `PBTaskAddEditor`.
- Does **not** advance the state machine — use `PBChangeState` for that.
- `quiet: true` is recommended for bulk/programmatic updates to avoid notification storms.

## PBDuplicateTask

Clones a task via `duplicateTask`, optionally skipping child tasks.

Key parameters: `targetId` (source task), `taskGroup`, `ignoreChildren` (skip children).

```yaml
- key: s1
  name: PBDuplicateTask
  version: "2.0.0"
  data:
    # The Task that changed state; a literal ObjectId copies a template Task instead.
    targetId: "$VALUE#_id"
    taskGroup: "$VALUE#taskGroup"
    ignoreChildren: false
  next:
    SUCCESS: ""
    ERROR: ""
```

The API endpoint owns the duplication semantics (status, dates, editors); the bot just forwards the call. For manual creation use `PBCreateTask`.

## PBBulkTaskUpdate

The bulk version of `PBUpdateTask`: patches many tasks in batches via an external bulk service (~90% fewer network calls). Typically chained after `FCEachBulk`.

Key parameters: `tasks` (non-empty array of task objects), `taskGroup`, `bulkOptions` (`{ notify?, requiredSurvey? }`), `batchSize` (1–100, default 10), `continueOnError` (default `true`; when `false`, stop at the first failing batch).

Branches: `SUCCESS` (batches processed — some items may still carry per-task errors), `ERROR` (every task failed **and** `continueOnError !== true`).

```yaml
- key: s_bulk
  name: PBBulkTaskUpdate
  data:
    tasks: "$VALUE#tasks"          # in a Routine whose dataType declares tasks
    taskGroup: "$VALUE#task_group" # in a Routine whose dataType declares task_group
    batchSize: 10
    continueOnError: true
    bulkOptions:
      notify: false
  next:
    SUCCESS: ""
    ERROR: ""
```

Gotchas:

- Each task may expose the same updateable fields as `PBUpdateTask`; only fields present are patched.
- Its result holds `updatedTasks`: the items of `tasks` whose update succeeded, as you passed them, not as stored. A downstream `PBBulkMessage` reads them as `$OUTPUT#s_bulk#updatedTasks` and posts to each item's `channel`, so give every item one (see [PBBulkMessage](./actions-messaging-and-surveys.md#pbbulkmessage)). Every version also copies them into the run's input, as `$VALUE#stages|updatedTaskBatch`, beside `bulkTaskUpdateResults` and the other `bulkTaskUpdate*` keys.
- Per-batch HTTP timeout is 120 s; max 100 items per batch. The host must be able to reach `BULK_TASK_UPDATE_URL`.

## PBChangeState

Patches only the `smState` of a task — use this instead of `PBUpdateTask` when you want to advance the state machine and preserve its history.

Key parameters: `tid`, `smState`, `taskGroup`; optionally `quiet` (read only by `2.1.0`).

```yaml
- key: s1
  name: PBChangeState
  version: "2.1.0"
  data:
    # Literal ObjectIds: `data` is not a Mustache template, and 2.1.0 refuses
    # a non-ObjectId here. A dynamic id is a COTLang expression.
    tid: "5e98c2c81d8897202c6668a1"
    taskGroup: "5d23a26435513c1230fc671d"
    smState: "5e98c2c81d8897202c6668b7"
    quiet: false
  next:
    SUCCESS: ""
    ERROR: notify_failure     # a stage that tells a channel the team watches
```

Unlike `PBUpdateTask`, this bot touches only `smState` and goes through proper state-machine transition logic.

Gotchas:

- **Pin `2.1.0`.** The default version reports a patched task on `DEFAULT`, and when the backend refuses the request the stage throws: the run stops as `UNHANDLED_ERROR`, and an `ERROR` in its `next` is never taken. With `2.0.0` and `2.1.0`, a refusal takes `ERROR` — see [Give every stage that can fail an error path](../resources/routines.md#give-every-stage-that-can-fail-an-error-path).
- **Only `2.1.0` reads `quiet`.** `2.0.0` refuses it (`"quiet" is not allowed`) and takes `ERROR` on every run. The default accepts it and ignores it, so `quiet: true` silences nothing there. Off `2.1.0`, remove the field.
- **Pinning an existing stage changes its contracts.** Rename `DEFAULT` to `SUCCESS`: the pinned versions check the keys of `next` before the bot runs, so a stage that keeps `DEFAULT` never changes the state — it takes `ERROR` on every run or, with no `ERROR` key, ends the run silently — and `cotctl validate` does not flag it. They also require `tid`, `smState` and `taskGroup` to be ObjectIds, where the default accepts any `data`.

## PBTaskAddEditor

Resolves users (from `user`, `boss`, `property` or `accessRole`) and **additively** adds or removes them from a task list (`editors`, `followers`, `visibility`, `validators`, `subscribers`) — preserving the existing members.

Key parameters: `type` (`user`/`boss`/`property`/`accessRole`), `task`, `taskGroup`; then the source field for the chosen `type` (`user`/`users`, `accessRole`, or `property`); optionally `taskRole` (default `editors`), `operation` (`add` default, `remove`), `quiet`.

```yaml
- key: s1
  name: PBTaskAddEditor
  version: "2.2.1"
  data:
    type: "user"
    users: ["6a000000000000000000a551"]
    task: "$VALUE#_id"
    taskGroup: "$VALUE#taskGroup"
    taskRole: "editors"
  next:
    SUCCESS: ""
    ERROR: ""
```

Gotchas:

- For `type=user`/`boss` provide **either** `user` **or** `users` (Joi `xor`). For `boss`, the bot resolves each user's hierarchy boss.
- The bot filters to `isActive: true` users, so inactive users are silently dropped from the addition.

## PBChannelToTaskSE

Resolves the task bound to a channel (`getTaskForChannel`) — useful when you only have the channel id but need the task downstream. The task is the stage's result `task`: later stages read it as `$OUTPUT#<stage>#task`, as in `$OUTPUT#s1#task|smState`. The bot also writes it into the input the run started with, but `$VALUE` reads a copy the engine makes when the run starts, so `$VALUE#task` stays as it was — unless that input already held a `__meta` key, which the engine adds to each run's input: an input copied from an earlier run skips the copy, and then `$VALUE#task` does see the Task.

Key parameters: `channelId`.

```yaml
- key: s1
  name: PBChannelToTaskSE
  version: "2.0.0"
  data:
    channelId: "$VALUE#channelId"   # in an SLA, whose input holds only taskGroupId, taskId and channelId
  next:
    SUCCESS: ""
    ERROR: ""
```

Gotchas:

- The source header mistakenly says "PBUpdateTask — Patch Existing Task"; this bot does **not** patch anything, it only resolves.
- Returns the **first** task bound to the channel (`tasks[0]`); if several share the channel, the rest are ignored.

## PBCreateChannel

Creates a channel. Settings (`display`/`write`/`read`) and image sizes are passed as flat fields and re-grouped server-side.

Key parameters: `group` (required); optionally `nameCode`, `nameDisplay`, `userIds`, `propertyIds`, `groupOwnerIds`, `isActive`, `settingsDisplay`/`settingsWrite`/`settingsRead`, `imageOriginal`/`imageSmall`/`imageSquare`.

```yaml
- key: s1
  name: PBCreateChannel
  version: "2.0.0"
  data:
    group: "5d2fd97cb448357a12fe59ac"
    nameCode: "$JOIN##po-#($VALUE#_id)"
    nameDisplay: "$JOIN# #PO#($VALUE#name)"
    userIds: ["$VALUE#assignee"]   # the Task's assignee
    isActive: true
  next:
    SUCCESS: ""
    ERROR: ""
```

Flat `settings*`/`image*` fields are grouped into `settings.{…}` / `image.{…}`; missing values are dropped. To patch an existing channel use `PBUpdateChannel` (or `JPChannel`).

## PBUpdateChannel

Patches a channel. Flat `settings*` fields are regrouped; if `image` (a File ObjectId) is provided, the bot polls until the upload finishes before patching.

Key parameters: `channelId` (required); optionally `group`, `nameCode`, `nameDisplay`, `userIds`, `propertyIds`, `groupOwnerIds`, `isActive`, `settingsDisplay`/`settingsWrite`/`settingsRead`, `image`.

```yaml
- key: s1
  name: PBUpdateChannel
  version: "3.0.0"
  data:
    channelId: "$VALUE#channel"
    nameDisplay: "$JOIN# #PO#($VALUE#name)"
  next:
    SUCCESS: ""
    ERROR: ""
```

Gotchas:

- `userIds` **replaces** the member list — to add one user use `PBChannelAddUser`.
- Image polling has 3 attempts (2 s apart); if the image is not ready it returns `ERROR`.
- For granular patches use `JPChannel`.

## PBChannelAddUser

Adds (or removes) users from a channel, resolved from `user`, `boss`, `property` or `accessRole`.

Key parameters: `type`, `channel`; plus `user` (array), `accessRole`, `property` (Joi marks all three required — pass placeholders for the unused ones); optionally `operation: remove`.

Branches: `ADDED`, `NOT-ADDED` (patch returned no channel), `ERROR`.

```yaml
- key: s1
  name: PBChannelAddUser
  version: "2.0.0"
  data:
    type: "property"
    channel: "$VALUE#channel"
    property: "5e7548ae1d8897202c6668b7"
    user: []
    accessRole: ""
  next:
    ADDED: ""
    NOT-ADDED: ""
    ERROR: ""
```

Only the field matching `type` is meaningfully used; pass empty placeholders (`[]`, `""`) for the others. `operation: "remove"` filters the resolved ids out of `channel.userIds`.

## PBCleanChannel

Hides **all** messages in the given channels (marks them hidden + inactive and suppresses downstream automation on the patch itself).

Key parameters: `channelIds` (non-empty array).

```yaml
- key: s1
  name: PBCleanChannel
  version: "2.0.0"
  data:
    channelIds:
      - "$VALUE#channel"
  next:
    SUCCESS: ""
    ERROR: ""
```

Gotchas:

- Only channels with **more than one** visible message are processed; a single-message channel is skipped silently.
- To hide specific message ids instead, use `PBHideMessages`.

## PBHideMessages

Hides specific messages by id (same hidden+inactive treatment as `PBCleanChannel`, but targeted).

Key parameters: `messages` (non-empty array of message ObjectIds).

```yaml
- key: s1
  name: PBHideMessages
  version: "2.0.0"
  data:
    messages:
      - "60f0a1b2c3d4e5f60718293a"
      - "60f0a1b2c3d4e5f60718293b"
  next:
    SUCCESS: ""
    ERROR: ""
```

Patched messages cannot be un-hidden by this bot. To hide every message of a channel, use `PBCleanChannel`.

## PBGetChannelMessages

Loads a channel's messages and returns only those whose `answer` equals `<uuid>#<surveyId>`.

Key parameters: `channel`, `uuid` (answer UUID without the `#surveyId` suffix), `surveyId`.

Branches: `FOUND`, `NOT-FOUND`, `ERROR`.

```yaml
- key: s1
  name: PBGetChannelMessages
  version: "2.0.0"
  data:
    # A bot in state.surveyTriggers: the answer that fired it is under sentAnswer.
    channel: "$VALUE#sentAnswer|channel"
    uuid: "$VALUE#sentAnswer|uuid"
    surveyId: "$VALUE#sentAnswer|survey"
  next:
    FOUND: ""
    NOT-FOUND: ""
    ERROR: ""
```

Gotchas:

- Looks back up to 9 years for messages.
- Filtering happens **in memory** client-side, not as a server-side query.
