const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const source = fs.readFileSync(require("node:path").join(__dirname, "../worker.js"), "utf8");
const start = source.indexOf("const screenshotGuidance=");
const end = source.indexOf("// Render only model-provided fields", start);
const instruction = new Function(source.slice(start, end) + "return visionSubjectInstruction()")();
test("the drawing prompt opens with visible pose geometry rather than portrait details", () => {
 assert.match(instruction, /作图正文先写动作和机位/);
 assert.match(instruction, /身体重心.*躯干倾斜方向和幅度.*髋部.*头部转向/);
 assert.match(instruction, /靠镜头.*手臂.*肘.*前臂.*手掌/);
 assert.match(instruction, /支撑腿.*足尖.*看不到的部位不补写/);
 assert.match(instruction, /不把倾斜、回头或交叠姿势简化成站立/);
});
