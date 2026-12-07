# Tonewheel Synth

A 4-voice polyphonic **Physical Tonewheel FM + Juno-Style Subtractive Synthesizer** built in [Cmajor](https://cmajor.dev/).

The idea started with wanting Hammond-inspired tonewheel oscillators paired with FM capabilities and a straightforward Juno-106-style filter, envelope, and chorus section. The UI and gear logo were translated directly from a quick Paint sketch-including live animated tonewheels driven by real-time DSP telemetry. Generated with **Gemini 4 Hydrogen**.

## Features

* **3 Deformable Tonewheels (W1, W2, W3):** Independent pitch ratios, fine tuning, rotational inertia (*Wheel Weight*), Brownian bearing wobble (*Bearing Chaos*), tooth width, X/Y asymmetry, tooth pointiness, wavefolding complexity, magnetic bleed, and 3 alloy saturation/hysteresis models (*Soft Iron*, *High-Carbon Steel*, *Nickel-Cobalt*), plus filtered mechanical bearing noise.
* **Dual-Mode FM:** 4 routing algorithms (`Additive`, `Stack`, `Parallel Mods`, `Dual Carrier + Sub`), `W3` alloy self-feedback, and two FM modes (*Pickup FM* phase modulation and *Motor FM* inertia-coupled frequency modulation).
* **Juno-Style Filter, Envelope & Chorus:** Stepped HPF (`+4 dB @ 75 Hz` bass boost, `140 Hz`, `320 Hz`, `680 Hz`), 24 dB/oct 4-pole ZDF OTA low-pass filter, ADSR envelope (with Gate VCA mode and Env-to-FM routing), delayed LFO (pitch, VCF, and wheel width/asymmetry), and BBD stereo chorus (*Mode I* & *Mode II*).
* **Oversampling:** Selectable `1x`, `2x`, `4x`, or `8x` oversampling with 4-pole Butterworth anti-aliasing decimation.

## How to Use

1. **Download Cmajor:** Install the Cmajor tools/plugin from [cmajor.dev](https://cmajor.dev/) (or the Cmajor extension in VS Code).
2. **Download the code:** Clone this repository or download and unzip the release files (keep `TonewheelSynth.cmajorpatch`, `TonewheelSynth.cmajor`, and `index.js` in the same folder).
3. **Load the patch:** Open `TonewheelSynth.cmajorpatch` in Cmajor or drop `TonewheelSynth.cmajorpatch` into the Cmajor plugin in your host/DAW.

## Known Limitations & Notes

* **Cmajor wrapper format:** Shipped as a raw Cmajor patch rather than a compiled native plugin binary, so standard VST3/CLAP host integration features depend on the Cmajor wrapper.
* **UI quirks:** The UI has some rough edges (including window/drag behavior shared across my Cmajor patches) that are left as-is for this quick release.

## Roadmap

* Export and ship native **VST3** and **CLAP** builds in a future release.
* Apply to UI a little bit more of my touch

## License

MIT
