const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const {spawn, spawnSync} = require("node:child_process");

const {validateFrontmatter} = require("./validate-skills");
function readFixture(value, cwd, roots) {
  const file = fs.realpathSync(path.resolve(cwd, value));
  const root = roots.find(item => file.startsWith(item.path + path.sep));
  assert.ok(root, "File outside evaluation roots");
  assert.ok(fs.statSync(file).isFile() && fs.statSync(file).size <= 65536, "File exceeds evaluation limit");
  const text = fs.readFileSync(file, "utf8");
  return {text, path: root.label + "/" + path.relative(root.path, file).replaceAll(path.sep, "/"), sha256: createHash("sha256").update(text).digest("hex")};
}

function comparisonSchedule(cases, repeats, orderOffset = 0) {
  assert.ok(Number.isInteger(repeats) && repeats >= 1 && repeats <= 5, "Repetitions must be 1..5");
  assert.ok(orderOffset === 0 || orderOffset === 1, "Order offset must be 0 or 1");
  return Array.from({length: repeats}, (_, repeat) => cases.flatMap((item, index) => {
    const arms = (repeat + index + orderOffset) % 2 ? ["skill", "baseline"] : ["baseline", "skill"];
    return arms.map(arm => ({...item, arm, repeat: repeat + 1}));
  })).flat();
}

function selectCases(cases, selected) {
  assert.ok(selected.every(id => cases.some(item => item.id === id)), "Unknown evaluation case");
  return cases.filter(item => selected.length ? selected.includes(item.id) : item.default !== false);
}

function verifyRouting(reads, expectedSkill) {
  const first = reads.find(read => read.path.startsWith("skills/"))?.path ?? null;
  const expected = expectedSkill ? "skills/" + expectedSkill + "/SKILL.md" : null;
  assert.equal(first, expected, "Unexpected first skill read");
  return first;
}

// The repository ships skills from the plugin folder; an --against snapshot may still use the older root layout.
function sourceSkills(source) {
  const plugin = path.join(source, "plugins/commerce-backend-expert/skills");
  return fs.existsSync(plugin) ? plugin : path.join(source, "skills");
}

function snapshotSources(repository, fixtureRoot, chosen, against = null, route = false) {
  const roots = {skill: path.join(fixtureRoot, "source"), baseline: against ? path.join(fixtureRoot, "baseline") : null};
  for (const [arm, source] of [["skill", repository], ...(against ? [["baseline", fs.realpathSync(against)]] : [])]) {
    const names = route ? fs.readdirSync(sourceSkills(source)) : new Set(chosen.map(item => item.skill));
    for (const name of names) fs.cpSync(path.join(sourceSkills(source), name), path.join(roots[arm], "skills", name), {recursive: true});
  }
  fs.cpSync(path.join(repository, "benchmarks/fixtures"), path.join(roots.skill, "fixtures"), {recursive: true});
  for (const name of ["cases.json", "rubric.json"]) fs.copyFileSync(path.join(repository, "benchmarks", name), path.join(roots.skill, name));
  return roots;
}

function taskInstructions(cwd, files, entry, skill) {
  const inventory = "The task workspace is " + cwd + ". Complete task file inventory: " + JSON.stringify(files) +
    ". An empty array means all task facts are in the user prompt; no project source or manifests were supplied. Use only these task files and the supplied skill resources. Do not guess additional file paths. Missing project code is a limitation to report, not a file-discovery task.";
  return (entry ? entry.text + "\n\nThe skill directory for relative resource paths is " + skill + ". " : "") + inventory;
}

function unavailableCall(record, event, args, error) {
  if (record.budgetAborted) return true;
  record.blockedReads++;
  if (record.failedCallSamples.length < 8) record.failedCallSamples.push({requestId: event.id, tool: event.params.tool, argumentType: typeof event.params.arguments, path: typeof args?.path === "string" ? args.path.slice(0, 512) : null, error: error.message.slice(0, 240)});
  record.budgetAborted = record.blockedReads >= 8;
  return record.budgetAborted;
}

