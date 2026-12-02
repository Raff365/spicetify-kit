// Listen Log page. Data comes from recorder.js (LocalStorage "listenlog:entries").
const LL_KEY = "listenlog:entries";
const LL = Spicetify.React, h = LL.createElement;

function llLoad() { try { return JSON.parse(Spicetify.LocalStorage.get(LL_KEY) || "[]"); } catch { return []; } }
function llPlayed(e) { return e.ms != null ? e.ms : Math.min(Date.now() - e.ts, e.dur || 0); }
function llTop(list, keyFn, n = 10) {
  const map = new Map();
  for (const e of list) { const k = keyFn(e); if (!k) continue; const v = map.get(k) || { k, e, n: 0 }; v.n++; map.set(k, v); }
  return [...map.values()].sort((a, b) => b.n - a.n).slice(0, n);
}
function llMins(list) { return Math.round(list.reduce((s, e) => s + llPlayed(e), 0) / 60000); }

const llCss = `
.ll{padding:32px 40px;color:var(--spice-text);max-width:1100px}
.ll h1{font-size:44px;font-weight:900;margin:0 0 4px}
.ll .tabs{display:flex;gap:8px;margin:18px 0 24px}
.ll .tabs button{border:0;border-radius:999px;padding:6px 14px;cursor:pointer;background:var(--spice-card);color:var(--spice-text)}
.ll .tabs button.on{background:var(--spice-button);color:var(--spice-main)}
.ll .stats{display:flex;gap:16px;margin-bottom:28px}
.ll .stat{background:var(--spice-card);border-radius:12px;padding:16px 22px;min-width:150px}
.ll .stat b{display:block;font-size:32px}
.ll .cols{display:grid;grid-template-columns:1fr 1fr;gap:28px}
.ll h2{font-size:20px;margin:0 0 10px}
.ll .row{display:flex;align-items:center;gap:12px;padding:6px 8px;border-radius:6px;cursor:pointer}
.ll .row:hover{background:var(--spice-card)}
.ll .row img{width:40px;height:40px;border-radius:4px;object-fit:cover}
.ll .row .t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ll .row .s{color:var(--spice-subtext);font-size:13px}
.ll .clear{margin-top:28px;background:none;border:1px solid var(--spice-subtext);color:var(--spice-subtext);border-radius:999px;padding:6px 14px;cursor:pointer}
`;

function llImg(src) { return src ? h("img", { src: src.replace("spotify:image:", "https://i.scdn.co/image/") }) : h("div", { style: { width: 40, height: 40 } }); }

function ListenLog() {
  const [range, setRange] = LL.useState("today");
  const [all, setAll] = LL.useState(llLoad);
  LL.useEffect(() => { const t = setInterval(() => setAll(llLoad()), 10000); return () => clearInterval(t); }, []);
  const day = new Date(); day.setHours(0, 0, 0, 0);
  const since = { today: day.getTime(), week: Date.now() - 7 * 864e5, month: Date.now() - 30 * 864e5, all: 0 }[range];
  const list = all.filter((e) => e.ts >= since);
  const artists = llTop(list, (e) => e.artist);
  const tracks = llTop(list, (e) => e.uri);
  const recent = list.slice(-30).reverse();
  const play = (uri) => Spicetify.Player.playUri(uri);
  const row = (e, sub, key) => h("div", { className: "row", key, onClick: () => play(e.uri) }, llImg(e.img),
    h("div", { className: "t" }, h("div", null, e.title), h("div", { className: "s" }, e.artist)), h("div", { className: "s" }, sub));

  return h("div", { className: "ll" },
    h("style", null, llCss),
    h("h1", null, "Listen Log"),
    h("div", { className: "s", style: { color: "var(--spice-subtext)" } }, "Stored on this computer only. Recording started when this app was installed."),
    h("div", { className: "tabs" }, ["today", "week", "month", "all"].map((r) =>
      h("button", { key: r, className: r === range ? "on" : "", onClick: () => setRange(r) }, { today: "Today", week: "7 days", month: "30 days", all: "All time" }[r]))),
    h("div", { className: "stats" },
      h("div", { className: "stat" }, h("b", null, list.length), "plays"),
      h("div", { className: "stat" }, h("b", null, llMins(list)), "minutes"),
      h("div", { className: "stat" }, h("b", null, new Set(list.map((e) => e.artist)).size), "artists")),
    h("div", { className: "cols" },
      h("div", null, h("h2", null, "Top tracks"), tracks.map((t, i) => row(t.e, `${t.n}x`, t.k)),
        h("h2", { style: { marginTop: 24 } }, "Top artists"),
        artists.map((a) => h("div", { className: "row", key: a.k }, h("div", { className: "t" }, a.k), h("div", { className: "s" }, `${a.n} plays`)))),
      h("div", null, h("h2", null, "Recent"), recent.map((e) => row(e, new Date(e.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), e.ts)))),
    h("button", { className: "clear", onClick: () => { if (confirm("Clear all listen history?")) { Spicetify.LocalStorage.set(LL_KEY, "[]"); setAll([]); } } }, "Clear history"));
}

function render() { return h(ListenLog); }
