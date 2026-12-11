# Contributing

English · [한국어](CONTRIBUTING.ko.md)

This guide is for contributors editing rules, validation tools, or client configuration. For skill usage, see the [README](README.en.md).

[Run checks](#validation) · [Find files](#where-to-edit) · [Edit knowledge](#knowledge-editing-rules) · [Session hooks](#session-hooks) · [Edit hooks](#optional-development-hooks) · [Client validation status](#client-checks) · [Local scripts](#local-verification-scripts) · [Review status](#review-status)

## Validation

**Development version:** Node.js 24.22.1 LTS, recorded in [.nvmrc](.nvmrc). Run `npm ci --ignore-scripts` once to install the YAML parser used only by developer checks. No JDK is needed; document skills and session hooks do not use this dependency.

After editing, run both commands from the repository root:

```bash
npm run check
npm test
```

| Command | What it checks |
|---|---|
| `npm run check` | Required bodies, metadata, reviews, evidence and dates; indexes, links and anchors; client configuration; retired MCP paths; the quality baseline ([scripts/quality-baseline.json](scripts/quality-baseline.json)) |
| `npm test` | Boundaries and regressions: deleted guidance, invalid metadata, path escapes, damaged indexes, and hook behavior; English/Korean document parity; the Node.js version policy |

Neither command calls an LLM API or external service. Passing format checks does not establish guidance accuracy or live DB/PG behavior.

[CI](.github/workflows/ci.yml) is configured to run the same checks on Ubuntu and Windows with Node.js 24.22.1 and the security-patched Node.js 22.23.4, and on macOS with Node.js 24.22.1 only to shorten runner queues. Pull requests run once on the pull request event; push runs happen only on master. Record local passes separately from completed remote CI. Keep the `engines` minimum in `package.json` equal to the lowest Node.js version in CI; a test checks this.

<details>
<summary>Additional validation: AI behavior</summary>

**AI behavior:** See the [public runner and results](benchmarks/README.md), and the inputs and criteria in [synthetic development cases](benchmarks/scenarios.md). Record actual document reads and hashes, final answers/diffs, executed tests and results, and unresolved conditions. A rule ID in an answer does not establish successful application.

</details>

## Where to edit

The [plugins/commerce-backend-expert/](plugins/commerce-backend-expert/README.md) folder is what ships: the marketplaces and `npx skills add` install only this folder. Tests, evaluation and validation records, and development dependencies stay at the repository root. The checker fails if the plugin folder gains non-runtime files, a lockfile or dependencies, or a file over 256 KiB.

The Markdown in `plugins/commerce-backend-expert/skills/commerce-backend-expert/` is the knowledge source. Maintain the general skill, six domain indexes, and 76 rules together. The review skill works independently and selects detailed rules only when the general skill is also available. It therefore restates the key withdrawal, cash receipt, escrow, and Kakao Pay figures itself. When you change a deadline, rate, amount, or error code in those rules, update the review summary too; the checker fails if a summarized figure is missing from its rule.

| What you want to change | Location |
|---|---|
| Shared decision and development workflow | [SKILL.md](plugins/commerce-backend-expert/skills/commerce-backend-expert/SKILL.md) |
| Payment/refund review workflow | [commerce-review](plugins/commerce-backend-expert/skills/commerce-review/SKILL.md) |
| Web service validation workflow | [commerce-validation](plugins/commerce-backend-expert/skills/commerce-validation/SKILL.md) |
| Individual rules and domain navigation | `plugins/commerce-backend-expert/skills/commerce-backend-expert/references/<domain>/<id>.md` and `INDEX.md` in the same folder |
| Document checks and behavior tests | [Validator](scripts/validate-skills.js), [tests/](tests/README.md) |
| AI behavior inputs and evaluation criteria | [benchmarks/scenarios.md](benchmarks/scenarios.md) |
| Model evaluation inputs, runner, and public records | [benchmarks/](benchmarks/README.md) |
| Plugin metadata and client entrypoints | [plugin.json](plugins/commerce-backend-expert/plugin.json), `.<client>-plugin/plugin.json` |
| Optional routing and external skill paths | [.cursor/rules/](plugins/commerce-backend-expert/.cursor/rules/), [.openclaw/](.openclaw/) |
| Automatic checks after knowledge edits | [hooks/](hooks/) — see [setup](#optional-development-hooks) below |
| Session guidance and on/off state | [hooks/session.js](plugins/commerce-backend-expert/hooks/session.js), registration ([Codex](plugins/commerce-backend-expert/hooks/session.json) · [Claude Code](plugins/commerce-backend-expert/hooks/session-claude.json)) |
| Local installation, refresh, and removal checks | [scripts/smoke-plugin.js](scripts/smoke-plugin.js) |
| Actual Claude hook lifecycle checks with local model responses | [scripts/smoke-claude-hooks.js](scripts/smoke-claude-hooks.js) |
| Optional DB/Redis/Spring checks and Cursor authentication boundary | [Isolated runtime record](validation/runtime/README.md), [runner](scripts/smoke-runtime.ps1), [Cursor probe](scripts/probe-cursor.js) |
| CI environment | [.github/workflows/ci.yml](.github/workflows/ci.yml) |
| Developer-script CommonJS scope and YAML parser | [package.json](package.json) — private, developer-check dependency only |

Avoid duplicating shared guidance across domains. Split skills when independent tasks have distinct inputs, workflows, and success criteria. Do not reintroduce parallel Java-server or YAML knowledge maintenance.

## Knowledge editing rules

### Editing sequence

1. Read the rule's applicability, exclusions, and assumptions first. Review guidance, failures and recovery, and checklists together.
2. Keep rule IDs and filenames stable; align domain indexes and related-rule links. Check test catalog counts when adding or removing rules.
3. Record evidence and review state accurately, then [run the checks](#validation).

### Body formats

These are the required bodies for each document format. Retain common fields such as titles, applicability, checklists, and evidence as well. The headings below match the Korean knowledge files.

SKILL.md frontmatter is parsed as YAML. `name` and `description` must be strings; `license`, `compatibility`, `allowed-tools`, and a string-valued `metadata` map are supported. Use a comma-separated string for `metadata.tags`. Keep each skill's LICENSE synchronized with the root license for standalone distribution.

| Document format | Required body headings |
|---|---|
| `commerce` rules | `업무 맥락`, `반드시 지켜야 할 원칙`, `권장 흐름`, `기술 구현 참고`, `실패 시나리오` |
| `spring-commerce` rules | `업무 맥락`, `Java Spring 구현 가이드`, `피해야 할 패턴` |
| Other ordinary rules | `구현 가이드`, `피해야 할 패턴` |
| Checklist-only documents with `category: checklist` | Use `검토 체크리스트`; the ordinary guidance sections above are not required |

- Missing or empty required bodies fail validation. Deleting the entire refund guide also fails repository checks and the edit hook.
- `##` headings delimit validated fields. List sections such as `구현 가이드`, `전제`, and checklists accept list items with two-space continuations, not subheadings. Use `###` or deeper only in free-text sections such as `업무 맥락` or an independent `판단 근거`.
- Include `판단 근거` only when it adds reasoning beyond the summary/context. When omitted, the parser restores its comparison field from context or summary, so repeated text is unnecessary.
- Place an optional `관련 규칙` section after `검토 체크리스트` and before `출처`, linking with a relative path inside the skill (`../domain/rule-id.md`).
- Within `출처`, preserve the evidence-field structure below each `###` heading.
- Retain `적용 조건`, `전제`, and `적용하지 않는 조건`. Assumptions must not be empty. When there are no exclusions, leave only that section's body empty so intentional emptiness differs from a deleted section.

### Evidence and review state

- Record `status`, `severity`, `reviewLevel`, `evidenceLevel`, and `owner` accurately.
- `reviewLevel` is `unreviewed`, `ai-reviewed`, or `human-reviewed`. A rule without a review record (`verifiedBy`) is `unreviewed`, and a reviewer name containing AI, Codex, Claude, or GPT can never be recorded as `human-reviewed`.
- `severity` is `high` or above when breaking the rule directly corrupts money, stock quantities, or a legal obligation and is hard to repair afterwards. Unreviewed `high` and `critical` rules cannot be `active`.
- Base `verifiedBy`, `lastReviewedAt`, and `changeNote` on an actual review. Do not invent values for `not-recorded` or clear `needs-review` without review. `active` is not an accuracy certification.
- Record official sources actually checked, their scope, and dates. Do not assume a particular PG contract or company policy is universal.
- Cite statutes by article and paragraph, and record the statute number and effective date in `sourceVersion`. If you did not read a provision's text, say so in `note` and keep it out of the guidance. Blogs and news are never the only evidence.
- Quality checks (missing non-applicability, boilerplate applicability or assumptions, sources pointing at removed paths, no external evidence, no search terms) warn only for existing rules listed in [scripts/quality-baseline.json](scripts/quality-baseline.json). A new gap fails, and so does a fixed gap left in the baseline.
- Exclude company material, customer data, and real keys.

## Session hooks

Both clients register `SessionStart` and `UserPromptSubmit`. The Codex manifest uses [session.json](plugins/commerce-backend-expert/hooks/session.json) and the Claude Code manifest uses [session-claude.json](plugins/commerce-backend-expert/hooks/session-claude.json). Anthropic's plugin directory does not allow inline programs in hook commands, so the Claude Code registration runs the entry file from `${CLAUDE_PLUGIN_ROOT}` directly. Use Node.js 24.22.1 LTS for hooks; document-only skill usage remains available separately. Codex requires user review/trust of hook definitions. Installation does not grant trust.

Codex CLI 0.153.2 reports no bundled hooks when the root manifest declares the Agent Plugins `$schema`. Removing only that field from the same package makes both session hooks discoverable. The root manifest currently omits `$schema` for compatibility while retaining OpenAI settings and client entrypoints. Retest the affected client versions before restoring it.

State commands must exactly match the ordinary messages `commerce on`, `commerce off`, or `commerce status`. State is keyed by a hash of project path and session ID and stores only a boolean. Startup provides concise scope and skill paths; ordinary requests do not repeat the same context.

Direct execution/protocol tests cover valid input, isolated state, resume/compaction persistence, corrupt state, the 64 KiB input limit, and termination of an unfinished input stream. Input waits at most two seconds; client registrations have a five-second timeout. Errors emit a warning only. These tests do not replace verification of actual client hook invocation.

## Optional development hooks

Configure edit hooks only if you want automatic checks while editing skill knowledge. They are separate from the session hooks above and are not registered in default manifests.

1. Choose the [Claude template](hooks/claude.json) or [Cursor template](hooks/cursor.json).
2. Replace `${CLAUDE_PLUGIN_ROOT}` or `${CURSOR_PLUGIN_ROOT}` in the command with this repository's absolute path. Use Node.js 24.22.1 LTS.
3. Merge the event into the client's project/user hook settings. Preserve existing settings.

The checker handles Markdown edits inside `plugins/commerce-backend-expert/skills/`, validating the skill packages and shared rules together. It skips external project files and makes no file/settings changes, network calls, or automatic prompt injections. Input is limited to 64 KiB; successful runs are silent. Do not wire these client hooks into OpenClaw.

## Client checks

**Updated on 2026-10-26.** Distinguish configuration checks, client activation, and actual model application. See [0.3.1 lifecycle validation](validation/0.3.1.md) and the latest [model application and limitations](validation/model-application.md); earlier model evaluations remain dated 2026-10-23.

| Environment | Verified scope | Unverified or limited |
|---|---|---|
| Codex CLI 0.153.2 | 89 runtime files match the cache; actual v0.3.0 → 0.3.1 upgrade with the preserved marketplace ID, same-version refresh, fixture-version refresh, removal. In an isolated profile, both hooks ran after `/hooks` review/trust; off survived process restart/resume and actual compaction, and context reached the local response fixture | Hook checks used a deterministic local model-response fixture, not real inference. Automatic compaction and other client versions remain unverified |
| Codex app-server with a read-only file tool | Actual skill/rule reads for natural refund/webhook requests without explicit skill invocation; no commerce reads for CSS | Three synthetic cases, one run each. Does not establish native CLI-tool behavior, live DB/PG behavior, or quality gains against no plugin |
| Claude Code 2.1.114 | Deployment hooks only, both skills discovered. Twelve isolated CLI checks cover startup, off/status/on, quoted and negated prompts, process restart/resume, actual `/compact`, fresh sessions/projects, and context delivery to a localhost Messages response fixture | Loaded with `--plugin-dir`; marketplace installation is separate. Actual model application, automatic compaction, and other client versions remain unverified |
| OpenClaw 2026.10.6/2026.10.7 on Node 24.22.1 | Isolated extraDirs/bundle discovery and removal; actual local inference and some skill reads. Latest [content/output checks](validation/openclaw-model-2026-10-26.md) | Tested local configurations fail guidance application. Native ok or zero tool failures do not establish returned file contents. Foreign client session hooks are not executed |
| Cursor CLI 2026.10.22-27dcf5f | Authenticated `--plugin-dir` runs of either skill and both together; actual skill/rule reads; CSS reads no commerce documents and changes only two values | Auto backend is opaque; one run per case. CLI scope, not IDE GUI/marketplace, session controls, or general quality certification |
| Optional hooks | Local checker and regression tests | Execution through client-registered hooks unverified |
| Individual skill installation | Local installs of each skill and both together using `skills@1.7.4` on Node 24, with resolved references. Review-only installation needs no sibling folder | No model or session-hook execution |
| Explicit skill application (2026-10-23 snapshot) | Public [answers, hashes, and reads](benchmarks/README.md) for five cases: refund, valid webhook, synchronous webhook, watchdog, CSS | One run each; answers reviewed in the same Codex session. Separate from automatic discovery, a no-skill control, or live-system checks; not rerun after the follow-up rule edits |
| Skill/no-skill comparison (2026-10-26) | [48 fixed-model runs and a separate 12-run policy regression](benchmarks/comparison-2026-10-26.md), with inputs, answers, actual reads, time, tokens and judgments | Explicit-skill synthetic comparison. General quality, speed or billing gains were not established; semantics judged by the implementing AI |

Plugin installation checks used a separate `CODEX_HOME` and work directory without changing normal user settings. The runtime fixture contained only manifests, license, module-scope configuration, routing rule, skills, and session hooks. Version-refresh checks changed fixture copies. Explicit skill evaluations use existing CLI authentication with process-local evaluation instructions and configuration. Release sources also contain bilingual docs, marketplaces, and developer checks. These results do not establish hook execution across all clients.

<details>
<summary>Manual client checks and format references</summary>

1. Create a fixture local marketplace following the [official layout](https://developers.openai.com/plugins/build/plugins), and prepare a fresh profile.
2. In the isolated Codex CLI, run `plugin marketplace add` → `plugin list --available` → `plugin add` → `plugin list` to check installation and enabled state.
3. Compare cached files with sources, edit a fixture file, and reinstall. Check same-version source refresh and different-version updates separately.
4. Test a commerce request and an unrelated frontend task without explicitly requesting the skill. Record actual document reads and results for activation/non-activation.
5. After `plugin remove`, inspect the installed list and cache, then run `plugin marketplace remove`. Test any client hooks in use separately.

Codex installation commands do not verify model activation. Claude, Cursor, and OpenClaw also need checks in their own fresh profiles/configurations.

Official documentation used for format checks:

- [Codex plugins](https://developers.openai.com/plugins/build/plugins)
- [Claude plugins](https://code.claude.com/docs/en/plugins-reference)
- [Cursor plugins](https://prod.cursor.com/docs/reference/plugins) and [hooks](https://prod.cursor.com/docs/hooks)
- [OpenClaw bundles](https://docs.openclaw.ai/plugins/bundles) and [skill paths](https://docs.openclaw.ai/tools/skills)

</details>

## Local verification scripts

Scripts for repeating installation, hook and client checks locally. None of them run in CI.

Repeat the local installation check without credentials or model calls. Evidence is written under ignored `output/plugin-smoke-*` directories.

```bash
node scripts/smoke-plugin.js /absolute/path/to/codex
# Also verify upgrade from the exact local release tag (requires Git and tar):
node scripts/smoke-plugin.js /absolute/path/to/codex v0.3.1
```

On Windows, pass the actual path to `codex.exe` as the first argument. The optional second argument selects a local Git baseline. This checks installation, exact file sets and contents, refresh, and removal; it does not execute models or hooks.

Baseline files are archived from the accessible Git checkout's root, including when the candidate ZIP is extracted into a checkout subdirectory. Build release ZIPs with `git -c core.autocrlf=false -c core.eol=lf archive --format=zip --output=source.zip HEAD` and compare each extracted file with its Git blob to avoid platform-dependent line endings.

With an available Claude Code executable, repeat the actual hook checks separately:

```bash
node scripts/smoke-claude-hooks.js /absolute/path/to/claude
```

This script uses a fresh configuration directory and plugin copy, disables model tools, and routes requests to a deterministic localhost Messages fixture with a dummy key. It copies no credentials and makes no remote model calls. It asserts client hook responses, a real compaction boundary, and delivered context; evidence goes under ignored `output/claude-hooks-*`. It is separate from the offline tests and requires Claude Code 2.1.114's hook event output. Client binaries are not installed by the script.

Repeat OpenClaw installation/discovery without login or model calls using an already installed client's `openclaw.mjs`:

```bash
node scripts/smoke-openclaw.js /absolute/path/to/openclaw/openclaw.mjs
```

The script uses fresh state/configuration/work folders, checks individual and combined extraDirs discovery plus bundle link installation/removal, and writes evidence to `output/openclaw-discovery-*`. It copies the reviewed local bundle; `--force --accept-capabilities` provides the client's normal installation consent for that fixture. It starts no gateway, model, or session hooks and leaves normal settings unchanged. This tested OpenClaw version requires Node 24.22.1 or later, separately from the repository's Node 22 checks.

Use the separate [native model probe](scripts/probe-openclaw-model.js) with an already-running loopback Ollama server and installed model. It reads a control file without skills, then uses native `edit` to change only two CSS values in a disposable HTML file with both skills installed. It checks the complete output file and native tool target paths; user project files are untouched. Each model task has a 120-second deadline, and a failed control skips further inference. This requires Node.js 24.22.1 or later and the OpenClaw 2026.10.7 session database format. See [observed failures, fixes and scope](validation/openclaw-model-2026-10-26.md).

```bash
node scripts/probe-openclaw-model.js /path/to/openclaw/openclaw.mjs http://127.0.0.1:11434 qwen3-coder:30b 0 off
```

Run `npm run benchmark:hooks` for 30 local samples of each session-hook command versus empty Node stdin handling. It does not measure model/client dispatch latency. See [results and raw measurements](benchmarks/comparison-2026-10-26.md#세션-훅의-로컬-실행-비용).

## Releases

Releases are made only when needed. Merging a version bump into master ships the update to marketplace users; the tag and GitHub release are created separately.

1. In the version bump PR, update the four manifests under `plugins/commerce-backend-expert/` and the README footer version, and add release notes as [docs/releases/](docs/releases/)`v<version>.md`. A test checks that notes exist for the current version.
2. After the PR merges, push a `release/v<version>` branch that points at the merge commit.
3. The [release workflow](.github/workflows/publish-release.yml) checks the version, branch, and notes, runs `npm run check` and `npm test`, then creates the tag and release with a source ZIP and `SHA256SUMS.txt`. It deletes the `release/` branch when done.

The workflow fails for a commit that is not on master, an existing tag, or a branch name that does not match the version. If repository settings stop Actions from writing, check **Settings → Actions → General → Workflow permissions**.

## Review status

None of the 76 rules is `human-reviewed`. Of the 40 `needs-review` rules, 40 have the AI document review recorded below and 0 have no review record. Remaining reviews are tracked under [remaining work](#remaining-work-and-history).

The 19 rules that were high-risk on 2026-10-24 all received recorded AI document reviews that day, comparing official evidence scope with applicability and failure conditions. These 19 remain `needs-review`: deployed PG/Redis/DB behavior and individual tax/privacy decisions were not established. The 21 rules raised to high-risk or added later received recorded AI document reviews on 2026-12-11, which corrected the guidance or checklists of 9 rules. These 21 also remain `needs-review`: actual PG contracts, individual seller contracts, and legal or tax decisions were not established. See the [follow-up review record](validation/followup-review.md) for changes, remaining conditions, and client results. The 2026-10-23 model evaluations were not rerun after these rule changes.

Subsequently, [15 synthetic runtime cases](validation/runtime/README.md) ran against actual PostgreSQL 16.15, Redis 7.0.15, and Spring/JPA. A Lua-error counterexample led to clearer coupon guidance and checklists. These checks are separate from the then-current 37 offline tests and production verification. JDK/Gradle/WSL are needed only for the optional fixture; actual PG APIs, production failover and business-policy approval remain unverified. Model application has separate scoped results and failures above.

## Remaining work and history

- Check automatic compaction, additional Codex/Claude versions and Cursor IDE/marketplace separately; resolve OpenClaw local model/tool-call and guidance-adherence failures in [#22](https://github.com/dakcoh/commerce-backend-expert/issues/22).
- Extend to independent grading, unseen workloads and automatic selection. Do not generalize the [current repeated comparison](benchmarks/comparison-2026-10-26.md) into quality or token savings.
- Track the remaining PG/DB/Redis and business-policy conditions recorded for the 19 AI-reviewed `needs-review` rules as pre-adoption validation in [#23](https://github.com/dakcoh/commerce-backend-expert/issues/23).
- The 15 rules raised to `high` and the 6 new rules (withdrawal, cash receipts, billing keys, escrow, Kakao Pay online payments, operations runbook) on 2026-12-10 are `needs-review` with only the 2026-12-11 AI document review recorded. Six of the raised rules (promotion allocation, settlement statements, available-stock queries, sagas, transaction boundaries, schedulers and batches) came from the #31 reclassification. The events/outbox, pagination/idempotent POST and index/isolation rules stay `medium` because separate high-risk rules cover the money and stock invariants. Human review is tracked in [#31](https://github.com/dakcoh/commerce-backend-expert/issues/31).
- The 22 rules that had only project guidance now cite primary sources, such as statutes from the National Law Information Center and Microsoft and AWS architecture documentation. Each source note records what was checked in the original text and which conditions were not. Adding sources does not replace human review. A new rule without an external source now fails the quality check (`noExternalEvidence`).

Installation/discovery and Cursor application work from [#15](https://github.com/dakcoh/commerce-backend-expert/issues/15), and public-contract/synthetic-policy checks from [#18](https://github.com/dakcoh/commerce-backend-expert/issues/18), have been recorded as completed scope. Moving failures and unverified conditions into follow-up issues does not mean they passed.

<details>
<summary>Previous synthetic evaluation and the v0.2.2 migration</summary>

**Previous local evaluation:** The migration recorded seven tasks, including implementation and refactoring, but their execution artifacts are not public. They are not counted as reproducible current passes. See the [behavior evaluation](benchmarks/README.md) for current public inputs, runner, and records.

**MCP migration:** v0.3.0 removed six knowledge YAML files, the Java MCP and its tests, Gradle, the npm launcher/JRE preparation, and JAR/npm publication workflows. Version v0.2.2 remains in its [tag](https://github.com/dakcoh/commerce-backend-expert/tree/v0.2.2). Temporary source backups and build artifacts were removed. Run or build the old MCP from that version; v0.3.0 and later are incompatible with old MCP settings.

**Historical source paths:** A rule's "project-managed knowledge — v0.2.2 provenance" source points at a YAML file in the v0.2.2 tag. It is not a current file, a runtime dependency, or independent external evidence. See the [historical knowledge source](https://github.com/dakcoh/commerce-backend-expert/tree/v0.2.2/src/main/resources/knowledge) for the full set.

</details>

Do not add MCP registration or Java runtime downloads back, or migrate user projects to Java 21 for this skill. Company processes, multilingual knowledge, paid plans, and private-repository conversion remain outside current scope. Commit, push, publication, and installation into user environments require the corresponding requested scope.
