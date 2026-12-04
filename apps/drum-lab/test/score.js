// Drum Lab accuracy test: the local model guesses songs from songs.js without the library, scored against the library.
// Needs Ollama with qwen3:8b running. About 40 s per song on a free GPU. Results are saved per song, so a stopped run resumes.
// node apps/drum-lab/test/score.js [songs=40] [out=score.json]
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, ".."), [N = "40", out = "score.json"] = process.argv.slice(2);
global.Spicetify = { React: { createElement() {} }, LocalStorage: { get: () => null, set() {} } };
global.indexedDB = { open: () => ({}) };
global.localStorage = {};
const fix = (x) => x.replace(/^(const|let) /gm, "var ").replace(/^(async )?function (\w+)/gm, "var $2 = $1function");
eval(fix(fs.readFileSync(path.join(dir, "songs.js"), "utf8")));
const src = fs.readFileSync(path.join(dir, "index.js"), "utf8");
eval(fix(src.slice(0, src.indexOf("// Synth drum kit"))));

const cat = (n) => (/pre/i.test(n) ? "pre" : /chorus/i.test(n) ? "chorus" : /verse/i.test(n) ? "verse" : /intro/i.test(n) ? "intro" : /outro/i.test(n) ? "outro" : /bridge/i.test(n) ? "bridge" : /solo/i.test(n) ? "solo" : "other");
const FAM = { rock8: "back", basic: "back", pop: "back", sixteenths: "back", motorik: "back", hiphop: "back", breakbeat: "back", funk: "back", halftime: "half", trap: "half", onedrop: "half", fouronfloor: "four", punk: "fast", metal: "fast", jazz: "swing", hatsonly: "sparse", kickpulse: "sparse", silent: "sparse", tomgroove: "toms" };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const sample = [...DL_SONGS].sort(() => rnd() - 0.5).slice(0, +N);

function score(song, g) {
  const r = { parts: 0, matched: 0, groove: 0, family: 0, keeper: 0, ghost: 0, bell: 0 };
  for (const p of song.parts) {
    r.parts++;
    const m = g.parts.find((q) => cat(q.name) === cat(p.name));
    if (!m) continue;
    r.matched++;
    r.groove += m.groove === p.groove; r.family += FAM[m.groove] === FAM[p.groove];
    r.keeper += m.timekeeper === p.timekeeper; r.ghost += !!m.ghost_notes === !!p.ghost_notes; r.bell += (m.bell && m.bell !== "none") === (p.bell !== "none");
  }
  return r;
}
(async () => {
  const res = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : [];
  for (const song of sample) {
    if (res.find((x) => x.title === song.title && x.artist === song.artist)) continue;
    const meta = { title: song.title, artist: song.artist }, row = { title: song.title, artist: song.artist };
    for (const [mode, opts] of [["model", { library: false, bpm: song.bpm }]]) {
      const t = Date.now();
      try { const g = await dlAskGroove("qwen3:8b", meta, null, opts); row[mode] = score(song, g); row[mode + "_parts"] = g.parts.map((p) => `${p.name}:${p.groove}/${p.timekeeper}${p.ghost_notes ? "/g" : ""}${p.bell !== "none" ? "/bell" : ""}`); }
      catch (e) { row[mode] = { error: String(e.message || e) }; }
      row[mode + "_s"] = Math.round((Date.now() - t) / 1000);
    }
    res.push(row); fs.writeFileSync(out, JSON.stringify(res, null, 1));
    console.log(res.length, song.artist, "-", song.title, row.model_s + "s");
  }
  const tot = (mode) => res.reduce((a, r) => { for (const k in r[mode] || {}) a[k] = (a[k] || 0) + (r[mode][k] || 0); return a; }, {});
  for (const mode of ["model"]) {
    const t = tot(mode), pct = (k) => ((100 * t[k]) / t.matched).toFixed(0) + "%";
    console.log(mode.padEnd(7), `parts found ${((100 * t.matched) / t.parts).toFixed(0)}%  groove ${pct("groove")}  feel family ${pct("family")}  hat/ride ${pct("keeper")}  ghosts ${pct("ghost")}  bell ${pct("bell")}`);
  }
})();
