// Drum Lab: Spotify beat/section analysis for timing + a local Ollama model that writes the groove for each section.
// The grooves are the model's best guess for the song and style, not transcribed from the audio (Spotify audio can't be read).
const DL = Spicetify.React, dh = DL.createElement;
const DL_OLLAMA = "http://localhost:11434";
const DL_ROWS = [["crash", "Crash"], ["ride", "Ride"], ["openhat", "Open hat"], ["hihat", "Hi-hat"], ["tom", "Hi tom"], ["floor", "Floor tom"], ["snare", "Snare"], ["kick", "Kick"]];
const dlGet = (k, d) => { try { return JSON.parse(Spicetify.LocalStorage.get(k)) ?? d; } catch { return d; } };
const dlSet = (k, v) => Spicetify.LocalStorage.set(k, JSON.stringify(v));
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
  if (p.crash_on_one) pat.crash = set(pat.crash, 0, "X");
  if (p.open_hat_end) { pat.openhat = set(pat.openhat, steps - 2, "x"); pat.hihat = set(pat.hihat, steps - 2, "-"); }
  if (p.ghost_notes) for (let i = 1; i < steps; i += 4) if (pat.snare[i + 2] === "-" && pat.snare[i] === "-") pat.snare = set(pat.snare, i + 2, "o");
  if (p.fill) { const f = steps - 4; for (const k of ["hihat", "openhat", "ride", "snare"]) for (let i = f; i < steps; i++) pat[k] = set(pat[k], i, "-");
    pat.snare = set(pat.snare, f, "x"); pat.snare = set(pat.snare, f + 1, "x"); pat.tom = set(set(pat.tom, f + 2, "x"), f + 1, "-"); pat.floor = set(pat.floor, f + 3, "X"); }
  return pat;
}

function dlSchema() {
  return { type: "object", required: ["genre", "feel", "bpm", "difficulty", "parts", "map", "fills", "tips"], properties: {
    genre: { type: "string" }, feel: { type: "string" }, bpm: { type: "number" }, difficulty: { type: "integer" },
    parts: { type: "array", items: { type: "object", required: ["name", "groove", "timekeeper", "crash_on_one", "open_hat_end", "ghost_notes", "fill", "notes"], properties: {
      name: { type: "string" }, groove: { type: "string", enum: Object.keys(DL_GROOVES) }, timekeeper: { type: "string", enum: ["hihat", "openhat", "ride"] },
      crash_on_one: { type: "boolean" }, open_hat_end: { type: "boolean" }, ghost_notes: { type: "boolean" }, fill: { type: "boolean" }, notes: { type: "string" } } } },
    map: { type: "array", items: { type: "string" } }, fills: { type: "string" }, tips: { type: "array", items: { type: "string" } } } };
}

