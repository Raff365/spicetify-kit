// Drum Lab: Spotify beat/section analysis for timing + a local Ollama model that writes the groove for each section.
// The grooves are the model's best guess for the song and style, not transcribed from the audio (Spotify audio can't be read).
const DL = Spicetify.React, dh = DL.createElement;
const DL_OLLAMA = "http://localhost:11434";
const DL_ROWS = [["crash", "Crash"], ["ride", "Ride"], ["bell", "Bell"], ["openhat", "Open hat"], ["hihat", "Hi-hat"], ["tom", "Hi tom"], ["floor", "Floor tom"], ["snare", "Snare"], ["kick", "Kick"]];
const dlGet = (k, d) => { try { return JSON.parse(Spicetify.LocalStorage.get(k)) ?? d; } catch { return d; } };
const dlSet = (k, v) => Spicetify.LocalStorage.set(k, JSON.stringify(v));
// Saved songs live in IndexedDB: Spotify does not keep window.localStorage across restarts reliably.
// Songs saved to localStorage by older versions are copied over on first open.
const dlReq = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const dlDb = new Promise((res, rej) => { const r = indexedDB.open("drum-lab", 1); r.onupgradeneeded = () => r.result.createObjectStore("songs"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })
  .then((db) => new Promise((res) => {
    const tx = db.transaction("songs", "readwrite"), st = tx.objectStore("songs");
    for (const k of Object.keys(localStorage)) if (k.startsWith("drumlab:spotify:")) { const g = dlGet(k, null); if (g) st.add(g, k.slice(8)).onerror = (e) => { e.preventDefault(); e.stopPropagation(); }; }
    tx.oncomplete = tx.onerror = tx.onabort = () => res(db);
  }));
const dlSongGet = async (uri) => dlReq((await dlDb).transaction("songs").objectStore("songs").get(uri));
const dlSongPut = async (uri, g) => dlReq((await dlDb).transaction("songs", "readwrite").objectStore("songs").put(g, uri));
async function dlSongAll() {
  const st = (await dlDb).transaction("songs").objectStore("songs"), [keys, vals] = await Promise.all([dlReq(st.getAllKeys()), dlReq(st.getAll())]);
  return keys.map((uri, i) => ({ uri, g: vals[i] }));
}
const dlFmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const DL_KEYS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// Binary search: last index with arr[i].start <= t.
function dlIdx(arr, t) { let lo = 0, hi = (arr?.length || 0) - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m].start <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }

async function dlAnalysis(uri) {
  try { const a = await Spicetify.getAudioData(uri); return a?.track ? a : null; } catch { return null; }
}

// Groove library (one bar of 16ths in 4/4). The model picks a groove + variations per section and the code builds the
// exact pattern, because small local models are bad at writing step strings but good at choosing labels.
const DL_GROOVES = {
  rock8: { desc: "straight 8th rock", hihat: "x-x-x-x-x-x-x-x-", snare: "----X-------X---", kick: "X-----x-X-------" },
  basic: { desc: "basic rock: kick on 1 and 3", hihat: "x-x-x-x-x-x-x-x-", snare: "----X-------X---", kick: "X-------X-------" },
  pop: { desc: "pop/rock with busier kick", hihat: "x-x-x-x-x-x-x-x-", snare: "----X-------X---", kick: "X------xX-x-----" },
  sixteenths: { desc: "driving 16th hats", hihat: "xxxxxxxxxxxxxxxx", snare: "----X-------X---", kick: "X-----x-X-----x-" },
  fouronfloor: { desc: "four on the floor dance/disco", hihat: "x---x---x---x---", openhat: "--x---x---x---x-", snare: "----X-------X---", kick: "X---X---X---X---" },
  halftime: { desc: "half-time, snare on beat 3", hihat: "x-x-x-x-x-x-x-x-", snare: "--------X-------", kick: "X-------------x-" },
  punk: { desc: "fast punk 2-step", hihat: "x-x-x-x-x-x-x-x-", snare: "--X---X---X---X-", kick: "X---X---X---X---" },
  funk: { desc: "funk with ghost notes", hihat: "xxxxxxxxxxxxxxxx", snare: "-o--X--o-o--X--o", kick: "X-x----x--x-----" },
  hiphop: { desc: "boom-bap hip-hop", hihat: "x-x-x-x-x-x-x-x-", snare: "----X-------X---", kick: "X------xX-x-----" },
  trap: { desc: "trap: rolling hats, half-time snare", hihat: "xxxxxxxxx-x-xxxx", snare: "--------X-------", kick: "X------x--x-----" },
  breakbeat: { desc: "breakbeat / drum and bass feel", hihat: "x-x-x-x-x-x-x-x-", snare: "----X--o-o--X---", kick: "X-X-------X-----" },
  onedrop: { desc: "reggae one-drop", hihat: "x-x-x-x-x-x-x-x-", snare: "--------X-------", kick: "--------X-------" },
  motorik: { desc: "motorik / krautrock pulse", hihat: "x-x-x-x-x-x-x-x-", snare: "----X-------X---", kick: "X-x-----X-x-----" },
  jazz: { desc: "swing ride, feathered kick", ride: "x---x--xx---x--x", hihat: "----x-------x---", snare: "-------o------o-", kick: "o-------o-------" },
  metal: { desc: "double-kick metal", ride: "x---x---x---x---", snare: "----X-------X---", kick: "xxxxxxxxxxxxxxxx" },
  tomgroove: { desc: "tribal tom groove", tom: "----x-------x---", floor: "X--x--x-X--x--x-", kick: "X-------X-------" },
  hatsonly: { desc: "sparse: hi-hat only", hihat: "x-x-x-x-x-x-x-x-" },
  kickpulse: { desc: "sparse: kick pulse only", kick: "X---X---X---X---" },
  silent: { desc: "drums out", },
};
function dlBuild(p, beats) {
  const steps = beats * 4, blank = "-".repeat(steps), set = (s, i, c) => (i < 0 || i >= s.length ? s : s.slice(0, i) + c + s.slice(i + 1));
  let pat = Object.fromEntries(DL_ROWS.map(([k]) => [k, blank]));
  const g = DL_GROOVES[p.groove] || DL_GROOVES.rock8;
  if (beats === 4) for (const [k] of DL_ROWS) pat[k] = g[k] || blank;
  else if (p.groove !== "silent") { // other meters: 8th hats, kick on 1, snare on the middle/last beats
    for (let i = 0; i < steps; i += 2) pat.hihat = set(pat.hihat, i, "x");
    pat.kick = set(pat.kick, 0, "X"); if (beats >= 5) pat.kick = set(pat.kick, Math.floor(beats / 2) * 4 + 4, "x");
    for (let b = 1; b < beats; b++) if (beats === 3 ? b > 0 : b % 2 === 1) pat.snare = set(pat.snare, b * 4, beats === 3 ? "x" : "X");
  }
  const keeper = p.timekeeper;
  if (keeper && keeper !== "hihat" && /[xXo]/.test(pat.hihat) && !g.ride) {
    pat[keeper] = pat.hihat.replace(/X/g, "x"); pat.hihat = keeper === "ride" ? pat.hihat.replace(/[xX]/g, (c, i) => (i % 8 === 4 ? "x" : "-")) : blank;
  }
  // Bell (ride bell / cowbell) replaces the ride on the steps it plays.
  const bell = { quarter_notes: "x---", offbeats: "--x-", eighths: "x-x-" }[p.bell];
  if (bell && p.groove !== "silent") { pat.bell = bell.repeat(beats); pat.ride = [...pat.ride].map((c, i) => (pat.bell[i] === "x" ? "-" : c)).join(""); }
  if (p.open_hat_end) { pat.openhat = set(pat.openhat, steps - 2, "x"); pat.hihat = set(pat.hihat, steps - 2, "-"); }
  if (p.ghost_notes) pat.snare = dlGhost(pat.snare);
  return pat;
}
// Quiet snare ghosts on the "a" of each beat where the snare is free.
function dlGhost(sn) {
  for (let i = 3; i < sn.length; i += 4) if (sn[i] === "-" && sn[i - 2] === "-" && sn[i + 1] !== "o") sn = sn.slice(0, i) + "o" + sn.slice(i + 1);
  return sn;
}
const DL_GHOSTY = ["rock8", "basic", "pop", "sixteenths", "halftime", "hiphop", "breakbeat", "funk"];

