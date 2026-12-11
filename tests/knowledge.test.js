const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {parseRule, validateRules, validateSkill, assessQuality, namesAiReviewer, validateRepository} = require("../scripts/validate-skills");
const {skillRoot: root, repositoryFixture} = require("./helpers");
const loaded = validateSkill();
const copyRules = () => structuredClone(loaded.rules);
const payment = rules => rules.find(rule => rule.id === "payment-idempotency");

test("catalog retains 76 unique rules, six indexes, and resolved references", () => {
  assert.equal(loaded.rules.length, 76); assert.equal(new Set(loaded.rules.map(rule => rule.id)).size, 76);
  assert.equal(loaded.indexes, 6); assert.equal(loaded.files, 83);
  assert.ok(loaded.rules.some(rule => rule.relatedRuleIds.length));
});

test("required applicability, duplicate IDs, evidence and related references cannot disappear silently", () => {
  for (const mutate of [
    rules => rules[1].id = rules[0].id,
    rules => rules[0].applicability.appliesWhen = [],
    rules => rules[0].evidence = [],
    rules => rules[0].relatedRuleIds.push("missing-rule"),
  ]) {
    const rules = copyRules(); mutate(rules); assert.throws(() => validateRules(rules));
  }
});

test("applicability headings cannot disappear and assumptions cannot be emptied", () => {
  for (const [domain, id, heading] of [
    ["payment", "partial-refund", "전제"],
    ["coupon", "coupon-issuance-compensation", "적용하지 않는 조건"],
  ]) {
    const source = fs.readFileSync(path.join(root, "references", domain, id + ".md"), "utf8").replaceAll("\r\n", "\n");
    const start = source.indexOf("## " + heading + "\n"), end = source.indexOf("\n## ", start + 4);
    assert.ok(start >= 0 && end > start);
    assert.throws(() => parseRule(source.slice(0, start) + source.slice(end + 1)), new RegExp(`${id}: missing ${heading}`));
  }
  const rules = copyRules(); payment(rules).applicability.assumptions = [];
  assert.throws(() => validateRules(rules), /payment-idempotency: missing assumptions/);
  // An empty non-applicability list is a quality gap handled by assessQuality, not a structural error.
  const unchanged = copyRules(); unchanged[0].applicability.doesNotApplyWhen = [];
  validateRules(unchanged);
});

test("each document format rejects deleted or empty core guidance", () => {
  const formats = {
    "partial-refund": ["guidance", "avoid-patterns"],
    "commerce-order-lifecycle": ["invariants", "workflow", "technical-guidance", "failure-scenarios"],
    "spring-commerce-transaction-boundary": ["spring-guidance", "avoid-patterns"],
  };
  for (const [id, sections] of Object.entries(formats)) {
    for (const section of sections) for (const value of [undefined, []]) {
      const rules = copyRules(), rule = rules.find(item => item.id === id);
      if (value === undefined) delete rule.sections[section];
      else rule.sections[section] = value;
      assert.throws(() => validateRules(rules), new RegExp(`${id}: missing ${section}`));
    }
    if (id === "partial-refund") continue;
    const rules = copyRules(); rules.find(item => item.id === id).content = "";
    assert.throws(() => validateRules(rules), new RegExp(`${id}: missing content`));
  }
  const checklists = copyRules().filter(rule => rule.category === "checklist");
  assert.equal(checklists.length, 4);
  assert.ok(checklists.every(rule => !rule.content && !Object.keys(rule.sections).length));
  validateRules(checklists);
});

test("review metadata does not turn unreviewed high-risk guidance into an active rule", () => {
  const rules = copyRules();
  Object.assign(payment(rules), {verifiedBy: null, lastReviewedAt: null, changeNote: null, status: "active"});
  assert.throws(() => validateRules(rules), /unreviewed high risk/);
  payment(rules).verifiedBy = "named-reviewer";
  assert.throws(() => validateRules(rules), /incomplete review/);
});

test("evidence dates must be real ISO dates and cannot be in the future", () => {
  const today = new Intl.DateTimeFormat("sv-SE", {timeZone: "Asia/Seoul"}).format(new Date());
  const tomorrow = new Date(today + "T00:00:00Z"); tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  validateRules(copyRules(), today);
  for (const value of ["2026-02-30", "2026-13-01", tomorrow.toISOString().slice(0, 10), "2026,10,21"]) {
    const rules = copyRules(); rules[0].evidence[0].accessedAt = value;
    assert.throws(() => validateRules(rules, today));
  }
});