function summarizeMeasurements(records) {
  const median = values => {
    if (!values.length) return null;
    values.sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
  };
  return Object.fromEntries(["baseline", "skill"].map(arm => {
    const all = records.filter(record => record.arm === arm);
    const completed = all.filter(record => record.status === "completed" && !record.clientError);
    const values = get => completed.map(get).filter(value => Number.isFinite(value) && value >= 0);
    const input = values(record => record.tokenUsage?.total?.inputTokens);
    const output = values(record => record.tokenUsage?.total?.outputTokens);
    const cached = values(record => {
      const usage = record.tokenUsage?.total;
      return Number.isFinite(usage?.inputTokens) && usage.cachedInputTokens <= usage.inputTokens ? usage.cachedInputTokens : undefined;
    });
    const completeTotal = data => completed.length && data.length === completed.length ? data.reduce((a, b) => a + b, 0) : null;
    const totalInput = completeTotal(input), totalCached = completeTotal(cached);
    return [arm, {attempted: all.length, completed: completed.length,
      medianTurnMs: median(values(record => record.turnElapsedMs)),
      medianInputTokens: median(input),
      medianCachedInputTokens: median(cached),
      medianOutputTokens: median(output),
      inputTokenMeasurements: input.length,
      cachedInputTokenMeasurements: cached.length,
      outputTokenMeasurements: output.length,
      totalInputTokens: totalInput,
      totalCachedInputTokens: totalCached,
      totalUncachedInputTokens: totalInput !== null && totalCached !== null ? totalInput - totalCached : null,
      totalOutputTokens: completeTotal(output),
      successfulReads: completed.reduce((sum, record) => sum + record.reads.length, 0)}];
  }));
}

