// Disc Deck: your Spotify library as 3D CD jewel cases (pure CSS 3D, no libraries).
// Views: Shelf (spines out), Ring, Crate (flip through) and Wall. Open a case to pull the disc out and read the tracklist,
// play from the spinning-disc deck, and restyle everything in the Studio panel (saved in IndexedDB, since Spotify
// does not keep window.localStorage across restarts reliably).
const DD = Spicetify.React, h = DD.createElement;

// ---------- settings ----------
const DD_DEFAULT = {
  view: "ring", size: 200, gap: 18, tilt: 8, persp: 1400, labels: true, autospin: false,
  disc: "holo", spin: 1, discInDeck: true,
  caseStyle: "jewel", tint: "#9fd8ff", shelf: "wood",
  bg: "ambient", accent: "#ff3b6b", glow: 0.6, reflect: true, motion: "full",
  sort: "recent", filter: "all",
};
const DD_PRESETS = {
  "Record Store": { view: "shelf", caseStyle: "jewel", shelf: "wood", bg: "ambient", disc: "silver", accent: "#ffb020", glow: 0.3, tilt: 6, labels: true },
  "Neon Night": { view: "ring", caseStyle: "neon", shelf: "neon", bg: "aurora", disc: "holo", accent: "#ff2bd6", glow: 1, tilt: 12, autospin: true },
  "90s Bedroom": { view: "crate", caseStyle: "jewel", shelf: "wood", bg: "solid", disc: "picture", accent: "#4fd1ff", glow: 0.4, tilt: 14 },
  "Gallery": { view: "wall", caseStyle: "digipak", shelf: "none", bg: "solid", disc: "black", accent: "#ffffff", glow: 0, reflect: false, labels: false },
  "Holo Rave": { view: "ring", caseStyle: "tinted", tint: "#c06bff", shelf: "glass", bg: "stars", disc: "holo", accent: "#7dfcff", glow: 1, spin: 2.2, autospin: true },
  "Gold Record": { view: "shelf", caseStyle: "slim", shelf: "steel", bg: "ambient", disc: "gold", accent: "#ffd34d", glow: 0.7 },
};