test("external evidence requires a safe URL, access date and consistent evidence level", () => {
  for (const mutate of [
    evidence => evidence.accessedAt = null,
    evidence => evidence.source = "javascript:alert(1)",
    evidence => evidence.source = "https://user:password@example.com/docs",
  ]) {
    const rules = copyRules(), rule = rules.find(item => item.evidenceLevel === "external-source");
    mutate(rule.evidence.find(evidence => /^https?:/.test(evidence.source))); assert.throws(() => validateRules(rules));
  }
  const rules = copyRules(); payment(rules).evidenceLevel = "project-guidance";
  assert.throws(() => validateRules(rules), /inconsistent evidence level/);
});

test("Markdown parser rejects duplicate metadata and sections instead of overwriting them", () => {
  const source = fs.readFileSync(path.join(root, "references/payment/payment-idempotency.md"), "utf8");
  assert.throws(() => parseRule(source.replace("- domain: payment", "- domain: payment\n- domain: payment")), /Duplicate metadata/);
  assert.throws(() => parseRule(source + "\n## 적용 조건\n\n- replaced\n"), /Duplicate heading/);
});

test("Markdown parser preserves multiline items and ignores code-fenced headings", () => {
  const source = fs.readFileSync(path.join(root, "references/payment/payment-idempotency.md"), "utf8");
  const changed = source.replace("## 적용 조건\n\n", "## 적용 조건\n\n- first\n  continued\n");
  assert.equal(parseRule(changed).applicability.appliesWhen[0], "first\ncontinued");
  const fenced = source + "\n\n## 업무 맥락\n\n```java\n## not-a-section\n```\n";
  assert.equal(parseRule(fenced).content, "```java\n## not-a-section\n```");
});

test("omitting a repeated rationale preserves all parsed knowledge fields", () => {
  for (const id of ["partial-refund", "commerce-order-lifecycle"]) {
    const rule = loaded.rules.find(item => item.id === id);
    const file = path.join(root, "references", rule.domain, id + ".md");
    const source = fs.readFileSync(file, "utf8");
    const repeated = source.replace("## 적용 조건", "## 판단 근거\n\n" + rule.rationale + "\n\n## 적용 조건");
    assert.deepEqual(parseRule(source), parseRule(repeated));
  }
});

const qualityBaseline = () => JSON.parse(fs.readFileSync(path.resolve(__dirname, "../scripts/quality-baseline.json"), "utf8"));
const specific = rule => {
  rule.applicability.doesNotApplyWhen = ["국외 거래의 세무 처리는 별도 관할의 검토가 필요하다."];
  rule.applicability.appliesWhen = ["셀러 정산 금액에서 부가세를 분리해 저장한다."];
  rule.applicability.assumptions = ["거래 당사자와 과세 유형이 주문 시점에 확정되어 있다."];
  rule.evidence = [{title: "공식 문서", source: "https://www.postgresql.org/docs/18/ddl-constraints.html", type: "official-doc", accessedAt: "2026-10-24"}];
  rule.evidenceLevel = "external-source";
  return rule;
};

test("shipped rules satisfy the quality baseline, which lists only real gaps", () => {
  const quality = assessQuality(copyRules(), qualityBaseline());
  assert.deepEqual(quality.errors, []);
  assert.equal(quality.warnings.length, Object.values(qualityBaseline()).reduce((sum, ids) => sum + ids.length, 0));
  assert.deepEqual(quality.reviewLevels, {unreviewed: 57, "ai-reviewed": 19, "human-reviewed": 0});
});

test("a new rule with empty or boilerplate applicability fails, while a specific one passes", () => {
  const rules = [specific(copyRules()[0])];
  assert.deepEqual(assessQuality(rules, {}).errors, []);
  for (const [check, mutate] of [
    ["emptyNonApplicability", rule => rule.applicability.doesNotApplyWhen = []],
    ["genericApplicability", rule => rule.applicability.appliesWhen = ["payment 도메인의 refund 기능을 설계하거나 구현한다."]],
    ["genericAssumptions", rule => rule.applicability.assumptions = ["실제 사업 정책과 외부 사업자 계약을 함께 확인한다."]],
  ]) {
    const broken = [specific(copyRules()[0])]; mutate(broken[0]);
    const {errors} = assessQuality(broken, {});
    assert.equal(errors.length, 1); assert.match(errors[0], new RegExp(check));
    assert.deepEqual(assessQuality(broken, {[check]: [broken[0].id]}).errors, []);
    assert.equal(assessQuality(broken, {[check]: [broken[0].id]}).warnings.length, 1);
  }
  // One specific item next to boilerplate is enough information.
  const mixed = specific(copyRules()[0]); mixed.applicability.assumptions.push("실제 사업 정책과 외부 사업자 계약을 함께 확인한다.");
  assert.deepEqual(assessQuality([mixed], {}).errors, []);
});

