# spicetify-kit

Themes, extensions and custom apps for [Spicetify](https://spicetify.app).

## Themes
- **Terminal**: monospace phosphor CRT with scanlines. Schemes: Base (green), Amber.
- **Midnight Neon**: dark violet with neon glow. Schemes: Base (pink), Cyan.
- **Paper**: warm light theme with serif headings. Schemes: Base, Sage.

Install from the Marketplace Themes tab, or copy `themes/<Name>` into your Spicetify `Themes` folder and run
`spicetify config current_theme <Name> && spicetify apply`.

## Extensions
- **Hotkeys** (`extensions/hotkeys.js`): Alt+L like, Alt+C copy "Artist - Title", Alt+S shuffle, Alt+R repeat, Alt+M mute, Alt+Left/Right seek 10s.
- **Sleep Timer** (`extensions/sleep-timer.js`): moon button in the top bar; pause after 5-90 min or at end of track, with a 15s volume fade.

## Custom apps
Copy the folder into your Spicetify `CustomApps` folder, then `spicetify config custom_apps <folder> && spicetify apply`.
- **Listen Log** (`apps/listen-log`): local listening history and stats. Data stays on your computer.
- **Focus** (`apps/focus`): pomodoro timer that plays music during focus and pauses on breaks.