const ddReq = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const ddDb = new Promise((ok, no) => { const r = indexedDB.open("disc-deck", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const ddLoad = async (k, d) => { try { return (await ddReq((await ddDb).transaction("kv").objectStore("kv").get(k))) ?? d; } catch { return d; } };
const ddSave = async (k, v) => { try { await ddReq((await ddDb).transaction("kv", "readwrite").objectStore("kv").put(v, k)); } catch {} };

// ---------- Spotify data ----------
const ddImg = (u) => {
  if (!u) return "";
  if (u.startsWith("spotify:image:")) return "https://i.scdn.co/image/" + u.slice(14);
  if (u.startsWith("spotify:mosaic:")) return "https://mosaic.scdn.co/300/" + u.slice(15).split(":").join("");
  return u;
};
const ddPick = (imgs) => { const a = (imgs || []).map((i) => (typeof i === "string" ? { url: i } : i)).filter((i) => i?.url); return ddImg((a.find((i) => (i.width || 300) >= 300) || a[0] || {}).url); };
const ddWeb = (path) => Spicetify.CosmosAsync.get("https://api.spotify.com/v1/" + path);
const ddMs = (x) => x?.duration?.milliseconds ?? x?.duration?.totalMilliseconds ?? x?.duration_ms ?? (typeof x?.duration === "number" ? x.duration : 0);
// One track from any of Spotify's shapes (Platform API, GraphQL, Web API).
function ddTrack(x) {
  const t = x?.track?.uri ? x.track : x?.itemV2?.data || x?.item?.data || x;
  if (!t?.uri || !t.uri.includes(":track:")) return null;
  const artists = t.artists?.items ? t.artists.items.map((a) => a?.profile?.name) : (t.artists || []).map((a) => a?.name);
  const img = ddPick(t.album?.images || t.albumOfTrack?.coverArt?.sources || t.album?.coverArt?.sources);
  return { uri: t.uri, name: t.name, artists: artists.filter(Boolean).join(", "), ms: ddMs(t), img };
}
async function ddLibrary() {
  const out = [{ kind: "liked", uri: "liked", name: "Liked Songs", by: "You", img: "", added: Infinity }];
  const walk = (items) => { for (const i of items || []) { if (i.type === "folder") walk(i.items); else if (i.uri?.includes(":playlist:")) out.push({ kind: "playlist", uri: i.uri, name: i.name, by: i.owner?.name || i.ownerName || "", img: ddPick(i.images), added: i.addedAt?.getTime?.() || Date.parse(i.addedAt) || 0 }); } };
  try { walk((await Spicetify.Platform.RootlistAPI.getContents())?.items); }
  catch { try { let o = 0, r; do { r = await ddWeb(`me/playlists?limit=50&offset=${o}`); walk((r.items || []).map((p) => ({ ...p, type: "playlist" }))); o += 50; } while (r?.next && o < 500); } catch {} }
  let albums = [];
  try {
    const r = await Spicetify.Platform.LibraryAPI.getContents({ filters: ["0"], limit: 400, offset: 0 });
    albums = (r?.items || []).filter((i) => i.uri?.includes(":album:")).map((i) => ({ kind: "album", uri: i.uri, name: i.name, by: (i.artists || []).map((a) => a.name).join(", "), img: ddPick(i.images), added: Date.parse(i.addedAt) || 0 }));
  } catch {}
  if (!albums.length) try {
    let o = 0, r; do { r = await ddWeb(`me/albums?limit=50&offset=${o}`); for (const x of r.items || []) albums.push({ kind: "album", uri: x.album.uri, name: x.album.name, by: x.album.artists.map((a) => a.name).join(", "), img: ddPick(x.album.images), added: Date.parse(x.added_at) || 0 }); o += 50; } while (r?.next && o < 500);
  } catch {}
  return out.concat(albums);
}
async function ddTracks(c) {
  try {
    if (c.kind === "liked") {
      try { const r = await Spicetify.Platform.LibraryAPI.getTracks({ limit: 500, offset: 0 }); const t = (r?.items || []).map(ddTrack).filter(Boolean); if (t.length) return t; } catch {}
      const r = await ddWeb("me/tracks?limit=50"); return (r.items || []).map(ddTrack).filter(Boolean);
    }
    if (c.kind === "playlist") { const r = await Spicetify.Platform.PlaylistAPI.getContents(c.uri, { limit: 500 }); return (r?.items || []).map(ddTrack).filter(Boolean); }
    if (c.kind === "album") {
      const G = Spicetify.GraphQL, def = G?.Definitions?.getAlbum;
      if (def) try { const r = await G.Request(def, { uri: c.uri, locale: "", offset: 0, limit: 50 }); const items = r?.data?.albumUnion?.tracksV2?.items || r?.data?.albumUnion?.tracks?.items || []; const t = items.map(ddTrack).filter(Boolean); if (t.length) return t.map((x) => ({ ...x, img: x.img || c.img })); } catch {}
      const r = await ddWeb(`albums/${c.uri.split(":").pop()}/tracks?limit=50`); return (r.items || []).map(ddTrack).filter(Boolean).map((x) => ({ ...x, img: c.img }));
    }
  } catch (e) { console.warn("[disc-deck] tracks", e); }
  return [];
}
async function ddSearch(q) {
  const G = Spicetify.GraphQL, def = G?.Definitions?.searchModalResults;
  if (!def) return { cases: [], tracks: [] };
  const r = await G.Request(def, { searchTerm: q, offset: 0, limit: 20, numberOfTopResults: 20, includeAudiobooks: false, includePreReleases: false, includeArtistHasConcertsField: false, includeAuthors: false });
  const items = (r?.data?.searchV2?.topResultsV2?.itemsV2 || []).map((i) => i?.item?.data).filter(Boolean), cases = [], tracks = [];
  for (const d of items) {
    if (d.__typename === "Album") cases.push({ kind: "album", uri: d.uri, name: d.name, by: (d.artists?.items || []).map((a) => a?.profile?.name).join(", "), img: ddPick(d.coverArt?.sources), added: 0 });
    else if (d.__typename === "Playlist") cases.push({ kind: "playlist", uri: d.uri, name: d.name, by: d.ownerV2?.data?.name || "", img: ddPick(d.images?.items?.[0]?.sources), added: 0 });
    else if (d.__typename === "Track") { const t = ddTrack(d); if (t) tracks.push(t); }
  }
  return { cases, tracks };
}
const ddCtx = (c) => (c.kind === "liked" ? `spotify:user:${Spicetify.Platform?.username}:collection` : c.uri);
async function ddPlay(c, track, shuffle) {
  try {
    if (shuffle !== undefined && Spicetify.Player.getShuffle?.() !== shuffle) Spicetify.Player.setShuffle?.(shuffle);
    await Spicetify.Platform.PlayerAPI.play({ uri: ddCtx(c) }, {}, track ? { skipTo: { uri: track.uri } } : {});
  } catch { Spicetify.Player.playUri(track?.uri || ddCtx(c)); }
}
const ddFmt = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

// ---------- pieces ----------
function DdCase({ c, s, style, onClick, className = "" }) {
  return h("div", { className: `dd-case dd-${s.caseStyle} ${className}`, style, onClick, title: `${c.name}${c.by ? " / " + c.by : ""}` },
    h("div", { className: "f front" }, c.img ? h("img", { src: c.img, loading: "lazy", draggable: false }) : h("div", { className: "dd-noart" }, c.kind === "liked" ? "♥" : c.name.slice(0, 1)), h("i", { className: "shine" })),
    h("div", { className: "f back" }, c.img && h("img", { src: c.img, loading: "lazy", draggable: false })),
    h("div", { className: "f spine" }, s.labels && h("span", null, c.name, h("b", null, c.by))),
    h("div", { className: "f edge" }), h("div", { className: "f top" }), h("div", { className: "f bottom" }));
}
function DdDisc({ img, s, spinning, size }) {
  return h("div", { className: `dd-disc dd-disc-${s.disc}${spinning ? " on" : ""}`, style: { width: size, height: size, "--art": img ? `url(${img})` : "none", animationDuration: `${4 / Math.max(0.1, s.spin)}s` } },
    h("i", { className: "ring" }), h("i", { className: "hole" }));
}

// Where case i sits in the current view, given the focused index.
function ddPlace(view, i, f, n, s) {
  let k = i - f; const W = s.size, D = s.caseStyle === "slim" ? W * 0.04 : W * 0.075;
  if (view === "ring") {
    if (n > 2) { const m = (((i - f) % n) + n) % n; k = m > n / 2 ? m - n : m; } // ring wraps around
    const step = 360 / Math.max(12, Math.min(n, 24)), R = (W + s.gap) / (2 * Math.tan((step * Math.PI) / 360));
    if (Math.abs(k) > 11) return null;
    return { transform: `translateZ(${-R}px) rotateY(${-k * step}deg) translateZ(${R}px)`, zIndex: 100 - Math.abs(k), opacity: Math.abs(k) > 9 ? 0 : 1 };
  }
  if (view === "crate") {
    if (k < -4 || k > 18) return null;
    // pulled-out case floats above the crate; the rest stand in rows, tops peeking out, flipped ones lean forward
    if (k === 0) return { transform: `translateX(${-W * 0.62}px) translateY(${-W * 0.12}px) translateZ(${W * 0.35}px) rotateY(14deg)`, zIndex: 300 };
    if (k < 0) return { transform: `translateX(${W * 0.45}px) translateY(${W * 0.2}px) translateZ(${W * 0.3 + k * D * 1.6}px) rotateX(-38deg)`, zIndex: 200 + k };
    return { transform: `translateX(${W * 0.45}px) translateY(${W * 0.16 - k * 7}px) translateZ(${-k * D * 2.2}px) rotateX(-8deg)`, zIndex: 200 - k };
  }
  if (view === "shelf") {
    const x = (i - f) * (D + 4);
    if (Math.abs(i - f) > 60) return null;
    return k === 0
      ? { transform: `translateX(${x}px) translateZ(${W * 0.55}px) rotateY(18deg)`, zIndex: 300 }
      : { transform: `translateX(${x + (k > 0 ? W * 0.55 : -W * 0.55)}px) rotateY(90deg)`, zIndex: 200 - Math.abs(k) };
  }
  return null;
}

function DdStudio({ s, set, onClose, presets, savePreset, delPreset }) {
  const row = (label, el) => h("label", { className: "dd-row" }, h("span", null, label), el);
  const sel = (k, opts) => h("select", { value: s[k], onChange: (e) => set({ [k]: e.target.value }) }, Object.entries(opts).map(([v, l]) => h("option", { key: v, value: v }, l)));
  const rng = (k, min, max, step = 1) => h("span", { className: "dd-rng" }, h("input", { type: "range", min, max, step, value: s[k], onChange: (e) => set({ [k]: +e.target.value }) }), h("em", null, s[k]));
  const tog = (k) => h("input", { type: "checkbox", checked: !!s[k], onChange: (e) => set({ [k]: e.target.checked }) });
  const col = (k) => h("input", { type: "color", value: s[k], onChange: (e) => set({ [k]: e.target.value }) });
  const [json, setJson] = DD.useState("");
  return h("aside", { className: "dd-studio" },
    h("header", null, h("b", null, "STUDIO"), h("button", { className: "dd-x", onClick: onClose }, "×")),
    h("h5", null, "Presets"),
    h("div", { className: "dd-presets" },
      Object.keys(DD_PRESETS).map((n) => h("button", { key: n, onClick: () => set({ ...DD_PRESETS[n] }) }, n)),
      Object.keys(presets).map((n) => h("button", { key: "u" + n, className: "mine", onClick: () => set({ ...presets[n] }), onContextMenu: (e) => { e.preventDefault(); delPreset(n); }, title: "Right-click to delete" }, n)),
      h("button", { className: "add", onClick: () => { const n = prompt("Name this look"); if (n) savePreset(n); } }, "+ Save current")),
    h("h5", null, "Layout"),
    row("View", sel("view", { ring: "Ring", shelf: "Shelf", crate: "Crate", wall: "Wall" })),
    row("Case size", rng("size", 120, 320, 5)), row("Spacing", rng("gap", 0, 80)), row("Camera tilt", rng("tilt", -10, 30)),
    row("Perspective", rng("persp", 600, 3000, 50)), row("Spine labels", tog("labels")), row("Ring turns by itself", tog("autospin")),
    h("h5", null, "Disc"),
    row("Finish", sel("disc", { holo: "Holographic", silver: "Silver", gold: "Gold", black: "Black", clear: "Clear", picture: "Picture disc" })),
    row("Spin speed", rng("spin", 0, 4, 0.1)), row("Disc in player", tog("discInDeck")),
    h("h5", null, "Case"),
    row("Style", sel("caseStyle", { jewel: "Jewel case", slim: "Slim", digipak: "Digipak", neon: "Neon edge", tinted: "Tinted" })),
    row("Tint", col("tint")),
    row("Shelf", sel("shelf", { wood: "Wood", glass: "Glass", steel: "Steel", neon: "Neon", none: "None" })),
    h("h5", null, "Scene"),
    row("Background", sel("bg", { ambient: "Cover colors", aurora: "Aurora", stars: "Starfield", solid: "Solid" })),
    row("Accent", col("accent")), row("Glow", rng("glow", 0, 1, 0.05)), row("Reflections", tog("reflect")),
    row("Motion", sel("motion", { full: "Full", reduced: "Reduced" })),
    h("h5", null, "Library"),
    row("Sort", sel("sort", { recent: "Recently added", az: "A to Z", artist: "Artist / owner", type: "Type" })),
    row("Show", sel("filter", { all: "Everything", album: "Albums", playlist: "Playlists" })),
    h("h5", null, "Share a look"),
    h("div", { className: "dd-share" },
      h("button", { onClick: () => { const t = JSON.stringify(s); Spicetify.Platform?.ClipboardAPI?.copy?.(t) ?? navigator.clipboard.writeText(t); Spicetify.showNotification?.("Look copied"); } }, "Copy"),
      h("input", { placeholder: "Paste a look", value: json, onChange: (e) => setJson(e.target.value) }),
      h("button", { onClick: () => { try { set(JSON.parse(json)); setJson(""); } catch { Spicetify.showNotification?.("That isn't a Disc Deck look", true); } } }, "Load")),
    h("button", { className: "dd-reset", onClick: () => set({ ...DD_DEFAULT }, true) }, "Reset everything"));
}

function DiscDeck() {
  const [s, setS] = DD.useState(DD_DEFAULT), [ready, setReady] = DD.useState(false);
  const [presets, setPresets] = DD.useState({});
  const [lib, setLib] = DD.useState(null), [err, setErr] = DD.useState("");
  const [f, setF] = DD.useState(0), [open, setOpen] = DD.useState(null), [tracks, setTracks] = DD.useState(null);
  const [studio, setStudio] = DD.useState(false), [queue, setQueue] = DD.useState(false);
  const [q, setQ] = DD.useState(""), [found, setFound] = DD.useState(null);
  const [now, setNow] = DD.useState({}), [pos, setPos] = DD.useState(0);
  const stage = DD.useRef(null);

  DD.useEffect(() => { Promise.all([ddLoad("settings", {}), ddLoad("presets", {})]).then(([st, pr]) => { setS({ ...DD_DEFAULT, ...st }); setPresets(pr); setReady(true); }); }, []);
  const set = (patch, replace) => setS((o) => { const n = replace ? patch : { ...o, ...patch }; ddSave("settings", n); return n; });
  DD.useEffect(() => { ddLibrary().then(setLib).catch((e) => { setErr(String(e?.message || e)); setLib([]); }); }, []);

  // player state
  DD.useEffect(() => {
    const read = () => { const d = Spicetify.Player.data, m = d?.item?.metadata || {};
      setNow({ uri: d?.item?.uri, title: m.title, artist: m.artist_name, img: ddImg(m.image_xlarge_url || m.image_large_url || m.image_url), playing: Spicetify.Player.isPlaying(), dur: Spicetify.Player.getDuration?.() || 0,
        shuffle: Spicetify.Player.getShuffle?.(), repeat: Spicetify.Player.getRepeat?.() || 0, heart: Spicetify.Player.getHeart?.(), vol: Spicetify.Player.getVolume?.() ?? 1 }); };
    read(); const t = setInterval(() => { setPos(Spicetify.Player.getProgress()); read(); }, 500);
    Spicetify.Player.addEventListener("songchange", read); Spicetify.Player.addEventListener("onplaypause", read);
    return () => { clearInterval(t); Spicetify.Player.removeEventListener("songchange", read); Spicetify.Player.removeEventListener("onplaypause", read); };
  }, []);

  const list = DD.useMemo(() => {
    let l = found ? found.cases : (lib || []);
    if (!found && s.filter !== "all") l = l.filter((c) => c.kind === s.filter || c.kind === "liked");
    const by = { recent: (a, b) => b.added - a.added, az: (a, b) => a.name.localeCompare(b.name), artist: (a, b) => (a.by || "").localeCompare(b.by || ""), type: (a, b) => a.kind.localeCompare(b.kind) }[s.sort];
    return found ? l : [...l].sort(by);
  }, [lib, found, s.sort, s.filter]);
  DD.useEffect(() => { if (f >= list.length) setF(Math.max(0, list.length - 1)); }, [list.length]);

  // ring turns by itself
  DD.useEffect(() => { if (!s.autospin || s.view !== "ring" || open || s.motion === "reduced") return; const t = setInterval(() => setF((x) => (x + 1) % Math.max(1, list.length)), 3500); return () => clearInterval(t); }, [s.autospin, s.view, open, s.motion, list.length]);

  const openCase = (c) => { setOpen(c); setTracks(null); ddTracks(c).then(setTracks); };
  const move = (d) => setF((x) => (s.view === "ring" && list.length ? (x + d + list.length) % list.length : Math.max(0, Math.min(list.length - 1, x + d))));

  // keys and wheel
  DD.useEffect(() => {
    const k = (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") { move(1); e.preventDefault(); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { move(-1); e.preventDefault(); }
      else if (e.key === "Enter" && list[f]) openCase(list[f]);
      else if (e.key === "Escape") { setOpen(null); setStudio(false); setQueue(false); }
      else if (e.key === " ") { Spicetify.Player.togglePlay(); e.preventDefault(); }
      else if (e.key === "/") { document.querySelector(".dd-search")?.focus(); e.preventDefault(); }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  const wheel = DD.useRef(0);
  const onWheel = (e) => { if (s.view === "wall" || open) return; wheel.current += e.deltaY + e.deltaX; if (Math.abs(wheel.current) > 60) { move(Math.sign(wheel.current)); wheel.current = 0; } };

  const search = async (e) => { e.preventDefault(); if (!q.trim()) { setFound(null); return; } try { setFound(await ddSearch(q.trim())); setF(0); } catch (x) { Spicetify.showNotification?.("Search failed", true); } };

  const cur = list[f], accent = s.accent;
  const bgArt = s.bg === "ambient" ? (now.img || cur?.img) : "";
  const vars = { "--acc": accent, "--glow": s.glow, "--tint": s.tint, "--w": s.size + "px", "--h": Math.round(s.size * 0.88) + "px", "--d": Math.round(s.size * (s.caseStyle === "slim" ? 0.04 : 0.075)) + "px", perspective: s.persp + "px" };
  const prog = now.dur ? Math.min(1, pos / now.dur) : 0;

  return h("div", { className: `dd${open ? " dd-has-open" : ""} dd-bg-${s.bg} dd-shelf-${s.shelf}${s.reflect ? " dd-reflect" : ""}${s.motion === "reduced" ? " dd-still" : ""}`, style: vars, onWheel },
    h("style", null, ddCss),
    h("div", { className: "dd-scene-bg", style: bgArt ? { backgroundImage: `url(${bgArt})` } : null }),
    h("header", { className: "dd-top" },
      h("div", { className: "dd-logo" }, h(DdDisc, { img: now.img, s, spinning: now.playing, size: 30 }), "DISC DECK"),
      h("form", { onSubmit: search, className: "dd-sform" }, h("input", { className: "dd-search", value: q, placeholder: "Search albums, playlists, songs   ( / )", onChange: (e) => { setQ(e.target.value); if (!e.target.value) setFound(null); } }),
        found && h("button", { type: "button", onClick: () => { setQ(""); setFound(null); } }, "Back to library")),
      h("div", { className: "dd-views" }, ["ring", "shelf", "crate", "wall"].map((v) => h("button", { key: v, className: s.view === v ? "on" : "", onClick: () => set({ view: v }) }, v))),
      h("button", { className: "dd-studio-btn", onClick: () => setStudio(!studio) }, "Studio")),

    !lib ? h("div", { className: "dd-wait" }, h(DdDisc, { img: "", s, spinning: true, size: 120 }), "Pulling your CDs off the shelf...")
    : err && !list.length ? h("div", { className: "dd-wait" }, "Couldn't read your library: " + err)
    : !list.length ? h("div", { className: "dd-wait" }, found ? "No albums or playlists match. Songs are listed below." : "No albums or playlists yet.")
    : s.view === "wall"
      ? h("div", { className: "dd-wall", ref: stage }, list.map((c, i) => h(DdCase, { key: c.uri, c, s, className: i === f ? "focus" : "", onClick: () => { setF(i); openCase(c); },
          style: { transform: `rotateX(${s.tilt}deg)` } })))
      : h("div", { className: `dd-stage dd-${s.view}`, ref: stage },
          h("div", { className: "dd-world", style: { transform: `rotateX(${-s.tilt}deg)` } },
            s.shelf !== "none" && s.view !== "ring" && h("div", { className: "dd-shelfboard" }),
            list.map((c, i) => { const p = ddPlace(s.view, i, f, list.length, s); return p && h(DdCase, { key: c.uri, c, s, className: i === f ? "focus" : "", style: p, onClick: () => (i === f ? openCase(c) : setF(i)) }); })),
          cur && h("div", { className: "dd-caption" }, h("b", null, cur.name), h("span", null, [cur.kind === "liked" ? "Your liked songs" : cur.kind, cur.by].filter(Boolean).join(" / ")),
            h("div", { className: "dd-cap-btns" }, h("button", { className: "play", onClick: () => ddPlay(cur) }, "▶ Play"), h("button", { onClick: () => openCase(cur) }, "Open case"))),
          h("button", { className: "dd-nav l", onClick: () => move(-1) }, "‹"), h("button", { className: "dd-nav r", onClick: () => move(1) }, "›")),

    found?.tracks?.length > 0 && !open && h("div", { className: "dd-songs" }, h("h5", null, "Songs"), found.tracks.slice(0, 8).map((t) => h("button", { key: t.uri, onClick: () => Spicetify.Player.playUri(t.uri) },
      t.img && h("img", { src: t.img }), h("span", null, h("b", null, t.name), h("i", null, t.artists)), h("em", null, ddFmt(t.ms))))),

    open && h("div", { className: "dd-open", onClick: (e) => e.target === e.currentTarget && setOpen(null) },
      h("div", { className: "dd-open-in" },
        h("div", { className: "dd-open-case" },
          h("div", { className: "dd-tray" }, h(DdDisc, { img: open.img, s, spinning: true, size: Math.round(s.size * 1.05) })),
          h("div", { className: "dd-lid" }, open.img ? h("img", { src: open.img }) : h("div", { className: "dd-noart" }, "♥"), h("i", { className: "shine" }))),
        h("div", { className: "dd-booklet" },
          h("button", { className: "dd-x", onClick: () => setOpen(null) }, "×"),
          h("small", null, open.kind === "liked" ? "LIKED SONGS" : open.kind.toUpperCase()), h("h2", null, open.name), h("p", null, open.by),
          h("div", { className: "dd-cap-btns" }, h("button", { className: "play", onClick: () => ddPlay(open, null, false) }, "▶ Play"), h("button", { onClick: () => ddPlay(open, null, true) }, "Shuffle")),
          !tracks ? h("p", { className: "dd-dim" }, "Reading the liner notes...")
          : !tracks.length ? h("p", { className: "dd-dim" }, "No tracks found.")
          : h("ol", null, tracks.map((t, i) => h("li", { key: t.uri + i, className: t.uri === now.uri ? "now" : "", onClick: () => ddPlay(open, t) },
              h("span", { className: "n" }, t.uri === now.uri && now.playing ? "♫" : i + 1), h("span", { className: "t" }, h("b", null, t.name), h("i", null, t.artists)), h("em", null, ddFmt(t.ms)))))))),

    queue && h("aside", { className: "dd-queue" }, h("header", null, h("b", null, "UP NEXT"), h("button", { className: "dd-x", onClick: () => setQueue(false) }, "×")),
      (Spicetify.Queue?.nextTracks || []).filter((t) => t?.contextTrack?.metadata?.title).slice(0, 30).map((t, i) => { const m = t.contextTrack.metadata;
        return h("div", { key: i, className: "dd-qi" }, h(DdDisc, { img: ddImg(m.image_url), s, spinning: false, size: 38 }), h("span", null, h("b", null, m.title), h("i", null, m.artist_name))); })),
    studio && ready && h(DdStudio, { s, set, onClose: () => setStudio(false), presets,
      savePreset: (n) => { const p = { ...presets, [n]: s }; setPresets(p); ddSave("presets", p); }, delPreset: (n) => { const p = { ...presets }; delete p[n]; setPresets(p); ddSave("presets", p); } }),

    h("footer", { className: "dd-deck" },
      s.discInDeck && h("div", { className: "dd-deck-disc" }, h(DdDisc, { img: now.img, s, spinning: now.playing, size: 74 })),
      h("div", { className: "dd-meta" }, h("b", null, now.title || "Nothing playing"), h("i", null, now.artist || "Pick a CD")),
      h("div", { className: "dd-ctl" },
        h("div", { className: "dd-btns" },
          h("button", { className: now.shuffle ? "on" : "", title: "Shuffle", onClick: () => Spicetify.Player.toggleShuffle() }, "⤮"),
          h("button", { title: "Back", onClick: () => Spicetify.Player.back() }, "⏮"),
          h("button", { className: "big", title: "Play / pause (space)", onClick: () => Spicetify.Player.togglePlay() }, now.playing ? "⏸" : "▶"),
          h("button", { title: "Next", onClick: () => Spicetify.Player.next() }, "⏭"),
          h("button", { className: now.repeat ? "on" : "", title: ["Repeat off", "Repeat all", "Repeat one"][now.repeat], onClick: () => Spicetify.Player.toggleRepeat() }, now.repeat === 2 ? "↻1" : "↻")),
        h("div", { className: "dd-seek" }, h("em", null, ddFmt(pos)),
          h("div", { className: "bar", onClick: (e) => { const r = e.currentTarget.getBoundingClientRect(); Spicetify.Player.seek(((e.clientX - r.left) / r.width) * now.dur); } }, h("i", { style: { width: prog * 100 + "%" } })),
          h("em", null, ddFmt(now.dur)))),
      h("div", { className: "dd-right" },
        h("button", { className: now.heart ? "on heart" : "heart", title: "Like", onClick: () => Spicetify.Player.toggleHeart() }, now.heart ? "♥" : "♡"),
        h("button", { className: queue ? "on" : "", title: "Queue", onClick: () => setQueue(!queue) }, "☰"),
        h("input", { type: "range", min: 0, max: 1, step: 0.01, value: now.vol ?? 1, title: "Volume", onChange: (e) => { Spicetify.Player.setVolume(+e.target.value); setNow((n) => ({ ...n, vol: +e.target.value })); } }))));
}

const ddCss = `
.dd{position:relative;height:100vh;min-height:560px;overflow:hidden;color:#fff;background:#05060a;font-family:inherit;user-select:none;--edge:rgba(255,255,255,.35)}
.dd button{font:inherit;color:inherit;cursor:pointer}
.dd-scene-bg{position:absolute;inset:-60px;background-size:cover;background-position:center;filter:blur(70px) saturate(1.6) brightness(.45);transform:scale(1.2);transition:background-image .8s}
.dd-bg-solid .dd-scene-bg{background:radial-gradient(ellipse at 50% 40%,#151822,#05060a 70%) !important;filter:none}
.dd-bg-aurora .dd-scene-bg{filter:blur(60px);background:radial-gradient(ellipse 50% 40% at 20% 30%,var(--acc),transparent 70%),radial-gradient(ellipse 45% 35% at 80% 25%,#2bffc8,transparent 70%),radial-gradient(ellipse 60% 40% at 50% 90%,#5b3bff,transparent 70%),#03040a !important;opacity:.55;animation:ddaur 18s ease-in-out infinite alternate}
.dd-bg-stars .dd-scene-bg{filter:none;background:radial-gradient(1px 1px at 10% 20%,#fff,transparent),radial-gradient(1px 1px at 30% 70%,#fff,transparent),radial-gradient(1.5px 1.5px at 55% 40%,#cde,transparent),radial-gradient(1px 1px at 80% 10%,#fff,transparent),radial-gradient(2px 2px at 90% 80%,#aaf,transparent),#020208 !important;background-size:240px 240px !important;animation:ddstar 90s linear infinite}
@keyframes ddaur{to{transform:scale(1.35) rotate(8deg)}}
@keyframes ddstar{to{background-position:0 -2400px}}
.dd-top{position:relative;z-index:20;display:flex;align-items:center;gap:14px;padding:16px 26px}
.dd-logo{display:flex;align-items:center;gap:10px;font-weight:900;letter-spacing:.32em;font-size:14px}
.dd-sform{flex:1;display:flex;gap:8px;max-width:560px}
.dd-search{flex:1;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:10px 18px;color:#fff;outline:none}
.dd-search:focus{border-color:var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 30%,transparent)}
.dd-sform button,.dd-views button,.dd-studio-btn{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:8px 14px;font-size:12px;font-weight:700;text-transform:capitalize}
.dd-views{display:flex;gap:4px;margin-left:auto}
.dd-views button.on,.dd-studio-btn{background:var(--acc);border-color:var(--acc);color:#000}
.dd-wait{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:20px;padding-top:18vh;opacity:.8}
/* stage */
.dd-stage{position:absolute;inset:70px 0 110px;display:flex;align-items:center;justify-content:center;perspective:inherit;z-index:2}
.dd-world{position:relative;width:var(--w);height:var(--h);transform-style:preserve-3d;transition:transform .6s}
.dd-case{position:absolute;left:0;top:0;width:var(--w);height:var(--h);transform-style:preserve-3d;transition:transform .55s cubic-bezier(.2,.8,.2,1),opacity .4s;cursor:pointer}
.dd-still .dd-case{transition:none}
.dd-case .f{position:absolute;backface-visibility:hidden;overflow:hidden}
.dd-case .front{inset:0;transform:translateZ(calc(var(--d)/2));background:#111;border-radius:3px}
.dd-case .front img,.dd-case .back img{position:absolute;inset:4% 3% 4% 12%;width:85%;height:92%;object-fit:cover}
.dd-case .front::before{content:"";position:absolute;left:0;top:0;bottom:0;width:10%;background:linear-gradient(90deg,rgba(255,255,255,.25),rgba(255,255,255,.05) 60%,rgba(0,0,0,.4));z-index:2}
.dd-case .front::after{content:"";position:absolute;inset:0;border:1px solid var(--edge);border-radius:3px;background:linear-gradient(125deg,rgba(255,255,255,.28),transparent 30%,transparent 70%,rgba(255,255,255,.12));z-index:3;pointer-events:none}
.dd-case .shine{position:absolute;inset:0;z-index:4;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.45) 50%,transparent 65%);transform:translateX(-120%);transition:transform .9s}
.dd-case:hover .shine,.dd-case.focus .shine{transform:translateX(120%)}
.dd-case .back{inset:0;transform:rotateY(180deg) translateZ(calc(var(--d)/2));background:#0c0c0f}
.dd-case .back img{filter:blur(6px) brightness(.5)}
.dd-case .spine{width:var(--d);height:var(--h);left:calc(50% - var(--d)/2);transform:rotateY(-90deg) translateZ(calc(var(--w)/2));background:linear-gradient(90deg,#0b0b0e,#22232a 50%,#0b0b0e);display:flex;align-items:center;justify-content:center}
.dd-case .spine span{writing-mode:vertical-rl;transform:rotate(180deg);font-size:calc(var(--d)*.55);font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-height:94%;letter-spacing:.04em}
.dd-case .spine b{font-weight:500;opacity:.6;margin-top:.6em}
.dd-case .edge{width:var(--d);height:var(--h);left:calc(50% - var(--d)/2);transform:rotateY(90deg) translateZ(calc(var(--w)/2));background:rgba(200,215,230,.25)}
.dd-case .top,.dd-case .bottom{width:var(--w);height:var(--d);top:calc(50% - var(--d)/2);background:rgba(200,215,230,.28)}
.dd-case .top{transform:rotateX(90deg) translateZ(calc(var(--h)/2))}
.dd-case .bottom{transform:rotateX(-90deg) translateZ(calc(var(--h)/2))}
.dd-noart{position:absolute;inset:0;display:grid;place-items:center;font-size:calc(var(--w)*.35);font-weight:900;background:linear-gradient(135deg,var(--acc),#20103a)}
.dd-case.focus .front{box-shadow:0 0 calc(60px*var(--glow)) color-mix(in srgb,var(--acc) 70%,transparent)}
.dd-slim .front::before{width:4%}
.dd-digipak .front{background:#d8cdb8 !important}.dd-digipak .front::before,.dd-digipak .front::after{display:none}.dd-digipak .front img{inset:0;width:100%;height:100%}.dd-digipak .spine,.dd-digipak .edge,.dd-digipak .top,.dd-digipak .bottom{background:#bfb196}.dd-digipak .spine span{color:#222}
.dd-neon .front::after{border:2px solid var(--acc);box-shadow:0 0 calc(24px*var(--glow)) var(--acc),inset 0 0 calc(18px*var(--glow)) var(--acc)}.dd-neon .spine{background:#050507;box-shadow:inset 0 0 0 1px var(--acc)}.dd-neon .spine span{color:var(--acc);text-shadow:0 0 8px var(--acc)}
.dd-tinted .front::before,.dd-tinted .edge,.dd-tinted .top,.dd-tinted .bottom{background:color-mix(in srgb,var(--tint) 55%,transparent)}.dd-tinted .spine{background:color-mix(in srgb,var(--tint) 70%,#000)}.dd-tinted .front::after{background:linear-gradient(125deg,color-mix(in srgb,var(--tint) 45%,transparent),transparent 40%)}
/* reflections */
.dd-reflect .dd-stage .dd-case.focus{-webkit-box-reflect:below 6px linear-gradient(transparent 62%,rgba(255,255,255,.22))}
/* views */
.dd-ring .dd-world{transform-style:preserve-3d}
.dd-shelfboard{position:absolute;left:-200vw;right:-200vw;height:16px;top:calc(var(--h) + 2px);transform:rotateX(90deg) translateZ(0);transform-origin:top;transform-style:preserve-3d}
.dd-crate .dd-shelfboard{display:none}
.dd-shelf-wood .dd-shelfboard{background:linear-gradient(#6b4226,#3e2412);box-shadow:0 40px 60px rgba(0,0,0,.6)}
.dd-shelf-glass .dd-shelfboard{background:linear-gradient(rgba(180,230,255,.35),rgba(180,230,255,.08));box-shadow:0 0 30px rgba(160,220,255,.25)}
.dd-shelf-steel .dd-shelfboard{background:linear-gradient(#b8bec8,#5d636e)}
.dd-shelf-neon .dd-shelfboard{background:var(--acc);box-shadow:0 0 40px var(--acc),0 0 120px var(--acc)}
.dd-crate .dd-world::after{content:"";position:absolute;left:30%;width:130%;top:62%;height:60%;transform:translateZ(calc(var(--w)*.45));background:linear-gradient(#2a1a10,#160d06);border-radius:6px;box-shadow:inset 0 10px 30px rgba(0,0,0,.7)}
.dd-shelf-neon.dd-crate .dd-world::after,.dd-shelf-glass.dd-crate .dd-world::after,.dd-shelf-steel.dd-crate .dd-world::after{background:rgba(255,255,255,.05);border:2px solid var(--acc);box-shadow:0 0 calc(40px*var(--glow)) var(--acc)}
.dd-shelf-none.dd-crate .dd-world::after{display:none}
.dd-wall{position:absolute;inset:70px 0 110px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--w),1fr));gap:calc(var(--w)*.18) 26px;padding:30px 40px 60px;perspective:inherit;z-index:2}
.dd-wall .dd-case{position:relative;transition:transform .35s}
.dd-wall .dd-case:hover{transform:translateZ(60px) rotateY(-14deg) !important}
.dd-wall .dd-case:hover .front{box-shadow:0 20px 60px rgba(0,0,0,.6),0 0 calc(50px*var(--glow)) var(--acc)}
.dd-caption{position:absolute;left:0;right:0;bottom:10px;text-align:center;z-index:400;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none}
.dd-caption b{font-size:24px;font-weight:900;text-shadow:0 2px 20px rgba(0,0,0,.8),0 0 calc(30px*var(--glow)) var(--acc)}
.dd-caption span{opacity:.7;text-transform:capitalize}
.dd-cap-btns{display:flex;gap:8px;margin-top:6px;pointer-events:auto}
.dd-cap-btns button{border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.4);border-radius:999px;padding:8px 18px;font-weight:700}
.dd-cap-btns button.play{background:var(--acc);border-color:var(--acc);color:#000;box-shadow:0 0 calc(26px*var(--glow)) var(--acc)}
.dd-nav{position:absolute;top:45%;z-index:500;width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);font-size:28px;line-height:1}
.dd-nav.l{left:20px}.dd-nav.r{right:20px}
/* disc */
.dd-disc{position:relative;border-radius:50%;flex:none;background:conic-gradient(from 0deg,#cfd6e0,#f6f8fb,#9aa5b5,#eef2f7,#b7c0cc,#f6f8fb,#cfd6e0);box-shadow:0 4px 18px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.4);animation:ddspin 4s linear infinite;animation-play-state:paused}
.dd-disc.on{animation-play-state:running}
.dd-still .dd-disc{animation:none}
.dd-disc::before{content:"";position:absolute;inset:0;border-radius:50%;background:var(--art) center/cover;-webkit-mask:radial-gradient(circle,transparent 17%,#000 17.5%,#000 33%,transparent 33.5%);opacity:.95}
.dd-disc .ring{position:absolute;inset:0;border-radius:50%;background:repeating-radial-gradient(circle,rgba(255,255,255,.07) 0 1px,transparent 1px 3px)}
.dd-disc .hole{position:absolute;left:50%;top:50%;width:14%;height:14%;margin:-7% 0 0 -7%;border-radius:50%;background:#05060a;box-shadow:0 0 0 4px rgba(255,255,255,.35)}
.dd-disc-holo{background:conic-gradient(from 0deg,#ff9ad5,#9ad8ff,#b6ff9a,#fff59a,#ffb36b,#c79aff,#ff9ad5)}
.dd-disc-holo .ring{background:repeating-radial-gradient(circle,rgba(255,255,255,.18) 0 1px,transparent 1px 3px),conic-gradient(from 90deg,transparent,rgba(255,255,255,.5),transparent 30%,rgba(255,255,255,.4),transparent 60%)}
.dd-disc-gold{background:conic-gradient(#b8860b,#ffe28a,#c99a1b,#fff1b8,#a97c0f,#ffe28a,#b8860b)}
.dd-disc-black{background:conic-gradient(#111,#2b2b30,#0a0a0a,#26262b,#111)}
.dd-disc-clear{background:conic-gradient(rgba(220,240,255,.35),rgba(255,255,255,.12),rgba(200,230,255,.4),rgba(255,255,255,.1),rgba(220,240,255,.35));backdrop-filter:blur(4px)}
.dd-disc-picture::before{-webkit-mask:radial-gradient(circle,transparent 17%,#000 17.5%);opacity:1}
@keyframes ddspin{to{transform:rotate(360deg)}}
/* open case */
.dd-open{position:absolute;inset:0;z-index:800;background:rgba(0,0,0,.55);backdrop-filter:blur(14px);display:flex;align-items:center;justify-content:center;animation:ddfade .3s}
@keyframes ddfade{from{opacity:0}}
.dd-has-open .dd-stage,.dd-has-open .dd-wall{visibility:hidden}
.dd-open-in{display:flex;gap:56px;align-items:center;max-width:1100px;width:92%;max-height:84%}
.dd-open-case{position:relative;width:calc(var(--w)*1.25);height:calc(var(--h)*1.25);flex:none;perspective:1600px;margin-left:calc(var(--w)*.55)}
.dd-lid{position:absolute;inset:0;transform-origin:left center;animation:ddlid 1s .1s cubic-bezier(.3,.8,.3,1) forwards;transform-style:preserve-3d;background:#111;border:1px solid rgba(255,255,255,.35);border-radius:4px;overflow:hidden;box-shadow:0 30px 60px rgba(0,0,0,.6)}
.dd-lid img{width:100%;height:100%;object-fit:cover}
@keyframes ddlid{to{transform:rotateY(-118deg)}}
.dd-tray{position:absolute;inset:0;background:linear-gradient(135deg,#1a1c22,#0c0d10);border-radius:4px;border:1px solid rgba(255,255,255,.18);display:grid;place-items:center;box-shadow:0 30px 60px rgba(0,0,0,.6)}
.dd-tray .dd-disc{animation:ddout 1.1s .6s cubic-bezier(.3,.8,.3,1) both,ddspin 4s linear 1.7s infinite}
@keyframes ddout{from{transform:translateX(0) rotate(0)}to{transform:translateX(38%) rotate(200deg)}}
.dd-booklet{position:relative;flex:1;min-width:0;max-height:76vh;overflow:auto;background:rgba(10,11,16,.75);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:24px 28px;box-shadow:0 0 calc(50px*var(--glow)) color-mix(in srgb,var(--acc) 35%,transparent)}
.dd-booklet small{letter-spacing:.3em;color:var(--acc);font-weight:800}
.dd-booklet h2{margin:6px 0 2px;font-size:30px;font-weight:900}
.dd-booklet p{margin:0 0 8px;opacity:.7}
.dd-booklet ol{list-style:none;padding:0;margin:16px 0 0}
.dd-booklet li{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:8px;cursor:pointer}
.dd-booklet li:hover{background:rgba(255,255,255,.07)}
.dd-booklet li.now{color:var(--acc)}
.dd-booklet .n{width:24px;text-align:right;opacity:.6;font-variant-numeric:tabular-nums}
.dd-booklet .t{flex:1;min-width:0;display:flex;flex-direction:column}
.dd-booklet .t b,.dd-booklet .t i,.dd-meta b,.dd-meta i,.dd-qi b,.dd-qi i,.dd-songs b,.dd-songs i{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dd-booklet .t i,.dd-meta i,.dd-qi i,.dd-songs i{font-style:normal;font-size:12px;opacity:.6}
.dd-booklet em{font-style:normal;opacity:.6;font-variant-numeric:tabular-nums}
.dd-dim{opacity:.6}
.dd-x{position:absolute;right:12px;top:10px;background:none;border:0;font-size:26px;opacity:.7}
/* songs from search */
.dd-songs{position:absolute;right:20px;top:70px;z-index:30;width:300px;background:rgba(10,11,16,.8);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:10px;backdrop-filter:blur(10px)}
.dd-songs h5,.dd-studio h5{margin:6px 6px 8px;font-size:11px;letter-spacing:.25em;color:var(--acc);text-transform:uppercase}
.dd-songs button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:none;border:0;padding:6px;border-radius:8px}
.dd-songs button:hover{background:rgba(255,255,255,.08)}
.dd-songs img{width:36px;height:36px;border-radius:4px}
.dd-songs span{flex:1;min-width:0;display:flex;flex-direction:column}
.dd-songs em{font-style:normal;opacity:.6;font-size:12px}
/* side panels */
.dd-studio,.dd-queue{position:absolute;right:0;top:0;bottom:96px;width:330px;z-index:900;overflow:auto;background:rgba(9,10,15,.92);border-left:1px solid rgba(255,255,255,.1);backdrop-filter:blur(18px);padding:14px 18px;animation:ddslide .25s}
@keyframes ddslide{from{transform:translateX(40px);opacity:0}}
.dd-studio header,.dd-queue header{position:relative;display:flex;align-items:center;height:34px;letter-spacing:.3em;font-size:13px}
.dd-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:5px 2px;font-size:13px}
.dd-row select{background:#16181f;color:#fff;border:1px solid rgba(255,255,255,.15);border-radius:6px;padding:4px 6px}
.dd-rng{display:flex;align-items:center;gap:6px}.dd-rng input{width:120px;accent-color:var(--acc)}.dd-rng em{width:34px;text-align:right;font-style:normal;opacity:.6;font-size:11px}
.dd-row input[type=checkbox]{accent-color:var(--acc);width:16px;height:16px}
.dd-row input[type=color]{width:42px;height:24px;border:0;background:none}
.dd-presets{display:flex;flex-wrap:wrap;gap:6px}
.dd-presets button{border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);border-radius:999px;padding:6px 11px;font-size:12px}
.dd-presets button:hover{border-color:var(--acc)}
.dd-presets .mine{border-color:var(--acc)}.dd-presets .add{background:var(--acc);color:#000;border-color:var(--acc);font-weight:700}
.dd-share{display:flex;gap:6px}.dd-share input{flex:1;min-width:0;background:#16181f;border:1px solid rgba(255,255,255,.15);border-radius:6px;color:#fff;padding:5px 8px}
.dd-share button,.dd-reset{border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);border-radius:6px;padding:5px 10px;font-size:12px}
.dd-reset{margin-top:18px;width:100%;opacity:.7}
.dd-qi{display:flex;align-items:center;gap:10px;padding:6px 2px}.dd-qi span{min-width:0;display:flex;flex-direction:column}
/* deck */
.dd-deck{position:absolute;left:14px;right:14px;bottom:12px;height:84px;z-index:950;display:flex;align-items:center;gap:16px;padding:0 20px;background:rgba(10,11,16,.78);border:1px solid rgba(255,255,255,.1);border-radius:20px;backdrop-filter:blur(18px);box-shadow:0 0 calc(40px*var(--glow)) color-mix(in srgb,var(--acc) 25%,transparent)}
.dd-deck-disc{margin-top:-34px;filter:drop-shadow(0 10px 20px rgba(0,0,0,.6))}
.dd-meta{width:220px;min-width:0;display:flex;flex-direction:column}
.dd-ctl{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px}
.dd-btns{display:flex;align-items:center;gap:14px}
.dd-btns button,.dd-right button{background:none;border:0;font-size:18px;opacity:.75;padding:4px}
.dd-btns button:hover,.dd-right button:hover{opacity:1}
.dd-btns button.on,.dd-right button.on{color:var(--acc);opacity:1;text-shadow:0 0 10px var(--acc)}
.dd-btns .big{width:42px;height:42px;border-radius:50%;background:#fff !important;color:#000;opacity:1 !important;font-size:16px;box-shadow:0 0 calc(24px*var(--glow)) var(--acc)}
.dd-seek{display:flex;align-items:center;gap:10px;width:100%;max-width:620px}
.dd-seek em{font-style:normal;font-size:11px;opacity:.6;font-variant-numeric:tabular-nums;width:38px;text-align:center}
.dd-seek .bar{flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.15);cursor:pointer;position:relative}
.dd-seek .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:var(--acc);box-shadow:0 0 10px var(--acc)}
.dd-right{display:flex;align-items:center;gap:10px}
.dd-right .heart.on{color:#ff4d6d}
.dd-right input{width:100px;accent-color:var(--acc)}
@media (prefers-reduced-motion:reduce){.dd *{animation:none !important;transition:none !important}}
`;

function render() { return h(DiscDeck); }