test("baseline entries must be real gaps: fixed rules and unknown rules or checks are rejected", () => {
  const rule = specific(copyRules()[0]);
  assert.match(assessQuality([rule], {emptyNonApplicability: [rule.id]}).errors[0], /resolved — remove it/);
  assert.match(assessQuality([rule], {emptyNonApplicability: ["no-such-rule"]}).errors[0], /unknown rule/);
  assert.match(assessQuality([rule], {madeUpCheck: []}).errors[0], /unknown check/);
});

test("review level is explicit, matches the review record and never lets an AI review pass as human", () => {
  const rules = copyRules(); assert.deepEqual(assessQuality(rules, qualityBaseline()).reviewLevels, {unreviewed: 57, "ai-reviewed": 19, "human-reviewed": 0});
  for (const [mutate, message] of [
    [rule => rule.reviewLevel = "approved", /invalid reviewLevel/],
    [rule => rule.reviewLevel = "unreviewed", /does not match the review record/],
    [rule => rule.reviewLevel = "human-reviewed", /cannot be recorded as human-reviewed/],
  ]) {
    const changed = copyRules(), reviewed = changed.find(rule => rule.reviewLevel === "ai-reviewed"); mutate(reviewed);
    assert.throws(() => validateRules(changed), message);
  }
  const unreviewed = copyRules(), plain = unreviewed.find(rule => rule.reviewLevel === "unreviewed");
  plain.reviewLevel = "ai-reviewed"; assert.throws(() => validateRules(unreviewed), /does not match the review record/);
  for (const name of ["Codex (AI 문서 검토)", "Claude", "AI review"]) assert.equal(namesAiReviewer(name), true);
  for (const name of ["김민수 (결제팀)", "Payments team lead", "Aiden Park", null]) assert.equal(namesAiReviewer(name), false);
});

test("a source that points at the removed knowledge YAML is a tracked gap, not a valid citation", () => {
  const rule = specific(copyRules()[0]); rule.evidence = [{title: "t", source: "src/main/resources/knowledge/payment.yml", type: "project-guidance"}]; rule.evidenceLevel = "external-source";
  assert.match(assessQuality([rule], {}).errors.join(), /legacyEvidence/);
  assert.deepEqual(assessQuality([rule], {legacyEvidence: [rule.id]}).errors, []);
  rule.evidence = [{title: "t", source: "https://www.postgresql.org/docs/18/ddl-constraints.html", type: "official-doc"}];
  assert.deepEqual(assessQuality([rule], {}).errors, []);
});

test("a rule backed only by project guidance is a tracked gap until an outside source is cited", () => {
  const rule = specific(copyRules()[0]); rule.evidenceLevel = "project-guidance";
  assert.match(assessQuality([rule], {}).errors.join(), /noExternalEvidence/);
  assert.deepEqual(assessQuality([rule], {noExternalEvidence: [rule.id]}).errors, []);
  rule.evidenceLevel = "external-source";
  assert.deepEqual(assessQuality([rule], {}).errors, []);
  assert.match(assessQuality([rule], {noExternalEvidence: [rule.id]}).errors.join(), /resolved/);
});

test("a rule without search terms is a tracked gap", () => {
  const rule = specific(copyRules()[0]); rule.aliases = [];
  assert.match(assessQuality([rule], {}).errors.join(), /noSearchTerms/);
  assert.deepEqual(assessQuality([rule], {noSearchTerms: [rule.id]}).errors, []);
  rule.aliases = ["검색어"];
  assert.match(assessQuality([rule], {noSearchTerms: [rule.id]}).errors.join(), /resolved/);
});

test("repository validation fails when a rule outside the baseline loses its non-applicability conditions", t => {
  const isolated = repositoryFixture(t), file = path.join(isolated, "plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/payment-idempotency.md");
  const source = fs.readFileSync(file, "utf8");
  assert.deepEqual(qualityBaseline().emptyNonApplicability.filter(id => id === "payment-idempotency"), [], "the fixture rule must be gap-free");
  assert.deepEqual(validateRepository(isolated).quality.errors, []);
  const emptied = source.replace(/## 적용하지 않는 조건\n\n[\s\S]*?\n\n(?=## 전제)/, "## 적용하지 않는 조건\n\n");
  assert.notEqual(emptied, source); fs.writeFileSync(file, emptied);
  assert.throws(() => validateRepository(isolated), /Knowledge quality: payment-idempotency: emptyNonApplicability/);
});
