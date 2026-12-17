# Nord Grand Explorer

A modern, browser-based stage piano explorer, MIDI controller, and patch librarian for the **Clavia Nord Grand (OS v1.6x)**, built with **Svelte 5 (Runes)**, **TypeScript**, **Vite**, and the **Web MIDI API**.

Designed around the same **Layered Macro + Deep Dive** dark studio console workflow as [JDXi Explorer](https://github.com/LeoBaeta/jdxi-explorer): immediately playable musical controls, authentic Nord Grand OLED telemetry, an interactive 88-key Kawai split/layer visualizer, and direct-manipulation SVG visualizers on the surface, with complete MIDI CC depth one click away.

![Program & Stage](docs/screenshots/program-stage.png)

---

## Why Nord Grand Explorer?

The Clavia Nord Grand pairs a 2 GB **Nord Piano Library** engine and a 512 MB **Sample Synth** engine with six dedicated effect units behind a compact OLED display. Because the Nord Grand transmits and receives **all 49 front-panel MIDI Control Change parameters** plus **Bank Select (MSB/LSB) + Program Change** over USB MIDI and 5-pin DIN MIDI simultaneously, **Nord Grand Explorer** brings the entire stage piano onto a high-contrast studio console:

- **Bidirectional Hardware Sync:** Turn any knob or press any button on your physical Nord Grand and watch the console update in real time — or sculpt sounds from the browser and send instant CC & Program Change messages back to the hardware.
- **Layered Macro + Deep Dive UX:** High-impact musical controls and direct-manipulation SVG visualizers (88-key Kawai split/audition keybed, live signal routing chain, draggable Sample Synth envelope, draggable 3-Band EQ Bode curve, interactive KBD Touch velocity curves) up front, with Nord Triple Pedal monitoring, stage recipes, and full hardware references in Layer 2.
- **Virtual Nord Grand Demo Mode:** Works offline out of the box with an in-memory MIDI responder and curated Nord Grand flagship programs (`A:11–P:55` & `Live 1–5`) so you can explore, build snapshots, and export `.nordgrand.json` or DAW-ready `.mid` files even without the piano connected.

---

## Screenshots & Highlights

### Piano Engine — Nord Piano Library, Context-Aware Timbre & KBD Touch

Switch across all 6 Nord Piano Types (**Grand, Upright, Electric, Clav/Hps, Digital, Misc**) via `Bank MSB 3 + LSB 0–5 + PC`, rename custom slots to match your Nord Sound Manager library, and shape tone with **context-aware Timbre (`CC 40`)** (Acoustic `Soft/Mid/Bright`, Electric Piano v6 `Dyno 1 & Dyno 2`, and Clavinet D6 rocker switches), **String Resonance / Soft Release (`CC 52`)**, **Pedal Noise (`CC 53`)**, and interactive **KBD Touch (`CC 51`)** curves.

![Piano Engine](docs/screenshots/piano-engine.png)

### Sample Synth — Direct-Manipulation Envelope & Sample Library 3.0

Browse the **Nord Sample Library 3.0** (`Bank MSB 4 + LSB + PC 0–49`) by category or jump directly to any sample slot `#1–400`. Drag **Attack (`CC 68`)** and **Decay / Sustain / Release (`CC 69`)** handles directly on the SVG contour (mirroring the Nord Grand's 12 o'clock Sustain detent), toggle **Amp** & **Filter** velocity dynamics (`CC 72 / 73`), and recall one-click shaping recipes.

![Sample Synth](docs/screenshots/sample-synth.png)

### Effects & EQ — Live Signal Routing & Draggable 3-Band Parametric Mid EQ

Visualize and reroute **Effects 1** (`Trem 1–3`, `Pan 1–3`, `Wah`, `RM`), **Effects 2** (`Phaser 1–2`, `Flanger`, `Chorus 1–2`, `Vibe` + `Deep`), **Delay** (with live **Tap Tempo** + BPM/ms readout), **3-Band EQ** (`100 Hz`, sweepable `200 Hz–8 kHz`, `4 kHz`, `±15 dB` draggable Bode curve), **Amp / Comp** (`Small`, `JC`, `Twin`, `Dist`, `Comp`), and **Global Reverb** (`Room`, `Stage`, `Hall` + `Bright`). Click any block in the signal chain to bypass it or click its `PIANO ⇄ SYNTH` pill to flip routing live.

![Effects & EQ](docs/screenshots/effects-eq.png)

---

## Complete Feature Set

| Area | Capabilities |
|---|---|
| **Program & Stage** | Authentic Nord Grand OLED display (`A:11–P:55` & `LIVE 1–5` + `E` edited badge), searchable 400-slot Program Browser with inline slot renaming, Dual-Engine Stage Mixer (vertical faders, octave, sustain/vol pedals, volume/pan), interactive 88-key Kawai Split/Layer & MIDI audition keybed, live Signal Routing graph |
| **Piano Engine** | 6 Piano Types (`MSB 3`), curated Nord Piano Library catalog + custom slot labels, context-aware Timbre (`Acoustic / EP Dyno 1–2 / Clav D6`), String Resonance & Soft Release, Pedal Noise, interactive KBD Touch curve, Layer 2 Nord Triple Pedal monitor (`CC 64 / 66 / 67 / 11`) |
| **Sample Synth** | Nord Sample Library 3.0 browser (`MSB 4`, slots `1–400`), direct-manipulation Attack & Decay/Sustain/Release SVG canvas, Amp & Filter velocity dynamics, one-click stage shaping recipes |
| **Effects & EQ** | All 6 Nord Grand effect units (`CC 82–119`), live `PIANO ⇄ SYNTH` source routing, Tap Tempo Delay, draggable 3-Band Parametric Mid EQ curve, Amp/Comp reactive meter, Global Reverb + Bright mode, Stage Effect Recipes |
| **Patch Librarian & Power Tools** | IndexedDB local Snapshot Vault, `.nordgrand.json` import/export, **Type-0 `.mid` (SMF) export** for instant DAW track recall, diff-only **A/B Compare**, gesture-coalesced **Undo/Redo**, lock-pin **Musical Randomizer**, **`Ctrl+K` Command Palette** |
| **System & MIDI** | Auto-detection of `Nord Grand` USB MIDI ports, Global MIDI Channel (`1–16`), Panic (`All Notes Off` + pedal reset), live incoming CC decoder, Raw CC & Bank/PC Hardware Probe, complete OS v1.6x CC & hardware menu reference |

---

## Studio Shortcuts & Control Ergonomics

- **`Ctrl+K` / `Cmd+K`** — Open the Command Palette to fuzzy-search any Nord Grand parameter or MIDI CC number (e.g. `cc40`, `reverb`, `dyno`, `eq`).
- **`Ctrl+Z` / `Ctrl+Shift+Z`** — Undo / Redo (continuous knob & curve drags coalesce into single undo steps).
- **Rotary Knobs:** Vertical drag to adjust · Hold **`Shift`** for fine-tuning · **Scroll wheel** to nudge · **Double-click** to reset to default · **Right-click** to pin/lock against Musical Randomize · Arrow keys / `Home` / `End` for keyboard control.
- **Program Browser:** Stays open while clicking programs so you can freely audition across Banks `A–P` and `Live 1–5`; close via **Done** or `Esc`.
- **URL Deep Links:** Open directly to any view with `?view=program|piano|synth|effects|librarian|system` (and `&deep=1` to auto-expand Layer 2).

---

## Quick Start

### Prerequisites

- **Node.js** 20+ and **npm**
- **Chrome, Chromium, Edge, or Brave** (recommended for Web MIDI over `http://localhost` or `https://`; other browsers still run full offline **Demo Mode**)

### Run in Development Mode

```bash
git clone git@github.com:LeoBaeta/nord-grand-explorer.git
cd nord-grand-explorer
npm install
npm run dev
```

### Local Studio Launcher

Auto-builds `dist/` when needed, serves on `http://127.0.0.1:5176`, and opens Chrome/Chromium:

```bash
./nord-grand-explorer
```

### Build & Test

```bash
npm run check     # svelte-check + TypeScript strict verification
npm test          # Vitest unit & component test suite
npm run build     # Production build into dist/
```

---

## Connecting Your Clavia Nord Grand

1. Connect your Nord Grand via **USB** (or a 5-pin MIDI interface) — MIDI over USB and 5-pin DIN are active simultaneously.
2. On the Nord Grand, press **`Shift + Program 3` (MIDI Menu)** and verify:
   - **MIDI Channel:** `1` (or match the channel selector in **System & MIDI**)
   - **MIDI Control Change:** `Send & Receive`
   - **MIDI Program Change:** `Send & Receive`
3. Open **Nord Grand Explorer** in a Chromium-based browser, click **Demo Mode** in the top bar (or open **System & MIDI**), and choose **Connect Physical Nord Grand**.
4. Turn any knob on the Nord Grand to see live incoming CC updates, or click **Push All** to send the current console state to the hardware.
5. To store an edited sound permanently into the Nord Grand's internal memory (`A:11–P:55`), turn **Memory Protect** off (`Shift + Program 1`) and press **Store** on the piano — or save unlimited snapshots and DAW `.mid` recall clips in **Patch Librarian**.

---

## Architecture Overview

```text
src/
├── protocol/     # Nord Grand MIDI CC, Bank Select (MSB 0/3/4/6 + LSB + PC), stepped CC & note codecs
├── schema/       # Declarative 49-CC ParamRegistry + Nord Piano Library, Sample 3.0 & Factory catalogs
├── midi/         # Web MIDI transport, CC-coalescing TxQueue, in-memory Virtual Nord Grand responder
├── state/        # Svelte 5 Runes stores (PianoStore, SyncCoordinator, HistoryStore, Randomizer, UiStore)
├── librarian/    # .nordgrand.json & Type-0 .mid SMF serializer + IndexedDB Vault
├── styles/       # Dark Studio Console + Nord Crimson/OLED design tokens & base stylesheet
└── components/   # Shell, precision controls, 6 interactive SVG visualizers, Program Browser & 6 views
```

---

## License & Disclaimer

Released under the [MIT License](LICENSE).

*Nord Grand Explorer is an independent open-source project and is not affiliated with or endorsed by Clavia DMI AB. Nord and Nord Grand are trademarks of Clavia DMI AB.*