// Fill bar: the groove with its last beat (or last two) replaced by a fill. Written as rows over the fill's 16ths.
const DL_FILLS = {
  snare16: { desc: "four 16ths on the snare", len: 4, snare: "xxxX" },
  toms_down: { desc: "down the toms", len: 4, tom: "xx--", floor: "--xX" },
  snare_toms: { desc: "snare, snare, tom, floor", len: 4, snare: "xx--", tom: "--x-", floor: "---X" },
  around_kit: { desc: "two-beat roll around the kit", len: 8, snare: "xxxx----", tom: "----xx--", floor: "------xX" },
  kick_snare: { desc: "kick and snare trading 16ths", len: 4, kick: "x-x-", snare: "-x-X" },
  big_roll: { desc: "two-beat snare roll building up", len: 8, snare: "x-x-xxxX" },
  stop: { desc: "everything stops for a beat", len: 4 },
};
function dlFill(base, style) {
  const f = DL_FILLS[style] || DL_FILLS.snare_toms, n = base.kick.length, at = n - f.len, pat = {};
  for (const k in base) pat[k] = base[k].slice(0, at) + (f[k] || "-".repeat(f.len));
  return pat;
}
const DL_EVERY = { section_start: 0, every_bar: 1, every_2_bars: 2, every_4_bars: 4, every_8_bars: 8, end_of_section: 0 };
// One hit on beat k, 16th s: the part's groove, a crash at section starts (and every N bars), a fill at section ends (and every N bars).
function dlChar(part, b, st, row) {
  const fe = DL_EVERY[part.fills_at], ce = DL_EVERY[part.crashes];
  const fill = part.fillPat && part.fills_at !== "none" && (b.barInSec === b.barsInSec - 1 || (fe && (b.barInSec + 1) % fe === 0));
  if (row === "crash" && st === 0 && part.crashes && part.crashes !== "none" && (b.barInSec === 0 || (ce && b.barInSec % ce === 0))) return "X";
  return (fill ? part.fillPat : part.pattern)[row]?.[st];
}

function dlSchema() {
  return { type: "object", required: ["genre", "feel", "bpm", "difficulty", "parts", "map", "fills", "tips"], properties: {
    genre: { type: "string" }, feel: { type: "string" }, bpm: { type: "number" }, difficulty: { type: "integer" },
    parts: { type: "array", items: { type: "object", required: ["name", "groove", "timekeeper", "crashes", "fills_at", "fill_style", "bell", "open_hat_end", "ghost_notes", "notes"], properties: {
      name: { type: "string" }, groove: { type: "string", enum: Object.keys(DL_GROOVES) }, timekeeper: { type: "string", enum: ["hihat", "openhat", "ride"] },
      crashes: { type: "string", enum: ["none", "section_start", "every_8_bars", "every_4_bars", "every_2_bars", "every_bar"] },
      fills_at: { type: "string", enum: ["none", "end_of_section", "every_8_bars", "every_4_bars", "every_2_bars"] },
      fill_style: { type: "string", enum: Object.keys(DL_FILLS) },
      bell: { type: "string", enum: ["none", "quarter_notes", "offbeats", "eighths"] },
      open_hat_end: { type: "boolean" }, ghost_notes: { type: "boolean" }, notes: { type: "string" } } } },
    map: { type: "array", items: { type: "string" } }, fills: { type: "string" }, tips: { type: "array", items: { type: "string" } } } };
}

// The 8B model tends to say "no fills" everywhere and crash all the time. Real drummers almost always fill into the next
// section and crash coming out of it, and keep quiet parts calmer, so fix those defaults.
function dlTidy(p, genre = "") {
  const sparse = ["silent", "hatsonly", "kickpulse"].includes(p.groove), quiet = /intro|verse/i.test(p.name);
  const q = { ...p };
  if (!sparse && (!q.fills_at || q.fills_at === "none")) q.fills_at = "end_of_section";
  if (!DL_FILLS[q.fill_style] || q.fill_style === "stop") q.fill_style = quiet ? "snare_toms" : "toms_down";
  if (!sparse && (!q.crashes || q.crashes === "none") && !/intro/i.test(q.name)) q.crashes = "section_start";
  if (quiet && /every/.test(q.crashes || "")) q.crashes = "section_start";
  if (/chorus/i.test(q.name) && !/pre/i.test(q.name) && q.crashes === "section_start") q.crashes = "every_4_bars";
  if (!["hihat", "openhat", "ride"].includes(q.timekeeper)) q.timekeeper = "hihat";
  // The model rarely opens up; loud rock choruses usually move to a washy open hat.
  if (/chorus/i.test(q.name) && !/pre/i.test(q.name) && q.timekeeper === "hihat" && /rock|alt|indie|grunge|punk|emo|metal/i.test(genre) && !sparse) q.timekeeper = "openhat";
  // The model almost never asks for ghosts; backbeat grooves outside intros/outros get them unless the genre is metal/punk/electronic.
  if (DL_GHOSTY.includes(q.groove) && !/intro|outro/i.test(q.name) && !/metal|punk|edm|electro|techno|house|trance/i.test(genre)) q.ghost_notes = true;
  return q;
}
// Saved songs from before ghost defaults: add ghosts to their stored patterns once.
function dlUpgrade(g) {
  if (!g || g.ghosts) return g;
  g.parts = (g.parts || []).map((p) => {
    const q = dlTidy(p, g.genre);
    if (!q.ghost_notes || p.ghost_notes) return p;
    const pattern = { ...p.pattern, snare: dlGhost(p.pattern.snare) };
    return { ...p, ghost_notes: true, pattern, fillPat: p.fillPat && dlFill(pattern, p.fill_style) };
  });
  g.ghosts = 1;
  return g;
}

// One library song as a short line for the prompt.
const dlExample = (s) => `${s.artist} - ${s.title} (${s.genre}, ${s.bpm} BPM): ` + s.parts.map((p) =>
  `${p.name} ${p.groove} ${p.timekeeper}${p.bell !== "none" ? ` bell ${p.bell}` : ""}${p.ghost_notes ? " ghosts" : ""} crash ${p.crashes}`).join("; ");
