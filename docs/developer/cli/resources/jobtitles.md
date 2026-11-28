---
title: Job titles (YAML)
sidebar_label: Job titles
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/schemas/job-title.schema.ts, src/commands/jobtitles.ts @ a9168d68 (2026-10-23) -->

A **job title** (Cargo) is the bridge between a person and what they can do. It links a [user](./users.md) to a set of [access roles](./roles.md), property-type extensions, and inherited properties. Assign a user a job title, and they inherit everything the job title grants. Because job titles depend on roles and the data model, they're applied after those — and before users.

## The shape of a job title

```yaml
kind: JobTitle
code: store_manager
display: "Jefe de Tienda"
isActive: true
accessRoles:
  - "ordenes-compra:manager"
  - "ventas:reader"
allowedExtensions:
  - "perfil_jefe"
elements:
  - "elemento_inventario_default"
```

| Field | Required | Notes |
|---|---|---|
| `kind` | Yes | Always `JobTitle` |
| `code` | Yes | Unique per company, 3–50 chars. Must start with a lowercase letter, then lowercase letters, digits and underscores (`^[a-z][_a-z0-9]*$`). **Immutable after creation** |
| `display` | Yes on create | Human-readable label (mutable). Since 0.18.0 an update may leave it out and keeps the stored one |
| `id` | No | The 24-character record ID. Optional — normally omitted, since `code` is the upsert key |
| `isActive` | No | Defaults to `true` on create; an update that omits it keeps the stored value |
| `accessRoles` | No | AccessRole **names** (case-sensitive), max 50 |
| `allowedExtensions` | No | PropertyType **codes**, max 50 |
| `elements` | No | Property **codes** inherited by users |

<div className="alert alert--secondary">

**When an old code doesn't match the current rule.** The `code` format is enforced strictly on create. On *update*, if the existing record's `code` already violates the current rule (an old cargo created before the rule tightened), `--lax-code` downgrades that check to a warning so you can still edit the record's other fields. It never relaxes the check on create, and never lets you introduce a new non-conforming code.

</div>

The three list fields each reference a different resource by name or code:

- **`accessRoles`** → role names the user inherits.
- **`allowedExtensions`** → property *types* a user may attach as a profile extension.
- **`elements`** → specific *properties* (e.g. a default location) the user inherits.

<div className="alert alert--primary">

**A declared list is REPLACE-on-update, not merge.** When you update a job title, the array you send *replaces* the one on the server. Omit a role that was already there, and it's removed. Leaving the **whole key** out, on the other hand, keeps the stored list — since 0.14.0; before, an omitted list was reset to empty. Always export before a partial edit:

```bash
cotctl jobtitles export store_manager -c acme -o store_manager.yaml
```

</div>

<div className="alert alert--info">

**Role names are case-sensitive.** `cotctl` matches `accessRoles` exactly. If a name isn't found, the error includes a "did you mean…?" suggestion — usually a casing slip. List the real names with `cotctl roles list -c <profile>`.

</div>

## Renaming

Like several resources, `code` is immutable, and there's no in-place rename for job titles. To change a code: deactivate the old one, create a new one, then re-point the affected users with `cotctl users apply` setting their `job` to the new code.

## Deactivation and reactivation

Deactivate with the dedicated command (or `isActive: false` in YAML):

```bash
cotctl jobtitles deactivate store_manager -c acme
```

Reactivating is deliberately guarded: applying `isActive: true` to a currently-inactive job title requires the explicit `--allow-reactivate` flag, so you never bring one back by accident. A YAML that omits `isActive` is applied and leaves the job title inactive — since 0.14.0; before, the omission read as `true` and `jobtitles apply` refused it with exit `2`.

There is **no delete** for job titles — deactivation is the only removal path, in keeping with Cotalker's soft-delete model.

## Apply job titles before users

<div className="alert alert--secondary">

**Order matters here for a subtle reason.** If you apply a user whose `job` code doesn't yet exist as a job title, the backend may silently create a placeholder job title — often malformed or inactive — which then breaks later user applies. Applying job titles first avoids this entirely, and `cotctl apply --dir` enforces the order for you.

</div>

## See also

- [Roles](./roles.md), [Property types](./properties.md) — what a job title references
- [Users](./users.md) — reference job titles via `job`
- [apply](../commands/apply.md) — job titles are applied fourth, before users
