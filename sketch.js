// The Display is Ultra HD, mounted portrait.
const DISPLAY_W = 2160;
const DISPLAY_H = 3840;

// Values from the Mapping table in SPEC.md. Each one names the row it belongs to.
const SPEC = {
  // Row: Wind speed → Seed diameter
  windMin: 1,            // mph
  windMax: 16,           // mph
  diameterMin: 96,       // px at 1 mph
  diameterMax: 300,      // px at 16 mph
  sizeEaseSeconds: 2,    // size eases to each new value over 2 seconds

  // Seed shape, from the Seed component in Figma (a 100 × 124 seed; x and y measured from its center).
  seedTallness: 1.24,    // the seed is 1.24 × as tall as it is wide
  edgeWidth: 6,          // px edge in --color-display-ground
  rotationVariation: 35, // ± degrees
  dry: {                 // Seed, Wet=Off
    sheen: { x: -5, y: -11, w: 62, h: 74, opacity: 0.16 },
    glint: { x: -16, y: -31, w: 16, h: 10, opacity: 0.9 },
  },
  wet: {                 // Seed, Wet=On
    sheen: { x: -5, y: -11, w: 70, h: 82, opacity: 0.32 },
    glint: { x: -16, y: -32, w: 28, h: 16, opacity: 1 },
    streak: { x: 28, y: -2, w: 8, h: 40, rotate: 12, opacity: 0.55 },
    droplet: { x: 15, y: 33, w: 14, h: 14, opacity: 0.85 },
  },

  // Row: Silk light shader (over the whole Display, before the caption)
  silk: {
    lightDry: 0.24,      // fold crests move 24% toward --color-creamy-white-100 with no rain
    lightWet: 0.32,      // and 32% at 0.5 in/hr
    shadow: 0.45,        // fold troughs move up to 45% toward --color-display-ground
    wave: 6,             // px the image ripples, like looking through moving water
    glow: 0.45,          // strength of the soft glow around bright highlights
  },

  // Touchscreen: when the override ends, the Display eases from the chosen values to live values.
  returnToLiveSeconds: 5,

  // Hero effect: wet gloss. Rain 0 to 0.5 in/hr moves every seed from dry to wet.
  rainMax: 0.5,          // in/hr
  liveRainPerHour: 4,    // live precipitation is the past 15 minutes, so × 4 gives in/hr
  wetSeconds: 2,         // seconds to get fully wet when rain starts
  drySeconds: 20 * 60,   // dries back over 20 minutes after rain reaches 0

  // Caption band (from the Wet gloss frames in Figma, at full Display size)
  band: { y: 3152, height: 688, opacity: 0.78 },
  caption: { x: 192, y: 3200, size: 144, lineHeight: 172, weight: 600 },
  credit: { x: 192, y: 3568, size: 56, weight: 400, text: 'Weather data by Open-Meteo.com (CC BY 4.0)' },

  // Row: Temperature → Seed color. Four stops, blended between them, held at both ends.
  colorStops: [
    { temp: 41.5, token: '--color-kale-purple-800' },
    { temp: 53, token: '--color-kale-purple-700' },
    { temp: 65, token: '--color-pomegranate-crimson-400' },
    { temp: 77, token: '--color-pomegranate-crimson-300' },
  ],

  // Row: Wind speed → Flow speed and swirl (flow shape carried over from the Lovable prototype)
  speedCalm: 1,          // flow speed multiplier at 1 mph
  speedWindy: 2,         // at 16 mph
  swirlCalm: 1,          // swirl multiplier at 1 mph
  swirlWindy: 1.8,       // at 16 mph
  flowRate: 0.12,        // how far the folds travel per second at 1× speed
  foldDepth: 88,         // px each seed is pushed by the folds at 1× swirl
  maxStretch: 1.5,       // seeds grow up to this much where folds pull apart, so no gaps open

  // Row: Reduced-motion setting → Flow speed
  reducedSpeed: 0.25,    // 25% speed when the visitor's device asks for reduced motion; swirl held at 1×

  // Row: Wind speed → Seed spacing
  spacingCalm: 0.65,     // grid spacing as a multiple of seed diameter at 1 mph
  spacingWindy: 0.53,    // tightens to this at 16 mph, so no gaps open between large seeds
};

