// Crate Digger: asks a local Ollama model for songs, then keeps only the ones Spotify search can find.
const CD = Spicetify.React, ch = CD.createElement;
const CD_OLLAMA = "http://localhost:11434";
const CD_LS = { model: "localai:model", seen: "cratedigger:seen", saved: "cratedigger:last" };
const cdGet = (k, d) => { try { return JSON.parse(Spicetify.LocalStorage.get(k)) ?? d; } catch { return d; } };
const cdSet = (k, v) => Spicetify.LocalStorage.set(k, JSON.stringify(v));

const CD_MODES = {
  deep: { label: "Deep Cuts", glyph: "◐", blurb: "Underground, small artists, B-sides", hue: 265,
    ask: "underground and niche: small artists, overlooked album tracks, regional scenes, B-sides. Avoid anything that was a chart hit. niche should be 7-10." },
  hits: { label: "Crazy Hits", glyph: "✦", blurb: "Huge bangers they somehow missed", hue: 330,
    ask: "massive, euphoric, undeniable hits and anthems from adjacent genres that this listener has probably never played. niche should be 0-3." },
  wild: { label: "Wildcard", glyph: "✺", blurb: "Big genre jumps that still fit", hue: 160,
    ask: "surprising cross-genre leaps: songs from different genres, countries or decades that share the same energy, mood or production feel. Mix niche levels." },
  time: { label: "Time Machine", glyph: "◷", blurb: "Older gems behind today's sound", hue: 35,
    ask: "older songs (at least 15 years old) that influenced the sound of this listener's taste: roots, originals, forgotten classics. Mix niche levels." },
};

const CD_SCHEMA = { type: "object", required: ["picks"], properties: { picks: { type: "array", items: { type: "object",
  required: ["artist", "title", "why", "niche"], properties: { artist: { type: "string" }, title: { type: "string" }, why: { type: "string" }, niche: { type: "integer" } } } } } };

