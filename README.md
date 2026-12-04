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
- **Drum Lab** (`apps/drum-lab`): a "how to play" lesson for whatever is playing. Notes scroll past a playhead synced to Spotify's beat data and turn green as they're played, a waveform boxes the current section, and a top-down kit lights up on every hit. Learn it in steps (kick, + snare, + cymbals, full groove) with captions. The local AI picks a groove from a built-in library for each section, plus when the crashes land (section starts, every 4 or 8 bars) and where the fills go (into the next section, end of each phrase) and in what style. Hear it with built-in synth drums, add a metronome, edit the pattern and copy a drum tab. About 530 well-known songs have their drum parts built in (`songs.js`: groove, hi-hat/open hat/ride, bell, ghost notes, crashes and fills per section), so those load the real part; the model only matches the parts to the song's sections. Other songs are the model's best guess, not transcribed from the audio. The built-in parts were written from knowledge of the recordings; 12 were checked against published transcriptions and drum lessons (6 corrected), the rest are unchecked.
- **Disc Deck** (`apps/disc-deck`): your library (Liked Songs, playlists, saved albums) as 3D CD jewel cases in pure CSS. Ring, Shelf (spines out), Crate (flip through) and Wall views; open a case and the lid swings back, the disc slides out spinning and the booklet lists the tracks. Spinning-disc player bar with seek, shuffle, repeat, like, volume and queue, plus search. The Studio panel restyles everything (case style, disc finish, shelf material, background, accent, glow, camera, spin) with built-in presets, your own saved looks and copy/paste sharing. Keys: arrows move, Enter opens, Esc closes, space plays, / searches.

### Local AI setup (Crate Digger, Drum Lab)
1. Install [Ollama](https://ollama.com) and run `ollama pull qwen3:8b`.
2. Let Spotify call it: set the user environment variable `OLLAMA_ORIGINS=*`, then restart Ollama.
3. If the model crashes with "Illegal instruction" or "connection forcibly closed", run `ollama serve` with `OLLAMA_VULKAN=1` and `CUDA_VISIBLE_DEVICES=-1` (Vulkan backend).
