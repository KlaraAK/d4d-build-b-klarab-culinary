// touchscreen-screens.js
// The two touchscreen screens from SPEC.md (Default / Current weather and User control),
// the presets, and the rain readout. Loaded after touchscreen.js, which sends the
// sliders and "Back to live weather" to the Display.

(() => {
  // Matches overrideMinutes in weather.js and the Touchscreen section of SPEC.md.
  const IDLE_MINUTES = 2;
  // Live precipitation is the past 15 minutes, so × 4 gives in/hr (see SPEC.md Inputs).
  const LIVE_RAIN_PER_HOUR = 4;

  const sliders = {
    temperature: document.getElementById("temperature"),
    wind: document.getElementById("wind"),
    rain: document.getElementById("rain"),
  };
  const presets = document.querySelectorAll("button[data-control='preset']");
  let screen = "default";
  let lastMode = null;
  let idleTimer = null;

  // ---- Screens ----
  function show(name) {
    screen = name;
    document.querySelectorAll("[data-screen]").forEach((el) => {
      el.hidden = el.dataset.screen !== name;
    });
    if (name === "controls") restartIdle();
    else clearTimeout(idleTimer);
  }

  // After IDLE_MINUTES without a touch: back to live weather and the Default screen.
  function restartIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      Channel.send("weather-live");
      show("default");
    }, IDLE_MINUTES * 60 * 1000);
  }

  document.getElementById("take-controls").addEventListener("click", () => show("controls"));
  document.getElementById("back-to-live").addEventListener("click", () => show("default"));
  document.addEventListener("pointerdown", () => {
    if (screen === "controls") restartIdle();
  });

  // ---- Sliders ----
  // Colors the track up to the thumb (the --fill value is used in app.css).
  function paint(input) {
    const fill = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty("--fill", `${fill}%`);
  }

  // Shows each slider's own value in its label, so a live value outside the range
  // (such as 34°F, below 41.5) never sits beside a slider that stopped at its end.
  function showValues() {
    [sliders.wind, sliders.temperature].forEach((input) => {
      const output = document.querySelector(`output[for="${input.id}"]`);
      if (output) output.textContent = `${Math.round(Number(input.value))} ${input.dataset.unit}`;
    });
    showRain();
  }

  function showRain() {
    const value = Number(sliders.rain.value);
    document.getElementById("rain-value").textContent = value > 0 ? `${value.toFixed(1)} in/hr` : "None";
  }

  // Sends all three slider values together, so the Display always knows the rain
  // value is in in/hr, even when only wind or temperature was moved.
  function sendAll() {
    Channel.send("weather-override", {
      values: {
        temperature_2m: Number(sliders.temperature.value),
        wind_speed_10m: Number(sliders.wind.value),
        precipitation: Number(sliders.rain.value),
      },
    });
  }

  Object.values(sliders).forEach((input) => {
    paint(input);
    input.addEventListener("input", (event) => {
      paint(input);
      showValues();
      sendAll();
      // Moving a slider by hand means no preset is chosen anymore.
      if (event.isTrusted) presets.forEach((b) => b.setAttribute("aria-pressed", "false"));
    });
  });
  showRain();

  // ---- Presets: set all three sliders at once ----
  presets.forEach((button) => {
    button.addEventListener("click", () => {
      const values = { temperature: button.dataset.temperature, wind: button.dataset.wind, rain: button.dataset.rain };
      Object.entries(values).forEach(([name, value]) => {
        sliders[name].value = value;
        sliders[name].dispatchEvent(new Event("input"));
      });
    });
  });

  // ---- What the Display reports back ----
  function seedColorWord(f) {
    if (f < 53) return "dark kale purple";
    if (f < 65) return "plum";
    return "red-pink";
  }

  function seedSize(mph) {
    const t = Math.min(Math.max((mph - 1) / 15, 0), 1);
    return Math.round(96 + t * (300 - 96)); // Seed diameter row in SPEC.md
  }

  Channel.on("weather-state", (msg) => {
    const v = msg.values || {};
    if (msg.mode !== "override") {
      // Live values: fill in the Default screen readouts.
      if (v.temperature_2m !== undefined) {
        document.getElementById("readout-temperature").textContent = `${Math.round(v.temperature_2m)}°F`;
        document.getElementById("note-temperature").textContent = `Seed color: ${seedColorWord(v.temperature_2m)}`;
      }
      if (v.wind_speed_10m !== undefined) {
        document.getElementById("readout-wind").textContent = `${Math.round(v.wind_speed_10m)} mph`;
        document.getElementById("note-wind").textContent = `Seed size: ${seedSize(v.wind_speed_10m)} px`;
      }
      if (v.precipitation !== undefined) {
        const rain = v.precipitation * LIVE_RAIN_PER_HOUR;
        document.getElementById("readout-rain").textContent = rain >= 0.05 ? `${rain.toFixed(1)} in/hr` : "None";
        document.getElementById("note-rain").textContent = rain > 0 ? "Seeds: wet, glossy" : "Seeds: dry, satin";
        // touchscreen.js copied the raw 15-minute amount into the slider; show it in in/hr instead.
        sliders.rain.value = rain;
      }
      Object.values(sliders).forEach(paint);
      showValues();
      presets.forEach((b) => b.setAttribute("aria-pressed", "false"));
    }
    // When the override ends (timer or Back to live), return to the Default screen.
    if (lastMode === "override" && msg.mode !== "override") show("default");
    lastMode = msg.mode;
  });
})();
