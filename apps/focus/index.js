// Focus page. Timer state lives in window.FocusTimer (focus-engine.js).
const FR = Spicetify.React, fh = FR.createElement;

const focusCss = `
.fx{height:100%;min-height:80vh;display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--spice-text);gap:22px}
.fx .ph{letter-spacing:.3em;text-transform:uppercase;color:var(--spice-subtext)}
.fx .clock{font-size:120px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1}
.fx .bar{width:360px;height:6px;border-radius:3px;background:var(--spice-card);overflow:hidden}
.fx .bar div{height:100%;background:var(--spice-button);transition:width 1s linear}
.fx .btns{display:flex;gap:10px}
.fx button{border:0;border-radius:999px;padding:12px 26px;font-weight:700;cursor:pointer;background:var(--spice-button);color:var(--spice-main)}
.fx button.alt{background:var(--spice-card);color:var(--spice-text)}
.fx .cfg{display:flex;gap:18px;color:var(--spice-subtext);align-items:center}
.fx input{width:56px;background:var(--spice-card);color:var(--spice-text);border:0;border-radius:6px;padding:6px;text-align:center}
`;

function Focus() {
  const T = window.FocusTimer;
  const [, tick] = FR.useReducer((x) => x + 1, 0);
  FR.useEffect(() => { if (!T) return; T.listeners.add(tick); return () => T.listeners.delete(tick); }, []);
  if (!T) return fh("div", { className: "fx" }, "Focus engine not loaded. Restart Spotify.");
  const left = T.phase === "idle" ? T.work * 60000 : Math.max(0, T.endAt - Date.now());
  const total = (T.phase === "rest" ? T.rest : T.work) * 60000;
  const mm = String(Math.floor(left / 60000)).padStart(2, "0"), ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  const num = (val, onChange) => fh("input", { type: "number", min: 1, max: 180, value: val, disabled: T.phase !== "idle", onChange: (e) => onChange(Math.max(1, Number(e.target.value) || 1)) });
  return fh("div", { className: "fx" },
    fh("style", null, focusCss),
    fh("div", { className: "ph" }, T.phase === "idle" ? "Ready" : T.phase === "work" ? `Focus - round ${T.round}` : "Break"),
    fh("div", { className: "clock" }, `${mm}:${ss}`),
    fh("div", { className: "bar" }, fh("div", { style: { width: `${T.phase === "idle" ? 0 : 100 - (left / total) * 100}%` } })),
    fh("div", { className: "btns" },
      T.phase === "idle"
        ? fh("button", { onClick: () => T.start("work") }, "Start")
        : [fh("button", { key: "s", onClick: () => T.start(T.phase === "work" ? "rest" : "work") }, "Skip"),
           fh("button", { key: "x", className: "alt", onClick: () => T.stop() }, "Stop")]),
    fh("div", { className: "cfg" }, "Focus", num(T.work, (v) => T.set(v, T.rest)), "min  Break", num(T.rest, (v) => T.set(T.work, v)), "min"));
}

function render() { return fh(Focus); }
