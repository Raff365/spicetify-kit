// Hotkeys: Alt+L like, Alt+C copy "Artist - Title", Alt+S shuffle, Alt+R repeat, Alt+M mute, Alt+Left/Right seek 10s.
(function Hotkeys() {
  if (!Spicetify?.Keyboard || !Spicetify?.Player) return setTimeout(Hotkeys, 300);
  const P = Spicetify.Player, note = Spicetify.showNotification;
  const reg = (key, fn) => Spicetify.Keyboard.registerShortcut({ key, alt: true }, (e) => { e?.preventDefault?.(); fn(); });
  reg("l", () => { P.toggleHeart(); setTimeout(() => note(P.getHeart() ? "Liked" : "Removed from Liked"), 300); });
  reg("c", () => {
    const m = P.data?.item?.metadata;
    if (!m) return;
    const text = `${m.artist_name} - ${m.title}`;
    (Spicetify.Platform?.ClipboardAPI?.copy?.(text) ?? navigator.clipboard.writeText(text));
    note(`Copied: ${text}`);
  });
  reg("s", () => { P.toggleShuffle(); note(`Shuffle ${P.getShuffle() ? "on" : "off"}`); });
  reg("r", () => { P.toggleRepeat(); note(["Repeat off", "Repeat all", "Repeat one"][P.getRepeat()] ?? "Repeat"); });
  reg("m", () => { P.toggleMute(); });
  reg(Spicetify.Keyboard.KEYS.ARROW_LEFT, () => P.seek(Math.max(0, P.getProgress() - 10000)));
  reg(Spicetify.Keyboard.KEYS.ARROW_RIGHT, () => P.seek(P.getProgress() + 10000));
})();
