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

const rooms = [
  { name: "Ocean suite", booking_code: "OS-02", base_price: 90, capacity: 2 },
  { name: "Garden room", booking_code: "G-2", base_price: 70, capacity: 2 },
];
assert.match(answers.roomAnswer(rooms, "Can you price os-02?"), /Ocean suite/);
assert.doesNotMatch(answers.roomAnswer(rooms, "Can you price os-02?"), /Garden room:/);
assert.match(answers.roomAnswer(rooms, "Room prices for BOG-2"), /Ocean suite/);
const menu = [
  { name: "Tea", category: "Drinks", price: 2 },
  { name: "Steak", category: "Mains", price: 14 },
];
assert.doesNotMatch(answers.menuAnswer(menu, "How much is the steak?"), /Tea:/);
assert.match(answers.menuAnswer(menu, "Show me items in Drinks."), /Tea:/);
console.log("PASS exact room codes and whole-name menu matching");

const incomplete = answers.roomAnswer([
  { name: "Blank rate", booking_code: null, base_price: "", capacity: 0 },
  { name: "Listed room", booking_code: null, base_price: "88.50", capacity: 2 },
], "Room prices");
assert.match(incomplete, /Blank rate: rate not listed\./);
assert.match(incomplete, /Listed room: \$88\.50 per night, up to 2 guests/);
assert.doesNotMatch(incomplete, /NaN|Infinity|up to 0/);
const incompleteMenu = answers.menuAnswer([
  { name: "Water", category: "Drinks", price: 0 },
  { name: "Dinner", category: "Mains", price: "bad" },
  { name: "Lunch", category: "Mains", price: -9 },
], "Menu");
assert.match(incompleteMenu, /Water: \$0\.00/);
assert.match(incompleteMenu, /Dinner: price not listed/);
assert.match(incompleteMenu, /Lunch: price not listed/);
console.log("PASS incomplete room rates and menu prices do not become false quotes");
