// Theme Picker: top-bar palette button listing every spicetify-kit theme. Marketplace only keeps one installed theme,
// so this swaps Marketplace's installed theme record (in its IndexedDB store) and reloads.
(function ThemePicker() {
  if (!Spicetify?.Topbar || !Spicetify?.PopupModal) return setTimeout(ThemePicker, 300);
  const U = "Raff365", R = "spicetify-kit", B = "main", RAW = `https://raw.githubusercontent.com/${U}/${R}/${B}/`;
  const DB = "spicetify-marketplace", ACTIVE = "marketplace:theme-installed", LIST = "marketplace:installed-themes";

  const parseIni = (t) => { const o = {}; let cur; for (const l of t.split(/\r?\n/)) { const s = l.match(/^\[(.+)\]/); if (s) { cur = o[s[1].trim()] = {}; continue; }
    const kv = l.match(/^\s*([\w-]+)\s*=\s*([0-9a-fA-F]{6})/); if (kv && cur) cur[kv[1]] = kv[2]; } return o; };
  const keyOf = (m) => `marketplace:installed:${U}/${R}/${m.usercss}`;
  const openDb = () => new Promise((res, rej) => { const r = indexedDB.open(DB); r.onupgradeneeded = () => r.transaction.abort(); r.onerror = () => rej(new Error("Marketplace storage not found. Open the Marketplace tab once, then try again.")); r.onsuccess = () => res(r.result); });
  const active = async () => { try { const db = await openDb(); return await new Promise((res) => { const g = db.transaction("settings").objectStore("settings").get(ACTIVE); g.onsuccess = () => { db.close(); res(g.result?.value || null); }; g.onerror = () => res(null); }); } catch { return null; } };
  const activeScheme = (key) => { try { return JSON.parse(localStorage.getItem(key) || "{}").activeScheme; } catch { return null; } };

  async function apply(m, scheme) {
    if (Spicetify.Config?.current_theme?.toLowerCase() !== "marketplace") throw new Error('Spicetify must use the Marketplace theme. Run: spicetify config current_theme marketplace; spicetify apply');
    const schemes = parseIni(await (await fetch(RAW + m.schemes + "?t=" + Date.now())).text());
    const key = keyOf(m), rec = JSON.stringify({ manifest: m, type: "theme", title: m.name, subtitle: m.description, authors: m.authors, user: U, repo: R, branch: B,
      imageURL: RAW + m.preview, readmeURL: RAW + m.readme, stars: 0, tags: m.tags, cssURL: RAW + m.usercss, schemesURL: RAW + m.schemes,
      schemes, activeScheme: schemes[scheme] ? scheme : Object.keys(schemes)[0] });
    const db = await openDb();
    await new Promise((res, rej) => {
      const tx = db.transaction("settings", "readwrite"), st = tx.objectStore("settings"), cur = st.get(ACTIVE), lst = st.get(LIST);
      lst.onsuccess = () => {
        const old = cur.result?.value; if (old && old !== key) st.delete(old);
        let arr = []; try { arr = JSON.parse(lst.result?.value || "[]"); } catch {}
        st.put({ key, value: rec }); st.put({ key: ACTIVE, value: key }); st.put({ key: LIST, value: JSON.stringify([...arr.filter((k) => k !== old && k !== key), key]) });
      };
      tx.oncomplete = () => { localStorage.setItem(key, rec); db.close(); res(); };
      tx.onerror = () => { db.close(); rej(tx.error); };
    });
    location.reload();
  }

  const css = `
  .tp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px;max-height:65vh;overflow:auto;padding:4px}
  .tp-card{border-radius:14px;overflow:hidden;background:var(--spice-card);border:2px solid transparent;cursor:pointer;transition:transform .2s,border-color .2s}
  .tp-card:hover{transform:translateY(-4px);border-color:var(--spice-button)}
  .tp-card.on{border-color:var(--spice-button);box-shadow:0 0 0 2px var(--spice-button)}
  .tp-card img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block;background:#000}
  .tp-b{padding:10px 12px}.tp-b b{display:flex;justify-content:space-between;font-size:15px}.tp-b small{display:block;opacity:.7;font-size:12px;margin-top:4px;line-height:1.35}
  .tp-s{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
  .tp-s button{border:1px solid var(--spice-subtext);background:transparent;color:var(--spice-text);border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer}
  .tp-s button.on,.tp-s button:hover{background:var(--spice-button);color:var(--spice-main);border-color:var(--spice-button)}
  .tp-msg{padding:30px;text-align:center;opacity:.8}`;

  async function open() {
    const box = document.createElement("div");
    box.innerHTML = `<style>${css}</style><div class="tp-msg">Loading themes...</div>`;
    Spicetify.PopupModal.display({ title: "Theme Picker", content: box, isLarge: true });
    let man, cur;
    try { [man, cur] = await Promise.all([fetch(RAW + "manifest.json?t=" + Date.now()).then((r) => r.json()), active()]); }
    catch (e) { box.querySelector(".tp-msg").textContent = "Couldn't load the theme list: " + e.message; return; }
    const themes = man.filter((m) => m.usercss && m.schemes);
    const grid = document.createElement("div"); grid.className = "tp-grid";
    for (const m of themes) {
      const on = keyOf(m) === cur, card = document.createElement("div");
      card.className = "tp-card" + (on ? " on" : "");
      card.innerHTML = `<img loading="lazy" alt=""><div class="tp-b"><b></b><small></small><div class="tp-s"></div></div>`;
      card.querySelector("img").src = RAW + m.preview;
      card.querySelector("b").textContent = m.name + (on ? "  (active)" : "");
      card.querySelector("small").textContent = m.description;
      const pick = async (scheme) => {
        grid.style.opacity = ".4"; grid.style.pointerEvents = "none";
        try { await apply(m, scheme); } catch (e) { Spicetify.showNotification(e.message || String(e), true); grid.style.opacity = ""; grid.style.pointerEvents = ""; }
      };
      card.onclick = () => pick(null);
      fetch(RAW + m.schemes).then((r) => r.text()).then((t) => {
        const names = Object.keys(parseIni(t)); if (names.length < 2) return;
        const curScheme = on ? activeScheme(cur) : null, row = card.querySelector(".tp-s");
        for (const s of names) { const b = document.createElement("button"); b.textContent = s; if (s === curScheme) b.className = "on";
          b.onclick = (ev) => { ev.stopPropagation(); pick(s); }; row.appendChild(b); }
      }).catch(() => {});
      grid.appendChild(card);
    }
    box.querySelector(".tp-msg").replaceWith(grid);
  }

  const icon = `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M8 0a8 8 0 0 0 0 16c.9 0 1.5-.7 1.5-1.5 0-.4-.2-.7-.4-1-.2-.3-.4-.6-.4-1 0-.8.7-1.5 1.5-1.5H12a4 4 0 0 0 4-4C16 3 12.4 0 8 0zM3.5 8a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm2-3.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm2 3.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>`;
  new Spicetify.Topbar.Button("Theme Picker", icon, open);
})();