// Reference songs for an unknown song: the same artist first, then the closest tempos.
function dlExamples(meta, bpm, skip) {
  const pool = DL_SONGS.filter((s) => s !== skip), a = dlNorm(meta.artist);
  const same = pool.filter((s) => a && (a.includes(dlNorm(s.artist)) || dlNorm(s.artist).includes(a))).slice(0, 3);
  const near = bpm ? pool.filter((s) => !same.includes(s)).sort((x, y) => Math.abs(x.bpm - bpm) - Math.abs(y.bpm - bpm)).slice(0, 6 - same.length) : [];
  return [...same, ...near];
}
// Section map without the model: first/last to Intro/Outro, loud sections to the chorus (or last part), quiet ones to the verse.
function dlGuessMap(parts, an) {
  const secs = an?.sections || [], names = parts.map((p) => p.name), find = (re) => names.find((n) => re.test(n));
  if (!secs.length) return names;
  const mid = secs.map((x) => x.loudness).sort((x, y) => x - y)[secs.length >> 1];
  const loud = find(/^chorus/i) || names[names.length - 1], quiet = find(/verse/i) || names.find((n) => !/intro|outro/i.test(n)) || names[0];
  return secs.map((x, i) => (i === 0 && find(/intro/i)) || (i === secs.length - 1 && find(/outro/i)) || (x.loudness >= mid ? loud : quiet));
}

// A song in the library: its parts are known, so the model only maps them to Spotify's sections and writes the notes.
async function dlKnownGroove(model, meta, an, song) {
  const beats = an?.track?.time_signature || 4, steps = beats * 4, names = song.parts.map((p) => p.name);
  const secs = (an?.sections || []).map((s, i) => `${i + 1}. ${dlFmt(s.start)}-${dlFmt(s.start + s.duration)} loudness ${s.loudness.toFixed(1)} dB`).join("\n");
  const g = { genre: song.genre, bpm: song.bpm, feel: DL_GROOVES[song.parts.find((p) => p.groove !== "silent")?.groove || "rock8"].desc, difficulty: 2, fills: "", tips: [], map: null, known: true };
  let notes = [];
  try {
    const user = `Song: "${meta.title}" by ${meta.artist}. Its drum parts are known: ${dlExample(song)}.
${secs ? `Sections Spotify detected (louder usually means chorus):\n${secs}\nmap: exactly ${an.sections.length} entries, the part name for each section in order.` : "map: the order the parts are played in."}
notes: one or two sentences per part, in this order: ${names.join(", ")}, on what the drums do there in this song.
fills: one or two sentences on the song's typical fills. tips: 3 short practice tips. difficulty 1-5. feel: e.g. "straight 8ths rock".`;
    const r = await fetch(DL_OLLAMA + "/api/chat", { method: "POST", body: JSON.stringify({
      model, stream: false, think: false, options: { temperature: 0.4, num_ctx: 4096 },
      format: { type: "object", required: ["map", "notes", "fills", "tips", "difficulty", "feel"], properties: {
        map: { type: "array", items: { type: "string", enum: names } }, notes: { type: "array", items: { type: "string" } },
        fills: { type: "string" }, tips: { type: "array", items: { type: "string" } }, difficulty: { type: "integer" }, feel: { type: "string" } } },
      messages: [{ role: "system", content: "You are a session drummer. Reply with JSON only." }, { role: "user", content: user }] }) });
    if (r.ok) { const o = JSON.parse((await r.json()).message.content); notes = o.notes || []; delete o.notes; Object.assign(g, o); }
  } catch {}
  if (!Array.isArray(g.map) || (an?.sections?.length && g.map.length !== an.sections.length)) g.map = dlGuessMap(song.parts, an);
  g.parts = song.parts.map((p, i) => {
    const q = { ...p, notes: notes[i] || "", fill_style: /intro|verse/i.test(p.name) ? "snare_toms" : "toms_down" }, pattern = dlBuild(q, beats);
    return { ...q, pattern, fillPat: q.groove === "silent" ? null : dlFill(pattern, q.fill_style) };
  });
  g.steps = steps; g.beats = beats; g.v = 2; g.ghosts = 1;
  return g;
}

// opts.library false: ignore the song library (used by the accuracy test). opts.examples false: no reference songs in the prompt.
async function dlAskGroove(model, meta, an, opts = {}) {
  const known = opts.library === false ? null : dlFindSong(meta.title, meta.artist);
  if (known) return dlKnownGroove(model, meta, an, known);
  const beats = an?.track?.time_signature || 4, steps = beats * 4;
  const secs = (an?.sections || []).map((s, i) => `${i + 1}. ${dlFmt(s.start)}-${dlFmt(s.start + s.duration)} loudness ${s.loudness.toFixed(1)} dB`).join("\n");
  const ex = opts.examples === false ? [] : dlExamples(meta, an?.track?.tempo || opts.bpm, opts.skip);
  const user = `Song: "${meta.title}" by ${meta.artist}${meta.album ? ` (album: ${meta.album})` : ""}.
${an ? `Measured: ${an.track.tempo.toFixed(1)} BPM, ${beats} beats per bar, key ${DL_KEYS[an.track.key] ?? "?"} ${an.track.mode ? "major" : "minor"}.` : opts.bpm ? `Tempo: about ${opts.bpm} BPM, ${beats} beats per bar.` : "Tempo unknown: estimate bpm."}
${secs ? `Sections Spotify detected (louder usually means chorus):\n${secs}` : "No section data."}
${ex.length ? `\nFor reference, how drummers play some other songs:\n${ex.map(dlExample).join("\n")}\n` : ""}
Describe how the drummer plays this exact song, section by section. Use what you know about the recording; if unsure, go by its style and tempo.
Return 3 to 6 distinct parts (e.g. Intro, Verse, Pre-chorus, Chorus, Bridge, Breakdown, Outro). For each part pick:
- groove, one of: ${Object.entries(DL_GROOVES).map(([k, v]) => `${k} (${v.desc})`).join(", ")}
- timekeeper: hihat (most parts), openhat (washy, loud rock choruses) or ride (jazz, swing, some bridges and solos; only when the drummer really rides).
- bell: none for almost every song. Only for a well-known cowbell or ride-bell part: quarter_notes, offbeats (on the "and"s) or eighths.
- crashes: when the crash hits beat 1. section_start = only the first bar of the section (most parts), every_4_bars or every_8_bars = at each phrase (big choruses), every_2_bars/every_bar = very loud parts, none = no crash (quiet intros, sparse verses)
- fills_at: end_of_section = a fill in the last bar leading into the next section (most parts), every_4_bars/every_8_bars = also at the end of each phrase (busy drummers), none = no fills
- fill_style, one of: ${Object.entries(DL_FILLS).map(([k, v]) => `${k} (${v.desc})`).join(", ")}
- open_hat_end: open hat on the last "and", ghost_notes: quiet snare ghosts
- notes: one or two sentences, specific to this song, on what the drums do in that part.
Parts should differ the way the real song does (verses usually lighter, choruses bigger).
map: ${an?.sections?.length ? `exactly ${an.sections.length} entries, the part name for each detected section in order` : "the order the parts are played in"}.
fills: one or two sentences on the song's typical fills. tips: 3 short practice tips. difficulty 1-5. feel: e.g. "straight 8ths rock", "half-time shuffle".`;
  const r = await fetch(DL_OLLAMA + "/api/chat", { method: "POST", body: JSON.stringify({
    model, stream: false, think: false, format: dlSchema(), options: { temperature: 0.5, num_ctx: 6144 },
    messages: [{ role: "system", content: "You are a session drummer who knows a huge range of recordings. Reply with JSON only." }, { role: "user", content: user }] }) });
  if (!r.ok) throw new Error(`Ollama ${r.status}: ${(await r.text()).slice(0, 120)}`);
  const g = JSON.parse((await r.json()).message.content);
  g.parts = (g.parts || []).filter((p) => p?.name).map((p) => dlTidy(p, g.genre)).map((p) => { const pattern = dlBuild(p, beats); return { ...p, pattern, fillPat: p.groove === "silent" ? null : dlFill(pattern, p.fill_style) }; });
  if (!g.parts.length) throw new Error("The model returned no drum parts. Try again.");
  g.steps = steps; g.beats = beats; g.v = 2; g.ghosts = 1;
  return g;
}

