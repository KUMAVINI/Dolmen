"use strict";
/* Kimberlite's first page: a conversation beside the ground its model comes up from.
   What the ground shows is read from api/state/stream; an answer is streamed from v1/chat/completions. */
const $ = id => document.getElementById(id), root = document.documentElement;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const isNum = v => typeof v === "number" && Number.isFinite(v), put = (e, text) => { if (e.textContent !== text) e.textContent = text; };
const whole = n => Math.round(n).toLocaleString(LANG), gb = bytes => (bytes / 2 ** 30).toFixed(1);
const API = window.BT_API_ORIGIN || "";                // set by the server when the client API has a port of its own
let S = null, link = "connecting", current = null, copied = 0;

/* ---- the key, kept as long as the tab; Basalt's console reads it from the same place ---- */
let typed = null;
const key = () => { if (typed !== null) return typed; try { return sessionStorage.getItem("basalt.key") || ""; } catch (_) { return ""; } };
const headers = more => ({ ...more, ...(key() ? { Authorization: `Bearer ${key()}` } : {}) });
function locked(on) {
  if (on === !$("lock").hidden) { if (on && key()) put($("lock").querySelector("p"), t("lockBad")); return; }
  $("lock").hidden = !on; $("start").hidden = on || talk.length > 0;
  if (on) { put($("lock").querySelector("p"), t(key() ? "lockBad" : "lockWhy")); $("lock").querySelector("input").focus(); }
}
$("lock").onsubmit = e => {
  e.preventDefault(); const k = $("lock").querySelector("input").value.trim(); if (!k) return;
  typed = k; try { sessionStorage.setItem("basalt.key", k); } catch (_) { /* kept for this page only */ }
  follow();
};

/* ---- the state of the engine ---- */
async function* events(response) {                     // the data of each event of a text/event-stream answer
  const reader = response.body.getReader(), utf8 = new TextDecoder(); let rest = "";
  try {
    for (;;) {
      const { value, done } = await reader.read(); if (done) return;
      const lines = (rest + utf8.decode(value, { stream: true })).split(/\r?\n/); rest = lines.pop();
      for (const l of lines) if (l.startsWith("data:")) yield l.slice(5).trim();
    }
  } finally { reader.cancel().catch(() => {}); }
}
let following = null;
async function follow() {
  following?.abort(); const own = following = new AbortController();
  while (!own.signal.aborted) {
    try {
      const r = await fetch("api/state/stream", { cache: "no-store", signal: own.signal, headers: headers() });
      if (r.status === 401) { link = "locked"; locked(true); return show(); }
      if (!r.ok) throw new Error(r.status);
      locked(false);
      for await (const d of events(r)) { if (!d) continue; S = JSON.parse(d); link = "live"; show(); }
    } catch (e) { if (own.signal.aborted) return; }
    link = "offline"; show();
    await new Promise(next => setTimeout(next, 2000));
  }
}
const models = () => (S && S.models) || [];
const chosen = () => { const m = models(), want = $("model").value || Keep.get("model"), shown = S && S.engine && S.engine.model; return m.find(x => x.id === want) || m.find(x => x.id === shown) || m[0]; };
const status = () => { const m = chosen(); return (m && m.status && m.status.value) || (link === "live" ? "loaded" : ""); };
const loadingNow = () => { const l = (S && S.live) || {}; return link === "live" && (l.state === "loading" || l.state === "starting" || status() === "loading"); };