// Shader: dreamy silk light. Runs over each finished frame, before the caption is drawn.
const SILK_SHADER = `
precision highp float;
varying vec2 vTexCoord;
uniform sampler2D tex0;
uniform vec2 texelSize;
uniform float uTime;
uniform float uSwirl;
uniform float uWet;
uniform vec3 uLight;
uniform vec3 uShadow;
uniform float uLightMin;
uniform float uLightMax;
uniform float uShadowMax;
uniform float uWave;
uniform float uGlow;

// The same ribbon folds the seeds move in (fold() in sketch.js), so the light lies along them.
float lift(vec2 p) {
  float f = sin(p.y * 5.2 + p.x * 2.1 + uTime * 1.3 + sin(p.x * 3.4 - uTime * 0.7) * 1.4 * uSwirl);
  float r = sin(p.x * 4.3 - p.y * 1.7 - uTime * 0.9 + cos(p.y * 2.6 + uTime * 0.5) * 1.2 * uSwirl);
  return f * 0.6 + r * 0.4;
}

void main() {
  vec2 uv = vTexCoord;
  // Wavy: a slow ripple, a few pixels deep, like looking through moving water.
  uv += vec2(sin(uv.y * 22.0 + uTime * 2.3), sin(uv.x * 16.0 + uTime * 1.9)) * texelSize * uWave;
  vec3 color = texture2D(tex0, uv).rgb;

  // Dreamy: a soft glow that spreads from the brightest highlights.
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.785398;
    vec2 o = vec2(cos(a), sin(a)) * texelSize * 18.0;
    glow += max(texture2D(tex0, uv + o).rgb - 0.55, 0.0);
  }
  color += glow / 8.0 * uGlow;

  // Silk light: crests of the folds catch the light, troughs fall into shadow.
  float l = lift(vec2(uv.x, 1.0 - uv.y));
  float light = mix(uLightMin, uLightMax, uWet);
  color = mix(color, uLight, max(l, 0.0) * light);
  color = mix(color, uShadow, max(-l, 0.0) * uShadowMax);
  gl_FragColor = vec4(color, 1.0);
}
`;

// Reads a token from the @theme block in app.css.
function token(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

let colors;
let silk; // the silk-light filter shader
let fontFamily;
let stops; // the color stops, with each token read into a p5 color

let wetness = 0; // 0 is dry, 1 is fully wet
let lastMode = null;
let returningUntil = 0; // while millis() is below this, the Display is easing back to live weather
const temp = { from: null, to: null, startedAt: 0, seconds: 0, now: null };
let flowTime = 0; // advances faster in stronger wind
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Seed size eases from where it is to where the wind says, over sizeEaseSeconds.
const size = { from: null, to: null, startedAt: 0, seconds: 0, now: null };

function setup() {
  createCanvas(DISPLAY_W, DISPLAY_H).parent('display');
  // Keeps the canvas at true Display size on high-density (Retina) screens. In p5.js 2,
  // createCanvas resets the density, so this has to come after it.
  pixelDensity(1);
  colors = {
    ground: token('--color-display-ground'),
    seed: null, // set every frame by the Seed color row
    shine: token('--color-creamy-white-100'),
    caption: token('--color-display-caption'),
    credit: token('--color-display-credit'),
  };
  fontFamily = token('--font-sans');
  silk = createFilterShader(SILK_SHADER);
  stops = SPEC.colorStops.map((stop) => ({ temp: stop.temp, color: color(token(stop.token)) }));
}

// Row: Temperature → Seed color.
function colorForTemperature(f) {
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (f <= first.temp) return first.color;
  if (f >= last.temp) return last.color;
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (f <= b.temp) return lerpColor(a.color, b.color, (f - a.temp) / (b.temp - a.temp));
  }
  return last.color;
}