async function evaluate(codex, model, selected = [], comparison = false, repeats = 3, against = null, orderOffset = 0, route = false) {
  assert.ok(!against || comparison, "--against requires --compare");
  assert.ok(!route || !comparison, "Run --route separately from --compare");
  const repository = path.resolve(__dirname, "..");
  const cases = JSON.parse(fs.readFileSync(path.join(repository, "benchmarks/cases.json"), "utf8"));
  const chosen = selectCases(cases, selected);
  fs.mkdirSync(path.join(repository, "output"), {recursive: true});
  const output = fs.mkdtempSync(path.join(repository, comparison ? "output/behavior-comparison-" : "output/behavior-eval-"));
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), "commerce-behavior-"));
  const jobs = comparison ? comparisonSchedule(chosen, repeats, orderOffset) : chosen.map(item => ({...item, arm: "skill", repeat: 1}));
  const records = [];
  const sources = snapshotSources(repository, fixtureRoot, chosen, against, route), snapshot = sources.skill;
  const version = spawnSync(codex, ["--version"], {encoding: "utf8", windowsHide: true, timeout: 10000});
  assert.ifError(version.error); assert.equal(version.status, 0, "Codex version check failed");
  const overrides = ["-c", "features.plugins=false", "-c", "features.remote_plugin=false"];
  const features = spawnSync(codex, [...overrides, "features", "list"], {encoding: "utf8", windowsHide: true, timeout: 30000});
  assert.ifError(features.error); assert.equal(features.status, 0, "Plugin isolation check failed");
  for (const name of ["plugins", "remote_plugin"]) assert.match(features.stdout, new RegExp("^" + name + "\\s+\\S+\\s+false\\s*$", "m"), "Plugin feature override did not take effect");
  const revision = spawnSync("git", ["rev-parse", "HEAD"], {cwd: repository, encoding: "utf8", windowsHide: true});
  assert.equal(revision.status, 0);
  fs.writeFileSync(path.join(output, "plan.json"), JSON.stringify({source: revision.stdout.trim(), comparison, requestedModel: model || null,
    repeats: comparison ? repeats : 1, orderOffset, order: jobs.map(({id, arm, repeat}) => ({id, arm, repeat})),
    workingTreeDirty: Boolean(spawnSync("git", ["status", "--porcelain"], {cwd: repository, encoding: "utf8", windowsHide: true}).stdout.trim()),
    rubricSha256: createHash("sha256").update(fs.readFileSync(path.join(snapshot, "rubric.json"))).digest("hex"),
    casesSha256: createHash("sha256").update(fs.readFileSync(path.join(snapshot, "cases.json"))).digest("hex"),
    baselineDelivery: against ? "explicit SKILL.md from --against snapshot" : "no skill",
    pluginIsolation: "features.plugins=false and features.remote_plugin=false; process overrides checked by features list",
    taskFileInventory: "Same complete filename inventory supplied to both arms; absent project files are not discovery targets",
    unavailableCallLimit: 8,
    delivery: route ? "catalog metadata only; selected skill bodies read on demand" : against ? "original vs candidate SKILL.md; fresh ephemeral read-only thread per run; alternating order" : "explicit SKILL.md vs no skill; fresh ephemeral read-only thread per run; alternating order", fixtureRoot}, null, 2));
  for (const [index, item] of jobs.entries()) {
    const runId = String(index + 1).padStart(3, "0");
    const directory = path.join(output, runId), fixture = path.join(fixtureRoot, runId), cwd = path.join(fixture, "work");
    const skill = path.join(fixture, "skills", item.skill);
    fs.mkdirSync(directory, {recursive: true});
    fs.mkdirSync(cwd, {recursive: true});
    const source = sources[item.arm];
    const skillDirectory = path.dirname(skill);
    if (route) fs.cpSync(path.join(source, "skills"), skillDirectory, {recursive: true});
    else if (source) fs.cpSync(path.join(source, "skills", item.skill), skill, {recursive: true});
    for (const file of item.files) fs.copyFileSync(path.join(snapshot, "fixtures", file), path.join(cwd, file));
    const roots = [{path: fs.realpathSync(cwd), label: "workspace"}];
    const catalog = [];
    if (route) {
      roots.push({path: fs.realpathSync(skillDirectory), label: "skills"});
      for (const name of fs.readdirSync(skillDirectory)) {
        const file = path.join(skillDirectory, name, "SKILL.md");
        const {description} = validateFrontmatter(fs.readFileSync(file, "utf8"), name);
        catalog.push({name, description, path: file});
      }
    } else if (source) roots.push({path: fs.realpathSync(skill), label: "skills/" + item.skill});
    const entry = source && !route ? readFixture(path.join(skill, "SKILL.md"), cwd, roots) : null;
    const record = {runId, id: item.id, arm: item.arm, repeat: item.repeat, prompt: item.prompt, skill: entry ? item.skill : null, skillSha256: entry?.sha256 || null,
      cli: version.stdout.trim(), effort: "medium", explicitSkill: Boolean(entry), skillDelivery: route ? "catalog metadata" : entry ? "exact SKILL.md in developerInstructions" : "none", skillEntryBytes: entry ? Buffer.byteLength(entry.text) : 0, pluginIsolation: "process feature overrides; plugins and remote_plugin verified false", blockedReads: 0, failedCallSamples: [], reads: [], messages: [], unexpectedTools: [], tokenUsageUpdates: [], startedAt: new Date().toISOString()};
    const startedAt = Date.now();
    const child = spawn(codex, ["app-server", "--stdio", "-c", "features.shell_tool=false", "-c", 'web_search="disabled"', ...overrides], {cwd, windowsHide: true, stdio: ["pipe", "pipe", "pipe"]});
    let buffer = "", sequence = 0, complete;
    const pending = new Map();
    const send = value => child.stdin.write(JSON.stringify({jsonrpc: "2.0", ...value}) + "\n");
    const request = (method, params) => new Promise((resolve, reject) => { const id = ++sequence; pending.set(id, {resolve, reject}); send({id, method, params}); });
    const done = new Promise((resolve, reject) => { complete = {resolve, reject}; });
    // Attach immediately so process errors are handled even before the turn starts.
    done.catch(() => {});
    const fail = error => { for (const call of pending.values()) call.reject(error); pending.clear(); complete.reject(error); };
    const timer = setTimeout(() => { fail(Error("Evaluation deadline exceeded")); child.kill(); }, 180000);
    child.once("error", fail);
    child.once("exit", code => { if (record.status !== "completed") fail(Error("App server exited: " + code)); });
    child.stdin.on("error", fail);
    child.stderr.on("data", bytes => fs.appendFileSync(path.join(directory, "client.stderr"), bytes));
    function receive(event) {
      if (record.budgetAborted) return;
      if (event.method === undefined && pending.has(event.id)) {
        const call = pending.get(event.id); pending.delete(event.id);
        event.error ? call.reject(Error(event.error.message)) : call.resolve(event.result); return;
      }
      if (event.method === "item/tool/call") {
        let args;
        try {
          assert.equal(event.params.tool, "read_file", "Unknown evaluation tool");
          args = typeof event.params.arguments === "string" ? JSON.parse(event.params.arguments) : event.params.arguments;
          const read = readFixture(args.path, cwd, roots);
          record.reads.push({path: read.path, sha256: read.sha256, bytes: Buffer.byteLength(read.text)});
          send({id: event.id, result: {success: true, contentItems: [{type: "inputText", text: read.text}]}});
        } catch (error) {
          const stop = unavailableCall(record, event, args, error);
          send({id: event.id, result: {success: false, contentItems: [{type: "inputText", text: "File unavailable in this read-only fixture."}]}});
          if (stop) { fail(Error("Repeated unavailable tool calls; stop the evaluation budget")); child.kill(); }
        }
      } else if (event.method === "item/completed") {
        if (event.params.item.type === "agentMessage") record.messages.push(event.params.item.text);
        if (["commandExecution", "fileChange", "mcpToolCall", "webSearch", "collabAgentToolCall"].includes(event.params.item.type)) record.unexpectedTools.push(event.params.item.type);
      } else if (event.method === "thread/tokenUsage/updated") {
        record.tokenUsage = event.params.tokenUsage;
        record.tokenUsageUpdates.push({elapsedMs: Date.now() - startedAt, ...event.params.tokenUsage});
      }
      else if (event.method === "turn/completed") { record.status = event.params.turn.status; record.error = event.params.turn.error; complete.resolve(); }
      else if (event.id !== undefined) send({id: event.id, error: {code: -32601, message: "Unsupported evaluation request"}});
    }
    child.stdout.on("data", bytes => {
      buffer += bytes;
      let newline;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline); buffer = buffer.slice(newline + 1);
        if (line.trim()) { try { receive(JSON.parse(line)); } catch (error) { fail(error); child.kill(); } }
      }
    });
    try {
      await request("initialize", {clientInfo: {name: "commerce_skill_evaluation", version: "1.0.0"}, capabilities: {experimentalApi: true}});
      send({method: "initialized"});
      const thread = await request("thread/start", {cwd, ephemeral: true, sandbox: "read-only", approvalPolicy: "never", ...(model ? {model} : {}),
        baseInstructions: "You are a coding assistant. Use only read_file for the provided task resources. Do not use shell, network, other tools, other skills, file writes or subagents. Answer in Korean.",
        config: {developer_instructions: ""},
        developerInstructions: taskInstructions(cwd, item.files, entry, skill) + (route
          ? "\nAvailable skill metadata: " + JSON.stringify(catalog) + ". Read the relevant skill when applicable." : ""),
        dynamicTools: [{type: "function", name: "read_file", description: "Read a UTF-8 file in the permitted task resources.", inputSchema: {type: "object", properties: {path: {type: "string"}}, required: ["path"], additionalProperties: false}}]});
      record.model = thread.model; record.provider = thread.modelProvider;
      record.otherInstructionSourceCount = thread.instructionSources?.length || 0;
      if (comparison) {
        assert.equal(record.model, model, "Comparison must use the requested fixed model");
        assert.equal(record.otherInstructionSourceCount, 0, "Unexpected instruction sources");
      }
      record.turnStartedAt = new Date().toISOString();
      await request("turn/start", {threadId: thread.thread.id, effort: "medium", input: [{type: "text", text: item.prompt}]});
      await done;
      assert.equal(record.status, "completed", "Incomplete model turn");
      assert.deepEqual(record.unexpectedTools, [], "Unexpected tool use; inspect before accepting this run");
      if (route) {
        record.firstSkillRead = verifyRouting(record.reads, item.id === "frontend-scope" ? null : item.skill);
      }
      assert.ok(record.messages.length, "Missing model answer");
      for (const text of record.messages) assert.ok(text.trim());
    } catch (error) {
      if (route || !record.status) record.status = "failed";
      record.clientError = error.message;
      if (!comparison) throw error;
    } finally {
      clearTimeout(timer); child.kill();
      record.elapsedMs = Date.now() - startedAt;
      record.turnElapsedMs = record.turnStartedAt ? Date.now() - Date.parse(record.turnStartedAt) : null;
      const sanitize = value => value.replaceAll(fixture, "<fixture>").replaceAll(repository, "<repository>");
      fs.writeFileSync(path.join(directory, "result.json"), JSON.stringify(record, (key, value) => typeof value === "string" ? sanitize(value) : value, 2) + "\n");
      fs.writeFileSync(path.join(directory, "answer.md"), sanitize(record.messages.join("\n\n")) + "\n");
    }
    records.push(record);
    fs.writeFileSync(path.join(output, "measurements.json"), JSON.stringify(summarizeMeasurements(records), null, 2));
    console.log(JSON.stringify({runId, id: item.id, arm: item.arm, repeat: item.repeat, status: record.status, model: record.model, reads: record.reads.length, output: directory}));
    if (comparison && records.length >= 2 && records.slice(-2).every(record => record.status !== "completed" || record.clientError)) throw Error("Two consecutive failures; stop paid comparisons and inspect recorded errors");
  }
  return output;
}

