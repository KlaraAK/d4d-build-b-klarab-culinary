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

  // Seed shape (Visual design section of SPEC.md)
  seedTallness: 1.24,    // the seed is 1.24 × as tall as it is wide
  edgeWidth: 6,          // px edge in --color-display-ground
  sheenWidth: 0.62,      // sheen is 62% × 60% of the seed, near the top left
  sheenHeight: 0.60,
  sheenOpacity: 0.16,
  glintSize: 0.16,       // glint is 16% of seed width
  rotationVariation: 35, // ± degrees

  // Row: Temperature → Seed color. Four stops, blended between them, held at both ends.
  colorStops: [
    { temp: 41.5, token: '--color-kale-purple-800' },
    { temp: 53, token: '--color-kale-purple-700' },
    { temp: 65, token: '--color-pomegranate-crimson-400' },
    { temp: 77, token: '--color-pomegranate-crimson-300' },
  ],

  // Row: Wind speed → Seed spacing
  spacingCalm: 0.65,     // grid spacing as a multiple of seed diameter at 1 mph
  spacingWindy: 0.53,    // tightens to this at 16 mph, so no gaps open between large seeds
};

// Reads a token from the @theme block in app.css.
function token(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

let colors;
let stops; // the color stops, with each token read into a p5 color

// Seed size eases from where it is to where the wind says, over sizeEaseSeconds.
const size = { from: null, to: null, startedAt: 0, now: null };

function setup() {
  pixelDensity(1); // keeps the canvas at true Display size on high-density laptop screens
  createCanvas(DISPLAY_W, DISPLAY_H).parent('display');
  colors = {
    ground: token('--color-display-ground'),
    seed: null, // set every frame by the Seed color row
    shine: token('--color-creamy-white-100'),
  };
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

function updateSize() {
  const target = diameterForWind(Weather.get('wind_speed_10m', SPEC.windMin));
  if (size.now === null) {
    size.from = size.to = size.now = target;
  } else if (target !== size.to) {
    size.from = size.now;
    size.to = target;
    size.startedAt = millis();
  }
  const t = constrain((millis() - size.startedAt) / (SPEC.sizeEaseSeconds * 1000), 0, 1);
  const eased = t * t * (3 - 2 * t); // smooth start and stop
  size.now = lerp(size.from, size.to, eased);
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

  // Sheen: a soft highlight near the top left
  ctx.globalAlpha = SPEC.sheenOpacity;
  ctx.fillStyle = colors.shine;
  ctx.beginPath();
  ctx.ellipse(-w * 0.1, -h * 0.12, (w * SPEC.sheenWidth) / 2, (h * SPEC.sheenHeight) / 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glint: a small bright spot inside the sheen
  ctx.globalAlpha = 1;
  const g = w * SPEC.glintSize;
  ctx.beginPath();
  ctx.ellipse(-w * 0.2, -h * 0.24, g / 2, g / 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function draw() {
  updateSize();
  colors.seed = colorForTemperature(Weather.get('temperature_2m', SPEC.colorStops[0].temp)).toString();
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
  ctx.strokeStyle = colors.ground;
  ctx.lineWidth = SPEC.edgeWidth;
  for (let row = -1; row * step < height + step; row++) {
    const offset = row % 2 === 0 ? 0 : step / 2;
    for (let x = -step + offset; x < width + step; x += step) {
      const y = row * step;
      // Each seed's tilt comes from a smooth noise field, so it stays steady as sizes change.
      const angle = constrain((noise(x * 0.002, y * 0.002) - 0.5) * 2.5, -1, 1) * variation;
      drawSeed(ctx, x, y, d, angle);
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
}
