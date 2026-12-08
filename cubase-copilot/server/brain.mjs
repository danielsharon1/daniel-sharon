// Copilot brain: the understanding service behind Cubase Copilot (hybrid design, Daniel 2026-12-08).
// The plug-in runs everything it understands itself, offline. Only a request its local engine didn't understand comes
// here, with what the plug-in discovered on that computer (Cubase's menu, the installed plug-ins, the tracks). The
// model picks one action from that; the plug-in checks it, runs it and verifies it in Cubase.
// The API key lives only here, never in the plug-in.
import http from "node:http";
import Anthropic from "@anthropic-ai/sdk";

const MODEL = process.env.BRAIN_MODEL || "claude-opus-5-5";
const PORT = +(process.env.PORT || 8787);
const MAX_BODY = 600_000;   // a full Cubase menu is ~60 KB; anything far larger is not a request from the plug-in

// One action, always this shape (structured output): unused fields are "" or [].
export const ACTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "command", "menu_path", "question", "options", "say"],
  properties: {
    kind: { type: "string", enum: ["command", "menu", "ask", "guide", "unsupported"] },
    command: { type: "string", description: "kind=command: one request in the plug-in's command language" },
    menu_path: { type: "string", description: "kind=menu: a path copied exactly from the menu list" },
    question: { type: "string", description: "kind=ask: a short question in the user's language" },
    options: {
      type: "array", description: "kind=ask: 2-5 answers, each a command or menu path to run if chosen",
      items: { type: "object", additionalProperties: false, required: ["label", "command", "menu_path"],
        properties: { label: { type: "string" }, command: { type: "string" }, menu_path: { type: "string" } } },
    },
    say: { type: "string", description: "One short sentence for the user, in the user's language" },
  },
};

export const SYSTEM = `You are the understanding layer of Cubase Copilot, an assistant inside Steinberg Cubase that acts on behalf of a music producer. The user writes or speaks in Hebrew or English. A local engine already handled every request it understands; you get only the ones it did not. Choose exactly one action:

- "command": rewrite the request in the local engine's command language (examples below). Use this for tracks, mixing, plug-ins, transport, tempo and anything the examples cover. Keep channel and plug-in names exactly as listed in the context. Several steps may be joined with " ואז " (Hebrew "and then").
- "menu": run one Cubase menu item. menu_path must be copied character for character from the menu list in the context; never invent a path.
- "ask": the request is ambiguous (which track, which of several menu items). Ask one short question; each option carries the command or menu_path to run.
- "guide": Cubase can do it but only by hand (a dialog's settings, hardware setup). Say where it is in one or two short sentences.
- "unsupported": nothing in Cubase does this, or it is not a request about the music project.

Never choose an action that deletes, closes or overwrites something the user did not clearly ask to remove. Do not guess a track: ask. Write "say" and "question" in the language the user wrote in. Be brief.

The local engine's command language (Hebrew; numbers in digits):
אילו ערוצים יש? | תנמיך את הבס ב-3 | תגביר את ערוץ 2 ב-6 | תשים את הווליום של ערוץ 2 על מינוס 10 | תשתיק את הקיק | תבטל מיוט לקיק | סולו לווקאל | תזיז את הפד שמאלה 30 | תשים רוורב על הווקאל | תשים Valhalla Room על ערוץ 3 | תסיר את הרוורב מהווקאל | תפתח Serum | תפתח ערוץ אפקט עם RoomWorks | תפתח ערוץ אודיו בשם Vocal 2 | תפתח 3 ערוצי מידי | תמחק את ערוץ 4 | תשנה את השם של ערוץ 1 ל-Kick | תשכפל את הבס | תדליק הקלטה לערוץ 3 | תשלח את הפד לריוורב ב-6- | תנגן | עצור | תקליט | תחזור להתחלה | טמפו 140 | תדליק מטרונום | תדליק לופ | תפתח את המיקסר | תסגור את המיקסר | תפתח את החלון של Serum | תשנה ב-Serum את Cutoff ל-40% | תטען פריסט Init ב-Serum | בטל`;

const client = new Anthropic();

// The request body from the plug-in: { text, lang, context: { menu: [path], instruments: [name], effects: [name], channels: [label], selected } }
export function buildRequest(body) {
  const c = body.context || {};
  // stable per computer (cached): the menu and the installed plug-ins; volatile: the tracks and the request
  const stable = `Cubase menu items (exact paths):\n${(c.menu || []).join("\n")}\n\nInstalled instruments: ${(c.instruments || []).join(", ")}\nInstalled effects: ${(c.effects || []).join(", ")}`;
  const now = `Tracks now (number. name): ${(c.channels || []).join(" | ") || "none"}${c.selected ? `\nSelected track: ${c.selected}` : ""}\n\nUser request: ${String(body.text || "").slice(0, 500)}`;
  return {
    model: MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    output_config: { effort: "low", format: { type: "json_schema", schema: ACTION_SCHEMA } },
    messages: [{ role: "user", content: [
      { type: "text", text: stable, cache_control: { type: "ephemeral" } },
      { type: "text", text: now },
    ] }],
  };
}

export async function understand(body, api = client) {
  const res = await api.beta.messages.create(buildRequest(body));
  if (res.stop_reason === "refusal") return { kind: "unsupported", command: "", menu_path: "", question: "", options: [], say: "" };
  const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  const action = JSON.parse(text);
  return { ...action, usage: { input: res.usage.input_tokens, cached: res.usage.cache_read_input_tokens || 0, output: res.usage.output_tokens } };
}

function send(res, code, obj) {
  res.writeHead(code, { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST, OPTIONS" });
  res.end(JSON.stringify(obj));
}

export function createServer(api = client) {
  return http.createServer((req, res) => {
    if (req.method === "OPTIONS") return send(res, 204, {});
    if (req.method !== "POST" || req.url !== "/v1/understand") return send(res, 404, { error: "not found" });
    let size = 0; const chunks = [];
    req.on("data", (d) => { size += d.length; if (size > MAX_BODY) { send(res, 413, { error: "too large" }); req.destroy(); } else chunks.push(d); });
    req.on("end", async () => {
      if (res.writableEnded) return;
      let body; try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return send(res, 400, { error: "bad json" }); }
      if (!body || typeof body.text !== "string" || !body.text.trim()) return send(res, 400, { error: "no text" });
      try { send(res, 200, await understand(body, api)); }
      catch (e) {
        // typed SDK errors: the plug-in only needs to know it can't use the brain now
        const status = e instanceof Anthropic.APIError ? e.status || 502 : 500;
        console.error("understand failed:", e.message);
        send(res, status === 429 ? 429 : 502, { error: "brain unavailable" });
      }
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) createServer().listen(PORT, () => console.log(`copilot brain on :${PORT} (${MODEL})`));