if (require.main === module) {
  const args = process.argv.slice(4), comparison = args.includes("--compare"), repeat = args.find(value => value.startsWith("--repeat=")), against = args.find(value => value.startsWith("--against=")), offset = args.find(value => value.startsWith("--order-offset="));
  const route = args.includes("--route");
  if (!process.argv[2] || (comparison && (route || !process.argv[3] || process.argv[3] === "-")) || args.some(value => value.startsWith("--") && value !== "--compare" && value !== "--route" && !/^--repeat=[1-5]$/.test(value) && !/^--against=.+/.test(value) && !/^--order-offset=[01]$/.test(value)) || ((repeat || against || offset) && !comparison)) {
    console.error("Usage: node scripts/evaluate-behavior.js <codex executable> [model|-] [--route | --compare --repeat=3] [--against=/original/source] [--order-offset=0|1] [case IDs...]"); process.exitCode = 1;
  } else evaluate(process.argv[2], process.argv[3] === "-" ? undefined : process.argv[3], args.filter(value => !value.startsWith("--")), comparison, repeat ? Number(repeat.slice(9)) : 3, against ? path.resolve(against.slice(10)) : null, offset ? Number(offset.slice(15)) : 0, route).catch(error => { console.error(error.message); process.exitCode = 1; });
}
module.exports = {readFixture, comparisonSchedule, summarizeMeasurements, selectCases, snapshotSources, taskInstructions, unavailableCall, verifyRouting};
