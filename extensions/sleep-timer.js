// Sleep Timer: moon button in the top bar. Fades volume out over 15s, pauses, then restores volume.
(function SleepTimer() {
  if (!Spicetify?.Player || !Spicetify?.Topbar || !Spicetify?.PopupModal) return setTimeout(SleepTimer, 300);
  let timer = null, endAt = 0, endOfTrack = false;

  const stop = async () => {
    const vol = Spicetify.Player.getVolume();
    for (let i = 1; i <= 15; i++) {
      Spicetify.Player.setVolume(vol * (1 - i / 15));
      await new Promise((r) => setTimeout(r, 1000));
    }
    Spicetify.Player.pause();
    Spicetify.Player.setVolume(vol);
    cancel(false);
    Spicetify.showNotification("Sleep timer: paused. Good night.");
  };
  const onSong = () => { if (endOfTrack) { Spicetify.Player.pause(); cancel(false); Spicetify.showNotification("Sleep timer: paused after track."); } };
  Spicetify.Player.addEventListener("songchange", onSong);

  function cancel(notify = true) {
    clearTimeout(timer); timer = null; endAt = 0; endOfTrack = false;
    btn.label = "Sleep timer";
    if (notify) Spicetify.showNotification("Sleep timer cancelled");
  }
  function start(min) {
    cancel(false);
    endAt = Date.now() + min * 60000;
    timer = setTimeout(stop, Math.max(0, min * 60000 - 15000));
    btn.label = `Sleep at ${new Date(endAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    Spicetify.showNotification(`Sleep timer: ${min} min`);
    Spicetify.PopupModal.hide();
  }
  function open() {
    const box = document.createElement("div");
    box.style.cssText = "display:flex;flex-wrap:wrap;gap:8px";
    const add = (text, fn) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.style.cssText = "padding:10px 16px;border-radius:999px;border:0;cursor:pointer;background:var(--spice-button);color:var(--spice-main);font-weight:700";
      b.onclick = fn; box.appendChild(b);
    };
    [5, 15, 30, 45, 60, 90].forEach((m) => add(`${m} min`, () => start(m)));
    add("End of track", () => { cancel(false); endOfTrack = true; btn.label = "Sleep after track"; Spicetify.PopupModal.hide(); Spicetify.showNotification("Pausing after this track"); });
    if (timer || endOfTrack) add("Cancel", () => { cancel(); Spicetify.PopupModal.hide(); });
    Spicetify.PopupModal.display({ title: "Sleep timer", content: box });
  }
  const icon = `<svg viewBox="0 0 16 16" fill="currentColor" width="16" height="16"><path d="M6 .3a.75.75 0 0 1 .2.8A6 6 0 0 0 14.9 9.8a.75.75 0 0 1 1 .9A7.5 7.5 0 1 1 5.2.1.75.75 0 0 1 6 .3z"/></svg>`;
  const btn = new Spicetify.Topbar.Button("Sleep timer", icon, open);
})();
