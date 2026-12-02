// Focus engine: runs the pomodoro in the background so it keeps going when you leave the Focus page.
(function FocusEngine() {
  if (!Spicetify?.Player || !Spicetify?.LocalStorage) return setTimeout(FocusEngine, 500);
  const S = (window.FocusTimer = {
    work: Number(Spicetify.LocalStorage.get("focus:work")) || 25,
    rest: Number(Spicetify.LocalStorage.get("focus:rest")) || 5,
    phase: "idle", endAt: 0, round: 0, listeners: new Set(),
    emit() { S.listeners.forEach((f) => f()); },
    start(phase = "work") {
      S.phase = phase;
      S.endAt = Date.now() + (phase === "work" ? S.work : S.rest) * 60000;
      if (phase === "work") { S.round++; Spicetify.Player.play(); } else Spicetify.Player.pause();
      Spicetify.showNotification(phase === "work" ? `Focus round ${S.round}: ${S.work} min` : `Break: ${S.rest} min`);
      S.emit();
    },
    stop() { S.phase = "idle"; S.endAt = 0; S.round = 0; S.emit(); },
    set(work, rest) {
      S.work = work; S.rest = rest;
      Spicetify.LocalStorage.set("focus:work", work); Spicetify.LocalStorage.set("focus:rest", rest); S.emit();
    },
  });
  setInterval(() => {
    if (S.phase !== "idle" && Date.now() >= S.endAt) S.start(S.phase === "work" ? "rest" : "work");
    S.emit();
  }, 1000);
})();
