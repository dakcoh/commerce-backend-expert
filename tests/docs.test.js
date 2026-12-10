const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {parseDocument} = require("yaml");
const {repositoryRoot: root} = require("./helpers");

const read = relative => fs.readFileSync(path.join(root, relative), "utf8").replaceAll("\r\n", "\n");
const prose = text => text.replace(/^```[\s\S]*?^```/gm, "");
const difference = (left, right) => {
  const rest = [...right];
  return left.filter(value => { const index = rest.indexOf(value); if (index < 0) return true; rest.splice(index, 1); return false; });
};

function structure(relative) {
  const text = read(relative), body = prose(text);
  const local = [...body.matchAll(/\]\(([^)\s]+)\)/g)].map(match => match[1]).filter(link => !/^https?:/.test(link))
    .map(link => link.split("#")[0].replace(/\.(ko|en)\.(md|svg)$/, ".$2")).filter(Boolean).sort();
  const external = [...body.matchAll(/\]\((https?:[^)\s]+)\)/g)].map(match => match[1]).sort();
  return {
    headings: [...body.matchAll(/^(#{1,6}) /gm)].map(match => match[1].length).join(""),
    fences: (text.match(/^```/gm) || []).length, local, external,
  };
}

// The main README is Korean; CONTRIBUTING keeps English as the main file.
for (const [englishFile, koreanFile] of [["README.en.md", "README.md"], ["CONTRIBUTING.md", "CONTRIBUTING.ko.md"]]) {
  test(`${englishFile} and ${koreanFile} keep the same structure, code blocks and link targets`, () => {
    const english = structure(englishFile), korean = structure(koreanFile);
    assert.equal(korean.headings, english.headings, "heading levels differ");
    assert.equal(korean.fences, english.fences, "code block count differs");
    assert.deepEqual(difference(english.local, korean.local), [], "local links only in English");
    assert.deepEqual(difference(korean.local, english.local), [], "local links only in Korean");
    assert.deepEqual(difference(english.external, korean.external), [], "external links only in English");
    assert.deepEqual(difference(korean.external, english.external), [], "external links only in Korean");
  });
}

test("parity helper detects a dropped link or heading", () => {
  assert.deepEqual(difference(["a", "a", "b"], ["a", "b"]), ["a"]);
  assert.deepEqual(difference(["a"], ["a", "b"]), []);
});

test("Node.js policy: engines minimum, .nvmrc and the CI matrix agree", () => {
  const engines = JSON.parse(read("package.json")).engines?.node;
  const minimum = /^>=(\d+\.\d+\.\d+)$/.exec(engines)?.[1];
  assert.ok(minimum, "package.json engines.node must be a '>=x.y.z' minimum");
  const matrix = parseDocument(read(".github/workflows/ci.yml")).toJS().jobs.validate.strategy.matrix.node.map(String);
  const order = version => version.split(".").map(Number);
  const compare = (left, right) => { for (let i = 0; i < 3; i++) if (order(left)[i] !== order(right)[i]) return order(left)[i] - order(right)[i]; return 0; };
  assert.equal([...matrix].sort(compare)[0], minimum, "the oldest CI Node.js version must equal the engines minimum");
  assert.ok(matrix.includes(read(".nvmrc").trim()), ".nvmrc must be one of the versions CI runs");
  assert.equal(JSON.parse(read("package-lock.json")).packages[""].engines.node, engines, "package-lock.json must record the same engines");
});

test("release workflow publishes only from release branches and the current version has notes", () => {
  const workflow = parseDocument(read(".github/workflows/publish-release.yml")).toJS();
  assert.deepEqual(workflow.on, {push: {branches: ["release/v*"]}}, "releases run only when a release/vX.Y.Z branch is pushed");
  assert.deepEqual(workflow.permissions, {contents: "read"});
  assert.deepEqual(workflow.jobs.publish.permissions, {contents: "write"}, "only the publish job may write tags and releases");
  const steps = workflow.jobs.publish.steps.map(step => step.run || "").join("\n");
  for (const check of ["merge-base --is-ancestor HEAD origin/master", "npm run check", "npm test", "docs/releases/$tag.md"]) assert.ok(steps.includes(check), `release workflow must keep: ${check}`);
  const version = JSON.parse(read("plugins/commerce-backend-expert/plugin.json")).version;
  assert.ok(read(`docs/releases/v${version}.md`).trim(), `docs/releases/v${version}.md must hold the release notes`);
});