// Synth drum kit (Web Audio), no samples needed.
let dlCtx = null, dlNoise = null;
function dlAudio() {
  if (!dlCtx) {
    dlCtx = new AudioContext();
    dlNoise = dlCtx.createBuffer(1, dlCtx.sampleRate, dlCtx.sampleRate);
    const d = dlNoise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (dlCtx.state === "suspended") dlCtx.resume();
  return dlCtx;
}
function dlHit(kind, vel = 1, when = 0) {
  const c = dlAudio(), t = Math.max(c.currentTime, when), out = c.createGain(); out.connect(c.destination);
  const env = (g, peak, dur) => { g.gain.setValueAtTime(peak * vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); };
  const tone = (f0, f1, dur, peak) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, peak, dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur); };
  const noise = (type, freq, dur, peak, q = 1) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = dlNoise; f.type = type; f.frequency.value = freq; f.Q.value = q; env(g, peak, dur); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + dur); };
  ({
    kick: () => tone(150, 42, 0.35, 1),
    snare: () => { noise("bandpass", 1800, 0.18, 0.7, 0.8); tone(220, 160, 0.1, 0.35); },
    hihat: () => noise("highpass", 8000, 0.05, 0.35),
    openhat: () => noise("highpass", 7500, 0.3, 0.3),
    bell: () => { tone(1250, 1240, 0.7, 0.22); tone(1870, 1860, 0.5, 0.12); },
    ride: () => { noise("bandpass", 5200, 0.45, 0.22, 3); tone(620, 600, 0.4, 0.05); },
    crash: () => noise("highpass", 4500, 1.3, 0.45),
    tom: () => tone(240, 130, 0.3, 0.7),
    floor: () => tone(130, 70, 0.4, 0.8),
    click: () => tone(1500, 1500, 0.03, 0.4),
    clickhi: () => tone(2400, 2400, 0.03, 0.5),
  })[kind]?.();
}

// "How to play" view: scrolling note lane with a fixed playhead, a loudness waveform with the current section boxed,
// step-by-step layers (kick, + snare, + cymbals, full) with captions, and a top-down kit that lights up on each hit.
const DL_PX = 150, DL_RH = 54;
const DL_LAYERS = [
  { name: "Kick", rows: ["kick"] },
  { name: "Snare", rows: ["kick", "snare"] },
  { name: "Cymbals", rows: ["kick", "snare", "hihat", "openhat", "ride", "bell", "crash"] },
  { name: "Full groove", rows: null },
];
const DL_NAME = Object.fromEntries(DL_ROWS.map(([k, l]) => [k, l.toLowerCase()]));
const dlHas = (p) => /[xXo]/.test(p || "");

// Count a row out loud: "on 2 and 4", "in steady 1/8 notes".
function dlSay(p) {
  const n = p.length, hits = [...p].map((c, i) => (c === "x" || c === "X" ? i : -1)).filter((i) => i >= 0);
  if (!hits.length) return "";
  if (hits.length === n) return "in steady 1/16 notes";
  if (hits.length === n / 2 && hits.every((i) => i % 2 === 0)) return "in steady 1/8 notes";
  if (hits.length === n / 4 && hits.every((i) => i % 4 === 0)) return "on every beat";
  const w = hits.map((i) => { const b = Math.floor(i / 4) + 1; return [`${b}`, `the e of ${b}`, `the & of ${b}`, `the a of ${b}`][i % 4]; });
  return "on " + (w.length === 1 ? w[0] : w.slice(0, -1).join(", ") + " and " + w[w.length - 1]);
}
function dlCaption(part, layer) {
  const P = part.pattern;
  if (layer === 0) return dlHas(P.kick) ? `Start with the kick ${dlSay(P.kick)}` : "No kick in this part. Count it in and listen.";
  if (layer === 1) return dlHas(P.snare) ? `Bring in the snare ${dlSay(P.snare)}` : "No snare in this part, keep the kick going.";
  if (layer === 2) {
    const keep = ["ride", "hihat", "openhat"].find((k) => dlHas(P[k])), out = [];
    if (dlHas(P.crash)) out.push(P.crash[0] !== "-" ? "Crash on 1" : `Crash ${dlSay(P.crash)}`);
    if (keep) out.push(`${DL_NAME[keep]} ${dlSay(P[keep])}`);
    if (dlHas(P.bell)) out.push(`bell ${dlSay(P.bell)}`);
    return out.length ? out.join(", then ").replace(/^./, (c) => c.toUpperCase()) : "No cymbals in this part.";
  }
  return part.notes;
}

// Where beat k sits: its place in the bar and its section.
function dlBeat(a, bpb, k) {
  if (a?.beats?.length) {
    const b = a.beats[k]; if (!b) return null;
    const bi = Math.max(0, dlIdx(a.bars, b.start + 0.02)), bar = a.bars?.[bi], first = bar ? dlIdx(a.beats, bar.start + 0.02) : 0;
    const sec = a.sections ? dlIdx(a.sections, b.start + 0.01) : -1, S = a.sections?.[sec], N = a.sections?.[sec + 1];
    // Bars of this section: from the first bar starting near its start to the bar before the next section.
    const b0 = S && a.bars ? dlIdx(a.bars, S.start - 0.25) + 1 : 0, b1 = N && a.bars ? dlIdx(a.bars, N.start - 0.25) : (a.bars?.length || 1) - 1;
    return { inBar: (((k - first) % bpb) + bpb) % bpb, sec, barInSec: Math.max(0, bi - b0), barsInSec: Math.max(1, b1 - b0 + 1) };
  }
  // No analysis: assume 8-bar sections.
  return k < 0 ? null : { inBar: k % bpb, sec: -1, barInSec: Math.floor(k / bpb) % 8, barsInSec: 8 };
}

// Every song with saved drum parts, newest first. Click one to play it.
function DlSaved({ cur, onPick }) {
  const [songs, setSongs] = DL.useState(null);
  DL.useEffect(() => { dlSongAll().then((l) => setSongs(l.filter((s) => s.g?.v === 2).sort((a, b) => (b.g.saved || 0) - (a.g.saved || 0)))).catch(() => setSongs([])); }, []);
  if (!songs) return null;
  if (!songs.length) return dh("div", { className: "dl-saved-empty" }, "No saved songs yet. Each song you open is saved here.");
  return dh("div", { className: "dl-saved" },
    dh("h4", null, `Saved songs (${songs.length})`),
    dh("div", { className: "dl-saved-grid" }, songs.map(({ uri, g }) => dh("button", { key: uri, className: "dl-song" + (uri === cur ? " on" : ""), title: "Play",
      onClick: () => { Spicetify.Player.playUri(uri); onPick?.(); } },
      g.meta?.img ? dh("img", { src: g.meta.img.replace("spotify:image:", "https://i.scdn.co/image/") }) : dh("span", { className: "dl-song-ph" }),
      dh("span", { className: "dl-song-t" }, dh("b", null, g.meta?.title || "Saved song"), dh("i", null, [g.meta?.artist, g.feel].filter(Boolean).join(" / ")))))));
}

