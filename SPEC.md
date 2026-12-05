# Build B specification: Culinary Arts

Write this so someone who has never seen your Figma file could build the Display from it.

## Overview

The Display is always completely full of glossy, translucent seeds borrowed from pomegranate arils, flowing in slow ribbon-like folds. Wind sets how big the seeds are and how fast the field churns (calm air means many small seeds drifting slowly; strong wind means fewer, larger seeds curling fast), temperature sets their color from dark kale purple when cold to pink when warm, and rain makes every seed look wet and glossy. Over a whole day, a visitor sees the field shift from a fine, dark-purple texture on cold, still mornings to a looser, pinker field on warm, windy afternoons.

Display size: 2160 × 3840 px, portrait. All pixel values below are at full Display size (the Figma frames are designed at half size, 1080 × 1920).

Figma project file: https://www.figma.com/design/VT84XoAlgHzFgpPYg5dL3X/d4d-build-b

## Inputs

| Input | Open-Meteo variable | Unit | Range you design for | How often it updates |
|---|---|---|---|---|
| Temperature | `temperature_2m` | °F (`temperature_unit=fahrenheit`) | 41.5 to 77 | Every 10 minutes (`refreshMinutes` in weather.js) |
| Wind speed | `wind_speed_10m` | mph (`wind_speed_unit=mph`) | 1 to 16 | Every 10 minutes |
| Rain | `precipitation` | inches (`precipitation_unit=inch`) | 0 to 0.5 in/hr | Every 10 minutes |

