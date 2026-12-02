# spicetify-kit

Themes, extensions and custom apps for [Spicetify](https://spicetify.app).

## Themes
- **Terminal**: monospace phosphor CRT with scanlines. Schemes: Base (green), Amber.
- **Midnight Neon**: dark violet with neon glow. Schemes: Base (pink), Cyan.
- **Paper**: warm light theme with serif headings. Schemes: Base, Sage.
- **Vaporwave**: synthwave sunset with a moving neon perspective grid and chrome headings.
- **Aurora**: drifting northern lights behind frosted glass.
- **Holo Foil**: light iridescent backdrop that slowly turns, with a foil shine sweeping over every card.
- **Deep Space**: endless starfield flight, glowing nebulas and a distant sun.
- **Lava Lamp**: molten blobs rising and sinking behind soft rounded glass.
- **Blueprint**: grid paper, monospace type, dashed frames and a scanning light.
- **Comic Pop**: halftone dots, sunburst, thick ink outlines and hard drop shadows.

The animated themes are built from `themes-src/` (shared glass base + one file per theme): edit there and run `node build-themes.js`. All animations stop if Windows "Show animations" is off (prefers-reduced-motion).

Install from the Marketplace Themes tab, or copy `themes/<Name>` into your Spicetify `Themes` folder and run
`spicetify config current_theme <Name> && spicetify apply`.

## Extensions
- **Hotkeys** (`extensions/hotkeys.js`): Alt+L like, Alt+C copy "Artist - Title", Alt+S shuffle, Alt+R repeat, Alt+M mute, Alt+Left/Right seek 10s.
- **Theme Picker** (`extensions/theme-picker.js`): palette button in the top bar that lists every kit theme with previews and color schemes and switches with one click. Needs `current_theme = marketplace`.
- **Sleep Timer** (`extensions/sleep-timer.js`): moon button in the top bar; pause after 5-90 min or at end of track, with a 15s volume fade.

## Custom apps
Copy the folder into your Spicetify `CustomApps` folder, then `spicetify config custom_apps <folder> && spicetify apply`.
- **Listen Log** (`apps/listen-log`): local listening history and stats. Data stays on your computer.
- **Focus** (`apps/focus`): pomodoro timer that plays music during focus and pauses on breaks.
- **Crate Digger** (`apps/crate-digger`): a local AI (Ollama) suggests Deep Cuts, Crazy Hits, Wildcards or Time Machine gems from what you play. Every pick is checked against Spotify search, so songs the model made up are dropped. Play, queue, like, or save them all to a playlist.
- **Drum Lab** (`apps/drum-lab`): drum along to whatever is playing. Shows BPM, a beat light, the song's sections and a 16-step groove grid with a playhead synced to Spotify's beat data. The local AI picks a groove from a built-in library (rock, half-time, four-on-the-floor, funk, trap, punk, jazz ride, metal, tom grooves and more) plus variations (crash, open hat, ghost notes, fills) for each section, and the app builds the exact pattern, and you can hear it with built-in synth drums, add a metronome, edit cells, and copy a drum tab. The grooves are the model's best guess, not transcribed from the audio.

### Local AI setup (Crate Digger, Drum Lab)
1. Install [Ollama](https://ollama.com) and run `ollama pull qwen3:8b`.
2. Let Spotify call it: set the user environment variable `OLLAMA_ORIGINS=*`, then restart Ollama.
3. If the model crashes with "Illegal instruction" or "connection forcibly closed", run `ollama serve` with `OLLAMA_VULKAN=1` and `CUDA_VISIBLE_DEVICES=-1` (Vulkan backend).
