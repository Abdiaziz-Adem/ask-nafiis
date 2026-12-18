import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const code = ts.transpileModule(readFileSync(new URL("../../lib/chat/answers.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const answers = {};
runInNewContext(code, { exports: answers });

for (const [question, intent] of [
  ["Qol ma bannaan yahay?", "availability"],
  ["Halkee ayuu ku yaal hoteelka Nafiis?", "location"],
  ["Waa maxay taleefanka hoteelka?", "contact"],
  ["Sidee qol u qabsadaa?", "booking"],
  ["Qiimaha qolalka?", "rooms"],
  ["Liiska cuntada?", "menu"],
  ["Waad mahadsan tahay", "greeting"],
  ["What is my booking status?", "private"],
  ["Explain Somali poetry", null],
]) {
  assert.equal(answers.classifyQuestion(question), intent, question);
}
console.log("PASS deterministic routing for common Somali and English questions");
