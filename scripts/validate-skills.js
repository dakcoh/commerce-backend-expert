const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const {parseDocument} = require("yaml");

const pluginDirectory = "plugins/commerce-backend-expert";
const skillRoot = path.resolve(__dirname, "..", pluginDirectory, "skills/commerce-backend-expert");
const repositoryRoot = path.resolve(__dirname, "..");
const domains = ["commerce", "coupon", "inventory", "payment", "settlement", "spring-commerce"];
const reviewLevels = ["unreviewed", "ai-reviewed", "human-reviewed"];
const metadata = ["id", "domain", "category", "severity", "status", "reviewLevel", "evidenceLevel", "owner", "verifiedBy", "lastReviewedAt", "changeNote", "jurisdiction"];
const sectionNames = {
  guidance: "구현 가이드", invariants: "반드시 지켜야 할 원칙", workflow: "권장 흐름",
  "technical-guidance": "기술 구현 참고", "spring-guidance": "Java Spring 구현 가이드",
  "avoid-patterns": "피해야 할 패턴", "failure-scenarios": "실패 시나리오",
};
const textNames = {summary: "요약", rationale: "판단 근거", content: "업무 맥락"};
const listNames = {appliesWhen: "적용 조건", doesNotApplyWhen: "적용하지 않는 조건", assumptions: "전제", checklist: "검토 체크리스트", tags: "태그", aliases: "검색 표현", relatedRuleIds: "관련 규칙"};
const evidenceKeys = ["source", "type", "sourceVersion", "publishedAt", "reviewedAt", "accessedAt", "note"];
const requiredSections = {
  commerce: ["invariants", "workflow", "technical-guidance", "failure-scenarios"],
  "spring-commerce": ["spring-guidance", "avoid-patterns"],
};

function withoutFences(text) {
  let marker = "", length = 0;
  return text.split("\n").map(line => {
    const match = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (match) {
      if (!marker) { marker = match[1][0]; length = match[1].length; }
      else if (match[1][0] === marker && match[1].length >= length && !match[2].trim()) marker = "";
      return "";
    }
    return marker ? "" : line;
  }).join("\n");
}

function blocks(text, prefix) {
  const visible = withoutFences(text).split("\n"), original = text.split("\n");
  const result = new Map(); let key = "", lines = [];
  const flush = () => { assert.ok(!result.has(key), `Duplicate heading: ${key}`); result.set(key, lines.join("\n").trim()); };
  for (let i = 0; i < original.length; i++) {
    if (visible[i].startsWith(prefix)) { flush(); key = visible[i].slice(prefix.length); lines = []; }
    else lines.push(original[i]);
  }
  flush(); return result;
}

function pairs(text, keys) {
  const result = {}; let key;
  for (const line of text.split("\n")) {
    const match = /^- ([a-zA-Z]+): (.*)$/.exec(line);
    if (match) {
      key = match[1]; assert.ok(keys.includes(key), `Unknown metadata: ${key}`);
      assert.ok(!(key in result), `Duplicate metadata: ${key}`); result[key] = match[2];
    } else if (line.startsWith("  ") && key) result[key] += "\n" + line.slice(2);
    else assert.ok(!line.trim(), `Invalid metadata: ${line}`);
  }
  assert.deepEqual(Object.keys(result).sort(), [...keys].sort(), "Missing metadata");
  return result;
}

function items(text = "") {
  if (!text) return [];
  const result = [];
  for (const line of text.split("\n")) {
    if (line.startsWith("- ")) result.push(line.slice(2).replace(/^\[ \] /, ""));
    else if (line.startsWith("  ") && result.length) result[result.length - 1] += "\n" + line.slice(2);
    else throw Error(`Invalid list item: ${line}`);
  }
  assert.ok(result.every(item => item.trim()), "Empty list item"); return result;
}