// Row: Wind speed → Seed diameter. 1–16 mph maps to 96–300 px, held at both ends.
function diameterForWind(mph) {
  const t = constrain((mph - SPEC.windMin) / (SPEC.windMax - SPEC.windMin), 0, 1);
  return lerp(SPEC.diameterMin, SPEC.diameterMax, t);
}

// Row: Wind speed → Seed spacing. Follows the eased size, so spacing and size change together.
function spacingForDiameter(d) {
  const t = (d - SPEC.diameterMin) / (SPEC.diameterMax - SPEC.diameterMin);
  return lerp(SPEC.spacingCalm, SPEC.spacingWindy, t);
}

// Row: Wind speed → Flow speed and swirl. Follows the eased size, so it changes with the wind.
function flowForDiameter(d) {
  const t = (d - SPEC.diameterMin) / (SPEC.diameterMax - SPEC.diameterMin);
  const speed = lerp(SPEC.speedCalm, SPEC.speedWindy, t);
  // Row: Reduced-motion setting. Calm but never frozen; size and color still follow the weather.
  if (reducedMotion.matches) return { speed: speed * SPEC.reducedSpeed, swirl: SPEC.swirlCalm };
  return { speed, swirl: lerp(SPEC.swirlCalm, SPEC.swirlWindy, t) };
}

// Ribbon folds: two layered sine waves drifting across the screen.
// Returns how far a seed at (u, v) is pushed, plus how raised that spot of the fold is.
function fold(u, v, time, swirl) {
  const f = Math.sin(v * 5.2 + u * 2.1 + time * 1.3 + Math.sin(u * 3.4 - time * 0.7) * 1.4 * swirl);
  const r = Math.sin(u * 4.3 - v * 1.7 - time * 0.9 + Math.cos(v * 2.6 + time * 0.5) * 1.2 * swirl);
  const depth = SPEC.foldDepth * swirl;
  return { dx: f * depth + r * depth * 0.5, dy: r * depth + f * depth * 0.4, lift: f * 0.6 + r * 0.4 };
}

function updateSize() {
  const target = diameterForWind(Weather.get('wind_speed_10m', SPEC.windMin));
  if (size.now === null) {
    size.from = size.to = size.now = target;
  } else if (target !== size.to) {
    size.from = size.now;
    size.to = target;
    size.startedAt = millis();
    size.seconds = returning() ? SPEC.returnToLiveSeconds : SPEC.sizeEaseSeconds;
  }
  const t = constrain((millis() - size.startedAt) / (size.seconds * 1000), 0, 1);
  const eased = t * t * (3 - 2 * t); // smooth start and stop
  size.now = lerp(size.from, size.to, eased);
}

// Draws one layer of the seed from the Figma measurements, blending dry to wet.
function layer(ctx, w, dry, wet, t) {
  const x = lerp(dry.x, wet.x, t) * w / 100;
  const y = lerp(dry.y, wet.y, t) * w / 100;
  const rw = (lerp(dry.w, wet.w, t) * w) / 200;
  const rh = (lerp(dry.h, wet.h, t) * w) / 200;
  ctx.globalAlpha = lerp(dry.opacity, wet.opacity, t);
  if (ctx.globalAlpha <= 0) return;
  ctx.beginPath();
  ctx.ellipse(x, y, rw, rh, radians(wet.rotate || 0), 0, Math.PI * 2);
  ctx.fill();
}

