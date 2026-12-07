const PARAM_SPECS = {
  masterGainDb:    { min: -24,  max: 12,    init: -6,   digits: 1 },
  pitchBendRange:  { min: 1,    max: 24,    init: 2,    digits: 0 },
  w1Ratio:         { min: 0.5,  max: 8.0,   init: 1.0,  digits: 2 },
  w1Fine:          { min: -100, max: 100,   init: 0,    digits: 0 },
  w2Ratio:         { min: 0.5,  max: 8.0,   init: 2.0,  digits: 2 },
  w2Fine:          { min: -100, max: 100,   init: 3,    digits: 0 },
  w3Ratio:         { min: 0.5,  max: 8.0,   init: 3.0,  digits: 2 },
  w3Fine:          { min: -100, max: 100,   init: -3,   digits: 0 },
  wheelWeight:     { min: 0.0,  max: 1.0,   init: 0.15, digits: 2 },
  bearingChaos:    { min: 0.0,  max: 1.0,   init: 0.12, digits: 2 },
  variableWidth:   { min: 0.10, max: 0.90,  init: 0.50, digits: 2 },
  xAsymmetry:      { min: -0.8, max: 0.8,   init: 0.0,  digits: 2 },
  yAsymmetry:      { min: -1.0, max: 1.0,   init: 0.0,  digits: 2 },
  toothPointy:     { min: 0.0,  max: 1.0,   init: 0.25, digits: 2 },
  shapeComplexity: { min: 0.0,  max: 1.0,   init: 0.15, digits: 2 },
  alloyType:       { min: 0,    max: 2,     init: 0,    digits: 0 },
  magneticDrive:   { min: 1.0,  max: 8.0,   init: 1.8,  digits: 2 },
  magneticBleed:   { min: 0.0,  max: 1.0,   init: 0.10, digits: 2 },
  fmAlgorithm:     { min: 0,    max: 3,     init: 0,    digits: 0 },
  fmMode:          { min: 0,    max: 1,     init: 0,    digits: 0 },
  fmDepth:         { min: 0.0,  max: 1.0,   init: 0.0,  digits: 2 },
  w3Feedback:      { min: 0.0,  max: 1.0,   init: 0.0,  digits: 2 },
  w1Level:         { min: 0.0,  max: 1.0,   init: 0.85, digits: 2 },
  w2Level:         { min: 0.0,  max: 1.0,   init: 0.50, digits: 2 },
  w3Level:         { min: 0.0,  max: 1.0,   init: 0.30, digits: 2 },
  noiseLevel:      { min: 0.0,  max: 1.0,   init: 0.08, digits: 2 },
  junoHpfMode:     { min: 0,    max: 3,     init: 0,    digits: 0 },
  vcfCutoff:       { min: 20,   max: 18000, init: 3200, digits: 0 },
  vcfResonance:    { min: 0.0,  max: 1.0,   init: 0.25, digits: 2 },
  vcfEnvDepth:     { min: 0.0,  max: 1.0,   init: 0.40, digits: 2 },
  vcfEnvPolarity:  { min: 0,    max: 1,     init: 0,    digits: 0 },
  vcfKeyFollow:    { min: 0.0,  max: 1.0,   init: 0.50, digits: 2 },
  envAttack:       { min: 1,    max: 3000,  init: 12,   digits: 0 },
  envDecay:        { min: 5,    max: 5000,  init: 450,  digits: 0 },
  envSustain:      { min: 0.0,  max: 1.0,   init: 0.65, digits: 2 },
  envRelease:      { min: 5,    max: 5000,  init: 320,  digits: 0 },
  vcaMode:         { min: 0,    max: 1,     init: 0,    digits: 0 },
  envToFm:         { min: 0,    max: 1,     init: 0,    digits: 0 },
  lfoRate:         { min: 0.1,  max: 20.0,  init: 2.5,  digits: 2 },
  lfoDelay:        { min: 0,    max: 3000,  init: 400,  digits: 0 },
  lfoToPitch:      { min: 0.0,  max: 1.0,   init: 0.0,  digits: 2 },
  lfoToVcf:        { min: 0.0,  max: 1.0,   init: 0.0,  digits: 2 },
  lfoToWidth:      { min: 0.0,  max: 1.0,   init: 0.0,  digits: 2 },
  chorusMode:      { min: 0,    max: 2,     init: 0,    digits: 0 },
  oversampling:    { min: 0,    max: 3,     init: 2,    digits: 0 }
};