function parseRule(text) {
  const sections = blocks(text.replaceAll("\r\n", "\n"), "## ");
  const header = sections.get("") || "", title = /^# (.+)\n\n/.exec(header);
  assert.ok(title, "Rule title is required");
  const fields = pairs(header.slice(title[0].length), metadata);
  for (const heading of ["적용 조건", "적용하지 않는 조건", "전제"]) {
    assert.ok(sections.has(heading), `${fields.id}: missing ${heading}`);
  }
  const rule = {id: fields.id, domain: fields.domain, category: fields.category, title: title[1],
    severity: fields.severity, status: fields.status, reviewLevel: fields.reviewLevel, evidenceLevel: fields.evidenceLevel, owner: fields.owner};
  for (const key of ["verifiedBy", "lastReviewedAt", "changeNote"]) rule[key] = fields[key] === "not-recorded" ? null : fields[key];
  rule.applicability = {jurisdiction: fields.jurisdiction};
  for (const [key, name] of Object.entries(textNames)) rule[key] = sections.get(name) || "";
  // Keep parsed migration records stable when a repeated rationale is omitted.
  rule.rationale ||= rule.content || rule.summary;
  for (const [key, name] of Object.entries(listNames)) {
    const values = items(sections.get(name));
    if (["appliesWhen", "doesNotApplyWhen", "assumptions"].includes(key)) rule.applicability[key] = values;
    else if (key === "relatedRuleIds") rule[key] = values.map(value => {
      const match = /^\[([a-z0-9-]+)\]\(\.\.\/([a-z-]+)\/\1\.md\)$/.exec(value);
      assert.ok(match, `Invalid related rule link: ${value}`); return match[1];
    });
    else rule[key] = values;
  }
  rule.sections = {};
  for (const [key, name] of Object.entries(sectionNames)) if (sections.has(name)) rule.sections[key] = items(sections.get(name));
  rule.evidence = [];
  if (sections.has("출처")) {
    const entries = blocks(sections.get("출처"), "### "); assert.equal(entries.get(""), "");
    for (const [title, body] of entries) {
      if (!title) continue;
      const evidence = {title, ...pairs(body, evidenceKeys)};
      for (const key of ["publishedAt", "reviewedAt", "accessedAt"]) if (evidence[key] === "not-recorded") evidence[key] = null;
      for (const key of ["sourceVersion", "note"]) if (evidence[key] === "not-recorded") evidence[key] = "";
      rule.evidence.push(evidence);
    }
  }
  const known = new Set(["", ...Object.values(textNames), ...Object.values(listNames), ...Object.values(sectionNames), "출처"]);
  for (const heading of sections.keys()) assert.ok(known.has(heading), `Unknown rule section: ${heading}`);
  return rule;
}

function validateDate(value, today) {
  if (value === null) return;
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/);
  const date = new Date(value + "T00:00:00Z");
  assert.ok(Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value, `Invalid date: ${value}`);
  assert.ok(value <= today, `Future date: ${value}`);
}