async function dlAskGroove(model, meta, an) {
  const beats = an?.track?.time_signature || 4, steps = beats * 4;
  const secs = (an?.sections || []).map((s, i) => `${i + 1}. ${dlFmt(s.start)}-${dlFmt(s.start + s.duration)} loudness ${s.loudness.toFixed(1)} dB`).join("\n");
  const user = `Song: "${meta.title}" by ${meta.artist}${meta.album ? ` (album: ${meta.album})` : ""}.
${an ? `Measured: ${an.track.tempo.toFixed(1)} BPM, ${beats} beats per bar, key ${DL_KEYS[an.track.key] ?? "?"} ${an.track.mode ? "major" : "minor"}.` : "Tempo unknown: estimate bpm."}
${secs ? `Sections Spotify detected (louder usually means chorus):\n${secs}` : "No section data."}

Describe how the drummer plays this exact song, section by section. Use what you know about the recording; if unsure, go by its style and tempo.
Return 3 to 6 distinct parts (e.g. Intro, Verse, Pre-chorus, Chorus, Bridge, Breakdown, Outro). For each part pick:
- groove, one of: ${Object.entries(DL_GROOVES).map(([k, v]) => `${k} (${v.desc})`).join(", ")}
- timekeeper: hihat, openhat (washy/loud) or ride
- crash_on_one: crash on beat 1 (usual for choruses), open_hat_end: open hat on the last "and", ghost_notes: quiet snare ghosts, fill: a fill at the end of the bar
- notes: one or two sentences, specific to this song, on what the drums do in that part.
Parts should differ the way the real song does (verses usually lighter, choruses bigger).
map: ${an?.sections?.length ? `exactly ${an.sections.length} entries, the part name for each detected section in order` : "the order the parts are played in"}.
fills: one or two sentences on the song's typical fills. tips: 3 short practice tips. difficulty 1-5. feel: e.g. "straight 8ths rock", "half-time shuffle".`;
  const r = await fetch(DL_OLLAMA + "/api/chat", { method: "POST", body: JSON.stringify({
    model, stream: false, think: false, format: dlSchema(), options: { temperature: 0.5, num_ctx: 6144 },
    messages: [{ role: "system", content: "You are a session drummer who knows a huge range of recordings. Reply with JSON only." }, { role: "user", content: user }] }) });
  if (!r.ok) throw new Error(`Ollama ${r.status}: ${(await r.text()).slice(0, 120)}`);
  const g = JSON.parse((await r.json()).message.content);
  g.parts = (g.parts || []).filter((p) => p?.name).map((p) => ({ ...p, pattern: dlBuild(p, beats) }));
  if (!g.parts.length) throw new Error("The model returned no drum parts. Try again.");
  g.steps = steps; g.beats = beats;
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
function dlHit(kind, vel = 1) {
  const c = dlAudio(), t = c.currentTime, out = c.createGain(); out.connect(c.destination);
  const env = (g, peak, dur) => { g.gain.setValueAtTime(peak * vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); };
  const tone = (f0, f1, dur, peak) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, peak, dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur); };
  const noise = (type, freq, dur, peak, q = 1) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = dlNoise; f.type = type; f.frequency.value = freq; f.Q.value = q; env(g, peak, dur); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + dur); };
  ({
    kick: () => tone(150, 42, 0.35, 1),
    snare: () => { noise("bandpass", 1800, 0.18, 0.7, 0.8); tone(220, 160, 0.1, 0.35); },
    hihat: () => noise("highpass", 8000, 0.05, 0.35),
    openhat: () => noise("highpass", 7500, 0.3, 0.3),
    ride: () => { noise("bandpass", 5200, 0.45, 0.22, 3); tone(620, 600, 0.4, 0.05); },
    crash: () => noise("highpass", 4500, 1.3, 0.45),
    tom: () => tone(240, 130, 0.3, 0.7),
    floor: () => tone(130, 70, 0.4, 0.8),
    click: () => tone(1500, 1500, 0.03, 0.4),
    clickhi: () => tone(2400, 2400, 0.03, 0.5),
  })[kind]?.();
}