class TonewheelSynthView extends HTMLElement {
  constructor(patchConnection) {
    super();
    this.patchConnection = patchConnection;
    this.values = {};
    for (const [id, spec] of Object.entries(PARAM_SPECS)) {
      this.values[id] = spec.init;
    }

    this.telemetry = {
      activeMask: 0,
      w1Phase: 0, w2Phase: 0, w3Phase: 0,
      w1JitP: 0,  w2JitP: 0,  w3JitP: 0,
      w1JitA: 0,  w2JitA: 0,  w3JitA: 0,
      w1Out: 0,   w2Out: 0,   w3Out: 0
    };
    this.idleAngle = 0;
    this.rafId = null;
    this.paramListeners = [];
    this.controls = {};

    this.attachShadow({ mode: "open" });
    this.render();
    this.bindControls();
  }

  connectedCallback() {
    for (const id of Object.keys(PARAM_SPECS)) {
      const fn = (val) => {
        this.values[id] = val;
        this.syncControlUI(id, val);
      };
      this.paramListeners.push({ id, fn });
      this.patchConnection.addParameterListener(id, fn);
      this.patchConnection.requestParameterValue(id);
    }

    this.telemetryListener = (t) => {
      if (t) {
        this.telemetry = t;
        this.updateVoiceLEDs(t.activeMask || 0);
      }
    };
    this.patchConnection.addEndpointListener("telemetry", this.telemetryListener);

    const drawLoop = () => {
      this.drawTonewheels();
      this.rafId = requestAnimationFrame(drawLoop);
    };
    this.rafId = requestAnimationFrame(drawLoop);
  }