// where the parts of the model are: how many each place holds, or how many bytes for a model without experts
function places() {
  const e = (S && S.engine) || {}, spill = e.spill;
  if (e.expert_total > 0) {
    const gpu = Math.min(e.expert_slots || 0, e.expert_total), ssd = spill ? spill.experts : 0;
    return { unit: "parts", all: e.expert_total, gpu, ram: gpu >= e.expert_total ? 0 : e.expert_total - ssd, ssd, each: ssd ? spill.bytes / ssd : 0 };
  }
  if (isNum(e.gpu_weight_bytes)) return { unit: "bytes", all: 0, gpu: e.gpu_weight_bytes, ram: e.host_weight_bytes || 0, ssd: spill ? spill.bytes : 0 };
  return null;
}
function beds() {
  const p = loadingNow() ? null : places(), hw = (S && S.hardware) || {}, card = (hw.gpus || [])[0] || {}, row = ((S && S.requests) || []).reduce((a, b) => !a || b.time > a.time ? b : a, null);
  const sum = p ? p.gpu + p.ram + p.ssd : 0; let moved = false;
  for (const id of ["gpu", "ram", "ssd"]) {
    const bed = $(id), there = !p || p[id] > 0, deep = p ? Math.max(.12, p[id] / sum) : id === "ssd" ? .6 : .2;
    if (bed.hidden === there) { bed.hidden = !there; moved = true; }
    if (Math.abs((+bed.style.getPropertyValue("--deep") || 0) - deep) > .01) { bed.style.setProperty("--deep", deep.toFixed(3)); moved = true; }
    put(bed.querySelector("h2"), t(id));
    put(bed.querySelector(".holds"), !p ? "" : p.unit === "bytes" ? t("holdsGb", { n: gb(p[id]) }) : id === "ssd" ? t("rest", { n: whole(p.ssd) }) : t(p[id] >= p.all ? "holdsAll" : "holds", { n: whole(p[id]) }));
  }
  const hit = p && p.unit === "parts" && row && isNum(row.hit_rate) ? { gpu: row.hit_rate, ssd: p.ssd ? row.ssd_share || 0 : 0 } : null;
  if (hit) hit.ram = Math.max(0, 1 - hit.gpu - hit.ssd);
  const now = { gpu: card.mem_total ? t("used", { a: gb(card.mem_used), b: gb(card.mem_total) }) : "", ram: hw.ram_total ? t("used", { a: gb(hw.ram_used), b: gb(hw.ram_total) }) : "", ssd: hw.disk_read_mb >= 50 ? t("readsNow", { n: (hw.disk_read_mb / 1000).toFixed(1) }) : "" };
  for (const id of ["gpu", "ram", "ssd"]) put($(id).querySelector(".now"), [hit ? t("share", { n: Math.round(hit[id] * 100) }) : "", now[id]].filter(Boolean).join("\n"));
  if (moved) Ground.paint();
  // stones rise as the parts do: the card's share is counted by the engine, the SSD's is what it reads now
  const slot = link === "live" && ((S && S.slots) || []).find(s => s.is_processing), rest = { gpu: 0, ram: 0, ssd: 0 };
  if (loadingNow()) return Ground.flow({ ...rest, ssd: 1 });
  if (!slot || !p) return Ground.flow(rest);
  if (p.unit === "bytes") return Ground.flow({ gpu: p.gpu / sum, ram: p.ram / sum, ssd: p.ssd / sum });
  const h = slot.hit; if (!h || !isNum(h.vram)) return Ground.flow({ ...rest, gpu: 1 });
  const ssd = p.ssd && h.lookups_s ? Math.min(1 - h.vram, (hw.disk_read_mb || 0) * 1e6 / p.each / h.lookups_s) : 0;
  Ground.flow({ gpu: h.vram, ram: Math.max(0, 1 - h.vram - ssd), ssd });
}
function stateLine() {
  const m = chosen(), name = m ? m.id : "", load = S && S.live && S.live.load, slot = ((S && S.slots) || []).find(s => s.is_processing);
  if (link !== "live") return t(link === "offline" ? "offline" : link === "locked" ? "lock" : "connecting");
  if (loadingNow()) return !name ? t("starting") : load && isNum(load.percent) ? t("loadingPct", { model: name, n: load.percent }) : t("loading", { model: name });
  if (status() !== "loaded") return t("asleep", { model: name });
  return name + "\n" + (slot && slot.tok_s > 0 ? t("speed", { n: slot.tok_s.toFixed(1) }) : slot ? t("reading") : t("ready"));
}
function show() {
  put($("state"), stateLine()); beds();
  const list = models(), pick = $("model"), ids = list.map(m => m.id).join("\n");
  pick.hidden = list.length < 2;
  if (pick.dataset.ids !== ids) { const was = chosen(); pick.dataset.ids = ids; pick.replaceChildren(...list.map(m => new Option(m.id, m.id))); if (was) pick.value = was.id; }
  const name = (chosen() || {}).id || "", wait = link !== "live" || loadingNow();
  put($("start").querySelector("h2"), wait ? t(link === "live" ? "startWait" : link === "offline" ? "offline" : "connecting") : t("startReady", { model: name }));
  $("send").disabled = !current && (wait || !$("ask").querySelector("textarea").value.trim());
  put($("send"), t(current ? "stop" : "send"));
  // a model that names its levels of thinking without "none" always thinks: the box then asks for more of it, not for any
  const levels = ((chosen() || {}).reasoning || {}).supported_efforts || [];
  put($("think").nextElementSibling, t(levels.length && !levels.includes("none") ? "longer" : "think"));
}

