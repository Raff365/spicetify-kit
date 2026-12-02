// Listen Log recorder: logs each played track to LocalStorage so the Listen Log page can show stats.
(function ListenLogRecorder() {
  if (!Spicetify?.Player?.data || !Spicetify?.LocalStorage) return setTimeout(ListenLogRecorder, 500);
  const KEY = "listenlog:entries", MAX = 5000;
  const load = () => { try { return JSON.parse(Spicetify.LocalStorage.get(KEY) || "[]"); } catch { return []; } };
  const log = () => {
    const item = Spicetify.Player.data?.item;
    if (!item?.uri || item.uri.startsWith("spotify:ad:")) return;
    const list = load(), now = Date.now(), last = list[list.length - 1];
    if (last && last.ms == null) last.ms = Math.min(now - last.ts, last.dur || Infinity);
    if (last && last.uri === item.uri && now - last.ts < 5000) return;
    const m = item.metadata || {};
    list.push({ uri: item.uri, title: m.title, artist: m.artist_name, album: m.album_title, img: m.image_url, ts: now, dur: Number(m.duration) || Spicetify.Player.getDuration() || 0 });
    Spicetify.LocalStorage.set(KEY, JSON.stringify(list.slice(-MAX)));
  };
  Spicetify.Player.addEventListener("songchange", log);
  log();
})();