  disconnectedCallback() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const { id, fn } of this.paramListeners) {
      this.patchConnection.removeParameterListener(id, fn);
    }
    this.paramListeners = [];
    if (this.telemetryListener) {
      this.patchConnection.removeEndpointListener("telemetry", this.telemetryListener);
    }
  }

  setParam(id, val) {
    const spec = PARAM_SPECS[id];
    if (!spec) return;
    const clamped = Math.min(spec.max, Math.max(spec.min, val));
    this.values[id] = clamped;
    this.syncControlUI(id, clamped);
    this.patchConnection.sendEventOrValue(id, clamped);
  }

  syncControlUI(id, val) {
    const ctrl = this.controls[id];
    if (!ctrl) return;
    if (ctrl.type === "slider") {
      const spec = PARAM_SPECS[id];
      const pct = Math.max(0, Math.min(100, ((val - spec.min) / (spec.max - spec.min)) * 100));
      ctrl.fill.style.width = `${pct}%`;
      ctrl.thumb.style.left = `${pct}%`;
      ctrl.valEl.textContent = Number(val).toFixed(spec.digits);
    } else if (ctrl.type === "buttons") {
      const rounded = Math.round(val);
      ctrl.buttons.forEach((btn) => {
        const opt = Number(btn.dataset.opt);
        btn.classList.toggle("active", opt === rounded);
      });
    }
  }

  updateVoiceLEDs(mask) {
    for (let i = 0; i < 4; i++) {
      const led = this.shadowRoot.getElementById(`vled-${i}`);
      if (led) {
        led.classList.toggle("on", (mask & (1 << i)) !== 0);
      }
    }
  }

  gearLogoSVG() {
    // 7-tooth flat monochrome gear icon matching the "O" in TONEWHEEL SYNTH
    const teeth = 7;
    const rOuter = 10.5;
    const rRoot = 7.4;
    const rHole = 2.6;
    let d = "";
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 0.22) / teeth) * Math.PI * 2 - Math.PI / 2;
      const a2 = ((i + 0.52) / teeth) * Math.PI * 2 - Math.PI / 2;
      const a3 = ((i + 0.74) / teeth) * Math.PI * 2 - Math.PI / 2;

      const p0 = [12 + rRoot * Math.cos(a0), 12 + rRoot * Math.sin(a0)];
      const p1 = [12 + rOuter * Math.cos(a1), 12 + rOuter * Math.sin(a1)];
      const p2 = [12 + rOuter * Math.cos(a2), 12 + rOuter * Math.sin(a2)];
      const p3 = [12 + rRoot * Math.cos(a3), 12 + rRoot * Math.sin(a3)];

      d += `${i === 0 ? "M" : "L"}${p0[0].toFixed(2)},${p0[1].toFixed(2)} `;
      d += `L${p1[0].toFixed(2)},${p1[1].toFixed(2)} `;
      d += `L${p2[0].toFixed(2)},${p2[1].toFixed(2)} `;
      d += `L${p3[0].toFixed(2)},${p3[1].toFixed(2)} `;
    }
    d += "Z";

    return `
      <svg class="logo-gear" viewBox="0 0 24 24" aria-hidden="true">
        <path d="${d}" fill="none" stroke="#f2efe9" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="12" cy="12" r="${rHole}" fill="none" stroke="#f2efe9" stroke-width="2"/>
      </svg>
    `;
  }

  sliderHTML(id, label) {
    const spec = PARAM_SPECS[id];
    const pct = ((spec.init - spec.min) / (spec.max - spec.min)) * 100;
    return `
      <div class="tw-slider" data-param="${id}" title="Drag to adjust • Double-click to reset">
        <div class="tw-slider-meta">
          <span class="tw-slider-label">${label}</span>
          <span class="tw-slider-val">${spec.init.toFixed(spec.digits)}</span>
        </div>
        <div class="tw-track-wrap">
          <div class="tw-track"></div>
          <div class="tw-track-fill" style="width:${pct}%;"></div>
          <div class="tw-thumb" style="left:${pct}%;"></div>
        </div>
      </div>
    `;
  }

  buttonsHTML(id, options) {
    const initVal = Math.round(PARAM_SPECS[id].init);
    return `
      <div class="tw-btn-group" data-param="${id}">
        ${options
          .map(
            (opt) =>
              `<button type="button" class="tw-btn ${
                opt.val === initVal ? "active" : ""
              }" data-opt="${opt.val}"><span class="tw-pip"></span><span>${opt.label}</span></button>`
          )
          .join("")}
      </div>
    `;
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          --bg-main: #292621;
          --bg-panel: #24211c;
          --bg-header: #312d27;
          --fg-ink: #f2efe9;
          --fg-muted: #b8b0a2;
          --border-line: #5c5449;
          --border-strong: #8a7f70;
          display: block;
          width: 100%;
          height: 100%;
          background: var(--bg-main);
          color: var(--fg-ink);
          font-family: "Inter", "Helvetica Neue", Arial, sans-serif;
          user-select: none;
          box-sizing: border-box;
          padding: 10px 12px;
        }
        * { box-sizing: border-box; }

        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 6px;
          padding: 2px 2px 4px 2px;
          border-bottom: 1.5px solid var(--border-line);
        }
        .logo {
          display: inline-flex;
          align-items: center;
          font-size: 20px;
          font-weight: 900;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--fg-ink);
          line-height: 1;
        }
        .logo-gear {
          width: 21px;
          height: 21px;
          margin: 0 2px;
          display: inline-block;
          vertical-align: middle;
          flex-shrink: 0;
        }
        .voices {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.06em;
          color: var(--fg-muted);
        }
        .voice-ind {
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .led {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: transparent;
          border: 1.5px solid var(--fg-muted);
        }
        .led.on {
          background: var(--fg-ink);
          border-color: var(--fg-ink);
        }

        .vis-wrap {
          margin-bottom: 8px;
          background: var(--bg-main);
          border: 1.5px solid var(--border-line);
        }
        canvas {
          display: block;
          width: 100%;
          height: 146px;
          background: var(--bg-main);
        }

        .grid-3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-bottom: 8px;
        }
        .grid-2 {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 8px;
        }
        .row-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
        }
        .row-3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
        }

        .card {
          background: var(--bg-panel);
          border: 1.5px solid var(--border-line);
        }
        .card-hdr {
          background: var(--bg-header);
          border-bottom: 1.5px solid var(--border-line);
          padding: 3px 7px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--fg-ink);
        }
        .card-body {
          padding: 5px 7px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        /* Sketch-inspired minimalist line + circular thumb sliders */
        .tw-slider {
          cursor: ew-resize;
          padding: 1px 0;
        }
        .tw-slider-meta {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          font-size: 10px;
          line-height: 1.1;
          margin-bottom: 2px;
        }
        .tw-slider-label {
          color: var(--fg-muted);
          font-weight: 600;
          letter-spacing: 0.03em;
          text-transform: uppercase;
        }
        .tw-slider:hover .tw-slider-label {
          color: var(--fg-ink);
        }
        .tw-slider-val {
          color: var(--fg-ink);
          font-variant-numeric: tabular-nums;
          font-weight: 700;
        }
        .tw-track-wrap {
          position: relative;
          height: 11px;
          display: flex;
          align-items: center;
        }
        .tw-track {
          width: 100%;
          height: 1.5px;
          background: var(--border-line);
        }
        .tw-track-fill {
          position: absolute;
          left: 0;
          height: 2px;
          background: var(--fg-ink);
          pointer-events: none;
        }
        .tw-thumb {
          position: absolute;
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: var(--bg-main);
          border: 2px solid var(--fg-ink);
          transform: translateX(-50%);
          pointer-events: none;
        }
        .tw-slider:hover .tw-thumb {
          background: var(--fg-ink);
        }

        /* Sketch-inspired flat rectangular monochrome switches */
        .tw-btn-group {
          display: grid;
          grid-auto-flow: column;
          grid-auto-columns: 1fr;
          gap: 4px;
          margin: 1px 0;
        }
        .tw-btn {
          height: 20px;
          background: var(--bg-main);
          border: 1.5px solid var(--border-line);
          color: var(--fg-muted);
          font-size: 9.5px;
          font-weight: 700;
          letter-spacing: 0.03em;
          text-transform: uppercase;
          cursor: pointer;
          padding: 0 4px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .tw-btn:hover {
          border-color: var(--fg-ink);
          color: var(--fg-ink);
        }
        .tw-pip {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          border: 1.5px solid currentColor;
          flex-shrink: 0;
        }
        .tw-btn.active {
          background: var(--fg-ink);
          border-color: var(--fg-ink);
          color: var(--bg-main);
        }
        .tw-btn.active .tw-pip {
          background: var(--bg-main);
          border-color: var(--bg-main);
        }
      </style>

      <div class="header">
        <div class="logo" aria-label="TONEWHEEL SYNTH">
          <span>T</span>${this.gearLogoSVG()}<span>NEWHEEL&nbsp;SYNTH</span>
        </div>
        <div class="voices">
          ${[0, 1, 2, 3]
            .map(
              (i) =>
                `<div class="voice-ind"><span class="led" id="vled-${i}"></span><span>V${i + 1}</span></div>`
            )
            .join("")}
        </div>
      </div>

      <div class="vis-wrap">
        <canvas id="wheelCanvas" width="936" height="146"></canvas>
      </div>

      <div class="grid-3">
        <!-- CARD 1: WHEEL PHYSICS & ALLOY METALLURGY -->
        <div class="card">
          <div class="card-hdr">1. WHEEL PHYSICS &amp; METALLURGY</div>
          <div class="card-body">
            ${this.sliderHTML("wheelWeight", "Weight (Inertia)")}
            ${this.sliderHTML("bearingChaos", "Bearing Chaos")}
            ${this.sliderHTML("variableWidth", "Variable Width")}
            <div class="row-2">
              ${this.sliderHTML("xAsymmetry", "X-Asym")}
              ${this.sliderHTML("yAsymmetry", "Y-Asym")}
            </div>
            <div class="row-2">
              ${this.sliderHTML("toothPointy", "Pointy")}
              ${this.sliderHTML("shapeComplexity", "Complex")}
            </div>
            ${this.sliderHTML("magneticDrive", "Magnetic Drive")}
            ${this.buttonsHTML("alloyType", [
              { val: 0, label: "Soft Iron" },
              { val: 1, label: "Hi-Carbon" },
              { val: 2, label: "Ni-Cobalt" }
            ])}
            <div class="row-3">
              ${this.sliderHTML("w1Fine", "W1 ct")}
              ${this.sliderHTML("w2Fine", "W2 ct")}
              ${this.sliderHTML("w3Fine", "W3 ct")}
            </div>
          </div>
        </div>

        <!-- CARD 2: DUAL-MODE FM & 4-FADER MIXER -->
        <div class="card">
          <div class="card-hdr">2. DUAL-MODE FM &amp; MIXER</div>
          <div class="card-body">
            ${this.buttonsHTML("fmAlgorithm", [
              { val: 0, label: "0: Add" },
              { val: 1, label: "1: 3-2-1" },
              { val: 2, label: "2: (2+3)-1" },
              { val: 3, label: "3: (3-2)+1" }
            ])}
            ${this.buttonsHTML("fmMode", [
              { val: 0, label: "Pickup FM (PM)" },
              { val: 1, label: "Motor FM" }
            ])}
            ${this.sliderHTML("fmDepth", "FM Depth")}
            <div class="row-2">
              ${this.sliderHTML("w3Feedback", "W3 Alloy FB")}
              ${this.sliderHTML("magneticBleed", "Mag Bleed")}
            </div>
            <div class="row-2">
              ${this.sliderHTML("w1Level", "W1 Mix")}
              ${this.sliderHTML("w2Level", "W2 Mix")}
            </div>
            <div class="row-2">
              ${this.sliderHTML("w3Level", "W3 Mix")}
              ${this.sliderHTML("noiseLevel", "Noise Mix")}
            </div>
            <div class="row-3">
              ${this.sliderHTML("w1Ratio", "W1 x")}
              ${this.sliderHTML("w2Ratio", "W2 x")}
              ${this.sliderHTML("w3Ratio", "W3 x")}
            </div>
          </div>
        </div>

        <!-- CARD 3: JUNO-106 IR3109 VCF & ADSR -->
        <div class="card">
          <div class="card-hdr">3. JUNO HPF / IR3109 VCF / ADSR</div>
          <div class="card-body">
            ${this.buttonsHTML("junoHpfMode", [
              { val: 0, label: "0:+4dB" },
              { val: 1, label: "1:140" },
              { val: 2, label: "2:320" },
              { val: 3, label: "3:680" }
            ])}
            ${this.sliderHTML("vcfCutoff", "VCF Cutoff (Hz)")}
            <div class="row-2">
              ${this.sliderHTML("vcfResonance", "VCF Res")}
              ${this.sliderHTML("vcfKeyFollow", "Key Trk")}
            </div>
            <div class="row-2">
              ${this.sliderHTML("vcfEnvDepth", "Env Depth")}
              ${this.buttonsHTML("vcfEnvPolarity", [
                { val: 0, label: "Env (+)" },
                { val: 1, label: "Env (-)" }
              ])}
            </div>
            <div class="row-2">
              ${this.sliderHTML("envAttack", "Attack")}
              ${this.sliderHTML("envDecay", "Decay")}
            </div>
            <div class="row-2">
              ${this.sliderHTML("envSustain", "Sustain")}
              ${this.sliderHTML("envRelease", "Release")}
            </div>
            <div class="row-2">
              ${this.buttonsHTML("vcaMode", [
                { val: 0, label: "VCA: ADSR" },
                { val: 1, label: "VCA: Gate" }
              ])}
              ${this.buttonsHTML("envToFm", [
                { val: 0, label: "Env-FM: OFF" },
                { val: 1, label: "Env-FM: ON" }
              ])}
            </div>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <!-- CARD 4: DELAYED LFO -->
        <div class="card">
          <div class="card-hdr">4. DELAYED LFO MODULATION</div>
          <div class="card-body">
            <div class="row-2">
              ${this.sliderHTML("lfoRate", "LFO Rate (Hz)")}
              ${this.sliderHTML("lfoDelay", "Delay (ms)")}
            </div>
            <div class="row-2">
              ${this.sliderHTML("lfoToPitch", "LFO -> Pitch")}
              ${this.sliderHTML("lfoToVcf", "LFO -> VCF")}
            </div>
            ${this.sliderHTML("lfoToWidth", "LFO -> Wheel Width / Asymmetry")}
          </div>
        </div>

        <!-- CARD 5: BBD STEREO CHORUS & MASTER -->
        <div class="card">
          <div class="card-hdr">5. BBD STEREO CHORUS &amp; MASTER</div>
          <div class="card-body">
            ${this.buttonsHTML("chorusMode", [
              { val: 0, label: "Chorus OFF" },
              { val: 1, label: "Mode I (0.5 Hz)" },
              { val: 2, label: "Mode II (0.8 Hz)" }
            ])}
            <div class="row-2">
              ${this.sliderHTML("pitchBendRange", "Bend Range (st)")}
              ${this.sliderHTML("masterGainDb", "Master Gain (dB)")}
            </div>
            ${this.buttonsHTML("oversampling", [
              { val: 0, label: "OS: 1x" },
              { val: 1, label: "OS: 2x" },
              { val: 2, label: "OS: 4x" },
              { val: 3, label: "OS: 8x" }
            ])}
          </div>
        </div>
      </div>
    `;
  }

  bindControls() {
    this.shadowRoot.querySelectorAll(".tw-slider").forEach((el) => {
      const id = el.dataset.param;
      const spec = PARAM_SPECS[id];
      const trackWrap = el.querySelector(".tw-track-wrap");
      const fill = el.querySelector(".tw-track-fill");
      const thumb = el.querySelector(".tw-thumb");
      const valEl = el.querySelector(".tw-slider-val");
      this.controls[id] = { type: "slider", el, fill, thumb, valEl };

      const updateFromPointer = (clientX) => {
        const rect = trackWrap.getBoundingClientRect();
        const norm = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        this.setParam(id, spec.min + norm * (spec.max - spec.min));
      };

      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        updateFromPointer(e.clientX);
      });

      el.addEventListener("pointermove", (e) => {
        if (el.hasPointerCapture(e.pointerId)) {
          updateFromPointer(e.clientX);
        }
      });

      el.addEventListener("dblclick", () => {
        this.setParam(id, spec.init);
      });

      el.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          const step = (spec.max - spec.min) * (e.shiftKey ? 0.005 : 0.02);
          const dir = e.deltaY < 0 ? 1 : -1;
          this.setParam(id, this.values[id] + dir * step);
        },
        { passive: false }
      );
    });

    this.shadowRoot.querySelectorAll(".tw-btn-group").forEach((group) => {
      const id = group.dataset.param;
      const buttons = Array.from(group.querySelectorAll(".tw-btn"));
      this.controls[id] = { type: "buttons", buttons };

      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          this.setParam(id, Number(btn.dataset.opt));
        });
      });
    });
  }

  drawTonewheels() {
    const canvas = this.shadowRoot.getElementById("wheelCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    const BG = "#292621";
    const INK = "#f2efe9";
    const MUTED = "#8a7f70";

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);

    const hasActiveVoice = (this.telemetry.activeMask || 0) !== 0;
    const weight = this.values.wheelWeight;
    const chaos = this.values.bearingChaos;
    const wheelW = this.values.variableWidth;
    const xAsym = this.values.xAsymmetry;
    const yAsym = this.values.yAsymmetry;
    const pointy = this.values.toothPointy;
    const complexity = this.values.shapeComplexity;

    if (!hasActiveVoice) {
      this.idleAngle += 0.035 * (1.0 - 0.75 * weight);
    }

    const wheels = [
      {
        label: "W1",
        ratio: this.values.w1Ratio,
        lvl: this.values.w1Level,
        phase: this.telemetry.w1Phase,
        jitP: this.telemetry.w1JitP,
        jitA: this.telemetry.w1JitA,
        out: this.telemetry.w1Out
      },
      {
        label: "W2",
        ratio: this.values.w2Ratio,
        lvl: this.values.w2Level,
        phase: this.telemetry.w2Phase,
        jitP: this.telemetry.w2JitP,
        jitA: this.telemetry.w2JitA,
        out: this.telemetry.w2Out
      },
      {
        label: "W3",
        ratio: this.values.w3Ratio,
        lvl: this.values.w3Level,
        phase: this.telemetry.w3Phase,
        jitP: this.telemetry.w3JitP,
        jitA: this.telemetry.w3JitA,
        out: this.telemetry.w3Out
      }
    ];

    const TWO_PI = Math.PI * 2;
    const HALF_PI = Math.PI * 0.5;
    const N_SEG = 160;
    const kPiv = Math.max(0.05, Math.min(0.95, wheelW + xAsym * 0.35));

    wheels.forEach((w, idx) => {
      const cx = 175 + idx * 290;
      const cy = 76;
      const baseR = 45;

      const spinAng = hasActiveVoice ? w.phase * TWO_PI : this.idleAngle * w.ratio;
      const jitP = hasActiveVoice ? w.jitP : 0;
      const jitA = hasActiveVoice ? w.jitA : 0;
      const sigOut = hasActiveVoice ? w.out : 0;

      // Keep tooth profile bold and gear-like (6 to 20 teeth)
      const nTeeth = Math.max(6, Math.min(20, Math.floor(6.0 * w.ratio + 0.5)));
      const wobCx = cx + chaos * 4.5 * jitP + yAsym * 4.0 * Math.cos(spinAng);
      const wobCy = cy + chaos * 4.5 * jitA + yAsym * 4.0 * Math.sin(spinAng);

      // Bold flat monochrome gear outline matching the sketch
      ctx.beginPath();
      for (let seg = 0; seg <= N_SEG; seg++) {
        const t = seg / N_SEG;
        let tp = t * nTeeth;
        tp -= Math.floor(tp);

        const pd =
          tp < kPiv ? (0.5 * tp) / kPiv : 0.5 + 0.5 * ((tp - kPiv) / (1.0 - kPiv));
        const s = Math.sin(TWO_PI * pd);
        const sp = Math.sign(s) * Math.pow(Math.abs(s) + 1e-12, 1.0 - 0.78 * pointy);
        const sc = Math.sin(HALF_PI * sp * (1.0 + 2.5 * complexity));
        const sb = sc * (1.0 + chaos * 0.15 * jitA) + yAsym * 0.35;
        const r = baseR + 11.5 * sb;

        const ang = t * TWO_PI + spinAng;
        const px = wobCx + r * Math.cos(ang);
        const py = wobCy + r * Math.sin(ang);

        if (seg === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      ctx.fillStyle = "#2e2b25";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = "round";
      ctx.stroke();

      // Center axle hole ring (as drawn in the sketch)
      ctx.beginPath();
      ctx.arc(wobCx, wobCy, 9, 0, TWO_PI);
      ctx.fillStyle = BG;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Minimalist pickup block & flux bar
      const pkX = cx + 68;
      const pkY = cy - 9;
      ctx.strokeStyle = MUTED;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pkX, pkY, 14, 18);

      const flux = Math.max(0, Math.min(1, Math.abs(sigOut) * (0.4 + 0.6 * w.lvl)));
      if (flux > 0.02) {
        ctx.fillStyle = INK;
        ctx.fillRect(pkX + 2, pkY + 16 - 14 * flux, 10, 14 * flux);
      }

      // Minimal monochrome label
      ctx.fillStyle = MUTED;
      ctx.font = "800 10px 'Inter', 'Helvetica Neue', Arial, sans-serif";
      ctx.fillText(`${w.label} ×${w.ratio.toFixed(2)}`, cx - 26, 138);
    });
  }
}

if (!customElements.get("tonewheel-synth-view")) {
  customElements.define("tonewheel-synth-view", TonewheelSynthView);
}

export default function createPatchView(patchConnection) {
  return new TonewheelSynthView(patchConnection);
}