Note on rain: Open-Meteo reports current `precipitation` as the total from the preceding 15 minutes (the response's `interval` field, 900 seconds), not per hour. Convert to in/hr by multiplying by 4 before mapping (0.125 in per 15 min = 0.5 in/hr).

Weather data comes from Open-Meteo. Credit line: "Weather data by Open-Meteo.com (CC BY 4.0)", linked to https://open-meteo.com/, shown on the Display, directly under the caption, in the caption band at the bottom of the screen.

## Mapping table

One row per behavior. Every row needs a numeric range in and a numeric range out.

| Input | Range in | What changes | Range out | Over a whole day |
|---|---|---|---|---|
| Wind speed | 1 to 16 mph | Seed diameter | 96 to 300 px, linear (1 mph = 96, 5 = 150, 8 = 192, 12 = 246, 16 = 300). Held at 300 px above 16 mph and 96 px below 1 mph. Size eases to each new value over 2 seconds. | Seeds swell and shrink with the wind. The screen is never empty. |
| Wind speed | 1 to 16 mph | Seed spacing (and so seed count) | Offset grid spaced at 0.65 × diameter at 1 mph, tightening linearly to 0.53 × at 16 mph. About 2,400 seeds at 1 mph down to about 470 at 16 mph. | Calm hours show a fine, dense field; windy hours a loose field of large seeds. No gaps ever open. |
| Wind speed | 1 to 16 mph | Flow speed and swirl | Speed 1× to 2×, swirl 1× to 1.8×, linear. Held above 16 mph. Flow shape (carried over from the Lovable prototype): two layered sine-wave folds drift across the screen at 0.12 per second at 1× and push each seed up to 88 px at 1× swirl. Seeds grow up to 1.5× where the folds pull apart, so no gaps open. | Still mornings drift slowly; gusty afternoons visibly churn. |
| Temperature | 41.5 to 77°F | Seed color | Four stops, blended between them: `--color-kale-purple-800` at 41.5°F, `--color-kale-purple-700` at 53°F, `--color-pomegranate-crimson-400` at 65°F, `--color-pomegranate-crimson-300` at 77°F. Held at both ends. | Dark purple on cold mornings, pink on warm afternoons, back toward purple as evening cools. |
| Reduced-motion setting | Off or on | Flow speed | Normal flow, or 25% speed with swirl held at 1×. Size and color still follow the weather. | The piece stays alive but calm; it never freezes. |
| Wind speed (through the folds) and rain | 1 to 16 mph, 0 to 0.5 in/hr | Silk light: a shader over the whole Display, applied before the caption so text stays crisp | Fold crests move 24% toward `--color-creamy-white-100` with no rain, up to 32% at 0.5 in/hr; troughs move up to 45% toward `--color-display-ground`. Bands follow the seed folds and drift with the flow speed (1× to 2×). The image ripples by 6 px like moving water, and bright highlights get a soft glow (45%). | Calm mornings get slow, soft light; windy afternoons get quick, rippling light; rain makes the light brighter and glossier. |
| Hero effect: wet gloss | 0 to 0.5 in/hr rain | Sheen opacity on every seed | 16% to 32%, linear | Dries back to 16% over 20 minutes after rain reaches 0. |
| Hero effect: wet gloss | 0 to 0.5 in/hr rain | Glint size (width of seed) | 16% to 28% of seed width, linear | Dries back over 20 minutes. |
| Hero effect: wet gloss | 0 to 0.5 in/hr rain | Wet streak and droplet on each seed | Streak opacity 0% to 55%, droplet opacity 0% to 85%, linear | Fade out over 20 minutes after rain stops. |
| Hero effect: wet gloss | Rain above 0 | Caption | Adds a second line: "Rain 0.3 in/hr" (one decimal) | Line disappears when rain reads 0. |

Hero effect: wet gloss. Seeds only: the background, seed colors, and seed sizes do not change with rain.

Each seed (see the Seed component in Figma): an ellipse 1.24 × as tall as it is wide, filled with the temperature color, with a 6 px edge in `--color-display-ground`; a sheen ellipse (62% × 60% of the seed, near the top left) and a small glint, both in `--color-creamy-white-100`. Each seed is rotated to follow the flow, with ±35° of random variation.

Caption band: a strip 688 px tall across the bottom of the Display, filled with `--color-display-ground` at 78% opacity. Caption text "66°F · Wind 9 mph" in Figtree SemiBold 144 px, `--color-display-caption`. Credit line in Figtree Regular 56 px, `--color-display-credit`, below the caption. Keep both inside the 128 px safe margin.

## Tokens

| Figma variable | CSS token in app.css | Value |
|---|---|---|
| display/ground | `--color-display-ground` | #25182F |
| display/caption | `--color-display-caption` | #EAE6E8 |
| display/credit | `--color-display-credit` | #ADAAA5 |
| kale-purple/800 | `--color-kale-purple-800` | #352243 |
| kale-purple/700 | `--color-kale-purple-700` | #4E3D59 |
| pomegranate-crimson/400 | `--color-pomegranate-crimson-400` | #B15259 |
| pomegranate-crimson/300 | `--color-pomegranate-crimson-300` | #C37C7F |
| creamy-white/100 | `--color-creamy-white-100` | #EAE6E8 |
| background (light mode) | `--color-background` | #EAE6E8 |
| foreground | `--color-foreground` | #25182F |
| muted-foreground | `--color-muted-foreground` | #5F5D59 |
| card | `--color-card` | #EAE6E8 |
| border | `--color-border` | #BFBCC6 |
| primary | `--color-primary` | #8C000C |
| primary-foreground | `--color-primary-foreground` | #EAE6E8 |
| accent | `--color-accent` | #E8CECC |
| ring | `--color-ring` | #B15259 |
| family/sans | `--font-sans` | "Figtree", sans-serif |

Where a Figma variable points at another variable (for example, display/ground points at kale-purple/900), the value above is the final color it resolves to.

sketch.js reads the background as `--color-display-bg` by default. Change that name in sketch.js to `--color-display-ground` to match.

## Touchscreen

Touchscreen: 1920 × 1080, landscape. Every control sits in the lower two-thirds. Touch targets are 96 px tall with at least 16 px between them. No hover states, no typing.

| Screen | Control | Mapping row it drives | Message sent to the Display |
|---|---|---|---|
| Default / Current weather | "Take the controls" button | Switches to User control. Display keeps live weather until a slider or preset is touched. | None. It only changes the touchscreen screen. |
| Default / Current weather | (Readouts only: temperature, wind, rain) | None. Shows live values in text, with rain converted to in/hr. | None. Listens for `weather-state` from the Display. |
| User control | Wind slider, 1 to 16 mph | Wind speed rows (seed diameter, spacing, flow) | `weather-override` with all three slider values |
| User control | Temperature slider, 41.5 to 77°F | Seed color row | `weather-override` with all three slider values |
| User control | Rain slider, 0 to 0.5 in/hr | Hero effect: wet gloss rows | `weather-override` with all three slider values (rain in in/hr) |
| User control | Presets: Calm morning (45°F, 2 mph, no rain), Windy afternoon (77°F, 16 mph, no rain), Rainy evening (66°F, 9 mph, 0.5 in/hr) | Sets all three sliders at once, so it drives all rows. | `control` with name `preset` (calm, windy, or rainy), then `weather-override` with the preset's values |
| User control | "Back to live weather" button | Ends the override right away and returns to the Default screen. | `weather-live` |
| (Nobody touches the screen) | After 2 minutes without a touch | Returns to live weather and the Default screen. | `weather-live` (weather.js also ends the override on its own timer) |

Override duration: 2 minutes (`overrideMinutes: 2` in weather.js). Every new touch restarts the count, and the touchscreen shows "Live weather returns in m:ss".

Returning to live weather: the Display eases from the chosen values to live values over 5 seconds (seed size, color, and wetness), instead of jumping.

Sliders send all three values together so the Display always reads rain in in/hr during an override. Live rain from Open-Meteo is the past 15 minutes, so the Display multiplies it by 4.

Reference frames and screen exports are in `design/`:

- `design/reference-calm.png`: Calm, 45°F, wind 2 mph, 9:00 AM
- `design/reference-extreme.png`: Extreme, 77°F, wind 16 mph, 3:00 PM
- `design/reference-late-afternoon.png`: Late afternoon, 66°F, wind 9 mph, 5:00 PM
- `design/hero-wet-gloss-off.png` and `design/hero-wet-gloss-full.png`: Wet gloss at no rain and at 0.5 in/hr
- `design/touchscreen-default.png`: Default / Current weather
- `design/touchscreen-user-control.png`: User control
