<div align="center">

![Commerce Backend Expert logo](docs/assets/logo.svg)

</div>

<h1 align="center">Commerce Backend Expert</h1>

<p align="center">
  <b>Build order, payment and settlement code,<br>then check it against the code and the ledger where money and stock drift apart.</b>
</p>

<p align="center">
  <a href="https://github.com/dakcoh/commerce-backend-expert/actions/workflows/ci.yml"><img src="https://github.com/dakcoh/commerce-backend-expert/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/dakcoh/commerce-backend-expert/releases"><img src="https://img.shields.io/github/v/release/dakcoh/commerce-backend-expert" alt="release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/dakcoh/commerce-backend-expert" alt="license"></a>
</p>

<p align="center">Works with Codex · Claude Code · Cursor · OpenClaw · <a href="README.md">한국어</a></p>

![Example: a RefundService.java change retries a refund with a new key after a timeout, and commerce-review blocks the release because the customer could be refunded twice](docs/assets/hero-light.svg#gh-light-mode-only)
![Example: a RefundService.java change retries a refund with a new key after a timeout, and commerce-review blocks the release because the customer could be refunded twice](docs/assets/hero-dark.svg#gh-dark-mode-only)

## Quick start

**1. Install.** Run this in a project you use with Codex or Claude Code.

```bash
npx skills add dakcoh/commerce-backend-expert --skill commerce-backend-expert
```

**2. Ask in a new chat.** In Codex, use `$` instead of `/`.

```text
/commerce-backend-expert Raise the free-shipping threshold from 30,000 to 40,000 won for new orders. Existing receipts should still show what the customer paid for shipping.
```

The main skill implements and tests the change, then reviews checkout and receipt lookup again. The Markdown instructions need no separate API key. To get session hooks as well, [install the plugin](#install-the-plugin).

<details>
<summary><b>More things you can ask</b></summary>

| Task | Example request |
|---|---|
| Requirements | “We want to allow partial refunds. Turn confirmed policies into acceptance criteria and identify the coupon decisions we still need to make.” |
| Design | “Design recovery for direct database stock deduction and a lost payment approval response.” |
| Implementation | “Use a date/sequence business key to prevent duplicates; check midnight retries and request-content conflicts.” |
| Validation | “Use commerce-validation to verify checkout after the payment change. In our isolated integration environment, include a lost approval response and webhook redelivery, and compare what the customer sees with the payment ledger.” |
| Refactoring | “Simplify stock deduction while preserving returns, exceptions, transactions, and side-effect order.” |
| Incident analysis | “An approval response was lost. Explain what to inspect using the original transaction and state history.” |
| Code review | “Use commerce-review to review this refund code. Trace callers, upstream validation, and persistence. Separate confirmed defects from further checks. Do not edit the code.” |
| Final review | “Compare the agreed partial-refund criteria with the changed code and test results. Which criteria still block completion?” |

Check the rules read, code locations, changes, tests actually run, and unresolved conditions in the result. When supplying documents directly, specify the SKILL.md path.

</details>

## Which skill should I use?

Each skill installs on its own. For review or validation only, swap the `--skill` value in the install command for one of the names below.

| What you want to do | Skill | What to give the agent |
|---|---|---|
| **Implement a change** — raise the free-shipping threshold and preserve old receipts | [commerce-backend-expert](plugins/commerce-backend-expert/skills/commerce-backend-expert/SKILL.md) | The effective date, checkout and receipt code, and an example of an older order |
| **Review payments or refunds** — assess a partial refund retry after a lost response | [commerce-review](plugins/commerce-backend-expert/skills/commerce-review/SKILL.md) | The diff, the provider’s response contract, the original payment, and refund attempts |
| **Verify a release** — decide whether two orders competing for the last unit behaved correctly | [commerce-validation](plugins/commerce-backend-expert/skills/commerce-validation/SKILL.md) | Acceptance criteria, both responses, final stock, and committed deduction entries |

## What does it catch?

It covers money and stock consistency, and Korean requirements that general knowledge often misses.

| Area | What it checks | Rules |
|---|---|---|
| Korean legal requirements | Withdrawal period start and 3-business-day refunds, mandatory cash receipts and penalties, escrow purchase confirmation, 30-day consent before subscription price increases | [Withdrawal](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/commerce-withdrawal-refund.md) · [Cash receipts](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-cash-receipt.md) · [Escrow](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-escrow.md) · [Subscriptions](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/commerce-subscription-recurring-order.md) |
| PG integration | Kakao Pay TID storage and order-lookup reconciliation, no re-charge after a subscription timeout, error-code classification, billing key and SID removal | [Kakao Pay](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-kakaopay-online.md) · [Billing keys](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-billing-key.md) |
| Incident operations | SQL to find stuck uncertain payments, over-refunds, settlement differences and leaked stock reservations, with a correction order | [Operations runbook](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/commerce-ops-runbook.md) |

Statutes cite articles and effective dates, and PG guidance cites official documentation. All of these rules are `needs-review` without human review and are not legal advice.

### Example: three settlement rows, but the total is 15,000 won too high

![Settlement restart example. Three expected entries total 11,000 won. Duplicating a 12,000-won entry and dropping a negative 3,000-won entry raises the posted total to 26,000 won.](docs/assets/settlement-restart-light.svg#gh-light-mode-only)
![Settlement restart example. Three expected entries total 11,000 won. Duplicating a 12,000-won entry and dropping a negative 3,000-won entry raises the posted total to 26,000 won.](docs/assets/settlement-restart-dark.svg#gh-dark-mode-only)

In this synthetic batch restart, the agent compared the event IDs, found **a duplicate e2 and a missing e3**, and recommended blocking release because 15,000 won too much was posted. [Input CSV](benchmarks/fixtures/settlement-window.csv) · [Evaluation and scope](benchmarks/operations-2026-11-19.md)

<details>
<summary><b>Example: refunding the same unit twice while staying under the order total</b></summary>

An order was paid 20,009 KRW and a 6,669 KRW refund for the first unit of X is still unresolved. A new request with a new business key refunds both units of X for 13,339 KRW. The combined 20,008 KRW stays below the order total but refunds the same unit again.

The skill guides checks of line/unit reservations, unresolved transactions, request fingerprints, and restoration timing alongside the order limit. See the [synthetic input](benchmarks/fixtures/refund.js) and [evaluation method and records](benchmarks/README.md). This example does not establish live DB/PG behavior or quality gains against no skill.

</details>

## From requirements to final review

When you ask the main skill to implement a feature or fix a bug, the same agent tests the change, then reviews the final diff and its callers. It fixes defects within scope, reruns the affected checks, and reports remaining findings or gaps. This workflow also works with the main skill installed on its own.

```mermaid
flowchart TD
    req["commerce-backend-expert<br/>Turn requirements into acceptance criteria"] --> impl["Design and implement the change"]
    impl --> test["commerce-validation<br/>Test success, failure, and concurrent requests"]
    impl -->|Payment or refund change| review["commerce-review<br/>Trace the code, provider contract, and transaction history"]
    test -->|Expected and observed results| final["Final review<br/>Which criteria pass and what blocks release?"]
    review -->|Findings and open questions| final
    req -->|Agreed criteria| final
```

<details>
<summary><b>Example: orders A and B compete for the last unit</b></summary>

Each requests one unit, stock is deducted immediately, and both orders are otherwise valid.

| Observed after commit | Final review |
|---|---|
| One order succeeds and one sells out. Stock is zero. One deduction belongs to the successful order. | Stock criteria pass. |
| Both orders sell out. One unit remains and there are no deductions. | Block release. An available unit went unsold. Deduction ownership on a successful order is unverified. |
| A succeeds and B sells out. Stock is zero, but the deduction belongs to B. | Block release. The deduction was recorded against the rejected order. |

The [PostgreSQL integration test](validation/runtime/src/test/java/validation/LastUnitTest.java) reproduces the first row using two connections. The [review evaluation](benchmarks/scenarios.md#last-unit-evidence--동시-주문-출시-판정) supplies the other two outcomes to check the release decision.

</details>

## Reads only the rules it needs

The entry skill selects a domain index, then reads the required rules. It skips the index when the exact rule path is already known and avoids rereading documents already in context. It does not load all 76 rules for every request.

| Domain | Coverage | Rules |
|---|---|---:|
| [Products, orders, customers, shipping](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/INDEX.md) | Prices, states, benefits, authorization, withdrawal, operational integrity | 22 |
| [Java/Spring implementation](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/spring-commerce/INDEX.md) | Transactions, JPA, events, batches, retries | 20 |
| [Payments and refunds](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/INDEX.md) | Approvals, webhooks, unknown outcomes, partial refunds, cash receipts, PG integration | 11 |
| [Settlement and payouts](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/settlement/INDEX.md) | Dates, statements, deductions, holds, reconciliation | 9 |
| [Inventory and concurrency](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/inventory/INDEX.md) | Direct deduction, reservations, idempotency, compensation | 8 |
| [Coupons and promotions](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/coupon/INDEX.md) | Eligibility, issuance limits, discount allocation, restoration | 6 |

<details>
<summary>View the distribution of all 76 rules</summary>

![76 rules by domain. Products, orders, customers and shipping: 22. Java/Spring: 20. Payments and refunds: 11. Settlement and payouts: 9. Inventory and concurrency: 8. Coupons and promotions: 6.](docs/assets/rules-by-domain-light.svg#gh-light-mode-only)
![76 rules by domain. Products, orders, customers and shipping: 22. Java/Spring: 20. Payments and refunds: 11. Settlement and payouts: 9. Inventory and concurrency: 8. Coupons and promotions: 6.](docs/assets/rules-by-domain-dark.svg#gh-dark-mode-only)

</details>

Guides are bilingual; the knowledge documents are in Korean. This skill does not apply to ordinary frontend styling, marketing, or sales strategy.

## Which languages does it support?

**Java and Spring have the most implementation-specific guidance.** The order, payment, and stock rules also apply across languages. Check transaction boundaries and retry behavior against the libraries and tests in your project.

| Language or stack | Example task | Evidence in this repository |
|---|---|---|
| **Java · Spring/JPA** | Trace which transaction can retry after a failed refund flush | [20 Spring rules](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/spring-commerce/INDEX.md) · [Integration test](validation/runtime/src/test/java/validation/SpringBoundaryTest.java) |
| **JavaScript · Node.js** | Check a shipping-fee function at zero and at the threshold, or trace a refund replay | [Shipping and refund execution results](benchmarks/operations-2026-11-19.md) |
| **SQL · PostgreSQL** | Race two connections and match the stock deduction to the winning order | [Last-unit integration test](validation/runtime/src/test/java/validation/LastUnitTest.java) |
| **Other stacks** | In Python or TypeScript, for example, turn the order policy into acceptance criteria and exercise them with your own ORM and test runner | [Domain rules to start from](plugins/commerce-backend-expert/skills/commerce-backend-expert/references/commerce/INDEX.md) |

**Write prompts in your team’s language.** Keep function names and status values as they appear in the code and describe the result you want checked.

| Prompt language | Request for the [refund replay example](benchmarks/fixtures/refund-replay.js) |
|---|---|
| English | In `reserve`, replay the same key for KRW 8,000 after the balance reaches zero. Check the return value and the number of ledger entries. |
| 한국어 | `reserve`에서 같은 키로 8,000원을 다시 요청하면 어떻게 돼? 잔액이 0원일 때 반환값과 원장 건수를 확인해줘. |

## How was it verified?

| Check | What it covers |
|---|---|
| [Isolated runtime fixture](validation/runtime/README.md) | 16 failure boundaries actually executed on PostgreSQL, Redis and Spring/JPA |
| [Public behavior evaluation](benchmarks/README.md) | Payment, refund, stock and settlement decisions scored per case on fixed synthetic inputs with the actual skill text |
| [Repeated comparison](benchmarks/comparison-2026-10-26.md) | The same tasks run 48 times with and without the skill, comparing verdicts, time and tokens |

All records use synthetic inputs and do not guarantee live PG/DB behavior or correctness across all tasks.

<details>
<summary><b>Interpret the results</b></summary>

The [validation record index](validation/README.md) explains the installation, model and synthetic runtime evidence.

Check each rule's conditions, exceptions, evidence scope, and review state. `active` means in use, not certified accurate. `reviewLevel` records the review level separately (`unreviewed`, `ai-reviewed`, or `human-reviewed`). Of the 40 `needs-review` rules, 40 have recorded AI document reviews with integration, business-policy, legal, and tax checks remaining, and 0 have no review record. No rule has a human review yet. See the [follow-up reviews and client checks without authentication](validation/followup-review.md). `not-recorded` under `verifiedBy` or `lastReviewedAt` means there is no recorded review.

The isolated runtime fixture informed the Lua-error recovery guidance. These synthetic checks are separate from actual PG, business-policy, and model-application verification. The public behavior evaluation does not establish automatic skill selection after installation.

In the 48-run comparison, both arms met the predefined criteria in 24/24 runs, so no quality difference was measured on general tasks. With the skill, the median paired time difference was +2.5% and total input tokens rose 65.5%. A policy assumption found there was corrected and checked in a separate 12-run regression. A later [token optimization](benchmarks/token-optimization-2026-10-26.md) cut total input by 35.4% and uncached input by 33.1% on its seven cases; review-skill compression was withheld after an ambiguous policy statement. These small samples do not guarantee general quality or billing gains. See [validation and its limits](CONTRIBUTING.md#validation).

The [plugin suitability review](validation/plugin-fit-review-2026-10-26.md) separates useful commerce review/reference workflows from unmeasured benefits. Start with selected design or review tasks and check code evidence, false positives and unresolved policies in the results.

</details>

## Install and configure

### Install skills only

The installer in [Quick start](#quick-start) asks which AI client to target. The tested `skills@1.7.4` installer requires Node.js 22.20 or later. This method does not install session hooks or the `commerce on/off/status` controls.

For manual use, copy the entire selected `plugins/commerce-backend-expert/skills/<skill-name>/` folder, including its license and references. Reading the Markdown directly requires no Java, Node.js, or separate API key.

**Moving from 0.5.0 or earlier:** skills moved from `skills/` to `plugins/commerce-backend-expert/skills/`. Marketplace and `npx skills add` users update as usual. If you copied or referenced the repository's `skills/` path, or set OpenClaw `skills.load.extraDirs` to `…/commerce-backend-expert/skills`, change it to `…/commerce-backend-expert/plugins/commerce-backend-expert/skills`. [OpenClaw example](.openclaw/skills.example.json)

### Install the plugin

This includes the session hooks.

Codex CLI:

```bash
codex plugin marketplace add https://github.com/dakcoh/commerce-backend-expert.git
codex plugin add commerce-backend-expert@commerce-context-mcp
```

Claude Code:

```bash
claude plugin marketplace add dakcoh/commerce-backend-expert
claude plugin install commerce-backend-expert@commerce-context-mcp
```

Use Node.js 24.22.1 LTS for hooks. Start a new conversation; Codex also requires reviewing and trusting definitions through `/hooks`. Codex CLI 0.153.2 and Claude Code 2.1.114 hook invocation, resume, and manual compaction were checked with local model-response fixtures. Other client limits are listed in [client checks](CONTRIBUTING.md#client-checks).

`@commerce-context-mcp` is the marketplace identifier preserved for existing installations and updates. The current plugin runs no MCP server and uses a different installation path from the historical npm MCP package.

<details>
<summary><b>Client layouts</b></summary>

The shared [plugin.json](plugins/commerce-backend-expert/plugin.json) and client entrypoints below use the same `skills/` source without copying knowledge. The marketplaces install only the [plugin folder](plugins/commerce-backend-expert/README.md), not the whole repository, so tests, evaluation data, and development dependencies are not installed. **Format/path checks and actual client installation/activation are separate.**

| Client | Configuration |
|---|---|
| Codex | OpenAI settings in the shared manifest and compatibility settings in [.codex-plugin/plugin.json](plugins/commerce-backend-expert/.codex-plugin/plugin.json): skills and session hooks |
| Claude Code | Skills and session hooks in [.claude-plugin/plugin.json](plugins/commerce-backend-expert/.claude-plugin/plugin.json) |
| Cursor | [.cursor-plugin/plugin.json](plugins/commerce-backend-expert/.cursor-plugin/plugin.json) and an [optional routing rule](plugins/commerce-backend-expert/.cursor/rules/commerce-backend.mdc) |
| OpenClaw | Shared bundle, or the [extra skill directory example](.openclaw/skills.example.json). Replace the absolute path and merge into existing configuration; this example is not applied automatically. |

</details>

<details>
<summary><b>Turn session hooks on and off</b></summary>

[Session hooks](plugins/commerce-backend-expert/hooks/session.json) provide concise scope and skill paths at startup, resume, and after conversation compaction. They do not inject all 76 rules. On clients running these hooks, send the following as ordinary messages:

| Message | Behavior |
|---|---|
| `commerce off` | Stop automatic commerce guidance for this session |
| `commerce on` | Resume automatic guidance |
| `commerce status` | Report the current state |

State is isolated by project and session and survives resume/compaction of that session. Off does not remove host skill discovery or prohibit explicitly requested skills.

Codex CLI 0.153.2 (after `/hooks` review/trust) and Claude Code 2.1.114 invoked both hooks in isolated profiles. Off survived process restart/resume and actual manual compaction; hook context reached subsequent requests to local model-response fixtures. This checks client integration, not model behavior or every client's hooks.

The [Claude](hooks/claude.json) and [Cursor](hooks/cursor.json) edit hooks are **optional checks for knowledge contributors**, not registered by default. They are separate from session hooks and do not inspect ordinary user-project code. See [developer hook setup](CONTRIBUTING.md#optional-development-hooks).

</details>

## Is it safe?

The skills are Markdown instructions; the only code the plugin runs is the session hook. Session hooks do not store or transmit prompts, code, or transcripts. Only the on/off flag is stored in the client's plugin-data directory, falling back to the OS temporary directory if unavailable. The main and review skills state that a review request must not turn into code edits or live payment and refund operations, and the validation skill uses existing tests and isolated environments.

<details>
<summary><b>Existing MCP users</b></summary>

Since v0.3.0, **Markdown is the sole knowledge source**. The old YAML, Java MCP, Gradle build, npm launcher, and JRE download path have been removed. Existing MCP settings cannot run v0.3.0 or later.

The public v0.2.2 source and instructions remain in the [v0.2.2 tag](https://github.com/dakcoh/commerce-backend-expert/tree/v0.2.2). Published npm/JAR artifacts and tags remain unchanged. To migrate, remove the old MCP registration and install the plugin above. The [v0.3.0 release](https://github.com/dakcoh/commerce-backend-expert/releases/tag/v0.3.0) provides a source archive and describes the changes and validation scope.

</details>

---

Current version **0.7.0** · [Releases](https://github.com/dakcoh/commerce-backend-expert/releases) · [Contributing](CONTRIBUTING.md) · [MIT License](LICENSE)