function validateRules(rules, today = new Intl.DateTimeFormat("sv-SE", {timeZone: "Asia/Seoul"}).format(new Date())) {
  const ids = new Set();
  for (const rule of rules) {
    assert.match(rule.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/); assert.ok(!ids.has(rule.id), `Duplicate rule: ${rule.id}`); ids.add(rule.id);
    assert.ok(domains.includes(rule.domain), `Unknown domain: ${rule.domain}`);
    for (const key of ["title", "category", "summary", "rationale", "owner"]) assert.ok(rule[key].trim(), `${rule.id}: missing ${key}`);
    assert.ok(["info", "low", "medium", "high", "critical"].includes(rule.severity));
    assert.ok(["active", "needs-review", "deprecated"].includes(rule.status));
    assert.ok(rule.applicability.appliesWhen.length && rule.applicability.jurisdiction.trim(), `${rule.id}: missing applicability`);
    assert.ok(rule.applicability.assumptions.length, `${rule.id}: missing assumptions`);
    assert.ok(rule.tags.length && rule.checklist.length, `${rule.id}: missing tags/checklist`);
    if (rule.category !== "checklist") {
      for (const section of requiredSections[rule.domain] || ["guidance", "avoid-patterns"]) {
        assert.ok(rule.sections[section]?.length, `${rule.id}: missing ${section}`);
      }
      if (requiredSections[rule.domain]) assert.ok(rule.content.trim(), `${rule.id}: missing content`);
    }
    assert.ok(rule.evidence.length, `${rule.id}: missing evidence`);
    validateDate(rule.lastReviewedAt, today);
    if (rule.verifiedBy || rule.lastReviewedAt || rule.changeNote) assert.ok(rule.verifiedBy?.trim() && rule.lastReviewedAt && rule.changeNote?.trim(), `${rule.id}: incomplete review`);
    for (const evidence of rule.evidence) {
      assert.ok(evidence.title.trim() && evidence.source.trim() && evidence.type.trim(), `${rule.id}: incomplete evidence`);
      for (const key of ["publishedAt", "reviewedAt", "accessedAt"]) validateDate(evidence[key], today);
      if (/^[a-z]+:/i.test(evidence.source)) assert.match(evidence.source, /^https?:\/\//, "Unsafe evidence URL");
      if (/^https?:\/\//.test(evidence.source)) { const url = new URL(evidence.source); assert.ok(url.hostname && !url.username && !url.password && evidence.accessedAt, `${rule.id}: external source needs access date`); }
    }
    const external = rule.evidence.some(item => /^https?:\/\//.test(item.source) && !["project-guidance", "internal-reference"].includes(item.type));
    assert.equal(rule.evidenceLevel, external ? "external-source" : "project-guidance", `${rule.id}: inconsistent evidence level`);
    if (["high", "critical"].includes(rule.severity) && !rule.verifiedBy) assert.notEqual(rule.status, "active", `${rule.id}: unreviewed high risk marked active`);
    assert.ok(reviewLevels.includes(rule.reviewLevel), `${rule.id}: invalid reviewLevel`);
    assert.equal(Boolean(rule.verifiedBy), rule.reviewLevel !== "unreviewed", `${rule.id}: reviewLevel does not match the review record`);
    if (namesAiReviewer(rule.verifiedBy)) assert.equal(rule.reviewLevel, "ai-reviewed", `${rule.id}: an AI review cannot be recorded as human-reviewed`);
  }
  for (const rule of rules) for (const related of rule.relatedRuleIds) assert.ok(ids.has(related), `${rule.id}: unknown related rule ${related}`);
}

const genericApplication = /^[a-z-]+ 도메인의 [a-z-]+ 기능을 설계하거나 구현한다\.?$/;
const genericAssumptions = new Set(["실제 사업 정책과 외부 사업자 계약을 함께 확인한다"]);
const qualityChecks = {
  // An empty list gives agents no way to tell when a rule must NOT be applied.
  emptyNonApplicability: rule => rule.applicability.doesNotApplyWhen.length === 0,
  // Boilerplate that every rule shares carries no information about when the rule applies.
  genericApplicability: rule => rule.applicability.appliesWhen.every(item => genericApplication.test(item.trim())),
  genericAssumptions: rule => rule.applicability.assumptions.every(item => genericAssumptions.has(item.trim().replace(/\.$/, ""))),
  // The old knowledge YAML no longer exists, so a source pointing at it cannot be followed.
  legacyEvidence: rule => rule.evidence.some(item => /^src\/main\/resources\/knowledge\//.test(item.source)),
  // A project-guidance record is provenance, not independent evidence; high-risk decisions still need an outside source.
  noExternalEvidence: rule => rule.evidenceLevel === "project-guidance",
  // Search terms let agents find a rule by the words developers actually type, not only by its title.
  noSearchTerms: rule => rule.aliases.length === 0,
};

// An explicit reviewLevel is authoritative, but a reviewer that names an AI tool can never count as human.
function namesAiReviewer(verifiedBy) {
  return /(?:^|[^A-Za-z])(?:AI|Codex|Claude|GPT)(?:[^A-Za-z]|$)/i.test(verifiedBy || "");
}

// Existing rules may keep a known gap (listed in the baseline file); new gaps fail and fixed gaps must leave the list.
function assessQuality(rules, baseline = {}) {
  const errors = [], warnings = [], levels = Object.fromEntries(reviewLevels.map(level => [level, 0]));
  const ids = new Set(rules.map(rule => rule.id));
  for (const key of Object.keys(baseline)) if (!(key in qualityChecks)) errors.push(`quality baseline has unknown check: ${key}`);
  for (const [check, failing] of Object.entries(qualityChecks)) {
    const known = new Set(baseline[check] || []);
    for (const id of known) if (!ids.has(id)) errors.push(`${check}: baseline lists unknown rule ${id}`);
    for (const rule of rules) {
      const gap = failing(rule);
      if (gap && known.has(rule.id)) warnings.push(`${rule.id}: ${check}`);
      else if (gap) errors.push(`${rule.id}: ${check} — fill it in (only rules in the quality baseline may leave it open)`);
      else if (known.has(rule.id)) errors.push(`${rule.id}: ${check} is resolved — remove it from scripts/quality-baseline.json`);
    }
  }
  for (const rule of rules) levels[rule.reviewLevel]++;
  return {errors, warnings, reviewLevels: levels};
}

function validateLinks(file, root) {
  const text = withoutFences(fs.readFileSync(file, "utf8")); let links = 0;
  for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
    const link = match[1]; if (/^https?:\/\//.test(link)) continue;
    assert.ok(!/^[a-z]+:/i.test(link), `Unsafe link: ${link}`);
    const [relative, fragment] = link.split("#");
    const target = relative ? path.resolve(path.dirname(file), decodeURIComponent(relative)) : file;
    assert.ok(target.startsWith(root + path.sep), `Link escapes skill: ${link}`);
    const real = fs.realpathSync(target); assert.ok(real.startsWith(fs.realpathSync(root) + path.sep), `Link escapes skill: ${link}`);
    // Only Markdown targets have heading anchors; an image fragment such as #gh-dark-mode-only is a display hint.
    if (fragment && !/\.(svg|png)$/i.test(target)) {
      assert.ok(fs.statSync(target).isFile(), `Anchor target is not a file: ${link}`);
      const slugs = new Set(), counts = new Map();
      for (const heading of withoutFences(fs.readFileSync(target, "utf8")).matchAll(/^#{1,6} (.+)$/gm)) {
        const slug = heading[1].trim().toLowerCase().replace(/<[^>]*>/g, "").replace(/[^\p{L}\p{N}\p{M}_\-\s]/gu, "").replace(/\s/g, "-");
        const count = counts.get(slug) || 0; counts.set(slug, count + 1); slugs.add(slug + (count ? "-" + count : ""));
      }
      assert.ok(slugs.has(decodeURIComponent(fragment)), `Missing anchor: ${link}`);
    }
    links++;
  }
  return links;
}

function validateDocumentation(directory, root) {
  return fs.readdirSync(directory, {withFileTypes: true}).reduce((links, entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return links + validateDocumentation(file, root);
    return links + (entry.isFile() && entry.name.endsWith(".md") ? validateLinks(file, root) : 0);
  }, 0);
}

function validateFrontmatter(text, expectedName) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  assert.ok(match, "Skill YAML frontmatter is required");
  const document = parseDocument(match[1], {schema: "core", uniqueKeys: true});
  assert.equal(document.errors.length, 0, "Invalid skill YAML: " + document.errors.map(error => error.message).join("; "));
  const fields = document.toJS({maxAliasCount: 10});
  assert.ok(fields && typeof fields === "object" && !Array.isArray(fields), "Skill frontmatter must be a mapping");
  const allowed = ["name", "description", "license", "compatibility", "metadata", "allowed-tools"];
  for (const key of Object.keys(fields)) assert.ok(allowed.includes(key), `Unknown skill field: ${key}`);
  for (const [key, maximum] of [["name", 64], ["description", 1024], ["license", Infinity], ["compatibility", 500], ["allowed-tools", Infinity]]) {
    if (!["name", "description"].includes(key) && !(key in fields)) continue;
    assert.ok(typeof fields[key] === "string" && fields[key].trim() && fields[key].length <= maximum, `Invalid skill ${key}: expected a nonempty string within ${maximum} characters`);
  }
  assert.match(fields.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.equal(fields.name, expectedName, "Skill name must match its directory");
  if ("metadata" in fields) {
    assert.ok(fields.metadata && typeof fields.metadata === "object" && !Array.isArray(fields.metadata), "Skill metadata must be a string mapping");
    assert.ok(Object.values(fields.metadata).every(value => typeof value === "string"), "Skill metadata values must be strings");
  }
  return fields;
}

function validateSkill(root = skillRoot) {
  root = path.resolve(root);
  const entry = path.join(root, "SKILL.md"), text = fs.readFileSync(entry, "utf8");
  validateFrontmatter(text, "commerce-backend-expert");
  const rules = [], files = [entry]; let indexes = 0;
  for (const domain of domains) {
    const dir = path.join(root, "references", domain), index = path.join(dir, "INDEX.md");
    const indexText = fs.readFileSync(index, "utf8"); files.push(index); indexes++;
    const indexed = [...indexText.matchAll(/\]\(([a-z0-9-]+)\.md\)/g)].map(match => match[1]);
    const entries = fs.readdirSync(dir, {withFileTypes: true});
    assert.ok(entries.every(entry => entry.isFile() && entry.name.endsWith(".md")), `${domain}: only Markdown knowledge is allowed`);
    const domainRules = entries.map(entry => entry.name).filter(name => name !== "INDEX.md");
    assert.deepEqual(indexed.slice().sort(), domainRules.map(name => name.slice(0, -3)).sort(), `${domain}: index/rules mismatch`);
    for (const name of domainRules) {
      const file = path.join(dir, name), rule = parseRule(fs.readFileSync(file, "utf8"));
      assert.equal(rule.domain, domain); assert.equal(name, rule.id + ".md"); rules.push(rule); files.push(file);
    }
  }
  validateRules(rules);
  const links = files.reduce((sum, file) => sum + validateLinks(file, root), 0);
  return {rules, files: files.length, indexes, links};
}

// Runtime files moved into the plugin folder must not reappear at the repository root.
const removedRuntimePaths = ["skills", "plugin.json", ".codex-plugin", ".cursor-plugin", ".claude-plugin/plugin.json", ".cursor/rules", "hooks/session.js", "hooks/session.json", "hooks/session-claude.json", "src", "npm", "gradle", "gradlew", "gradlew.bat", "build.gradle.kts", "settings.gradle.kts", "scripts/release-checks.js", "scripts/VerifyArtifact.java", ".github/workflows/release.yml", ".github/workflows/validate.yml", ".mcp.json", "mcp.json"];
const workflowSkills = ["commerce-review", "commerce-validation"];
// Anthropic's plugin directory blocks inline programs in hook commands, so Claude Code runs the entry file from ${CLAUDE_PLUGIN_ROOT}.
const claudeSessionCommand = 'node "${CLAUDE_PLUGIN_ROOT}/hooks/session.js"';
const sessionCommand = 'node -e "try{var r=process.env.PLUGIN_ROOT||process.env.CLAUDE_PLUGIN_ROOT,p=require(\'path\');if(!p.isAbsolute(r||\'\'))throw 0;require(p.join(r,\'hooks/session.js\')).main()}catch{process.stderr.write(\'Commerce session hook skipped: plugin root unavailable or hook failed to load.\\n\')}"';

const readJson = (root, relative) => JSON.parse(fs.readFileSync(path.join(root, relative), "utf8"));
const readText = (root, relative) => fs.readFileSync(path.join(root, relative), "utf8").replaceAll("\r\n", "\n");

function validateRemovedRuntime(root) {
  for (const legacy of removedRuntimePaths) assert.ok(!fs.existsSync(path.join(root, legacy)), `Removed runtime path returned: ${legacy}`);
}

// Standalone skills: frontmatter, links that stay inside the skill, and the bundled license.
function validateWorkflowSkills(root, plugin) {
  const links = workflowSkills.map(name => {
    const directory = path.join(plugin, "skills", name), entry = path.join(directory, "SKILL.md");
    validateFrontmatter(fs.readFileSync(entry, "utf8"), name);
    return validateLinks(entry, directory);
  });
  const license = readText(root, "LICENSE");
  for (const name of ["commerce-backend-expert", ...workflowSkills]) {
    assert.equal(readText(plugin, `skills/${name}/LICENSE`), license, `${name}: bundle the repository license`);
  }
  return links;
}

// commerce-review installs alone, so it restates a few legal and PG figures from the detailed rules.
// Each figure in these bullets must still appear in the rule it summarizes; "N%" also matches the statute's "100분의 N".
const reviewSummaries = [
  ["  - 청약철회", "commerce/commerce-withdrawal-refund.md"],
  ["  - 현금영수증", "payment/payment-cash-receipt.md"],
  ["  - 에스크로", "payment/payment-escrow.md"],
  ["- **카카오페이 온라인 결제:**", "payment/payment-kakaopay-online.md"],
];
const summaryFigure = /-\d{3,}|\d[\d,]*(?:\.\d+)?(?:초|분|만원|원|영업일|일|%)/g;
function validateReviewSummaries(plugin) {
  const review = readText(plugin, "skills/commerce-review/SKILL.md").split("\n");
  let figures = 0;
  for (const [prefix, rule] of reviewSummaries) {
    const lines = review.filter(line => line.startsWith(prefix));
    assert.equal(lines.length, 1, `commerce-review: expected one summary starting with "${prefix.trim()}"`);
    const source = readText(plugin, `skills/commerce-backend-expert/references/${rule}`);
    for (const figure of lines[0].match(summaryFigure) || []) {
      const statute = figure.endsWith("%") ? `100분의 ${figure.slice(0, -1)}` : null;
      assert.ok(source.includes(figure) || (statute && source.includes(statute)), `commerce-review: "${figure}" is not in ${rule}; update the summary with the rule`);
      figures++;
    }
  }
  return figures;
}

function validateDocumentLinks(root) {
  const documents = ["README.md", "README.en.md", "CONTRIBUTING.md", "CONTRIBUTING.ko.md", `${pluginDirectory}/README.md`, `${pluginDirectory}/.cursor/rules/commerce-backend.mdc`];
  return documents.reduce((sum, relative) => sum + validateLinks(path.join(root, relative), root), 0) +
    ["tests", "benchmarks", "validation"].reduce((sum, directory) => sum + validateDocumentation(path.join(root, directory), root), 0);
}

function validateCanonicalManifest(root) {
  const manifest = readJson(root, "plugin.json");
  // The portable schema marker hides bundled hooks in Codex CLI 0.153.2.
  assert.ok(!manifest.$schema, "Codex CLI 0.153.2 hook discovery requires omitting the portable schema marker");
  assert.equal(manifest.name, "commerce-backend-expert");
  assert.match(manifest.version, /^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/);
  assert.ok(manifest.description?.trim());
  assert.equal(manifest.repository, "https://github.com/dakcoh/commerce-backend-expert", "Use the current repository URL");
  assert.equal(manifest.extensions?.["com.openai"]?.hooks, "./hooks/session.json");
  return manifest;
}

function validateClientAdapters(root, manifest) {
  for (const client of ["codex", "claude", "cursor"]) {
    const adapter = readJson(root, `.${client}-plugin/plugin.json`);
    for (const key of ["name", "version", "description", "repository"]) assert.equal(adapter[key], manifest[key], `${client}: inconsistent ${key}`);
    assert.equal(adapter.skills, "./skills/", `${client}: must use canonical skills`);
    assert.ok(!adapter.mcpServers, `${client}: MCP must not run by default`);
    if (client === "cursor") assert.ok(!adapter.hooks, "cursor: hooks must not run by default");
    else assert.equal(adapter.hooks, client === "claude" ? "./hooks/session-claude.json" : "./hooks/session.json", `${client}: must use session hooks only`);
    if (client === "codex") assert.deepEqual(adapter.interface, manifest.extensions["com.openai"].interface);
  }
}

function validateReviewCounts(root, rules) {
  const pending = rules.filter(rule => rule.status === "needs-review");
  const reviewed = pending.filter(rule => rule.reviewLevel === "ai-reviewed").length;
  const expected = [pending.length, reviewed, pending.length - reviewed];
  for (const [relative, pattern] of [
    ["README.md", /`needs-review` (\d+)개 중 (\d+)개는[^]*?(\d+)개는 검토 기록이 없습니다/],
    ["README.en.md", /Of the (\d+) `needs-review` rules, (\d+) have[^]*?and (\d+) have no review record/],
    ["CONTRIBUTING.ko.md", /`needs-review` (\d+)개 가운데 (\d+)개는[^]*?(\d+)개는 검토 기록이 없습니다/],
    ["CONTRIBUTING.md", /Of the (\d+) `needs-review` rules, (\d+) have[^]*?and (\d+) have no review record/]
  ]) {
    const match = fs.readFileSync(path.join(root, relative), "utf8").match(pattern);
    assert.ok(match, `${relative}: missing needs-review counts`);
    assert.deepEqual(match.slice(1).map(Number), expected, `${relative}: needs-review counts must be total, ai-reviewed, unrecorded`);
  }
  return pending.length;
}

function validateReadmeVersions(root, manifest) {
  for (const [relative, label] of [["README.md", "현재 버전"], ["README.en.md", "Current version"]]) {
    const match = fs.readFileSync(path.join(root, relative), "utf8").match(new RegExp(`${label} \\*\\*([^*]+)\\*\\*`));
    assert.ok(match, `${relative}: missing footer version`);
    assert.equal(match[1], manifest.version, `${relative}: footer version must match plugin.json`);
  }
}

function validateMarketplaces(root, manifest) {
  const pluginSource = `./${pluginDirectory}`;
  for (const [relative, source] of [[".agents/plugins/marketplace.json", {source: "local", path: pluginSource}], [".claude-plugin/marketplace.json", pluginSource]]) {
    const catalog = readJson(root, relative);
    assert.equal(catalog.name, "commerce-context-mcp", "Keep the marketplace ID stable for existing v0.3.0 installations");
    assert.equal(catalog.plugins.length, 1);
    assert.equal(catalog.plugins[0].name, manifest.name, "Marketplace must reference the canonical plugin");
    assert.deepEqual(catalog.plugins[0].source, source, "Marketplace must install the plugin folder");
  }
}

function validateSessionHooks(root) {
  assert.ok(!fs.existsSync(path.join(root, "hooks/hooks.json")), "Optional hooks must not be auto-discovered");
  for (const [relative, command] of [["hooks/session.json", sessionCommand], ["hooks/session-claude.json", claudeSessionCommand]]) {
    const session = readJson(root, relative);
    assert.deepEqual(Object.keys(session.hooks), ["SessionStart", "UserPromptSubmit"], `${relative}: hook events`);
    for (const [event, groups] of Object.entries(session.hooks)) {
      assert.equal(groups.length, 1); assert.equal(groups[0].hooks.length, 1);
      assert.deepEqual(groups[0].hooks[0], {type: "command", command, timeout: 5}, `${relative}: ${event} command`);
      if (event === "SessionStart") assert.equal(groups[0].matcher, "startup|resume|clear|compact|fork");
      else assert.ok(!groups[0].matcher);
    }
  }
  assert.ok(fs.statSync(path.join(root, "hooks/session.js")).isFile());
}

function validateOpenclawExample(root) {
  const openclaw = readJson(root, ".openclaw/skills.example.json");
  assert.equal(openclaw.skills.load.extraDirs.length, 1);
  assert.ok(openclaw.skills.load.extraDirs[0].endsWith(`/${pluginDirectory}/skills`));
}

// Optional contributor hooks: they only register the knowledge validator and are never enabled by default.
function validateDevelopmentHooks(root) {
  for (const client of ["claude", "cursor"]) {
    const hooks = readJson(root, `hooks/${client}.json`);
    const event = client === "claude" ? "PostToolUse" : "afterFileEdit";
    assert.deepEqual(Object.keys(hooks.hooks), [event]);
    const handlers = hooks.hooks[event];
    const command = client === "claude" ? handlers[0].hooks[0].command : handlers[0].command;
    assert.ok(command.includes("/hooks/validate-knowledge.js"));
  }
}

// The marketplaces install only this folder, so it holds runtime files and nothing a reviewer would hold back:
// no lockfile or dependencies, no file over 256 KiB, and no development files.
const pluginEntries = [".claude-plugin", ".codex-plugin", ".cursor", ".cursor-plugin", "LICENSE", "README.md", "hooks", "package.json", "plugin.json", "skills"];
function validatePluginFolder(root, plugin) {
  assert.deepEqual(fs.readdirSync(plugin).sort(), [...pluginEntries].sort(), "Plugin folder must hold runtime files only");
  assert.deepEqual(fs.readdirSync(path.join(plugin, "hooks")).sort(), ["session-claude.json", "session.js", "session.json"], "Plugin hooks must be session hooks only");
  assert.deepEqual(readJson(plugin, "package.json"), {private: true, type: "commonjs"}, "Plugin package.json only pins CommonJS for the hook entry");
  assert.equal(readText(plugin, "LICENSE"), readText(root, "LICENSE"), "Plugin folder must bundle the repository license");
  const visit = directory => {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      const file = path.join(directory, entry.name);
      assert.ok(!entry.isSymbolicLink(), `Plugin folder must not contain links: ${path.relative(root, file)}`);
      if (entry.isDirectory()) visit(file);
      else if (!file.endsWith(".png")) assert.ok(fs.statSync(file).size <= 256 * 1024, `Plugin file exceeds 256 KiB: ${path.relative(root, file)}`);
    }
  };
  visit(plugin);
}

function validateRepository(root = repositoryRoot) {
  root = path.resolve(root);
  const plugin = path.join(root, pluginDirectory);
  validateRemovedRuntime(root);
  validatePluginFolder(root, plugin);
  const result = validateSkill(path.join(plugin, "skills/commerce-backend-expert"));
  const quality = assessQuality(result.rules, readJson(root, "scripts/quality-baseline.json"));
  assert.equal(quality.errors.length, 0, "Knowledge quality: " + quality.errors.join("; "));
  const [reviewLinks, validationLinks] = validateWorkflowSkills(root, plugin);
  const reviewFigures = validateReviewSummaries(plugin);
  const documentationLinks = validateDocumentLinks(root);
  const manifest = validateCanonicalManifest(plugin);
  validateClientAdapters(plugin, manifest);
  validateReadmeVersions(root, manifest);
  const needsReview = validateReviewCounts(root, result.rules);
  validateMarketplaces(root, manifest);
  validateSessionHooks(plugin);
  validateOpenclawExample(root);
  validateDevelopmentHooks(root);
  return {...result, quality, documentationLinks, reviewLinks, validationLinks, reviewFigures, needsReview, skills: 1 + workflowSkills.length, clientManifests: 3};
}

if (require.main === module) {
  try {
    const result = validateRepository();
    console.log(JSON.stringify({rules: result.rules.length, indexes: result.indexes, files: result.files, localLinks: result.links, reviewLinks: result.reviewLinks, validationLinks: result.validationLinks, reviewFigures: result.reviewFigures, needsReview: result.needsReview, skills: result.skills, documentationLinks: result.documentationLinks, clientManifests: result.clientManifests, reviewLevels: result.quality.reviewLevels, qualityWarnings: result.quality.warnings.length}));
    if (process.argv.includes("--verbose")) for (const warning of result.quality.warnings) console.error("warning: " + warning);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = {pluginDirectory, parseRule, validateRules, assessQuality, namesAiReviewer, validateLinks, validateFrontmatter, validateSkill, validateRepository};
