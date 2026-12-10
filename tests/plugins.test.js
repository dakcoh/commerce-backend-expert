const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const {validateRepository} = require("../scripts/validate-skills");
const {repositoryFixture} = require("./helpers");

test("repository rejects retired paths and broken documentation, including new nested reports", t => {
  const isolated = repositoryFixture(t);
  assert.equal(validateRepository(isolated).rules.length, 76);
  for (const relative of ["src", "npm", "build.gradle.kts", ".mcp.json"]) {
    const file = path.join(isolated, relative); fs.writeFileSync(file, "legacy");
    assert.throws(() => validateRepository(isolated), /Removed runtime path returned/); fs.unlinkSync(file);
  }
  const readme = fs.readFileSync(path.join(isolated, "README.md"), "utf8");
  fs.appendFileSync(path.join(isolated, "README.md"), "\n[missing](missing.md)\n");
  assert.throws(() => validateRepository(isolated), /ENOENT/);
  fs.writeFileSync(path.join(isolated, "README.md"), readme);
  const report = path.join(isolated, "validation/new-report/notes.md");
  fs.mkdirSync(path.dirname(report));
  fs.writeFileSync(report, "[missing](missing.json)\n");
  assert.throws(() => validateRepository(isolated), /ENOENT/);
  fs.writeFileSync(report, "[README](../../README.md)\n");
  assert.equal(validateRepository(isolated).rules.length, 76);
});

test("clients share canonical skills and cannot silently enable developer hooks or YAML knowledge", t => {
  const isolated = repositoryFixture(t), file = path.join(isolated, "plugins/commerce-backend-expert/.cursor-plugin/plugin.json");
  const original = fs.readFileSync(file, "utf8"), manifest = JSON.parse(original);
  manifest.skills = "./copied-skills/"; fs.writeFileSync(file, JSON.stringify(manifest));
  assert.throws(() => validateRepository(isolated), /canonical skills/);
  manifest.skills = "./skills/"; manifest.hooks = "./hooks/cursor.json"; fs.writeFileSync(file, JSON.stringify(manifest));
  assert.throws(() => validateRepository(isolated), /must not run by default/);
  fs.writeFileSync(file, original);
  fs.writeFileSync(path.join(isolated, "plugins/commerce-backend-expert/skills/commerce-backend-expert/references/payment/extra.yml"), "rules: []");
  assert.throws(() => validateRepository(isolated), /only Markdown knowledge/);
});

test("workflow links stay inside their own skill and lifecycle manifests exclude edit validation", t => {
  const isolated = repositoryFixture(t);
  assert.equal(validateRepository(isolated).skills, 3);
  for (const name of ["commerce-review", "commerce-validation"]) {
    const entry = path.join(isolated, "plugins/commerce-backend-expert/skills", name, "SKILL.md");
    const source = fs.readFileSync(entry, "utf8");
    fs.writeFileSync(entry, source + "\n[outside](../commerce-backend-expert/SKILL.md)\n");
    assert.throws(() => validateRepository(isolated), /escapes skill/);
    fs.writeFileSync(entry, source);
  }
  const file = path.join(isolated, "plugins/commerce-backend-expert/.codex-plugin/plugin.json"), manifest = JSON.parse(fs.readFileSync(file, "utf8"));
  manifest.hooks = "./hooks/claude.json"; fs.writeFileSync(file, JSON.stringify(manifest));
  assert.throws(() => validateRepository(isolated), /session hooks only/);
});

test("the portable schema marker cannot silently hide hooks in Codex CLI 0.153.2", t => {
  const isolated = repositoryFixture(t), file = path.join(isolated, "plugins/commerce-backend-expert/plugin.json");
  const manifest = JSON.parse(fs.readFileSync(file, "utf8"));
  manifest.$schema = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
  fs.writeFileSync(file, JSON.stringify(manifest));
  assert.throws(() => validateRepository(isolated), /hook discovery requires omitting the portable schema marker/);
});