const dlCss = `
.dl{position:relative;min-height:100vh;color:#fff;background:#050507;overflow:hidden}
.dl-bgart{position:absolute;inset:-80px;background-size:cover;background-position:center;filter:blur(70px) saturate(1.6) brightness(.45);transform:scale(1.2);transition:background-image .6s}
.dl-vig{position:absolute;inset:0;background:radial-gradient(ellipse at top,transparent 0,rgba(5,5,7,.6) 55%,#050507 100%)}
.dl-in{position:relative;z-index:1;padding:44px 44px 80px;max-width:1300px;margin:0 auto}
.dl-top{display:flex;gap:30px;align-items:center}
.dl-cover{width:170px;height:170px;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.6);object-fit:cover}
.dl-name{flex:1;min-width:0}
.dl-kicker{letter-spacing:.35em;font-size:11px;text-transform:uppercase;color:var(--dla);font-weight:700}
.dl-title{font-size:clamp(30px,4.5vw,58px);font-weight:900;letter-spacing:-.03em;line-height:1;margin:6px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dl-artist{font-size:18px;opacity:.75}
.dl-tags{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}
.dl-tag{padding:5px 12px;border-radius:999px;font-size:12px;background:rgba(255,255,255,.1);backdrop-filter:blur(10px)}
.dl-bpm{text-align:center;min-width:170px}
.dl-bpm b{display:block;font-size:84px;font-weight:900;line-height:.9;font-variant-numeric:tabular-nums;transition:transform .08s,text-shadow .08s}
.dl-bpm b.pulse{transform:scale(1.08);text-shadow:0 0 40px var(--dla)}
.dl-bpm span{font-size:12px;letter-spacing:.3em;opacity:.6}
.dl-beats{display:flex;gap:10px;justify-content:center;margin-top:14px}
.dl-beats i{width:16px;height:16px;border-radius:50%;background:rgba(255,255,255,.12);transition:all .08s}
.dl-beats i.on{background:var(--dla);box-shadow:0 0 18px var(--dla);transform:scale(1.25)}
.dl-beats i.on.one{background:#fff;box-shadow:0 0 22px #fff}
.dl-panel{margin-top:30px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09);border-radius:24px;padding:24px;backdrop-filter:blur(24px)}
.dl-tl{position:relative;display:flex;height:46px;border-radius:12px;overflow:hidden;cursor:pointer}
.dl-tl div{height:100%;border-right:2px solid #050507;display:flex;align-items:center;padding-left:8px;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;transition:filter .2s}
.dl-tl div:hover{filter:brightness(1.3)}
.dl-tl .ph{position:absolute;top:0;bottom:0;width:3px;background:#fff;box-shadow:0 0 12px #fff;padding:0;border:0;pointer-events:none}
.dl-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:22px 0 14px}
.dl-tab{border:0;border-radius:999px;padding:8px 16px;cursor:pointer;font-weight:700;color:#fff;background:rgba(255,255,255,.08);transition:all .2s}
.dl-tab.on{color:#000;background:var(--dla);box-shadow:0 0 24px var(--dla)}
.dl-tab.live::after{content:" ●";color:#ff3355}
.dl-sp{flex:1}
.dl-btn{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.05);color:#fff;border-radius:999px;padding:8px 16px;cursor:pointer;font-weight:600;font-size:13px}
.dl-btn.on{background:#fff;color:#000}
.dl-btn.big{border:0;padding:12px 26px;font-size:15px;font-weight:800;color:#000;background:linear-gradient(90deg,#fff,var(--dla));box-shadow:0 0 30px var(--dla)}
.dl-grid{display:grid;gap:5px;align-items:center}
.dl-lab{font-size:12px;font-weight:700;opacity:.75;padding-right:10px;text-align:right;cursor:pointer}
.dl-lab:hover{opacity:1;color:var(--dla)}
.dl-cell{height:34px;border-radius:7px;background:rgba(255,255,255,.06);cursor:pointer;transition:background .15s,transform .1s;position:relative}
.dl-cell.beat{background:rgba(255,255,255,.11)}
.dl-cell:hover{background:rgba(255,255,255,.2)}
.dl-cell.x{background:var(--dla);box-shadow:0 0 12px -2px var(--dla)}
.dl-cell.X{background:#fff;box-shadow:0 0 16px var(--dla)}
.dl-cell.o{background:transparent;border:2px solid var(--dla);opacity:.8}
.dl-cell.cur{outline:2px solid #fff;outline-offset:1px}
.dl-cell.cur.x,.dl-cell.cur.X{transform:scale(1.15)}
.dl-num{font-size:10px;text-align:center;opacity:.45}
.dl-cols{display:grid;grid-template-columns:2fr 1fr;gap:18px;margin-top:20px}
.dl-card{background:rgba(0,0,0,.25);border-radius:16px;padding:16px 18px;font-size:14px;line-height:1.55}
.dl-card h4{margin:0 0 8px;font-size:12px;letter-spacing:.25em;text-transform:uppercase;color:var(--dla)}
.dl-card ul{margin:0;padding-left:18px}
.dl-wait{display:flex;flex-direction:column;align-items:center;gap:18px;padding:60px 0;text-align:center}
.dl-sticks{display:flex;gap:16px}
.dl-sticks i{width:10px;height:70px;border-radius:5px;background:linear-gradient(#fff,var(--dla));transform-origin:bottom;animation:dlhit .5s ease-in-out infinite alternate}
.dl-sticks i:nth-child(2){animation-delay:.25s}
@keyframes dlhit{from{transform:rotate(-25deg)}to{transform:rotate(15deg)}}
.dl-err{background:rgba(255,60,90,.15);border:1px solid rgba(255,60,90,.5);padding:14px 18px;border-radius:14px;margin-top:20px;line-height:1.5}
.dl-err code{background:rgba(0,0,0,.4);padding:2px 6px;border-radius:4px}
.dl-note{font-size:12px;opacity:.5;margin-top:16px}
`;

