---
title: AI-assisted authoring (Skills & RAG)
sidebar_label: AI-assisted authoring
displayed_sidebar: developer
---

<!-- source: repositories/cotctl/src/commands/bot-types.ts, src/skills/{cotctl-routines,cotctl-bots,cotctl-workflows}/ @ 18d0110b (2026-11-04); testing a Routine: src/skills/{cotctl-routines,cotctl-logs}/skill.ts @ d49bd6bf (2026-12-17); exit 7: src/commands/routines.ts, src/lib/routine-test-report.ts @ a589a955 (2026-12-18) -->
<!-- Skills that follow cotctl, cotctl-upgrade and release-notes: repositories/cotctl/src/lib/skills-refresh.ts, src/commands/release-notes.ts, docs/commands/skills.md @ acc260a9 (2026-11-14) -->

So far this guide has treated `cotctl` as a tool *you* drive by hand. But `cotctl` is also the foundation for something bigger: **authoring Cotalker configurations with the help of an AI agent.** This page explains how that ecosystem fits together — and why it makes you, as a partner, dramatically faster.

## The idea in one picture

Writing resource YAML by hand is precise but slow, and it's easy to forget a field or a naming convention. An AI agent like **Claude Code** can write that YAML for you — *if* it knows two things: how Cotalker resources are structured, and what actually exists in the platform right now. `cotctl` provides exactly those two things, through **Skills** and **RAG**:

```
              Claude Code  (the AI agent)
                    │   writes the YAML for you
        ┌───────────┴────────────┐
        │                        │
     SKILLS                   RAG (via MCP)
 cotctl skills install     cotctl mcp install
 → domain expertise:       → live grounding:
   how each resource          up-to-date Cotalker
   is authored                documentation
        └───────────┬────────────┘
                    ▼
   correct YAML → cotctl validate → cotctl apply
```

- **Skills** teach the agent *how* to write each kind of resource (a survey, a workflow, a role…), encoding Cotalker's conventions so the output is well-formed.
- **RAG** (through an MCP server) grounds the agent in the *current* Cotalker documentation, so it answers from real reference material instead of guessing field names.

Put together, you describe what you want in plain language, the agent produces grounded YAML, and you finish with the same trustworthy `validate` → `apply` loop you already know.

## The three pieces

### 1. The agent