function DlKit({ hits }) {
  const on = (k) => (hits.includes(k) || (k === "hihat" && hits.includes("openhat")) ? " hit" : "");
  const drum = (k, cx, cy, r, lab) => dh("g", { key: k, className: "dk-d" + on(k) }, dh("circle", { cx, cy, r }), dh("circle", { cx, cy, r: r * 0.78, className: "dk-head" }), dh("text", { x: cx, y: cy + 4 }, lab));
  const cym = (k, cx, cy, r, lab) => dh("g", { key: k, className: "dk-c" + on(k) }, dh("circle", { cx, cy, r }), dh("circle", { cx, cy, r: r * 0.55, className: "dk-ring" }), dh("text", { x: cx, y: cy + 4 }, lab));
  return dh("svg", { className: "dl-kit", viewBox: "0 0 420 240" },
    dh("g", { className: "dk-d" + on("kick") }, dh("rect", { x: 150, y: 140, width: 120, height: 84, rx: 14 }), dh("text", { x: 210, y: 192 }, "KICK")),
    drum("tom", 210, 100, 32, "TOM"), drum("snare", 108, 172, 38, "SNARE"), drum("floor", 330, 180, 44, "FLOOR"),
    cym("hihat", 42, 118, 36, "HATS"), cym("crash", 112, 52, 46, "CRASH"), cym("ride", 336, 66, 54, "RIDE"), cym("bell", 336, 66, 15, ""));
}

const dlCss = `
.dl{position:relative;min-height:100vh;color:#fff;background:#050507;--dla:#ffd21f;--dlg:#5be32b;--dlb:#2f7bff}
.dl-hero{position:relative;height:310px;overflow:hidden}
.dl-hero .art{position:absolute;inset:-10px;background-size:cover;background-position:center 30%;filter:grayscale(1) contrast(1.35) brightness(.85)}
.dl-hero .tint{position:absolute;inset:0;background:linear-gradient(160deg,#2346ff,#0b1670 70%);mix-blend-mode:multiply}
.dl-hero .dots{position:absolute;inset:0;background:radial-gradient(rgba(0,0,0,.55) 30%,transparent 34%) 0 0/6px 6px}
.dl-hero .fade{position:absolute;inset:0;background:linear-gradient(transparent 35%,#050507)}
.dl-hero-in{position:relative;z-index:1;height:100%;max-width:1300px;margin:0 auto;padding:0 44px 26px;display:flex;align-items:flex-end;gap:30px}
.dl-name{flex:1;min-width:0}
.dl-how{display:inline-block;background:var(--dla);color:#000;font-weight:900;font-size:13px;letter-spacing:.3em;padding:5px 12px;border-radius:4px}
.dl-title{font-size:clamp(34px,5vw,68px);font-weight:900;letter-spacing:-.03em;line-height:1;margin:12px 0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 4px 30px rgba(0,0,0,.6)}
.dl-artist{font-size:19px;opacity:.85}
.dl-tags{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
.dl-tag{padding:4px 11px;border-radius:999px;font-size:12px;background:rgba(0,0,0,.45)}
.dl-bpm{text-align:center;min-width:150px}
.dl-bpm b{display:block;font-size:72px;font-weight:900;line-height:.9;font-variant-numeric:tabular-nums;transition:transform .08s,text-shadow .08s}
.dl-bpm b.pulse{transform:scale(1.08);text-shadow:0 0 34px var(--dla)}
.dl-bpm span{font-size:11px;letter-spacing:.3em;opacity:.7}
.dl-beats{display:flex;gap:9px;justify-content:center;margin-top:12px}
.dl-beats i{width:14px;height:14px;border-radius:50%;background:rgba(255,255,255,.18);transition:all .08s}
.dl-beats i.on{background:var(--dla);box-shadow:0 0 16px var(--dla);transform:scale(1.25)}
.dl-beats i.on.one{background:#fff;box-shadow:0 0 20px #fff}
.dl-in{position:relative;z-index:1;padding:8px 44px 80px;max-width:1300px;margin:0 auto}
.dl-wave{position:relative;height:70px;margin-top:20px;cursor:pointer}
.dl-wave svg{position:absolute;left:0;right:0;bottom:6px;width:100%;height:42px}
.dl-box{position:absolute;bottom:0;height:54px;border:2px solid var(--dla);border-radius:6px;pointer-events:none;transition:left .4s,width .4s;box-shadow:0 0 18px rgba(255,210,31,.25)}
.dl-box span{position:absolute;bottom:100%;left:-2px;background:var(--dla);color:#000;font-size:11px;font-weight:900;letter-spacing:.14em;padding:3px 9px;border-radius:4px 4px 0 0;white-space:nowrap}
.dl-cap{display:flex;align-items:center;justify-content:center;gap:16px;min-height:96px;margin-top:18px;text-align:center;font-size:clamp(20px,2.3vw,30px);font-weight:600;line-height:1.3}
.dl-badge{flex:none;width:50px;height:50px;border-radius:50%;background:#fff;color:#000;font-weight:900;font-size:26px;display:grid;place-items:center}
.dl-steps{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.dl-step{border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.04);color:#fff;border-radius:999px;padding:7px 16px 7px 7px;cursor:pointer;font-weight:700;display:flex;align-items:center;gap:8px}
.dl-step i{font-style:normal;width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,.14);display:grid;place-items:center;font-size:12px}
.dl-step.full{padding-left:16px}
.dl-step.on{background:var(--dla);color:#000;border-color:var(--dla)}
.dl-step.on i{background:#000;color:var(--dla)}
.dl-lane{position:relative;overflow:hidden;background:#0f1013;border:1px solid rgba(255,255,255,.07);border-radius:16px;margin-top:18px}
.dl-strip{position:absolute;left:0;top:0;bottom:0;will-change:transform}
.dl-ln{position:absolute;top:0;bottom:0;width:1px;background:rgba(255,255,255,.06)}
.dl-ln.bar{background:rgba(255,255,255,.24)}
.dl-nt{position:absolute;width:26px;height:26px;border-radius:4px;background:var(--dla);box-shadow:0 0 10px rgba(255,210,31,.35)}
.dl-nt.X{width:30px;height:30px;margin:-2px}
.dl-nt.o{width:14px;height:14px;margin:6px;opacity:.75}
.dl-nt.on{background:var(--dlg);box-shadow:0 0 18px var(--dlg);animation:dlpop .25s}
@keyframes dlpop{from{transform:scale(1.5)}to{transform:scale(1)}}
.dl-rl{position:absolute;left:0;right:0;border-bottom:1px solid rgba(255,255,255,.05);pointer-events:none}
.dl-rl span{display:flex;align-items:center;height:100%;width:120px;padding-left:18px;font-weight:800;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.6);background:linear-gradient(90deg,#0f1013 65%,transparent)}
.dl-ph{position:absolute;top:0;bottom:0;left:38%;width:2px;background:var(--dla);box-shadow:0 0 12px var(--dla);z-index:3}
.dl-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:22px 0 4px}
.dl-tab{border:0;border-radius:999px;padding:8px 16px;cursor:pointer;font-weight:700;color:#fff;background:rgba(255,255,255,.08)}
.dl-tab.on{color:#000;background:var(--dla)}
.dl-tab.live::after{content:" ●";color:#ff3355}
.dl-sp{flex:1}
.dl-btn{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.05);color:#fff;border-radius:999px;padding:8px 16px;cursor:pointer;font-weight:600;font-size:13px}
.dl-btn.on{background:#fff;color:#000}
.dl-btn.big{border:0;padding:12px 26px;font-size:15px;font-weight:800;color:#000;background:var(--dla);box-shadow:0 0 30px rgba(255,210,31,.5)}
.dl-cols{display:grid;grid-template-columns:1.15fr 1fr 1fr;gap:18px;margin-top:20px;align-items:start}
.dl-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);border-radius:16px;padding:16px 18px;font-size:14px;line-height:1.55}
.dl-card h4{margin:0 0 8px;font-size:12px;letter-spacing:.25em;text-transform:uppercase;color:var(--dla)}
.dl-card ul{margin:0;padding-left:18px}
.dl-kit{width:100%;display:block}
.dl-kit text{fill:rgba(255,255,255,.65);font-size:11px;font-weight:800;text-anchor:middle;letter-spacing:.1em;pointer-events:none}
.dk-d circle,.dk-d rect{fill:#1b1d23;stroke:#4d535e;stroke-width:3;transition:fill .35s,filter .35s}
.dk-d .dk-head{fill:#2b2e36;stroke:none}
.dk-c circle{fill:rgba(255,210,31,.14);stroke:rgba(255,210,31,.5);stroke-width:2;transition:fill .35s,filter .35s}
.dk-c .dk-ring{fill:none;stroke:rgba(255,210,31,.25)}
.dk-d.hit circle,.dk-d.hit rect{fill:var(--dlb);transition:none;filter:drop-shadow(0 0 14px var(--dlb))}
.dk-c.hit circle{fill:var(--dla);transition:none;filter:drop-shadow(0 0 16px var(--dla))}
.dk-c.hit text{fill:#000}
.dl-grid{display:grid;gap:5px;align-items:center;margin-top:16px}
.dl-lab{font-size:12px;font-weight:700;opacity:.75;padding-right:10px;text-align:right;cursor:pointer}
.dl-lab:hover{opacity:1;color:var(--dla)}
.dl-cell{height:30px;border-radius:6px;background:rgba(255,255,255,.06);cursor:pointer}
.dl-cell.beat{background:rgba(255,255,255,.11)}
.dl-cell:hover{background:rgba(255,255,255,.2)}
.dl-cell.x{background:var(--dla)}
.dl-cell.X{background:#fff;box-shadow:0 0 12px var(--dla)}
.dl-cell.o{background:transparent;border:2px solid var(--dla);opacity:.8}
.dl-cell.cur{outline:2px solid var(--dlg);outline-offset:1px}
.dl-num{font-size:10px;text-align:center;opacity:.45}
.dl-wait{display:flex;flex-direction:column;align-items:center;gap:18px;padding:60px 0;text-align:center}
.dl-sticks{display:flex;gap:16px}
.dl-sticks i{width:10px;height:70px;border-radius:5px;background:linear-gradient(#fff,var(--dla));transform-origin:bottom;animation:dlhit .5s ease-in-out infinite alternate}
.dl-sticks i:nth-child(2){animation-delay:.25s}
@keyframes dlhit{from{transform:rotate(-25deg)}to{transform:rotate(15deg)}}
.dl-err{background:rgba(255,60,90,.15);border:1px solid rgba(255,60,90,.5);padding:14px 18px;border-radius:14px;margin-top:20px;line-height:1.5}
.dl-err code{background:rgba(0,0,0,.4);padding:2px 6px;border-radius:4px}
.dl-saved{margin:24px 0 8px;text-align:left;width:100%;max-width:1212px}
.dl-saved h4{margin:0 0 12px;font-size:12px;letter-spacing:.25em;text-transform:uppercase;color:var(--dla)}
.dl-saved-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;max-height:340px;overflow:auto}
.dl-song{display:flex;gap:12px;align-items:center;text-align:left;padding:8px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.04);color:#fff;cursor:pointer;min-width:0}
.dl-song:hover{background:rgba(255,255,255,.1)}
.dl-song.on{border-color:var(--dla)}
.dl-song img,.dl-song-ph{width:48px;height:48px;border-radius:6px;object-fit:cover;flex:none;background:rgba(255,255,255,.1)}
.dl-song-t{display:flex;flex-direction:column;min-width:0}
.dl-song-t b,.dl-song-t i{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dl-song-t i{font-style:normal;font-size:12px;opacity:.6}
.dl-saved-empty{opacity:.55;font-size:13px;margin-top:20px}
.dl-note{font-size:12px;opacity:.5;margin-top:16px}
@media (prefers-reduced-motion:reduce){.dl-nt.on{animation:none}.dl-sticks i{animation:none}}
`;