const DL_PALETTE = ["#ff3d7f", "#7c5cff", "#00d4ff", "#36f1a5", "#ffb020", "#ff6b3d", "#c56bff", "#3dffcf"];

function DrumLab() {
  const [track, setTrack] = DL.useState(null);
  const [an, setAn] = DL.useState(null);
  const [groove, setGroove] = DL.useState(null);
  const [busy, setBusy] = DL.useState(false);
  const [err, setErr] = DL.useState("");
  const [sel, setSel] = DL.useState(null);      // manually picked part name; null = follow the song
  const [pos, setPos] = DL.useState({ step: -1, beat: -1, sec: -1, t: 0 });
  const [sound, setSound] = DL.useState(false);
  const [click, setClick] = DL.useState(false);
  const model = dlGet("localai:model", "qwen3:8b");
  const last = DL.useRef({ step: -1, beat: -1 }), opts = DL.useRef({});
  opts.current = { sound, click, groove, sel, an };

  const load = DL.useCallback(async (force = false) => {
    const item = Spicetify.Player.data?.item; if (!item?.uri) return;
    const m = item.metadata || {};
    const meta = { uri: item.uri, title: m.title, artist: m.artist_name, album: m.album_title, img: m.image_xlarge_url || m.image_large_url || m.image_url, dur: (Number(m.duration) || Spicetify.Player.getDuration()) / 1000 };
    setTrack(meta); setErr(""); setSel(null);
    const a = await dlAnalysis(item.uri); setAn(a);
    const cached = dlGet("drumlab:" + item.uri, null);
    if (cached && !force) { setGroove(cached); return; }
    setGroove(null);
    if (!force && !dlGet("drumlab:auto", true)) return;
    setBusy(true);
    try { const g = await dlAskGroove(model, meta, a); dlSet("drumlab:" + item.uri, g); if (Spicetify.Player.data?.item?.uri === item.uri) setGroove(g); }
    catch (e) { setErr(String(e.message || e).includes("Failed to fetch") ? "OLLAMA_DOWN" : String(e.message || e)); }
    setBusy(false);
  }, [model]);

  DL.useEffect(() => { load(); const f = () => load(); Spicetify.Player.addEventListener("songchange", f); return () => Spicetify.Player.removeEventListener("songchange", f); }, [load]);

  // Playhead loop: work out the current beat and 16th from Spotify's beat grid (or the BPM if there is no analysis).
  DL.useEffect(() => {
    let raf;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const { groove: g, an: a, sound: s, click: c, sel: sl } = opts.current;
      const t = Spicetify.Player.getProgress() / 1000, playing = Spicetify.Player.isPlaying();
      const beatsPerBar = g?.beats || a?.track?.time_signature || 4;
      let beatInBar, frac;
      if (a?.beats?.length) {
        const i = dlIdx(a.beats, t); if (i < 0) return;
        const b = a.beats[i]; frac = Math.min(0.999, (t - b.start) / b.duration);
        const bar = a.bars[dlIdx(a.bars, t)]; const first = bar ? dlIdx(a.beats, bar.start + 0.02) : 0;
        beatInBar = Math.max(0, i - first) % beatsPerBar;
      } else {
        const bpm = g?.bpm || 120, bp = t * bpm / 60; beatInBar = Math.floor(bp) % beatsPerBar; frac = bp % 1;
      }
      const step = beatInBar * 4 + Math.floor(frac * 4), sec = a?.sections ? dlIdx(a.sections, t) : -1;
      if (step === last.current.step) return;
      const newBeat = beatInBar !== last.current.beat;
      last.current = { step, beat: beatInBar };
      setPos({ step, beat: beatInBar, sec, t });
      if (!playing) return;
      if (c && newBeat) dlHit(beatInBar === 0 ? "clickhi" : "click");
      if (s && g) {
        const part = dlPart(g, sl, sec);
        for (const [k] of DL_ROWS) { const ch = part?.pattern[k][step]; if (ch && ch !== "-") dlHit(k, ch === "X" ? 1 : ch === "o" ? 0.3 : 0.75); }
      }
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);

  const part = groove ? dlPart(groove, sel, pos.sec) : null;
  const livePart = groove ? dlPart(groove, null, pos.sec) : null;
  const colorOf = (name) => DL_PALETTE[Math.max(0, groove?.parts.findIndex((p) => p.name === name)) % DL_PALETTE.length];
  const accent = part ? colorOf(part.name) : "#ff3d7f";
  const toggle = (row, i) => {
    const cycle = { "-": "x", x: "X", X: "o", o: "-" }, p = part.pattern[row];
    const np = p.slice(0, i) + cycle[p[i]] + p.slice(i + 1);
    const g = { ...groove, parts: groove.parts.map((q) => q === part ? { ...q, pattern: { ...q.pattern, [row]: np } } : q) };
    setGroove(g); dlSet("drumlab:" + track.uri, g); dlHit(row);
  };
  const copyTab = () => {
    const short = { crash: "CR", ride: "RD", openhat: "OH", hihat: "HH", tom: "T1", floor: "FT", snare: "SN", kick: "BD" };
    const txt = `${track.title} - ${track.artist} | ${part.name} | ${Math.round(an?.track?.tempo || groove.bpm)} BPM\n` +
      DL_ROWS.filter(([k]) => /[xXo]/.test(part.pattern[k])).map(([k]) => `${short[k]}|${part.pattern[k].match(/.{4}/g).join("|")}|`).join("\n");
    Spicetify.Platform?.ClipboardAPI?.copy?.(txt) ?? navigator.clipboard.writeText(txt);
    Spicetify.showNotification("Drum tab copied");
  };
  const bpm = an?.track?.tempo ? Math.round(an.track.tempo) : groove?.bpm ? Math.round(groove.bpm) : "--";
  const steps = groove?.steps || 16, beats = groove?.beats || an?.track?.time_signature || 4;

  return dh("div", { className: "dl", style: { "--dla": accent } },
    dh("style", null, dlCss),
    dh("div", { className: "dl-bgart", style: { backgroundImage: track?.img ? `url(${track.img.replace("spotify:image:", "https://i.scdn.co/image/")})` : "none" } }),
    dh("div", { className: "dl-vig" }),
    dh("div", { className: "dl-in" },
      !track ? dh("div", { className: "dl-wait" }, dh("div", { className: "dl-sticks" }, dh("i"), dh("i")), "Play a song to start drumming.") : [
      dh("div", { className: "dl-top", key: "top" },
        track.img && dh("img", { className: "dl-cover", src: track.img.replace("spotify:image:", "https://i.scdn.co/image/") }),
        dh("div", { className: "dl-name" },
          dh("div", { className: "dl-kicker" }, "Drum Lab", part ? ` / ${part.name}` : ""),
          dh("div", { className: "dl-title" }, track.title),
          dh("div", { className: "dl-artist" }, track.artist),
          dh("div", { className: "dl-tags" },
            groove?.feel && dh("span", { className: "dl-tag" }, groove.feel),
            groove?.genre && dh("span", { className: "dl-tag" }, groove.genre),
            dh("span", { className: "dl-tag" }, `${beats}/4`),
            an?.track && dh("span", { className: "dl-tag" }, `Key ${DL_KEYS[an.track.key] ?? "?"}${an.track.mode ? "" : "m"}`),
            groove?.difficulty && dh("span", { className: "dl-tag" }, "Difficulty " + "●".repeat(Math.min(5, groove.difficulty)) + "○".repeat(Math.max(0, 5 - groove.difficulty))))),
        dh("div", { className: "dl-bpm" },
          dh("b", { className: pos.step % 4 === 0 ? "pulse" : "" }, bpm), dh("span", null, an ? "BPM" : "BPM (AI guess)"),
          dh("div", { className: "dl-beats" }, Array.from({ length: beats }, (_, i) => dh("i", { key: i, className: (i === pos.beat ? "on" : "") + (i === 0 ? " one" : "") }))))),
      dh("div", { className: "dl-panel", key: "panel" },
        an?.sections?.length > 0 && dh("div", { className: "dl-tl", onClick: (e) => { const r = e.currentTarget.getBoundingClientRect(); Spicetify.Player.seek(((e.clientX - r.left) / r.width) * track.dur * 1000); } },
          an.sections.map((s, i) => { const name = groove?.map?.[i] || `Section ${i + 1}`;
            return dh("div", { key: i, title: `${name} ${dlFmt(s.start)}`, style: { width: `${(s.duration / track.dur) * 100}%`, background: groove ? colorOf(name) + "cc" : "rgba(255,255,255,.1)", color: "#000" } }, name); }),
          dh("div", { className: "ph", style: { left: `${(pos.t / track.dur) * 100}%` } })),
        busy ? dh("div", { className: "dl-wait" }, dh("div", { className: "dl-sticks" }, dh("i"), dh("i")), `${model} is working out the drum parts...`)
        : !groove ? dh("div", { className: "dl-wait" },
            dh("button", { className: "dl-btn big", onClick: () => load(true) }, "Write the drum parts with AI"),
            err === "OLLAMA_DOWN" ? dh("div", { className: "dl-err" }, "Can't reach Ollama on ", dh("code", null, "localhost:11434"), ". Start Ollama from the Start menu, then make sure the model is there: ", dh("code", null, `ollama pull ${model}`))
              : err && dh("div", { className: "dl-err" }, err))
        : [
          dh("div", { className: "dl-row", key: "tabs" },
            groove.parts.map((p) => dh("button", { key: p.name, className: "dl-tab" + (p === part ? " on" : "") + (p === livePart && an?.sections ? " live" : ""), style: { "--dla": colorOf(p.name) },
              onClick: () => setSel(sel === p.name ? null : p.name) }, p.name)),
            dh("span", { className: "dl-sp" }),
            dh("button", { className: "dl-btn" + (sel ? "" : " on"), onClick: () => setSel(null), title: "Follow the song's sections" }, "Follow"),
            dh("button", { className: "dl-btn" + (sound ? " on" : ""), onClick: () => { dlAudio(); setSound(!sound); } }, "Groove sound"),
            dh("button", { className: "dl-btn" + (click ? " on" : ""), onClick: () => { dlAudio(); setClick(!click); } }, "Metronome"),
            dh("button", { className: "dl-btn", onClick: copyTab }, "Copy tab"),
            dh("button", { className: "dl-btn", onClick: () => load(true) }, "Regenerate")),
          dh("div", { className: "dl-grid", key: "grid", style: { gridTemplateColumns: `90px repeat(${steps}, 1fr)` } },
            dh("span"), Array.from({ length: steps }, (_, i) => dh("span", { key: "n" + i, className: "dl-num" }, i % 4 === 0 ? i / 4 + 1 : i % 4 === 2 ? "&" : "")),
            DL_ROWS.flatMap(([k, label]) => [
              dh("span", { key: k, className: "dl-lab", onClick: () => dlHit(k) }, label),
              ...Array.from({ length: steps }, (_, i) => { const v = part.pattern[k][i];
                return dh("div", { key: k + i, onClick: () => toggle(k, i), className: `dl-cell${i % 4 === 0 ? " beat" : ""}${v !== "-" ? " " + v : ""}${i === pos.step ? " cur" : ""}` }); })])),
          dh("div", { className: "dl-cols", key: "cols" },
            dh("div", { className: "dl-card" }, dh("h4", null, part.name), part.notes, groove.fills && [dh("h4", { key: "f", style: { marginTop: 14 } }, "Fills"), groove.fills]),
            dh("div", { className: "dl-card" }, dh("h4", null, "Practice tips"), dh("ul", null, (groove.tips || []).map((t, i) => dh("li", { key: i }, t))))),
          dh("div", { className: "dl-note", key: "note" },
            `Grooves written by ${model} from the song name, tempo and sections. They are a best guess, not transcribed from the audio. Click cells to fix them (saved per song). `,
            an ? "Timing follows Spotify's beat grid." : "Spotify's beat data wasn't available, so the playhead uses the BPM and may drift.")]),
      ]));
}
function dlPart(g, sel, sec) {
  return (sel && g.parts.find((p) => p.name === sel)) || (sec >= 0 && g.map?.[sec] && g.parts.find((p) => p.name === g.map[sec])) || g.parts[0];
}

function render() { return dh(DrumLab); }