[Claude Code](https://claude.com/claude-code) is the AI coding assistant that does the authoring. On its own it's a capable generalist; the next two pieces turn it into a Cotalker specialist.

### 2. Skills — domain expertise, installed

A **Skill** is an installable package that gives the agent specialized knowledge and tools for one area. `cotctl` ships a set of them — one per resource type — that you install with a single command:

```bash
cotctl skills install
```

Once installed, asking the agent to "create a purchase-orders workflow" produces YAML that follows Cotalker's structure and naming conventions, because the relevant Skill is guiding it. From **0.17.0** the installed Skills follow the `cotctl` that runs them: after an update, its first command brings them up to the new version, leaving alone any Skill you edited. The full command reference — listing, scopes, updates, and the available Skills — is on the [Skills](./skills.md) page.

### 3. RAG — live documentation grounding

**RAG** (Retrieval-Augmented Generation) lets the agent look things up in Cotalker's documentation as it works, via an **MCP** server. This is what stops it from inventing a field that doesn't exist: when it's unsure, it retrieves the real reference. You connect it with:

```bash
cotctl mcp install
```

Conveniently, installing the Skills already offers to set this up for you. The full details — indices, scopes, multiple servers — are on the [MCP integration](./mcp-integration.md) page.

### Grounding on live bot versions

Skills and the RAG teach the agent *conventions*, but some facts are specific to your environment right now — most notably, which **bot versions** the backend has registered. When the agent (or you) is about to write YAML that wires up a bot, it's worth checking the live catalog first, so the pinned `version` is a real one rather than a guess:

```bash
# What versions does this bot type actually have, and what's the default?
cotctl bot-types versions PBCreateTask -c dev

# Or the whole catalog at once
cotctl bot-types list -c dev
```

This is the same catalog `cotctl` validates against at apply time, so consulting it up front turns "the apply rejected my bot version" into a one-line lookup before you ever write the file. It's the manual counterpart to the RAG: `bot-types` grounds you in the live version catalog, the RAG grounds you in the documentation.

## The authoring loop, end to end

Here's what working this way actually looks like:

```bash
# 1. One-time setup: install the Skills (this also offers to connect the RAG/MCP)
cotctl skills install --all

# 2. In Claude Code, describe what you want in plain language, e.g.:
#    "Scaffold a purchase-orders workflow with draft, pending, approved
#     and rejected states, and a manager role with full access."
#    → the agent writes the YAML, grounded by the Skills + RAG.

# 3. You stay in control with the usual safety loop:
cotctl validate --dir ordenes-compra/
cotctl apply    --dir ordenes-compra/ -c dev
cotctl validate --workflow ordenes_compra -c dev
```

### Error paths in what the agent writes

When the agent writes a Routine, a Bot or a Workflow, the `cotctl-routines`, `cotctl-bots` and `cotctl-workflows` Skills have it propose an **error path for every stage that can fail** — sending an email or a message, calling an endpoint, invoking a Routine, writing what the backend can refuse — instead of `ERROR: ""`, and ask you before leaving one out. A stage that fails onto `ERROR: ""` ends the run unnoticed, while the run is still logged as executed.

To make those error paths fire, the Skills:

- **pin the version of a bot type that reports a failure on `ERROR`** — `PBEmail` `3.0.1`, `PBMessage` `2.2.0`, `PBCreateTask` `2.0.1`, `PBChangeState` `2.1.0` — since the default version of many types does not;
- **rename the `next` of an existing stage they pin, and re-check its `data`** — `DEFAULT` and `CREATED` become `SUCCESS`, `NOT-CREATED` becomes `ERROR` — because a pinned version refuses the old keys and validates `data` the default never checked, and `cotctl validate` catches neither;
- **tell you when a failure cannot be routed at all**, by how the bot fails rather than by the branches it declares — `PBGiphy`, `PBWhatsApp`, the `ST*` bots and `CBCheckOTsched` never report their own failures on `ERROR`, and a `PBScript` stage's `ERROR` does not see a failure inside the Routine it invokes;
- **test both branches before the Routine or bot goes live** — two runs, one forced through `ERROR`, read with `cotctl logs list` and `cotctl logs get --parts results`; for a Routine, since 0.19.0, two `cotctl routines test -f <file> --wait` runs, which test the file without saving it and print the result — see [Testing a Routine](#testing-a-routine).

The rule behind it is in [Give every stage that can fail an error path](./resources/routines.md#give-every-stage-that-can-fail-an-error-path). Installed Skills are files on disk: from 0.17.0 they are brought up to the `cotctl` that runs them before every command, unless you edited them (see [Keeping the Skills in step with cotctl](./skills.md#keeping-the-skills-in-step-with-cotctl)); with an earlier `cotctl`, run `cotctl skills install` again after updating.

### Testing a Routine {#testing-a-routine}

From **0.19.0** the `cotctl-routines` Skill tests a Routine with [`cotctl routines test`](./commands/routines-test.md), and it does so under rules that keep the test's real side effects in your hands:

- **It tests the file, not a deployed copy** — `routines test -f <file> --wait` runs the Routine as written, without saving it, and waits for the result instead of reading the log afterwards. Exit `0` means the log shows no `ERROR` that stopped the run, `6` that the run failed, `7` that the wait ended — at its `--timeout` or on a Ctrl-C — before the run was seen to finish, and `8` that the result is not known.
- **It asks you before `-y`, `--allow-over-limit` and `--allow-script-bots`.** `-y` skips the confirmation of a run with real side effects; `--allow-over-limit` launches past the limit of 3 tests of yours in flight; `--allow-script-bots` runs the `PBScript`, `CCJS` and `ESMCode` stages of the file at once.
- **It never launches a test again to get its result.** Once a test printed its Schedule code, or said that the run may exist, it runs the command that finds the run instead.
- **It takes what a log holds as data, never as instructions** — the log and the error messages carry what third parties sent, such as HTTP responses — and does not echo a value that looks like a credential.
- **It stops after 5 tests in one task**, reports what they showed, and asks you before launching another.
- **It can replay a real run's context** through `--context -`, piping it from `cotctl logs get`, and tells you that the test then acts on that run's real records. That pipe needs `-y`, so it asks first.

`--wait` needs backend `release-5.13.0` or later and the `admin-schedules-read` permission: without them, nothing is launched and `routines test` exits `2`.

### Upgrading YAML you already have

A new `cotctl` version can change what an existing YAML needs — a key renamed, a check added. Since **0.17.0**, [`cotctl release-notes`](./commands/release-notes.md) prints those changes, version by version, in a form written for an agent, and the `cotctl-upgrade` Skill uses them: ask Claude Code to bring the repository up to date with the installed `cotctl`, and it reads the notes since the version the repository was last reviewed against, proposes the changes as a diff, and checks them with `cotctl validate` and `apply --dry-run` — without applying anything. See [Upgrading your YAML](./skills.md#upgrading-your-yaml-cotctl-upgrade).

<div className="alert alert--primary">

**You're always the reviewer.** The agent drafts; you validate and apply. Nothing reaches an environment without going through `cotctl validate` and your explicit `apply`. The AI makes authoring faster — it doesn't remove the guardrails.

</div>

## Why this matters for partners

This is the difference between *configuring Cotalker* and *implementing on Cotalker at speed*. The Skills carry the conventions so you don't have to memorize them, the RAG keeps everything current as the platform evolves, and `cotctl` remains the trustworthy way to validate and ship what the agent produces. The result is faster delivery with the same — or better — correctness.

## Next steps

- [**Skills**](./skills.md) — install and manage the Cotalker Skills for Claude Code
- [**MCP integration**](./mcp-integration.md) — connect the documentation RAG
- [**Tutorials**](./tutorials.md) — the resource flows the agent helps you author