async function cdModels() {
  try { const r = await fetch(CD_OLLAMA + "/api/tags"); return (await r.json()).models.map((m) => m.name); } catch { return null; }
}
async function cdAsk(model, system, user) {
  const r = await fetch(CD_OLLAMA + "/api/chat", { method: "POST", body: JSON.stringify({
    model, stream: false, think: false, format: CD_SCHEMA, options: { temperature: 0.95, num_ctx: 4096 },
    messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
  if (!r.ok) throw new Error(`Ollama ${r.status}: ${(await r.text()).slice(0, 120)}`);
  return JSON.parse((await r.json()).message.content).picks || [];
}
const cdNorm = (s) => (s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
async function cdFind(pick) {
  const G = Spicetify.GraphQL, def = G?.Definitions?.searchModalResults;
  if (!def) throw new Error("Spotify search missing in this client version");
  const res = await G.Request(def, { searchTerm: `${pick.title} ${pick.artist}`, offset: 0, limit: 10, numberOfTopResults: 10,
    includeAudiobooks: false, includePreReleases: false, includeArtistHasConcertsField: false, includeAuthors: false });
  const tracks = (res?.data?.searchV2?.topResultsV2?.itemsV2 ?? []).map((i) => i?.item?.data).filter((d) => d?.__typename === "Track");
  const a = cdNorm(pick.artist);
  // Keep only real matches: same artist. Drops songs the model made up.
  const hit = tracks.find((t) => (t.artists?.items ?? []).some((x) => { const n = cdNorm(x?.profile?.name); return n && (n.includes(a) || a.includes(n)); }));
  if (!hit) return null;
  const art = hit.albumOfTrack?.coverArt?.sources ?? [];
  return { ...pick, uri: hit.uri, name: hit.name, artists: (hit.artists?.items ?? []).map((x) => x?.profile?.name).join(", "),
    album: hit.albumOfTrack?.name, img: (art.find((s) => s.width >= 300) || art[art.length - 1] || {}).url };
}
function cdSeeds() {
  const item = Spicetify.Player.data?.item, m = item?.metadata || {};
  const log = cdGet("listenlog:entries", []), count = {};
  for (const e of log.slice(-800)) if (e.artist) count[e.artist] = (count[e.artist] || 0) + 1;
  const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([a]) => a);
  return { now: m.title ? `${m.title} by ${m.artist_name}` : "", top };
}

const cdCss = `
.cd{position:relative;min-height:100vh;color:#fff;overflow:hidden;font-feature-settings:"ss01"}
.cd-bg{position:absolute;inset:0;z-index:0;background:#07060d;overflow:hidden}
.cd-blob{position:absolute;width:60vmax;height:60vmax;border-radius:50%;filter:blur(90px);opacity:.55;mix-blend-mode:screen;animation:cdfloat 22s ease-in-out infinite alternate}
.cd-blob.b2{animation-duration:28s;animation-direction:alternate-reverse}
.cd-blob.b3{animation-duration:34s}
@keyframes cdfloat{0%{transform:translate(-20%,-10%) scale(1)}50%{transform:translate(30%,20%) scale(1.25)}100%{transform:translate(-5%,40%) scale(.9)}}
.cd-grain{position:absolute;inset:0;opacity:.07;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.cd-in{position:relative;z-index:1;padding:56px 48px 80px;max-width:1400px;margin:0 auto}
.cd h1{font-size:clamp(48px,7vw,104px);line-height:.9;font-weight:900;letter-spacing:-.04em;margin:0;
  background:linear-gradient(100deg,#fff 20%,hsl(var(--cdh) 100% 75%) 60%,#fff 90%);background-size:200% auto;-webkit-background-clip:text;color:transparent;animation:cdshine 6s linear infinite}
@keyframes cdshine{to{background-position:200% center}}
.cd-sub{color:rgba(255,255,255,.65);margin:14px 0 34px;font-size:15px}
.cd-modes{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.cd-mode{cursor:pointer;border-radius:22px;padding:20px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(18px);transition:all .25s;text-align:left;color:#fff}
.cd-mode:hover{transform:translateY(-3px);background:rgba(255,255,255,.1)}
.cd-mode.on{background:linear-gradient(140deg,hsla(var(--h),95%,60%,.55),hsla(calc(var(--h) + 40),95%,55%,.25));border-color:hsla(var(--h),100%,75%,.8);box-shadow:0 10px 40px hsla(var(--h),100%,60%,.35)}
.cd-mode .g{font-size:28px}.cd-mode b{display:block;font-size:19px;margin:8px 0 2px}.cd-mode span{font-size:13px;opacity:.75}
.cd-bar{display:flex;gap:12px;margin:22px 0 10px;align-items:center;flex-wrap:wrap}
.cd-input{flex:1;min-width:260px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);border-radius:999px;padding:14px 22px;color:#fff;font-size:15px;outline:none}
.cd-input:focus{border-color:hsl(var(--cdh) 100% 75%)}
.cd-go{border:0;border-radius:999px;padding:14px 34px;font-weight:800;font-size:15px;cursor:pointer;color:#0b0716;background:linear-gradient(90deg,#fff,hsl(var(--cdh) 100% 80%));box-shadow:0 0 30px hsla(var(--cdh),100%,70%,.5);transition:transform .15s}
.cd-go:hover{transform:scale(1.04)}.cd-go:disabled{opacity:.5;cursor:wait}
.cd-ghost{border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;border-radius:999px;padding:12px 20px;cursor:pointer;font-weight:600}
.cd-chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:26px}
.cd-chip{font-size:12px;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.1);cursor:pointer}
.cd-chip.off{opacity:.35;text-decoration:line-through}
.cd-status{margin:10px 0 24px;color:rgba(255,255,255,.75);display:flex;gap:10px;align-items:center}
.cd-dots span{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#fff;animation:cdb 1s infinite}
.cd-dots span:nth-child(2){animation-delay:.15s}.cd-dots span:nth-child(3){animation-delay:.3s}
@keyframes cdb{0%,100%{opacity:.2;transform:translateY(0)}50%{opacity:1;transform:translateY(-5px)}}
.cd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:22px}
.cd-card{position:relative;border-radius:20px;overflow:hidden;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);animation:cdin .6s cubic-bezier(.2,.9,.3,1.2) both;transition:transform .3s,box-shadow .3s}
.cd-card:hover{transform:translateY(-6px) rotate(-.4deg);box-shadow:0 22px 50px rgba(0,0,0,.5),0 0 0 1px hsla(var(--cdh),100%,75%,.5)}
@keyframes cdin{from{opacity:0;transform:translateY(30px) scale(.94)}}
.cd-art{position:relative;aspect-ratio:1;overflow:hidden}
.cd-art img{width:100%;height:100%;object-fit:cover;transition:transform .6s}
.cd-card:hover .cd-art img{transform:scale(1.08)}
.cd-art::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 45%,rgba(0,0,0,.85))}
.cd-play{position:absolute;right:14px;bottom:14px;z-index:2;width:52px;height:52px;border-radius:50%;border:0;cursor:pointer;background:#fff;color:#000;font-size:20px;opacity:0;transform:translateY(10px);transition:all .25s;box-shadow:0 8px 24px rgba(0,0,0,.5)}
.cd-card:hover .cd-play{opacity:1;transform:none}
.cd-card.playing .cd-art img{animation:cdspin 9s linear infinite;border-radius:50%}
@keyframes cdspin{to{transform:rotate(360deg)}}
.cd-t{position:absolute;left:16px;right:76px;bottom:14px;z-index:2}
.cd-t b{display:block;font-size:17px;line-height:1.2;text-shadow:0 2px 8px #000}
.cd-t span{font-size:13px;opacity:.8}
.cd-body{padding:14px 16px 16px}
.cd-why{font-size:13px;line-height:1.45;color:rgba(255,255,255,.78);min-height:38px}
.cd-meta{display:flex;justify-content:space-between;align-items:center;margin-top:12px}
.cd-niche{display:flex;gap:3px}.cd-niche i{width:9px;height:9px;border-radius:2px;background:rgba(255,255,255,.15)}
.cd-niche i.f{background:hsl(var(--cdh) 100% 72%);box-shadow:0 0 6px hsl(var(--cdh) 100% 72%)}
.cd-acts button{background:none;border:0;color:#fff;opacity:.6;cursor:pointer;font-size:12px;padding:4px 6px}
.cd-acts button:hover{opacity:1}
.cd-err{background:rgba(255,60,90,.15);border:1px solid rgba(255,60,90,.5);padding:16px 20px;border-radius:14px;margin-bottom:20px;line-height:1.5}
.cd-err code{background:rgba(0,0,0,.4);padding:2px 6px;border-radius:4px}
.cd-foot{display:flex;gap:12px;margin-top:30px}
select.cd-input{flex:0 0 auto;min-width:0;padding:12px 16px}
`;

function CrateDigger() {
  const [mode, setMode] = CD.useState("deep");
  const [vibe, setVibe] = CD.useState("");
  const [models, setModels] = CD.useState(undefined);
  const [model, setModel] = CD.useState(cdGet(CD_LS.model, "qwen3:8b"));
  const [busy, setBusy] = CD.useState("");
  const [err, setErr] = CD.useState("");
  const [cards, setCards] = CD.useState(cdGet(CD_LS.saved, []));
  const [seeds] = CD.useState(cdSeeds);
  const [off, setOff] = CD.useState(new Set());
  const [playing, setPlaying] = CD.useState(Spicetify.Player.data?.item?.uri);

  CD.useEffect(() => { cdModels().then(setModels); }, []);
  CD.useEffect(() => { const f = () => setPlaying(Spicetify.Player.data?.item?.uri); Spicetify.Player.addEventListener("songchange", f); return () => Spicetify.Player.removeEventListener("songchange", f); }, []);
  CD.useEffect(() => { cdSet(CD_LS.saved, cards); }, [cards]);

  const dig = async () => {
    setErr(""); setCards([]); setBusy("Your local AI is digging through the crates");
    const seen = cdGet(CD_LS.seen, []);
    const taste = [seeds.now && `Now playing: ${seeds.now}`, seeds.top.filter((a) => !off.has(a)).length && `Most played artists: ${seeds.top.filter((a) => !off.has(a)).join(", ")}`, vibe && `Requested vibe: ${vibe}`].filter(Boolean).join("\n");
    const system = "You are an obsessive record-store crate digger with encyclopedic music knowledge. Only suggest songs that really exist, with the exact official title and primary artist name. Never invent songs. Answer with JSON only.";
    const user = `${taste || "No listening data yet: pick a varied, exciting starting set."}\n\nFind 16 songs that are ${CD_MODES[mode].ask}\nNo songs by the artists listed above. No duplicates. Do not suggest any of these: ${seen.slice(-80).join("; ") || "none"}.\nFor each: artist, title, why (one vivid sentence, max 22 words, about the sound), niche (0 = global smash, 10 = almost unknown).`;
    try {
      const picks = await cdAsk(model, system, user);
      setBusy(`Checking ${picks.length} picks against Spotify`);
      const found = [], known = new Set(cdGet("listenlog:entries", []).map((e) => e.uri));
      await Promise.all(picks.map(async (p) => {
        try { const c = await cdFind(p); if (c && !known.has(c.uri) && !found.some((f) => f.uri === c.uri)) { found.push(c); setCards([...found]); } } catch {}
      }));
      cdSet(CD_LS.seen, [...seen, ...picks.map((p) => `${p.title} - ${p.artist}`)].slice(-300));
      if (!found.length) setErr("None of the AI's picks matched real Spotify tracks. Try again or pick a bigger model.");
    } catch (e) {
      setErr(String(e.message || e).includes("Failed to fetch") ? "OLLAMA_DOWN" : String(e.message || e));
    }
    setBusy("");
  };
  const saveAll = async () => {
    try {
      const P = Spicetify.Platform, name = `Crate Digger: ${CD_MODES[mode].label} ${new Date().toLocaleDateString()}`;
      const res = await P.RootlistAPI.createPlaylist(name, { before: "start" }), uri = typeof res === "string" ? res : res?.uri;
      await P.PlaylistAPI.add(uri, cards.map((c) => c.uri), { after: "end" });
      Spicetify.showNotification(`Saved ${cards.length} songs to "${name}"`);
    } catch (e) { Spicetify.showNotification("Could not create playlist: " + (e.message || e), true); }
  };
  const like = async (c) => { try { await Spicetify.Platform.LibraryAPI.add({ uris: [c.uri] }); Spicetify.showNotification("Liked " + c.name); } catch { Spicetify.showNotification("Like failed", true); } };
  const queue = async (c) => { await Spicetify.addToQueue([{ uri: c.uri }]); Spicetify.showNotification("Queued " + c.name); };
  const hue = CD_MODES[mode].hue;

  return ch("div", { className: "cd", style: { "--cdh": hue } },
    ch("style", null, cdCss),
    ch("div", { className: "cd-bg" },
      ch("div", { className: "cd-blob", style: { background: `hsl(${hue} 100% 55%)`, left: "-10%", top: "-20%" } }),
      ch("div", { className: "cd-blob b2", style: { background: `hsl(${hue + 60} 100% 50%)`, right: "-25%", top: "10%" } }),
      ch("div", { className: "cd-blob b3", style: { background: `hsl(${hue - 70} 100% 45%)`, left: "20%", bottom: "-40%" } }),
      ch("div", { className: "cd-grain" })),
    ch("div", { className: "cd-in" },
      ch("h1", null, "Crate", ch("br"), "Digger"),
      ch("div", { className: "cd-sub" }, `Picked by ${model} on your own PC, then checked against Spotify search. Songs the AI made up are dropped.`),
      ch("div", { className: "cd-modes" }, Object.entries(CD_MODES).map(([k, m]) =>
        ch("button", { key: k, className: "cd-mode" + (k === mode ? " on" : ""), style: { "--h": m.hue }, onClick: () => setMode(k) },
          ch("div", { className: "g" }, m.glyph), ch("b", null, m.label), ch("span", null, m.blurb)))),
      ch("div", { className: "cd-bar" },
        ch("input", { className: "cd-input", placeholder: "Optional vibe: \"rainy night drive\", \"90s Japanese city pop\", \"songs like a boss fight\"", value: vibe,
          onChange: (e) => setVibe(e.target.value), onKeyDown: (e) => e.key === "Enter" && !busy && dig() }),
        models && models.length > 0 && ch("select", { className: "cd-input", value: model, onChange: (e) => { setModel(e.target.value); cdSet(CD_LS.model, e.target.value); } },
          (models.includes(model) ? models : [model, ...models]).map((m) => ch("option", { key: m, value: m, style: { color: "#000" } }, m))),
        ch("button", { className: "cd-go", disabled: !!busy, onClick: dig }, busy ? "Digging" : "Dig")),
      (seeds.now || seeds.top.length > 0) && ch("div", { className: "cd-chips" },
        seeds.now && ch("span", { className: "cd-chip" }, "Now: " + seeds.now),
        seeds.top.map((a) => ch("span", { key: a, className: "cd-chip" + (off.has(a) ? " off" : ""), title: "Click to leave this artist out",
          onClick: () => { const n = new Set(off); n.has(a) ? n.delete(a) : n.add(a); setOff(n); } }, a))),
      (err === "OLLAMA_DOWN" || models === null) && ch("div", { className: "cd-err" },
        "Can't reach Ollama on ", ch("code", null, "localhost:11434"), ". Start it from the Start menu (Ollama), or run ", ch("code", null, "ollama serve"), ".",
        ch("br"), "Then make sure the model is downloaded: ", ch("code", null, `ollama pull ${model}`)),
      err && err !== "OLLAMA_DOWN" && ch("div", { className: "cd-err" }, err),
      busy && ch("div", { className: "cd-status" }, ch("span", { className: "cd-dots" }, ch("span"), ch("span"), ch("span")), busy),
      ch("div", { className: "cd-grid" }, cards.map((c, i) =>
        ch("div", { key: c.uri, className: "cd-card" + (playing === c.uri ? " playing" : ""), style: { animationDelay: `${i * 0.05}s` } },
          ch("div", { className: "cd-art" }, c.img && ch("img", { src: c.img, loading: "lazy" }),
            ch("div", { className: "cd-t" }, ch("b", null, c.name), ch("span", null, c.artists)),
            ch("button", { className: "cd-play", onClick: () => Spicetify.Player.playUri(c.uri) }, "▶")),
          ch("div", { className: "cd-body" },
            ch("div", { className: "cd-why" }, c.why),
            ch("div", { className: "cd-meta" },
              ch("div", { className: "cd-niche", title: `AI niche rating ${c.niche}/10` }, Array.from({ length: 10 }, (_, j) => ch("i", { key: j, className: j < c.niche ? "f" : "" }))),
              ch("div", { className: "cd-acts" },
                ch("button", { onClick: () => queue(c) }, "Queue"),
                ch("button", { onClick: () => like(c) }, "Like"))))))),
      cards.length > 0 && !busy && ch("div", { className: "cd-foot" },
        ch("button", { className: "cd-go", onClick: saveAll }, `Save all ${cards.length} to a playlist`),
        ch("button", { className: "cd-ghost", onClick: () => { cards.forEach((c) => queue(c)); } }, "Queue all"),
        ch("button", { className: "cd-ghost", onClick: dig }, "Dig again"))));
}

function render() { return ch(CrateDigger); }
