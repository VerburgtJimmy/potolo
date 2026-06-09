# Fonts (self-hosted, no CDN)

Drop these WOFF2 files here — `app.css` references them by exact name:

| File | Source |
|---|---|
| `SpaceGrotesk-Variable.woff2` | Space Grotesk (OFL), variable 300–700 |
| `SpaceMono-Regular.woff2` | Space Mono (OFL), 400 |
| `SpaceMono-Bold.woff2` | Space Mono (OFL), 700 |

Get them from Google Fonts (download family) or fontsource, then convert/keep the
WOFF2. Both are OFL-licensed, so committing them to the repo is fine.

`app.html` preloads `SpaceGrotesk-Variable.woff2` for early first paint — keep the
filename in sync if you rename.