function drawSeed(ctx, x, y, d, angle) {
  const w = d;
  const h = d * SPEC.seedTallness;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  ctx.setTransform(cos, sin, -sin, cos, x, y);

  // Body: temperature color with an edge in the ground color
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.seed;
  ctx.beginPath();
  ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sheen, glint, and (in rain) a wet streak and droplet, all in creamy white
  ctx.fillStyle = colors.shine;
  const { dry, wet } = SPEC;
  layer(ctx, w, dry.sheen, wet.sheen, wetness);
  layer(ctx, w, dry.glint, wet.glint, wetness);
}

// Wet streak and droplet sit on the lower right of each seed, where the next row overlaps,
// so they are drawn in a second pass on top of the whole field, like water resting on it.
function drawWater(ctx, seeds) {
  const { wet } = SPEC;
  ctx.fillStyle = colors.shine;
  for (const seed of seeds) {
    const cos = Math.cos(seed.angle);
    const sin = Math.sin(seed.angle);
    ctx.setTransform(cos, sin, -sin, cos, seed.x, seed.y);
    layer(ctx, seed.d, { ...wet.streak, opacity: 0 }, wet.streak, wetness);
    layer(ctx, seed.d, { ...wet.droplet, opacity: 0 }, wet.droplet, wetness);
  }
}

// Hero effect: wet gloss. Rain in in/hr; touchscreen values are already in/hr.
function rainPerHour() {
  const rain = Weather.get('precipitation', 0);
  return Weather.mode === 'override' ? rain : rain * SPEC.liveRainPerHour;
}

function returning() {
  return millis() < returningUntil;
}

// Notices when the touchscreen override ends, so the Display eases back instead of jumping.
function updateMode() {
  const mode = Weather.mode;
  if (lastMode === 'override' && mode !== 'override') returningUntil = millis() + SPEC.returnToLiveSeconds * 1000;
  lastMode = mode;
}

// Temperature changes right away, except when returning to live weather, when it eases over 5 seconds.
function updateTemperature() {
  const target = Weather.get('temperature_2m', SPEC.colorStops[0].temp);
  if (temp.now === null) {
    temp.from = temp.to = temp.now = target;
  } else if (target !== temp.to) {
    temp.from = temp.now;
    temp.to = target;
    temp.startedAt = millis();
    temp.seconds = returning() ? SPEC.returnToLiveSeconds : 0;
  }
  const t = temp.seconds ? constrain((millis() - temp.startedAt) / (temp.seconds * 1000), 0, 1) : 1;
  temp.now = lerp(temp.from, temp.to, t * t * (3 - 2 * t));
}

function updateWetness() {
  const target = constrain(rainPerHour() / SPEC.rainMax, 0, 1);
  const seconds = deltaTime / 1000;
  if (target > wetness) wetness = Math.min(target, wetness + seconds / SPEC.wetSeconds);
  else wetness = Math.max(target, wetness - seconds / (returning() ? SPEC.returnToLiveSeconds : SPEC.drySeconds));
}

// Caption band: live readout, a rain line while it rains, and the Open-Meteo credit.
function drawCaption(ctx) {
  const { band, caption, credit } = SPEC;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = band.opacity;
  ctx.fillStyle = colors.ground;
  ctx.fillRect(0, band.y, width, band.height);

  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  // Center each line in its line box, the way Figma places text, so the caption lines up with the frames.
  ctx.textBaseline = 'middle';
  const temp = Math.round(Weather.get('temperature_2m', SPEC.colorStops[0].temp));
  const wind = Math.round(Weather.get('wind_speed_10m', SPEC.windMin));
  ctx.fillStyle = colors.caption;
  ctx.font = `${caption.weight} ${caption.size}px ${fontFamily}`;
  const line = caption.lineHeight / 2;
  ctx.fillText(`${temp}°F · Wind ${wind} mph`, caption.x, caption.y + line);
  // Hero effect: wet gloss caption row. Adds a rain line; it disappears when rain reads 0.
  const rain = rainPerHour().toFixed(1);
  if (Number(rain) > 0) ctx.fillText(`Rain ${rain} in/hr`, caption.x, caption.y + caption.lineHeight + line);

  ctx.fillStyle = colors.credit;
  ctx.font = `${credit.weight} ${credit.size}px ${fontFamily}`;
  ctx.fillText(credit.text, credit.x, credit.y + credit.size * 0.6);
}

