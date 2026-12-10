const fs = require("node:fs");
const path = require("node:path");
const {validateRepository, pluginDirectory} = require("../scripts/validate-skills");

// Uses path.relative instead of a string prefix test, so "/repo-other" is not inside "/repo". Case folding follows Node: Windows only.
function isInside(parent, child) {
  const relative = path.relative(parent, child);
  return Boolean(relative) && relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative);
}

function validateEdit(event, root = path.resolve(__dirname, "..")) {
  const file = event?.tool_input?.file_path ?? event?.file_path;
  if (typeof file !== "string" || !path.isAbsolute(file)) return {checked: false};
  root = path.resolve(root);
  const target = path.resolve(file), skill = path.join(root, pluginDirectory, "skills");
  if (!isInside(skill, target) || !target.endsWith(".md")) return {checked: false};
  if (fs.existsSync(target) && !isInside(fs.realpathSync(skill), fs.realpathSync(target))) throw Error("Knowledge edit escapes skill directory");
  const result = validateRepository(root);
  return {checked: true, rules: result.rules.length};
}

async function main() {
  let input = "", bytes = 0;
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) {
    bytes += Buffer.byteLength(chunk);
    if (bytes > 64 * 1024) throw Error("Hook input exceeds 64 KiB");
    input += chunk;
  }
  let event;
  try { event = JSON.parse(input); } catch { throw Error("Invalid hook JSON"); }
  validateEdit(event);
}

if (require.main === module) main().catch(error => {
  console.error("Commerce knowledge validation: " + error.message);
  process.exitCode = 1;
});

module.exports = {validateEdit, isInside};