function DrumLab() {
  const [track, setTrack] = DL.useState(null);
  const [an, setAn] = DL.useState(null);
  const [groove, setGroove] = DL.useState(null);
  const [busy, setBusy] = DL.useState(false);
  const [err, setErr] = DL.useState("");
  const [sel, setSel] = DL.useState(null);      // manually picked part name; null = follow the song
  const [pos, setPos] = DL.useState({ i: 0, sub: 0, step: -1, beat: -1, sec: -1, t: 0, hits: [] });
  const [sound, setSound] = DL.useState(false);
  const [click, setClick] = DL.useState(false);
  const [layer, setLayer] = DL.useState(3);
  const [edit, setEdit] = DL.useState(false);
  const [list, setList] = DL.useState(false);
  const model = dlGet("localai:model", "qwen3:8b");
  const sched = DL.useRef({ upTo: null }), last = DL.useRef({ key: null, i: -1 }), opts = DL.useRef({}), laneRef = DL.useRef(null);
  opts.current = { sound, click, groove, sel, an, layer };

  const load = DL.useCallback(async (force = false) => {
    const item = Spicetify.Player.data?.item; if (!item?.uri) return;
    const m = item.metadata || {};
    const meta = { uri: item.uri, title: m.title, artist: m.artist_name, album: m.album_title, img: m.image_xlarge_url || m.image_large_url || m.image_url, dur: (Number(m.duration) || Spicetify.Player.getDuration()) / 1000 };
    setTrack(meta); setErr(""); setSel(null);
    const a = await dlAnalysis(item.uri); setAn(a);
    const stored = await dlSongGet(item.uri).catch(() => null), old = stored && !stored.ghosts;
    const cached = stored?.v === 2 ? dlUpgrade(stored) : null;
    if (cached && old) dlSongPut(item.uri, cached).catch(() => {});
    if (cached && !force) { setGroove(cached); return; }
    setGroove(null);
    if (!force && !dlGet("drumlab:auto", true)) return;
    setBusy(true);
    try { const g = await dlAskGroove(model, meta, a); g.meta = { title: meta.title, artist: meta.artist, img: meta.img }; g.saved = Date.now(); dlSongPut(item.uri, g).catch(() => {}); if (Spicetify.Player.data?.item?.uri === item.uri) setGroove(g); }
    catch (e) { setErr(String(e.message || e).includes("Failed to fetch") ? "OLLAMA_DOWN" : String(e.message || e)); }
    setBusy(false);
  }, [model]);

  DL.useEffect(() => { load(); const f = () => load(); Spicetify.Player.addEventListener("songchange", f); return () => Spicetify.Player.removeEventListener("songchange", f); }, [load]);

  // Every frame: slide the note lane under the playhead. Every new 16th: update state, light the kit, play sounds.
  DL.useEffect(() => {
    let raf;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const { groove: g, an: a, sound: s, click: c, sel: sl, layer: ly } = opts.current;
      const t = Spicetify.Player.getProgress() / 1000, playing = Spicetify.Player.isPlaying();
      const bpb = g?.beats || a?.track?.time_signature || 4, bpm = a?.track?.tempo || g?.bpm || 120;
      let i, frac;
      if (a?.beats?.length) { i = dlIdx(a.beats, t); if (i < 0) { i = 0; frac = 0; } else frac = Math.min(0.999, (t - a.beats[i].start) / a.beats[i].duration); }
      else { const bp = t * bpm / 60; i = Math.floor(bp); frac = bp % 1; }
      // Sounds are scheduled on the audio clock 120 ms ahead, so 16ths stay even instead of snapping to animation frames.
      const sch = sched.current, LA = 0.12;
      if (!playing || (!c && !(s && g))) sch.upTo = null;
      else {
        const now = dlAudio().currentTime, lyRows = DL_LAYERS[ly].rows;
        if (sch.upTo === null || t < sch.upTo - LA - 0.05 || t > sch.upTo + 0.5) sch.upTo = t - 0.001; // start or seek
        const beatAt = (k) => (a?.beats?.length ? a.beats[k] : k >= 0 && { start: (k * 60) / bpm, duration: 60 / bpm });
        let k = a?.beats?.length ? Math.max(0, dlIdx(a.beats, sch.upTo)) : Math.max(0, Math.floor((sch.upTo * bpm) / 60));
        for (let b; (b = beatAt(k)) && b.start <= t + LA; k++) {
          const inf = dlBeat(a, bpb, k) || { inBar: 0, sec: -1, barInSec: 0, barsInSec: 8 }, pt = g ? dlPart(g, sl, inf.sec) : null;
          for (let u = 0; u < 4; u++) {
            const et = b.start + (u * b.duration) / 4;
            if (et <= sch.upTo || et > t + LA) continue;
            const when = now + et - t;
            if (c && u === 0) dlHit(inf.inBar === 0 ? "clickhi" : "click", 1, when);
            if (s && pt) for (const [r] of DL_ROWS) if (!lyRows || lyRows.includes(r)) { const ch = dlChar(pt, inf, inf.inBar * 4 + u, r); if (ch && ch !== "-") dlHit(r, ch === "X" ? 1 : ch === "o" ? 0.3 : 0.75, when); }
          }
        }
        sch.upTo = t + LA;
      }
      const lane = laneRef.current;
      if (lane && lane.dataset.o) lane.style.transform = `translateX(${lane.parentNode.clientWidth * 0.38 - (i + frac - Number(lane.dataset.o)) * DL_PX}px)`;
      const sub = Math.floor(frac * 4), key = i * 4 + sub;
      if (key === last.current.key) return;
      const info = dlBeat(a, bpb, i) || { inBar: 0, sec: -1, barInSec: 0, barsInSec: 8 };
      last.current = { key, i };
      const part = g ? dlPart(g, sl, info.sec) : null, step = info.inBar * 4 + sub, rows = DL_LAYERS[ly].rows;
      const hits = part && playing ? DL_ROWS.map(([k]) => k).filter((k) => (!rows || rows.includes(k)) && /[xXo]/.test(dlChar(part, info, step, k) || "-")) : [];
      setPos({ i, sub, step, beat: info.inBar, sec: info.sec, t, hits });
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);

  const part = groove ? dlPart(groove, sel, pos.sec) : null;
  const livePart = groove ? dlPart(groove, null, pos.sec) : null;
  const toggle = (row, i) => {
    const cycle = { "-": "x", x: "X", X: "o", o: "-" }, p = part.pattern[row];
    const np = p.slice(0, i) + cycle[p[i]] + p.slice(i + 1);
    const g = { ...groove, parts: groove.parts.map((q) => q === part ? { ...q, pattern: { ...q.pattern, [row]: np }, fillPat: q.fillPat && dlFill({ ...q.pattern, [row]: np }, q.fill_style) } : q) };
    setGroove(g); dlSongPut(track.uri, g).catch(() => {}); dlHit(row);
  };
  const copyTab = () => {
    const short = { crash: "CR", ride: "RD", bell: "BL", openhat: "OH", hihat: "HH", tom: "T1", floor: "FT", snare: "SN", kick: "BD" };
    const txt = `${track.title} - ${track.artist} | ${part.name} | ${Math.round(an?.track?.tempo || groove.bpm)} BPM\n` +
      DL_ROWS.filter(([k]) => /[xXo]/.test(part.pattern[k])).map(([k]) => `${short[k]}|${part.pattern[k].match(/.{4}/g).join("|")}|`).join("\n");
    Spicetify.Platform?.ClipboardAPI?.copy?.(txt) ?? navigator.clipboard.writeText(txt);
    Spicetify.showNotification("Drum tab copied");
  };
  const bpm = an?.track?.tempo ? Math.round(an.track.tempo) : groove?.bpm ? Math.round(groove.bpm) : "--";
  const steps = groove?.steps || 16, beats = groove?.beats || an?.track?.time_signature || 4;
  const img = track?.img?.replace("spotify:image:", "https://i.scdn.co/image/");
  const secName = (i) => groove?.map?.[i] || `Section ${i + 1}`;

  // Loudness waveform from Spotify's segments, one bar per bin.
  const wave = DL.useMemo(() => {
    if (!an?.segments?.length || !track?.dur) return null;
    const N = 160, out = new Array(N).fill(-60);
    for (const s of an.segments) { const b = Math.min(N - 1, Math.floor((s.start / track.dur) * N)); out[b] = Math.max(out[b], s.loudness_max); }
    return out.map((l) => Math.max(0.08, Math.min(1, (l + 35) / 35)));
  }, [an, track]);

  // Notes in view: 5 beats behind the playhead, 9 ahead. Each beat uses the part of the section it falls in.
  const origin = pos.i - 5, notes = [], lines = [], rowsOn = DL_LAYERS[layer].rows;
  if (groove) for (let k = origin; k <= pos.i + 9; k++) {
    const b = dlBeat(an, beats, k); if (!b) continue;
    lines.push({ k, x: k - origin, bar: b.inBar === 0 });
    const p = dlPart(groove, sel, b.sec);
    for (let s = 0; s < 4; s++) for (const [r] of DL_ROWS) {
      if (rowsOn && !rowsOn.includes(r)) continue;
      const c = dlChar(p, b, b.inBar * 4 + s, r);
      if (c && c !== "-") { notes.push({ r, k, s, c, x: k - origin + s / 4, played: k * 4 + s <= pos.i * 4 + pos.sub }); }
    }
  }
  // Same rows for the whole song (any part, groove or fill), so rows don't jump as fills scroll by.
  const rows = DL_ROWS.map(([k]) => k).filter((k) => (!rowsOn || rowsOn.includes(k)) && groove?.parts.some((p) => dlHas(p.pattern[k]) || dlHas(p.fillPat?.[k]) || (k === "crash" && p.crashes && p.crashes !== "none")));
  if (!rows.length) rows.push("snare", "kick");
  const secIdx = pos.sec >= 0 ? pos.sec : -1, sec = an?.sections?.[secIdx];

  return dh("div", { className: "dl" },
    dh("style", null, dlCss),
    !track ? dh("div", { className: "dl-wait", style: { paddingTop: 160 } }, dh("div", { className: "dl-sticks" }, dh("i"), dh("i")), "Play a song to start drumming.", dh(DlSaved, { cur: null })) : [
    dh("div", { className: "dl-hero", key: "hero" },
      dh("div", { className: "art", style: { backgroundImage: img ? `url(${img})` : "none" } }), dh("div", { className: "tint" }), dh("div", { className: "dots" }), dh("div", { className: "fade" }),
      dh("div", { className: "dl-hero-in" },
        dh("div", { className: "dl-name" },
          dh("span", { className: "dl-how" }, "HOW TO PLAY"),
          dh("div", { className: "dl-title" }, track.title),
          dh("div", { className: "dl-artist" }, track.artist),
          dh("div", { className: "dl-tags" },
            groove?.feel && dh("span", { className: "dl-tag" }, groove.feel),
            groove?.genre && dh("span", { className: "dl-tag" }, groove.genre),
            dh("span", { className: "dl-tag" }, `${beats}/4`),
            an?.track && dh("span", { className: "dl-tag" }, `Key ${DL_KEYS[an.track.key] ?? "?"}${an.track.mode ? "" : "m"}`),
            groove?.difficulty && dh("span", { className: "dl-tag" }, "Difficulty " + "●".repeat(Math.min(5, groove.difficulty)) + "○".repeat(Math.max(0, 5 - groove.difficulty))))),
        dh("div", { className: "dl-bpm" },
          dh("b", { className: pos.sub === 0 ? "pulse" : "" }, bpm), dh("span", null, an ? "BPM" : "BPM (AI GUESS)"),
          dh("div", { className: "dl-beats" }, Array.from({ length: beats }, (_, i) => dh("i", { key: i, className: (i === pos.beat ? "on" : "") + (i === 0 ? " one" : "") }))))) ),
    dh("div", { className: "dl-in", key: "in" },
      list && dh(DlSaved, { cur: track.uri, onPick: () => setList(false) }),
      wave && dh("div", { className: "dl-wave", onClick: (e) => { const r = e.currentTarget.getBoundingClientRect(); Spicetify.Player.seek(((e.clientX - r.left) / r.width) * track.dur * 1000); } },
        dh("svg", { viewBox: `0 0 ${wave.length} 42`, preserveAspectRatio: "none" },
          wave.map((h, i) => dh("rect", { key: i, x: i + 0.18, width: 0.64, y: 21 - h * 20, height: h * 40, rx: 0.3, fill: i / wave.length <= pos.t / track.dur ? "#fff" : "rgba(255,255,255,.28)" }))),
        sec && dh("div", { className: "dl-box", style: { left: `${(sec.start / track.dur) * 100}%`, width: `${(sec.duration / track.dur) * 100}%` } },
          dh("span", null, `${secName(secIdx)} groove`.toUpperCase()))),
      busy ? dh("div", { className: "dl-wait" }, dh("div", { className: "dl-sticks" }, dh("i"), dh("i")), `${model} is working out the drum parts...`)
      : !groove ? dh("div", { className: "dl-wait" },
          dh("button", { className: "dl-btn big", onClick: () => load(true) }, "Write the drum parts with AI"),
          dh("button", { className: "dl-btn" + (list ? " on" : ""), onClick: () => setList(!list) }, "Saved songs"),
          err === "OLLAMA_DOWN" ? dh("div", { className: "dl-err" }, "Can't reach Ollama on ", dh("code", null, "localhost:11434"), ". Start Ollama from the Start menu, then make sure the model is there: ", dh("code", null, `ollama pull ${model}`))
            : err && dh("div", { className: "dl-err" }, err))
      : [
        dh("div", { className: "dl-cap", key: "cap" }, layer < 3 && dh("span", { className: "dl-badge" }, layer + 1), dh("span", null, dlCaption(part, layer))),
        dh("div", { className: "dl-steps", key: "steps" },
          DL_LAYERS.map((l, i) => dh("button", { key: i, className: "dl-step" + (i === 3 ? " full" : "") + (i === layer ? " on" : ""), onClick: () => setLayer(i) }, i < 3 && dh("i", null, i + 1), i === 0 || i === 3 ? l.name : "+ " + l.name))),
        dh("div", { className: "dl-lane", key: "lane", style: { height: rows.length * DL_RH } },
          dh("div", { className: "dl-strip", ref: laneRef, "data-o": origin },
            lines.map((l) => dh("i", { key: "l" + l.k, className: "dl-ln" + (l.bar ? " bar" : ""), style: { left: l.x * DL_PX } })),
            notes.map((n) => dh("b", { key: `${n.r}${n.k}_${n.s}`, className: `dl-nt ${n.c}${n.played ? " on" : ""}`, style: { left: n.x * DL_PX - 13, top: rows.indexOf(n.r) * DL_RH + DL_RH / 2 - 13 } }))),
          rows.map((r, j) => dh("div", { key: r, className: "dl-rl", style: { top: j * DL_RH, height: DL_RH } }, dh("span", null, DL_NAME[r]))),
          dh("div", { className: "dl-ph" })),
        dh("div", { className: "dl-row", key: "tabs" },
          groove.parts.map((p) => dh("button", { key: p.name, className: "dl-tab" + (p === part ? " on" : "") + (p === livePart && an?.sections ? " live" : ""), onClick: () => setSel(sel === p.name ? null : p.name) }, p.name)),
          dh("span", { className: "dl-sp" }),
          dh("button", { className: "dl-btn" + (sel ? "" : " on"), onClick: () => setSel(null), title: "Follow the song's sections" }, "Follow"),
          dh("button", { className: "dl-btn" + (sound ? " on" : ""), onClick: () => { dlAudio(); setSound(!sound); } }, "Groove sound"),
          dh("button", { className: "dl-btn" + (click ? " on" : ""), onClick: () => { dlAudio(); setClick(!click); } }, "Metronome"),
          dh("button", { className: "dl-btn" + (edit ? " on" : ""), onClick: () => setEdit(!edit) }, "Edit"),
          dh("button", { className: "dl-btn", onClick: copyTab }, "Copy tab"),
          dh("button", { className: "dl-btn", onClick: () => load(true) }, "Regenerate"),
          dh("button", { className: "dl-btn" + (list ? " on" : ""), onClick: () => { setList(!list); if (!list) document.querySelector(".dl")?.scrollIntoView(); } }, "Saved songs")),
        edit && dh("div", { className: "dl-grid", key: "grid", style: { gridTemplateColumns: `90px repeat(${steps}, 1fr)` } },
          dh("span"), Array.from({ length: steps }, (_, i) => dh("span", { key: "n" + i, className: "dl-num" }, i % 4 === 0 ? i / 4 + 1 : i % 4 === 2 ? "&" : "")),
          DL_ROWS.flatMap(([k, label]) => [
            dh("span", { key: k, className: "dl-lab", onClick: () => dlHit(k) }, label),
            ...Array.from({ length: steps }, (_, i) => { const v = part.pattern[k][i];
              return dh("div", { key: k + i, onClick: () => toggle(k, i), className: `dl-cell${i % 4 === 0 ? " beat" : ""}${v !== "-" ? " " + v : ""}${i === pos.step ? " cur" : ""}` }); })])),
        dh("div", { className: "dl-cols", key: "cols" },
          dh("div", { className: "dl-card" }, dh(DlKit, { hits: pos.hits })),
          dh("div", { className: "dl-card" }, dh("h4", null, part.name), part.notes, groove.fills && [dh("h4", { key: "f", style: { marginTop: 14 } }, "Fills"), groove.fills]),
          dh("div", { className: "dl-card" }, dh("h4", null, "Practice tips"), dh("ul", null, (groove.tips || []).map((t, i) => dh("li", { key: i }, t))))),
        dh("div", { className: "dl-note", key: "note" },
          `Grooves written by ${model} from the song name, tempo and sections. They are a best guess, not transcribed from the audio. Use Edit to fix them (saved per song). `,
          an ? "Timing follows Spotify's beat grid." : "Spotify's beat data wasn't available, so the playhead uses the BPM and may drift.")]),
    ]);
}
function dlPart(g, sel, sec) {
  return (sel && g.parts.find((p) => p.name === sel)) || (sec >= 0 && g.map?.[sec] && g.parts.find((p) => p.name === g.map[sec])) || g.parts[0];
}

function render() { return dh(DrumLab); }
