---
title: Property types (YAML)
sidebar_label: Property types
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/property-types.ts, src/schemas/property-type.schema.ts, src/resources/property-type.resource.ts, src/lib/{property-type-tags,survey-tags,tags-filter,property-type-update,keyed-patch}.ts, docs/property-types/ @ a589a955 (2026-12-18) -->

A **property type** is a schema — it defines the shape of a class of data. Its list of `schemaNodes` are the fields; each [property](./properties.md) of that type fills those fields in. If a property type is a table definition, a property is a row. This page is the deep reference for the type side and the `cotctl property-types` command; for the type-vs-instance mental model and the property side, start with [Properties & types](./properties.md).

<div className="alert alert--info">

**Two separate commands.** `cotctl property-types` manages type definitions (this page). `cotctl properties` manages the instances. They're distinct top-level commands, applied in that order.

</div>

## The shape of a property type

```yaml
kind: PropertyType
code: location                     # upsert key, immutable
display: Location
hidden: true
schemaNodes:
  - key: address
    display: Address
    basicType: string
    validators:
      required: true
  - key: city
    display: City
    basicType: string
    isIndexable: true
```

| Field | Required | Notes |
|---|---|---|
| `kind` | Yes | Always `PropertyType` |
| `code` | Yes | Unique per company. **Immutable after creation** |
| `display` | Yes on create | UI display name. Since 0.18.0 an update may leave it out and keeps the stored one; `validate` warns (`S9`), since it cannot tell a create from an update |
| `hidden` | No | Defaults to `true` on create. See visibility below |
| `viewPermissions` | Conditional | **Permission codes**, as an AccessRole's `permissions` lists them — not AccessRole names. **Required (non-empty) when `hidden: false`** |
| `schemaNodes` | No | The field definitions (keys must be unique) |
| `isActive` | No | Defaults to `true` on create; an update that omits it keeps the stored value |
| `displayTranslations`, `propertyImportPermissions`, `hierarchyLevel` | No | Localised label; the permission codes required to import properties of this type in bulk (with none, nobody can); hierarchy depth |
| `tags` | No | Free labels, up to 20 (0.19.0+). An update that omits it keeps the stored ones; `tags: []` clears them. See [Tags](#tags) |

## Schema nodes: the fields

Each entry in `schemaNodes` defines one field. The key ones:

```yaml
schemaNodes:
  - key: office                    # the field name — becomes a schemaInstance key
    display: Office Location
    basicType: COTProperty         # the datatype
    subType: office_location       # required for COTProperty — the target type's code
    isArray: false
    validators:
      required: false
    weight: 10                     # display order (lower first)
    isActive: true
```

| Node field | Required | Notes |
|---|---|---|
| `key` | Yes | Unique within the type. The key that appears in a property's `schemaInstance`. A node the apply creates needs 3 to 50 characters matching `^[a-z][a-z0-9_]*$`, and every key must fit in 62 minus the length of the type's `code` (see [Key rules](#key-rules)) |
| `basicType` | Yes | The datatype (see the catalog below). **Immutable** once the node exists |
| `subType` | Conditional | The target PropertyType **code**, expected for `COTProperty`. The backend accepts a node without it, but the webclient then shows no value and offers no property to pick, and `properties apply` refuses every reference under it. **Immutable** |
| `isArray` | No | Defaults to `false`. Makes the field a list. **Immutable** |
| `display`, `description` | No | Labels |
| `validators` | No | `required`, `min`/`max`, `arrayMin`/`arrayMax`, and a custom `validator` list |
| `default`, `weight`, `visualization` | No | Default value, display order, rendering hint |
| `isActive`, `isHidden`, `isNonEditable`, `isIndexable` | No | Node-level flags |

A node has **no `editable` block** — that belongs to a survey. The platform drops it, so since 0.14.0 `validate` and every apply refuse it (`editable is not a schema node field`, exit `1`) instead of letting it vanish. To keep users from editing a field, use `isNonEditable: true`.

A node that omits `subType` is no longer read as a type change (fixed in 0.14.0): on an existing node it keeps the stored one. Give a new `COTProperty` node its `subType` when you create it — it cannot be added later.

### Key rules

The backend holds a node's `key` to two rules, and since 0.16.0 `cotctl` checks both before sending anything, so a key no longer passes `validate` and `--dry-run` only to fail the apply with a 400:

- **3 to 50 characters matching `^[a-z][a-z0-9_]*$`** — checked only when a node is **created**. `property-types apply`, `apply -f` and `apply --dir`, `--dry-run` included, refuse another key on a new type and on a node an update adds. A type stored with such a key — a `firstName` written before the rule, say — still updates, since an update sends no change to a stored node's key.
- **At most 62 minus the length of the type's `code`** — checked on **every node of every write** of the type, stored nodes included. The apply refuses it on a node it creates, and refuses an update of a type that already stores such a key whenever the update sends something, ending the error with `The backend refuses every write to a PropertyType that holds this key`; an update that sends nothing only warns. Shorten the key, or the code of a type being created. A type already stored with such a key refuses every write in the backend, with or without `cotctl`.

`validate -f` and `validate --dir` (check `S7`) **warn and pass** on both: they cannot tell a stored node from a new one, nor whether the apply will send anything, and the export of a type stored with such a key has to pass its own `validate`.

```
Error: fresh: schemaNodes[ab].key: Key must be at least 3 characters (it has 2). The backend refuses this key when it creates a schema node
```

### The `basicType` catalog

There are exactly eight types:

| `basicType` | Holds | Notes |
|---|---|---|
| `string` | Free text, URLs, codes | The workhorse; indexable, arrayable |
| `number` | Integer or float | `min`/`max` validators apply |
| `date` | ISO 8601 datetime | |
| `boolean` | true/false | |
| `link` | A URL | |
| `file` | A file `_id` | |
| `COTProperty` | A property `_id` | Needs `subType` (the target type's code); the picker lists the active properties of that type. A property YAML names the referenced property by `code` — see [Properties & types](./properties.md#references-to-other-properties-cotproperty-nodes) |
| `COTUser` | A user `_id` | The picker lists users |

<div className="alert alert--info">

**How schema nodes connect to properties.** A property of this type carries a `schemaInstance` — a key/value map whose keys are exactly the `key` fields you define here. Define a node `key: city`, and every [property](./properties.md) of the type may set `schemaInstance.city`. To see the valid keys for a type, run `cotctl property-types get <code>`.

</div>

## Immutability and the non-destructive merge

<div className="alert alert--primary">

**A node's `basicType`, `subType`, and `isArray` are frozen once the node exists.** Everything else on a node (display, validators, `isActive`, weight, …) is editable, but you cannot change what a field *is* after data may already conform to it. A node's `min`, `max`, `arrayMin` and `arrayMax` can be changed but not removed: a YAML that leaves one out keeps the stored value, and `null` fails validation. If your YAML changes one of the three frozen attributes on an existing key, `cotctl` refuses the whole document with an immutability error — before touching the backend. To reshape a field, retire the old node and add a new one under a different key.

</div>

<div className="alert alert--secondary">

**Omitting a node never deletes it.** When you apply a type, any node that exists on the server but isn't in your YAML is **preserved** — merged back into the update. So a partial YAML can't accidentally drop fields. To retire a node, include it explicitly with `isActive: false`; there's no way to permanently delete a schema node through YAML.

Since 0.14.0 a node you declare is also matched with its stored node by `key` and keeps the fields it omits, and the nodes travel in their **stored order** — the ones your YAML omits in place, new ones last — whatever order the YAML lists them in (`apply` notes it when the orders differ). Before, a YAML that left a node out of the middle of the list, or reordered the nodes, produced an update the server refused.

**To edit one node without writing the others**, add `partial: true` (0.14.0+): the document names the type's `code` and only the nodes it changes, each by `key`, and may leave out their `basicType` and the type's `display` — see [Partial documents](../commands/apply.md#partial-documents-partial-true).

**Omitting the whole section and writing `schemaNodes: []` are different**, and since 0.12.0 `cotctl` tells them apart in what it reports. Nothing is deleted either way — the distinction is whether you *asked*:

| Your YAML | What `cotctl` reports |
|---|---|
| No `schemaNodes` key at all — a partial file that only touches `display` or `isActive` | `kept N schemaNodes the YAML does not declare` · `(no deletion was requested)` |
| `schemaNodes` present, with some nodes left out (including `schemaNodes: []`) | `preserved N schemaNodes not in YAML` · `(will NOT be deleted)` |

Before 0.12.0 both cases produced the second message, so a partial YAML that never mentioned the section was told a deletion had been refused — a deletion nobody had asked for.

<div className="alert alert--info">

**`schemaNodes` has no default.** Earlier versions of this page and of the bundled assistant guidance listed the default as `[]`, which implied the two rows above were equivalent. They are not, and that row is what led people to write the YAML that triggered the confusing message.

</div>

</div>

## Visible vs. hidden types

Most property types are internal machinery and stay `hidden: true`. Set `hidden: false` only for catalogs users actually browse in the webclient's Database section (locations, teams). When you do, you **must** list the permission codes that let a user see it:

```yaml
hidden: false
viewPermissions:
  - office-locations:view        # permission code — case-sensitive
  - office-locations:view-all    # one code the user holds is enough
```

`viewPermissions` are **permission codes**, as an AccessRole's `permissions` lists them — case-sensitive, and not AccessRole names (earlier versions of this page said names). The Database section lists the type to a user when one of its `viewPermissions` is a code that one of the user's active AccessRoles — their own or their JobTitle's — grants. It is the only listing that filters by them: the PropertyType admin screen and the pickers in forms do not. `hidden: false` with an empty `viewPermissions` fails validation before any API call.

**The server stores no visibility flag: `viewPermissions` is what hides a type.** `hidden: false` is sent as a field the server drops — an update the server reports on warns that `hidden` is not a field it stores — and the webclient's PropertyType form reads a type with no `viewPermissions` as hidden.

How `hidden: true` treats `viewPermissions` differs between create and update:

- **On create**, `hidden: true` wins: the type is created with no view permissions, whatever list the YAML writes.
- **On update** (since 0.14.0), a written `viewPermissions` travels as written, even next to `hidden: true`, and a YAML that omits both the list and `hidden: true` keeps the stored permissions — before 0.14.0 such an update wiped them. Only `hidden: true` **without** a `viewPermissions` list sends an empty one, and `apply` warns, naming the permissions it removes. Write `viewPermissions: []` to remove them on purpose.
- **So an update that writes `hidden: true` without a `viewPermissions` list hides a visible type**: the empty list it sends is what the webclient reads as hidden. (Earlier versions of this page said it left the type visible.)

## Tags

**New in 0.19.0. The server stores the tags of a property type from backend release-5.13.8 on** — see [On an older backend](#on-an-older-backend) for what happens before it.

```yaml
kind: PropertyType
code: location
display: Location
tags:
  - planta_norte
  - ventas
```

Tags are free labels that classify a type, and [`property-types list --tags`](#filtering-by-tag) filters by them. They are stored and validated by the same rules as a [survey's tags](./surveys.md#tags), except for the reserved names:

- **The server stores every tag in snake_case ASCII**, and `cotctl` sends and compares that form: `Ventas 2024` is stored as `ventas_2024`. A tag written in another form, or one that stores like an earlier tag of the list, passes with a warning naming the form the server keeps. `validate` reports it as `S13` (see [validate](../commands/validate.md#schema-checks)); the dry run and the apply warn too, unless they refuse the batch first, as they do when the token cannot write PropertyTypes (see [Write permission](../commands/apply.md#write-permission)).
- **A list the server would refuse fails before it is sent**: more than 20 distinct tags or more than 100 entries, a tag with fewer than 2 letters or digits once accents and symbols are dropped, a tag longer than 200 characters as written or 50 once stored, or a reserved name. `validate` exits `1`; the dry run and the apply exit `1`, or `2` for a `partial: true` document, its dry run included. The dry run and the apply may first read what the token can write.
- **Eight names are reserved**, since the server computes them from where the type is used: `workflow_asset`, `workflow_state`, `workflow_tag`, `workflow_field`, `survey_multiple_choice`, `survey_table_multiple_choice`, `user_job_title_field` and `collection_field`. None of them can be written, nor anything stored as one of them, such as `Workflow state`. `trigger`, `start_form` and `bot_command`, which a survey reserves, are free here.
- **An update that omits `tags` keeps the stored ones, and `tags: []` clears them.** `property-types export` writes `tags` only when the type stores some, so an exported file never clears the tags of the type it is applied to, and re-applying the export leaves them as they are.
- **The computed names are not part of a type's YAML.** `cotctl` never asks the server for them, so `get --json`, `list --json` and `export` carry the stored `tags` alone.

### On an older backend

A backend older than release-5.13.8 stores no tags of a property type, and what happens depends on the write:

- a create drops the key without a word;
- an update through the keyed route warns that `tags` is not a field the server stores, and an update that changes nothing else is reported `unchanged`;
- an update through the old route — with `COTCTL_LEGACY_PATCH` set to `1` (or `true`, `yes`, `on`), or on a server without the keyed route — fails whole, its other fields included, with a 403 on the path `/tags`;
- `property-types list --tags` exits `1` instead of listing every type — see [Filtering by tag](#filtering-by-tag).

## Working with property types

```bash
# Read
cotctl property-types list                       # active (default)
cotctl property-types list --all                 # include inactive
cotctl property-types list --search loca         # min 3 chars; also the start of a tag (backend release-5.13.8+)
cotctl property-types list --tags planta_norte   # types carrying a tag (0.19.0+, backend release-5.13.8+)
cotctl property-types get location
cotctl property-types export location -o location.yaml
cotctl property-types export -o all-types.yaml   # every type, multi-doc

# Write
cotctl property-types apply -f location.yaml --dry-run
cotctl property-types apply -f location.yaml -y

# Retire
cotctl property-types deactivate location
```

`apply` takes `-f/--file` (required), `--dry-run`, `-y/--yes` and, since 0.18.0, `--json`, and handles multi-document files. There's no delete — `deactivate` (setting `isActive: false`) is the removal path.

What changed in 0.19.0:

- **A type's YAML takes `tags`**, and `list` filters by them — see [Tags](#tags) and [Filtering by tag](#filtering-by-tag).
- **The dry run of an update shows a node's object field as the server keeps it.** For `validators`, `displayTranslations`, `visualization` or an object `default`, the `--dry-run` of `property-types apply`, `apply -f` and `apply --dir` shows the stored object completed with what the YAML writes, since an update keeps the keys the YAML leaves out. With `validators: {arrayMax: 3}` over a stored `arrayMin: 1` it shows `arrayMin` kept beside the new `arrayMax`, where it showed only `{"arrayMax":3}`, which read as removing `arrayMin`. Under `--json`, the `after` of that `diff` entry holds the completed object, and its `field` and `kind` do not change: a script that read `after` as the body sent now finds the stored keys in it too.
- **A node's `arrayMin` and `arrayMax` now bound the properties of the type on a list of any `basicType`**, before anything is written — see [Properties → List length on any `basicType`](./properties.md#list-length-on-any-basictype).

What changed in 0.18.0:

- **Where the backend supports it, the server reports the changes an update made**, `--dry-run` asks it to validate the update, and, once an answer of the run has announced the check, a write that finds the type changed since `cotctl` read it saves nothing; the first update of a run whose prompt asked the server nothing, such as a run under `-y`, is not checked. Saving `schemaNodes` reports how many TaskGroups' schema it overwrites, as a warning. Stored nodes that repeat a `key`, or lack one, stop the update there, naming the node.
- **A pinned `id` the backend does not hold** is refused naming it — `PropertyType with id '<id>' was not found (the backend answered 404). Remove the id field to resolve by code, or fix the id.` — with exit `1`, and the other PropertyTypes of the file are still applied, where the run used to stop there.
- **List bounds are checked before anything is sent.** On a node the apply creates, and on a stored node whose bound the update changes, `apply` and its `--dry-run` refuse an `arrayMin` or `arrayMax` on a node without `isArray: true`, or an `arrayMax` of 1 or less — the bounds the backend refuses when it creates a node, and on an update where it enforces the rule; an older backend would store a changed bound as written. Both exit `1` before anything is sent, whatever the backend. `validate` and every apply refuse a bound that is not a whole number, or is negative, on any node; an `arrayMin` above its `arrayMax` only warns. `validate` warns about the others (`S8`), since it cannot tell a new node from a stored one.
- **`schemaNodes: []` over stored nodes warns** that it removes nothing: an update keeps every stored node the YAML leaves out. Retire a node by declaring it with `isActive: false` and `isHidden: true` — the webclient's task table still shows a node that is inactive but not hidden.
- **`export` warns about an `arrayMax` stored as `null` on a list of files.** The webclient reads that `null` as a limit already reached and hides the list's upload button, in a Task and in a collection element; the webclient's PropertyType admin and a Workflow's data model are what store it. Write a whole number greater than 1 as the node's `arrayMax` to bring the button back. `validate --workflow` warns of the same field (`T5`).

Since 0.15.0, `export` leaves out a node's `min`, `max`, `arrayMin` and `arrayMax` when they are stored as `null` — and `validators` when nothing is left — so the exported file passes `validate`; `get` no longer prints `min: null`, `max: null` or `default: null`. Applying property types is unchanged.

<div className="alert alert--warning">

**A `COTProperty` node's `subType` isn't checked at apply time.** If a node points at a property type that doesn't exist yet, `cotctl` accepts it and it fails at runtime. Apply the referenced type first — in a directory apply, order your files so dependencies come first.

</div>

### Filtering by tag

**New in 0.19.0, on backend release-5.13.8 or later.**

```bash
cotctl property-types list --tags "Planta Norte" --tags ventas
cotctl property-types list -s "Planta Nor"
```

- **`--tags <tag>` lists the types that carry a tag**, sent in the form the server stores, so `--tags "Planta Norte"` finds `planta_norte`. Repeat the flag for several tags: a type with any of them is listed. `-s` and `--all` still apply beside it. It also takes the [reserved names](#tags) the server computes, such as `workflow_asset`, and lists whatever the server resolves for them.
- **A filter the server would refuse stops before any request**, with `Invalid --tags: …` and exit `1`: a tag with no letter or digit once accents and symbols are dropped, one longer than 200 characters as written or 50 once stored, more than 20 distinct tags, or more than 100 entries.
- **`-s` also finds a type by the start of one of its stored tags**, matched in the snake_case form of the term: `-s "Planta Nor"` finds a type tagged `planta_norte`. The term still needs 3 characters. When the server finds nothing, the search `cotctl` then runs itself still looks only at the display and the code.
- **The table and the text output of `get` do not show the tags**; their `--json` does.
- **A backend older than release-5.13.8 ignores the filter.** When a type it answers carries no `tags`, the command prints nothing on stdout, says on stderr that the server did not filter, and exits `1` — with `-s` too, even when its search finds nothing. A filter that names a reserved name is not checked this way.

## Apply order

Property types are applied **second, after roles** and **before properties, workflows, and job titles** that reference them. `cotctl apply --dir` enforces the order.

## See also

- [Properties & types](./properties.md) — the type-vs-instance model and the property (instance) side
- [Roles](./roles.md) — the AccessRoles that grant the permission codes a visible type's `viewPermissions` name
- [Job titles](./jobtitles.md) — reference property types via `allowedExtensions`
- [apply](../commands/apply.md) — property types are applied before properties