function rgbOf(cssColor) {
  const c = color(cssColor);
  return [red(c) / 255, green(c) / 255, blue(c) / 255];
}

// Row: Silk light shader. Uses the same flow time and swirl as the seed folds, and the wetness
// from the rain rows, so the light drifts faster in wind and shines brighter in rain.
function applySilk(flow) {
  silk.setUniform('uTime', flowTime);
  silk.setUniform('uSwirl', flow.swirl);
  silk.setUniform('uWet', wetness);
  silk.setUniform('uLight', rgbOf(colors.shine));
  silk.setUniform('uShadow', rgbOf(colors.ground));
  silk.setUniform('uLightMin', SPEC.silk.lightDry);
  silk.setUniform('uLightMax', SPEC.silk.lightWet);
  silk.setUniform('uShadowMax', SPEC.silk.shadow);
  silk.setUniform('uWave', SPEC.silk.wave);
  silk.setUniform('uGlow', SPEC.silk.glow);
  drawingContext.setTransform(1, 0, 0, 1, 0, 0);
  drawingContext.globalAlpha = 1;
  filter(silk);
}

function draw() {
  updateMode();
  updateSize();
  updateTemperature();
  updateWetness();
  colors.seed = colorForTemperature(temp.now).toString();
  const ctx = drawingContext;

  // The browser canvas accepts any CSS color, including oklch.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.ground;
  ctx.fillRect(0, 0, width, height);

  // Offset grid that always covers the whole screen, with one extra seed past each edge.
  const d = size.now;
  const step = d * spacingForDiameter(d);
  const variation = radians(SPEC.rotationVariation);
  const flow = flowForDiameter(d);
  flowTime += (deltaTime / 1000) * SPEC.flowRate * flow.speed;
  const margin = SPEC.foldDepth * SPEC.swirlWindy * 1.5 + step; // extra seeds past each edge so folds never pull the field away from it
  const e = 0.01;
  ctx.strokeStyle = colors.ground;
  ctx.lineWidth = SPEC.edgeWidth;
  const seeds = [];
  const firstRow = Math.floor(-margin / step);
  for (let row = firstRow; row * step < height + margin; row++) {
    const offset = Math.abs(row) % 2 === 0 ? 0 : step / 2;
    for (let bx = -margin + offset; bx < width + margin; bx += step) {
      const by = row * step;
      const u = bx / width;
      const v = by / height;
      const here = fold(u, v, flowTime, flow.swirl);
      const x = bx + here.dx;
      const y = by + here.dy;
      if (x < -d || x > width + d || y < -d || y > height + d) continue;
      // Where the folds pull seeds apart, grow them a little so the screen stays full.
      const across = fold(u + e, v, flowTime, flow.swirl);
      const down = fold(u, v + e, flowTime, flow.swirl);
      const stretchX = 1 + (across.dx - here.dx) / (e * width);
      const stretchY = 1 + (down.dy - here.dy) / (e * height);
      const stretch = constrain(Math.max(stretchX, stretchY), 1, SPEC.maxStretch);
      // Seeds lean with the fold, with ±35° of steady variation from a noise field.
      const angle = here.lift * 0.4 + constrain((noise(bx * 0.002, by * 0.002) - 0.5) * 2.5, -1, 1) * variation;
      drawSeed(ctx, x, y, d * stretch, angle);
      if (wetness > 0) seeds.push({ x, y, d: d * stretch, angle });
    }
  }
  if (wetness > 0) drawWater(ctx, seeds);
  applySilk(flow);
  drawCaption(drawingContext);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
}
