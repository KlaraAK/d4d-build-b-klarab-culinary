# Build B evaluation: Culinary Arts

How the build compares to SPEC.md and the Figma frames in `design/`. "Fix in" says where each problem was fixed: code, spec, design (Figma), or none needed.

| What I checked | What the spec says | What the build did | Fix in |
|---|---|---|---|
| Low end: Calm frame (45°F, wind 2 mph) next to `design/reference-calm.png` | Small seeds (about 110 px), dense field, dark kale purple, no gaps | Matches: same color, size, and density, and the screen stays full. The Figma frame has a little more size variation between seeds; the build's seeds are more even. | None. Small difference, noted. |
| High end: Extreme frame (77°F, wind 16 mph) next to `design/reference-extreme.png` | Large seeds (300 px), loose field, pink (`--color-pomegranate-crimson-300`), deep fast folds | Matches: same color and seed size, deep folds, no gaps between seeds. | None |
| Wet gloss at 0.5 in/hr next to `design/hero-wet-gloss-full.png` | Sheen 32%, glint 28% of width, wet streak 55%, droplet 85% | The wet streak and droplet sat where the next row of seeds overlaps, so they were hidden. | Code. Streaks and droplets are now drawn in a second pass on top of the field. |
| Caption band next to the frames | Caption at the Figma position; credit "Weather data by Open-Meteo.com" | Caption sat a little higher than in Figma. The Figma credit also says "(CC BY 4.0)", which Open-Meteo's license asks for. | Code (caption position) and spec (credit text now includes CC BY 4.0) |
| Display on my Mac (Retina screen) | Seeds fill the whole 2160 × 3840 Display | Seeds only filled the top-left quarter. In p5.js 2, `createCanvas` resets `pixelDensity`, so `pixelDensity(1)` ran too early. | Code. `pixelDensity(1)` now runs after `createCanvas`. |
| Flow details | Speed 1× to 2× and swirl 1× to 1.8× | The spec did not say how fast or how deep the folds are at 1×, so the build had nothing to follow. | Spec. Added the flow shape from my Lovable prototype (0.12 per second, 88 px fold depth). |
| Rain during a touchscreen override | Rain slider is 0 to 0.5 in/hr; live rain is per 15 minutes (× 4) | If a visitor moved only wind or temperature, the Display could mix live 15-minute rain with in/hr rules. | Code and spec. Sliders now send all three values together; the spec explains why. |
| Return to live weather | Display eases back to live values over 5 seconds | Color jumped, and rain took 20 minutes to dry after "Back to live". | Code. Size, color, and wetness now ease back over 5 seconds. |
| Touchscreen labels | Each slider shows its value | Tonight was 34°F, below the 41.5°F slider range. The slider stopped at 41.5, but its label still said 34 °F while the Display showed 42°F. | Code. Labels now always show the slider's own value. |
| Idle timeout | 2 minutes (`overrideMinutes: 2`) | Build uses 2 minutes. The Figma Default screen text still says 3 minutes. | Design. Update the Figma text to 2 minutes. |
| Touchscreen size | 1920 × 1080; 96 px targets, 16 px gaps; nothing in the upper third | Matches on a 1920 × 1080 window. On my laptop the bottom row is cut off unless I zoom the browser out (Cmd −), because the window is smaller than the real touchscreen. | None. Expected on a laptop. |
| Search for `-[` (arbitrary Tailwind values) in index.html, touchscreen.html, app.css, and the .js files | Use only theme tokens | None found. | None |
| Search for `#` and `rgb(` in sketch.js (hardcoded colors) | Colors come from the @theme tokens | None found. Every color is read with `token()` from app.css. | None |
| One Tailwind class in plain CSS: `h-24` on the touchscreen buttons | Touch targets 96 px tall | `h-24` becomes `height: calc(var(--spacing) * 24);`. `--spacing` is `0.25rem` (4 px), so 24 × 4 px = 96 px, the touch target size in the spec. | None |
| `frameRate()` on my Mac in Chrome, Calm morning preset (1 to 2 mph, the most seeds, about 2,400) | 24 or higher is smooth | 62.5 frames per second | None |
| `frameRate()`, Rainy evening preset (wet streaks and droplets on every seed) | 24 or higher is smooth | 60.2 frames per second | None |