/* ---- the text of an answer: Markdown to elements. Everything from the model goes in as text, never as HTML ---- */
function inline(into, text) {
  const parts = /(`+)(.+?)\1|\*\*(.+?)\*\*|\*([^\s*][^*]*?)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gs; let at = 0;
  for (const m of text.matchAll(parts)) {
    into.append(text.slice(at, m.index)); at = m.index + m[0].length;
    if (m[2] != null) into.append(el("code", "", m[2].trim()));
    else if (m[5] != null) { const a = el("a", "", m[5]); a.href = m[6]; a.target = "_blank"; a.rel = "noopener noreferrer"; into.append(a); }
    else { const b = el(m[3] != null ? "strong" : "em"); inline(b, m[3] ?? m[4]); into.append(b); }
  }
  into.append(text.slice(at)); return into;
}
function markdown(text) {
  const out = document.createDocumentFragment(), lines = text.split("\n"), item = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/, bar = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
  const cells = l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
  for (let i = 0; i < lines.length;) {
    const l = lines[i], fence = l.match(/^\s*(```+|~~~+)/), head = l.match(/^#{1,6}\s+(.*)$/), li = l.match(item);
    if (!l.trim()) i++;
    else if (fence) { const code = []; for (i++; i < lines.length && !lines[i].trim().startsWith(fence[1]); i++) code.push(lines[i]); i++; const pre = el("pre"); pre.append(el("code", "", code.join("\n"))); out.append(pre); }
    else if (head) { out.append(inline(el("h4"), head[1])); i++; }
    else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) i++;
    else if (l.startsWith(">")) { const q = []; for (; i < lines.length && lines[i].startsWith(">"); i++) q.push(lines[i].replace(/^>\s?/, "")); const b = el("blockquote"); b.append(markdown(q.join("\n"))); out.append(b); }
    else if (l.includes("|") && i + 1 < lines.length && bar.test(lines[i + 1]) && lines[i + 1].includes("-")) {
      const table = el("table"), row = (tag, line) => { const tr = el("tr"); for (const c of cells(line)) tr.append(inline(el(tag), c)); table.append(tr); };
      row("th", l); for (i += 2; i < lines.length && lines[i].includes("|"); i++) row("td", lines[i]); out.append(table);
    } else if (li) {
      const list = el(/\d/.test(li[2]) ? "ol" : "ul"), deep = li[1].length; if (/\d/.test(li[2])) list.start = parseInt(li[2], 10);
      while (i < lines.length) {                       // an item takes the deeper lines below it as its own text
        const m = lines[i].match(item); if (!m || m[1].length > deep + 1 || m[1].length < deep || /\d/.test(m[2]) !== /\d/.test(li[2])) break;
        const inner = []; for (i++; i < lines.length && (/^\s{2,}\S/.test(lines[i]) && lines[i].search(/\S/) > deep || !lines[i].trim() && /^\s{2,}\S/.test(lines[i + 1] || "")); i++) inner.push(lines[i].slice(Math.min(deep + 2, lines[i].search(/\S|$/))));
        const e = inline(el("li"), m[3]); if (inner.some(x => x.trim())) e.append(markdown(inner.join("\n"))); list.append(e);
        while (i + 1 < lines.length && !lines[i].trim() && item.test(lines[i + 1])) i++;
      }
      out.append(list);
    } else { const p = []; for (; i < lines.length && lines[i].trim() && !(p.length && (item.test(lines[i]) || /^(#{1,6}\s|\s*```|>)/.test(lines[i]))); i++) p.push(lines[i]); out.append(inline(el("p"), p.join("\n"))); }
  }
  return out;
}

/* ---- the conversation: kept for this tab only ---- */
let talk = []; try { talk = JSON.parse(sessionStorage.getItem("kimberlite.talk")) || []; } catch (_) { /* a new one */ }
const save = () => { try { sessionStorage.setItem("kimberlite.talk", JSON.stringify(talk, (k, v) => k === "view" ? undefined : v)); } catch (_) { /* too long, or a private window */ } };
const scroller = () => matchMedia("(max-width: 800px)").matches ? document.scrollingElement : $("talk");
function draw(turn) {
  const a = turn.view || (turn.view = el("article")), s = scroller(), low = s.scrollHeight - s.scrollTop - s.clientHeight < 90;
  if (!a.firstChild) { a.append(el("h3", "", turn.ask), el("details"), el("div", "answer"), el("p", "foot")); a.children[1].append(el("summary"), el("div")); }
  const [, thoughts, answer, foot] = a.children, busy = current && current.turn === turn;
  thoughts.hidden = !turn.thought;
  if (turn.thought) { put(thoughts.firstChild, busy && !turn.answer ? t("thinking") : t("thought", { n: Math.max(1, Math.round(turn.thoughtS || 0)) })); put(thoughts.lastChild, turn.thought.trim()); }
  answer.replaceChildren(markdown(turn.answer || ""));
  foot.className = turn.error ? "foot bad" : "foot"; const notes = [];
  if (turn.error) notes.push(t("failed", { why: turn.error }));
  else if (busy) notes.push(t(turn.answer ? "writing" : turn.thought ? "thinking" : "reading"));
  else {
    if (turn.end === "stop") notes.push(t("stopped")); if (turn.end === "length") notes.push(t("cut"));
    if (turn.speed) notes.push(t("speed", { n: turn.speed.toFixed(1) })); if (turn.tokens) notes.push(t("foot", { n: whole(turn.tokens) })); if (turn.took) notes.push(t("took", { n: turn.took < 10 ? turn.took.toFixed(1) : whole(turn.took) }));
  }
  const skip = busy && turn.thought && !turn.answer && turn.id && !turn.skipped;
  if (foot.dataset.now !== notes.join("|") + skip) {   // redrawn only on a change, so the button stays under the pointer
    foot.dataset.now = notes.join("|") + skip; foot.replaceChildren(...notes.map(n => el("span", "", n)));
    if (skip) { const b = el("button", "plain", t("skip")); b.type = "button"; b.onclick = () => { turn.skipped = true; draw(turn); answerNow(turn.id); }; foot.append(b); }
  }
  if (!a.isConnected) $("log").append(a);
  if (low || !turn.answer && busy) s.scrollTop = s.scrollHeight;
}
// the engine ends its thinking and goes on to the answer; refused when it has begun one already, and then nothing is left to do
const answerNow = id => fetch(API + "v1/answer_now", { method: "POST", headers: headers({ "Content-Type": "application/json" }), body: JSON.stringify({ request_id: id }) }).catch(() => {});
async function ask(text) {
  const turn = { ask: text, thought: "", answer: "" }, stop = new AbortController(), think = $("think").checked, model = (chosen() || {}).id; talk.push(turn);
  const messages = talk.flatMap(x => x === turn ? [{ role: "user", content: x.ask }] : x.answer ? [{ role: "user", content: x.ask }, { role: "assistant", content: x.answer }] : []);
  current = { turn, stop }; $("start").hidden = true; $("fresh").hidden = false; draw(turn); show();
  const began = performance.now(); let first = 0, waiting = 0;
  const later = () => { if (!waiting) waiting = setTimeout(() => { waiting = 0; if (current && current.turn === turn) draw(turn); }, 90); };
  try {
    const body = { model, messages, stream: true, stream_options: { include_usage: true }, chat_template_kwargs: { enable_thinking: think }, ...(think ? {} : { reasoning_effort: "none" }) };
    const r = await fetch(API + "v1/chat/completions", { method: "POST", signal: stop.signal, headers: headers({ "Content-Type": "application/json" }), body: JSON.stringify(body) });
    if (r.status === 401) locked(true);
    if (!r.ok) { const e = await r.json().catch(() => null); throw new Error((e && e.error && e.error.message) || `HTTP ${r.status}`); }
    for await (const d of events(r)) {
      if (!d || d === "[DONE]") continue;
      const c = JSON.parse(d); if (c.error) throw new Error(c.error.message || String(c.error));
      turn.id = c.id || turn.id; const choice = (c.choices || [])[0], delta = (choice && choice.delta) || {}, thought = delta.reasoning_content || delta.reasoning || "";
      if (c.usage) turn.tokens = c.usage.completion_tokens; if (c.timings) turn.speed = c.timings.predicted_per_second;
      if (choice && choice.finish_reason === "length") turn.end = "length";
      if (thought || delta.content) first = first || performance.now();
      if (thought) { turn.thought += thought; turn.thoughtS = (performance.now() - first) / 1000; }
      if (delta.content) turn.answer += delta.content;
      if (thought || delta.content) later();
    }
  } catch (e) { if (stop.signal.aborted) turn.end = "stop"; else turn.error = e.message; }
  clearTimeout(waiting); turn.took = (performance.now() - began) / 1000; current = null; draw(turn); show();
  if (talk.includes(turn)) save();
}

/* ---- the controls ---- */
const box = $("ask").querySelector("textarea"), grow = () => { box.style.height = "auto"; box.style.height = box.scrollHeight + "px"; };
box.oninput = () => { grow(); show(); };
box.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); if (!current) $("ask").requestSubmit(); } };   // 229: a Korean syllable is still being put together
$("ask").onsubmit = e => {
  e.preventDefault(); if (current) return current.stop.abort();
  const text = box.value.trim(); if (!text || $("send").disabled) return;
  box.value = ""; grow(); ask(text);
};
$("fresh").onclick = () => { if (current) current.stop.abort(); talk = []; save(); $("log").replaceChildren(); $("start").hidden = false; $("fresh").hidden = true; box.focus(); show(); };
$("think").checked = Keep.get("think") !== "0"; $("think").onchange = () => Keep.set("think", $("think").checked ? "1" : "0");
$("model").onchange = () => { Keep.set("model", $("model").value); show(); };
$("copy").onclick = async () => { try { await navigator.clipboard.writeText($("addr").textContent); } catch (_) { getSelection().selectAllChildren($("addr")); return; } put($("copy"), t("copied")); clearTimeout(copied); copied = setTimeout(() => put($("copy"), t("copy")), 1600); };
$("lang").onclick = () => { LANG = LANG === "ko" ? "en" : "ko"; Keep.set("lang", LANG); words(); };
const night = matchMedia("(prefers-color-scheme: dark)"), dark = () => (Keep.get("light") || (night.matches ? "dark" : "light")) === "dark";
const light = () => { root.dataset.light = dark() ? "dark" : "light"; put($("light"), t(dark() ? "light" : "dark")); Ground.paint(); };
$("light").onclick = () => { Keep.set("light", dark() ? "light" : "dark"); light(); }; night.onchange = light;

function words() {
  root.lang = LANG; const here = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), lock = $("lock");
  put($("hint"), here ? t("hint") : t("hintAway", { host: location.hostname })); put($("addr-label"), t("addr")); put($("addr"), new URL("v1", API || document.baseURI).href); put($("copy"), t("copy"));
  box.placeholder = t("place"); box.setAttribute("aria-label", t("place")); $("model").setAttribute("aria-label", t("choose"));
  put($("fresh"), t("fresh")); put($("console"), t("console")); put($("lang"), t("other"));
  put(lock.querySelector("h2"), t("lock")); put(lock.querySelector("p"), t("lockWhy")); put(lock.querySelector("button"), t("open")); lock.querySelector("input").setAttribute("aria-label", t("key"));
  talk.forEach(draw); light(); show();
}
$("start").hidden = talk.length > 0; $("fresh").hidden = !talk.length;
words(); follow(); box.focus();