test("plugin folder ships runtime files only", t => {
  const isolated = repositoryFixture(t), plugin = path.join(isolated, "plugins/commerce-backend-expert");
  for (const [relative, content, message] of [
    ["package-lock.json", "{}", /runtime files only/],
    ["tests/extra.test.js", "", /runtime files only/],
    ["hooks/validate-knowledge.js", "", /session hooks only/],
    ["skills/commerce-backend-expert/references/large.bin", Buffer.alloc(256 * 1024 + 1), /exceeds 256 KiB/],
  ]) {
    const file = path.join(plugin, relative);
    fs.mkdirSync(path.dirname(file), {recursive: true}); fs.writeFileSync(file, content);
    assert.throws(() => validateRepository(isolated), message);
    fs.rmSync(file);
    if (relative.startsWith("tests/")) fs.rmSync(path.dirname(file), {recursive: true});
  }
  const manifest = path.join(plugin, "package.json"), original = fs.readFileSync(manifest, "utf8");
  fs.writeFileSync(manifest, JSON.stringify({private: true, type: "commonjs", dependencies: {yaml: "2.9.1"}}));
  assert.throws(() => validateRepository(isolated), /only pins CommonJS/);
  fs.writeFileSync(manifest, original);
  fs.mkdirSync(path.join(isolated, "skills"));
  assert.throws(() => validateRepository(isolated), /Removed runtime path returned: skills/);
});

test("public marketplaces install the plugin folder", t => {
  const isolated = repositoryFixture(t);
  for (const relative of [".agents/plugins/marketplace.json", ".claude-plugin/marketplace.json"]) {
    const file = path.join(isolated, relative), original = fs.readFileSync(file, "utf8"), catalog = JSON.parse(original);
    catalog.plugins[0].source = "./missing"; fs.writeFileSync(file, JSON.stringify(catalog));
    assert.throws(() => validateRepository(isolated), /Marketplace must install the plugin folder/);
    fs.writeFileSync(file, original);
  }
});

test("client repository URLs follow the canonical renamed repository", t => {
  const isolated = repositoryFixture(t);
  for (const client of ["codex", "claude", "cursor"]) {
    const file = path.join(isolated, `plugins/commerce-backend-expert/.${client}-plugin/plugin.json`), original = fs.readFileSync(file, "utf8");
    const manifest = JSON.parse(original); manifest.repository = "https://github.com/dakcoh/commerce-context-mcp";
    fs.writeFileSync(file, JSON.stringify(manifest));
    assert.throws(() => validateRepository(isolated), new RegExp(`${client}: inconsistent repository`));
    fs.writeFileSync(file, original);
  }
});

test("README footers show the plugin version", t => {
  const isolated = repositoryFixture(t);
  for (const relative of ["README.md", "README.en.md"]) {
    const file = path.join(isolated, relative), original = fs.readFileSync(file, "utf8");
    fs.writeFileSync(file, original.replace(/\*\*\d+\.\d+\.\d+\*\*/, "**0.0.1**"));
    assert.throws(() => validateRepository(isolated), new RegExp(`${relative.replace(".", "\\.")}: footer version must match plugin.json`));
    fs.writeFileSync(file, original);
  }
});

test("review status counts match the rule metadata", t => {
  const isolated = repositoryFixture(t);
  for (const relative of ["README.md", "README.en.md", "CONTRIBUTING.ko.md", "CONTRIBUTING.md"]) {
    const file = path.join(isolated, relative), original = fs.readFileSync(file, "utf8");
    const stale = original.replace(/`needs-review` (\d+)개|(\d+) `needs-review` rules/, (match, ko, en) => match.replace(ko ?? en, String(Number(ko ?? en) - 1)));
    assert.notEqual(stale, original);
    fs.writeFileSync(file, stale);
    assert.throws(() => validateRepository(isolated), new RegExp(`${relative.replace(".", "\\.")}: needs-review counts`));
    fs.writeFileSync(file, original);
  }
});

test("developer scripts and hooks work inside an ES module host project", t => {
  const isolated = repositoryFixture(t);
  for (const relative of ["scripts/validate-skills.js", "hooks/validate-knowledge.js"]) {
    fs.mkdirSync(path.dirname(path.join(isolated, relative)), {recursive: true});
    fs.copyFileSync(path.resolve(__dirname, "..", relative), path.join(isolated, relative));
  }
  fs.writeFileSync(path.join(path.dirname(isolated), "package.json"), '{"type":"module"}');
  const env = {...process.env, NODE_PATH: path.resolve(__dirname, "../node_modules")};
  const validation = spawnSync(process.execPath, [path.join(isolated, "scripts/validate-skills.js")], {cwd: isolated, env, encoding: "utf8", windowsHide: true, timeout: 10000});
  assert.ifError(validation.error); assert.equal(validation.status, 0, validation.stderr);
  const hook = spawnSync(process.execPath, [path.join(isolated, "hooks/validate-knowledge.js")], {cwd: isolated, env, input: JSON.stringify({file_path: path.join(isolated, "plugins/commerce-backend-expert/skills/commerce-backend-expert/SKILL.md")}), encoding: "utf8", windowsHide: true, timeout: 10000});
  assert.ifError(hook.error); assert.equal(hook.status, 0, hook.stderr); assert.equal(hook.stdout, "");
});
