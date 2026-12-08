// Runs the brain against a local fake of the Messages API: checks the request it sends and the action it returns.
// No network, no key, no cost.
import http from "node:http";
import assert from "node:assert/strict";

let seen = null, reply = null;
const fake = http.createServer((req, res) => {
  const chunks = []; req.on("data", (d) => chunks.push(d));
  req.on("end", () => {
    seen = { url: req.url, headers: req.headers, body: JSON.parse(Buffer.concat(chunks).toString()) };
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ id: "msg_1", type: "message", role: "assistant", model: seen.body.model, stop_reason: reply.stop || "end_turn",
      content: [{ type: "text", text: JSON.stringify(reply.action) }], usage: { input_tokens: 900, output_tokens: 40, cache_read_input_tokens: 800 } }));
  });
});
await new Promise((r) => fake.listen(0, r));
process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${fake.address().port}`;
process.env.ANTHROPIC_API_KEY = "test-key";
const { createServer } = await import("../brain.mjs");
const srv = createServer(); await new Promise((r) => srv.listen(0, r));
const post = async (body) => { const r = await fetch(`http://127.0.0.1:${srv.address().port}/v1/understand`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, json: await r.json() }; };

const ctx = { menu: ["Project > Add Track > Audio...", "Edit > Select All"], instruments: ["Serum"], effects: ["RoomWorks"], channels: ["1. Kick", "2. Bass"] };
reply = { action: { kind: "menu", command: "", menu_path: "Edit > Select All", question: "", options: [], say: "בוחר הכול" } };
let r = await post({ text: "תסמן לי הכול בפרויקט", context: ctx });
assert.equal(r.status, 200); assert.equal(r.json.kind, "menu"); assert.equal(r.json.menu_path, "Edit > Select All"); assert.equal(r.json.usage.cached, 800);
// the request: model, structured output, fallbacks beta, the stable part cached and the request in the volatile part
const b = seen.body;
assert.equal(seen.url.split("?")[0], "/v1/messages");
assert.equal(b.model, "claude-opus-5-5");
assert.equal(b.output_config.format.type, "json_schema"); assert.equal(b.output_config.effort, "low");
assert.equal(b.fallbacks, "default"); assert.match(seen.headers["anthropic-beta"], /server-side-fallback-2026-07-01/);
assert.equal(b.messages[0].content[0].cache_control.type, "ephemeral");
assert.match(b.messages[0].content[0].text, /Edit > Select All/); assert.doesNotMatch(b.messages[0].content[0].text, /תסמן/);
assert.match(b.messages[0].content[1].text, /User request: תסמן לי הכול/);
assert.ok(seen.headers["x-api-key"] === "test-key" || seen.headers.authorization === "Bearer test-key", "the key is sent as auth");
// a refusal is "unsupported", bad input is a 400, and the key never reaches the reply
reply = { stop: "refusal", action: {} };
r = await post({ text: "x", context: ctx }); assert.equal(r.json.kind, "unsupported");
r = await post({ text: "  " }); assert.equal(r.status, 400);
assert.doesNotMatch(JSON.stringify(r.json), /test-key/);
console.log("brain: all checks passed");
srv.close(); fake.close();
