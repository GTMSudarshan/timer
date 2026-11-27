# Focus Flow — Technical Documentation & Project Roadmap

**Author:** Antigravity Engineering & Design  
**Date:** November 2026  
**Status:** Frontend V2 Complete · Backend Planning Phase  
**Repository:** `GTMSudarshan/timer`  
**Live URL:** [https://gtmsudarshan.github.io/timer/](https://gtmsudarshan.github.io/timer/)  

---

## 1. Executive Summary

This document details the complete architectural and aesthetic overhaul performed on the **Focus Flow** Pomodoro timer web application. It transitions the application away from generic design patterns into a precision, tactile industrial chronometer aesthetic (inspired by Teenage Engineering and Dieter Rams’ Braun instruments). It also outlines the automated test coverage, manual QA test matrices, pending verification tasks, and the upcoming backend architecture roadmap.

---

## 2. Completed Deliverables

### 2.1 Design System & Aesthetic ("Anti-AI-Slop")
* **Elimination of Generic Patterns:** Removed harsh pure-black backgrounds, oversaturated neon gradients, fuzzy blur-heavy glassmorphism, and unnecessary splash-screen delays.
* **Industrial Hardware Chronometer:**
  * Custom SVG chronometer dial featuring **60 calibrated minute tick marks** with distinct cardinal hash marks at 12, 3, 6, and 9 o'clock.
  * Digital segmented readout displaying tabular monospace figures (`mins : secs`) without layout shifts or text jitter during countdowns.
  * Tactile operational controls with physical 3D bevels, active depression states (`translateY(2px)`), and micro-LED status indicators.
* **Modular Hardware Rack Layout:**
  * **`PERFORMANCE` Module:** Daily session counter, aggregate focus hours, cycle LED pips, and recent subject activity.
  * **`FOCUS TASKS` Module:** Tactile checklist with instant Enter-to-add, strike-through completion, and keyboard navigation.
  * **`SOUND DECK` Module:** Audio rack featuring animated VU-meter equalizer bars, volume slider, mute toggle, and ambient sound selectors.
* **Typography Hierarchy:**
  * Primary UI: **Plus Jakarta Sans** (clean, authoritative geometric sans-serif).
  * Timers, Telemetry & Tags: **JetBrains Mono** with tabular numeric features (`tnum`, `zero`).
* **Color Theory & Theme Engine:**
  * **Studio Signal (`amber`):** Signal Orange (`#ff5426`) on matte industrial charcoal (`#101114`).
  * **Braun Chalk (`rose`):** Industrial Signal Red (`#e63946`) on matte off-white (`#eaebef`).
  * **Nordic Spruce (`emerald`):** Deep Scandinavian pine (`#0c1311`) and emerald (`#10b981`).
  * **Tokyo Monolith (`cyberpunk`):** Electric technical cyan (`#00e5ff`) on obsidian (`#090a0e`).
  * **Cobalt Audio (`indigo`):** Electric studio cobalt (`#3b82f6`) on deep navy (`#0c101c`).

### 2.2 Functional Additions
* **Desktop Web Notifications (`src/lib/notifications.js`):**
  * Browser Notification API wrapper with permission state handling.
  * Alerts on session and break completions when browser tabs are in the background or minimized.
* **Web Audio Synthesis (`src/lib/audio.js`):**
  * Five zero-asset harmonic synthesizers: *Harmonic Chime*, *Bright Bell*, *Marimba*, *Digital Beep*, and *Zen Gong* (plus Mute option).
  * In-settings test preview button (`▶`).
* **Zen Desk Clock Mode:**
  * Distraction-free, immersive full-screen focus desk clock toggled via <kbd>Z</kbd> or the top header maximize icon.
  * Dynamically scales the SVG chronometer dial up to 340px with high-precision calibrated graduations and oversized 72px tabular monospace figures.
  * Hides side telemetry panels and quote distractions while surfacing active objectives and a dedicated floating `EXIT ZEN (ESC)` control.
* **1-Click Header Quick Theme Switcher:**
  * Instant tactile cycle button right in the top header (with shortcut <kbd>T</kbd>) toggling seamlessly across all 5 industrial palettes: *Studio Signal* (TE-01), *Nordic Spruce* (NS-40), *Tokyo Monolith* (TM-99), *Braun Chalk* (ET-66), and *Cobalt Audio* (CB-88).
* **Theme-Harmonized Analytics Dashboard:**
  * Completely transitioned stats cards, break-down bar charts, day detail drawers, and activity timelines to CSS variable tokens (`--app-surface`, `--app-border`, `--app-text-primary`, `--app-accent`).
  * Dynamic activity heatmap driven by CSS `color-mix`, ensuring heatmap activity squares shade cleanly in the active theme's accent color.
* **Global Keyboard Accelerators:**
  * <kbd>Space</kbd>: Start / Pause timer
  * <kbd>R</kbd>: Reset active timer session
  * <kbd>S</kbd>: Skip active session / break
  * <kbd>M</kbd>: Toggle background audio / YouTube stream
  * <kbd>Z</kbd>: Toggle Zen Desk Clock mode
  * <kbd>T</kbd>: Cycle color theme palette
  * <kbd>?</kbd>: Toggle Keyboard Shortcuts modal cheatsheet
  * <kbd>Esc</kbd>: Dismiss modals, settings drawer, or exit Zen mode
  * *Contextual inhibition:* Shortcuts safely disable when typing inside task or settings input fields.
* **Quick Presets:** Instant duration switches for **15m**, **25m**, **45m**, and **60m**.
* **PWA & Offline Capability:**
  * Web App Manifest (`public/manifest.webmanifest`) for desktop/mobile standalone install.
  * Vector SVG App Icon (`public/icon.svg`).
  * Offline service worker (`public/sw.js`) with cache-first and network fallback strategies.

---

## 3. Verification & Testing Matrix

### 3.1 Automated Tests (Vitest)
All test suites pass with 100% success across 36 unit and component tests:

| Test File | Target Module | Scope | Status |
| :--- | :--- | :--- | :--- |
| `src/lib/notifications.test.js` | Web Notifications | Support detection, permission requests, grant/denial flows | **PASS (5/5)** |
| `src/lib/audio.test.js` | Audio Synthesis | Sound profiles, fallbacks, exception-safe Web Audio contexts | **PASS (3/3)** |
| `src/lib/csv.test.js` | Data Export | CSV generation, formula injection sanitization (`=`, `+`, `-`, `@`) | **PASS (7/7)** |
| `src/lib/dates.test.js` | Date Calculations | Local calendar day vs. UTC boundary handling, streaks | **PASS (4/4)** |
| `src/lib/storage.test.js` | Storage Wrapper | `localStorage` persistence, error handling | **PASS (3/3)** |
| `src/lib/youtube.test.js` | Media Parser | URL extraction, playlist/video ID validation | **PASS (7/7)** |
| `src/App.test.jsx` | UI Integration | Theme exports, DOM state, shortcuts modal, presets, Zen mode, theme cycle, stats | **PASS (7/7)** |
| **Total** | | | **36 / 36 PASS** |

### 3.2 Build & Linter Benchmarks
* **Vite Production Build:** Successfully compiled in **492ms** into `dist/` with zero warnings or chunk errors.
* **ESLint (v9):** Clean run with **0 errors, 0 warnings**.

### 3.3 Visual Headless Verification
* Browser subagent rendered and inspected `http://localhost:5173/timer/`:
  * Verified chronometer dial indices, cardinal ticks, and progress sweep.
  * Verified typography hierarchy and contrast ratios under the *Studio Signal* theme.
  * Verified live interaction with duration presets and responsive rack modules.

---

## 4. Pending QA & What Needs to Be Tested Next

While automated tests cover business logic and component mounting, the following manual QA checklist should be conducted before tagging a production release:

| Area | Test Scenario | Acceptance Criteria |
| :--- | :--- | :--- |
| **Mobile Browsers (iOS Safari)** | Background timer execution and audio unlocking | Timer audio chimes correctly after screen lock or background tab sleep. |
| **PWA Installation** | "Add to Home Screen" on Chrome / Safari | App installs with custom `icon.svg` badge and opens without browser address bars. |
| **Offline Mode** | Disconnect Wi-Fi / Enable Airplane Mode | Timer runs, tasks persist to `localStorage`, and service worker serves cached shell. |
| **YouTube IFrame API** | Cross-origin audio streaming | URL playlists correctly load without iframe blocking or CSP warnings. |
| **Notification Permissions** | Denied / Blocked notification permission | App falls back gracefully to audio alert without throwing browser console errors. |

---

## 5. Next Steps & Backend Roadmap

### Immediate Next Steps
1. **Commit & Deploy:**
   ```bash
   git add .
   git commit -m "feat: complete industrial chronometer redesign, sound synthesis, and PWA integration"
   git push origin master
   ```
   *Pushes to `master` automatically trigger `.github/workflows/deploy.yml` to build and deploy to GitHub Pages.*

### Proposed Backend Architecture (Phase 2)
To move beyond browser-isolated `localStorage` and support cross-device synchronization:

1. **Lightweight API Service:**
   * Build a Node.js/Express or Python/FastAPI service inside a `/server` directory.
   * Provide endpoints:
     * `POST /api/sessions`: Record completed focus/break blocks.
     * `GET /api/stats/heatmap`: Fetch aggregated historical productivity data.
     * `GET /api/tasks`: Synchronize active task checklist.
2. **Database Engine:**
   * **SQLite (via Prisma or Drizzle ORM):** Zero-configuration, file-based, embeddable database ideal for single-node deployments.
   * **Supabase / PostgreSQL:** For instantaneous Google/GitHub OAuth and multi-device real-time sync.

---

## 6. AI Production Directive & Architectural Invariants
> **FOR ANY FUTURE AI ASSISTANT / AGENT WORKING ON THIS CODEBASE:**  
> Read this section before writing or modifying any code. Adhere strictly to these principles to maintain production quality.

### 6.1 Design System Invariants ("Anti-AI-Slop")
1. **No Generic AI Slop:** Never introduce generic glowing neon halos, oversaturated purple/cyan gradients, fuzzy glassmorphism blur, or floating rounded pills without clear physical affordance.
2. **Tactile Industrial Aesthetic:** Maintain the Dieter Rams / Teenage Engineering hardware design language:
   - Matte surfaces with discrete 1px micro-borders (`var(--app-border)`).
   - Physical tactile button states: `active: translateY(1px)` with inset shadow drops.
   - Micro-LED status indicators with subtle radial glow (`box-shadow: 0 0 6px var(--app-accent)`).
3. **Typography & Tabular Numerics:**
   - All countdowns, telemetry counters, and timestamps MUST use `var(--font-mono)` (`JetBrains Mono`) with `font-feature-settings: 'tnum', 'zero'` and `font-variant-numeric: tabular-nums` to eliminate layout jitter.
4. **Theme Harmonization:**
   - NEVER hardcode hex colors in JSX styles (e.g. `#0f0f0f`, `#222`, `#fff`). Always use CSS custom property tokens: `var(--app-bg)`, `var(--app-surface)`, `var(--app-surface-elevated)`, `var(--app-border)`, `var(--app-text-primary)`, `var(--app-text-secondary)`, `var(--app-text-muted)`, and `var(--app-accent)`.
   - Any new theme added to `THEMES` in `src/App.jsx` MUST define all 13 variable tokens plus work/short/long accents.

### 6.2 Frontend Architecture Invariants
1. **Vite Base Path:** `base: "/timer/"` in `vite.config.js` is required for GitHub Pages (`https://gtmsudarshan.github.io/timer/`). Do not change to `"/"`.
2. **Storage Abstraction:** All client storage MUST go through `src/lib/storage.js` (`storage.get`, `storage.set`, `storage.remove`, `storage.list`). Never call raw `localStorage` directly in UI components.
3. **Sound Lifecycle:** Web Audio synthesis in `src/lib/audio.js` must handle suspended audio contexts gracefully (`unlockAudio()`). Never create unmanaged global intervals or Howler instances without tracking in `howlsRef` and cleaning up on unmount.
4. **CSV Security:** Any export MUST run through `src/lib/csv.js` (`sanitizeFormulaCell`) to prevent formula injection (`=`, `+`, `-`, `@`).
5. **Date Calculations:** Date keys MUST use `src/lib/dates.js` (`localDateKey`) using the user's local timezone, never raw `toISOString().slice(0, 10)` which corrupts midnight boundary streaks.
6. **Keyboard Shortcuts:** Global key listeners must always check `e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target?.isContentEditable` before firing.

### 6.3 Backend Contract (Phase 2 Blueprint)
When implementing `/server`:
- **API Spec:**
  - `POST /api/v1/sessions` -> `{ id, type: 'work'|'short'|'long', subject, durationMins, completedAt, tasks }`
  - `GET /api/v1/sessions?from=YYYY-MM-DD&to=YYYY-MM-DD`
  - `GET /api/v1/tasks` & `PUT /api/v1/tasks` -> `{ tasks: [{ id, text, completed }] }`
  - `GET /api/v1/settings` & `PUT /api/v1/settings`
- **Sync Protocol:** Offline-first. Cache changes in `storage.js` under an `outbox` queue; flush to API with retry backoff when `navigator.onLine` is true. Reconcile with Last-Write-Wins based on ISO timestamps.

### 6.4 Verification Quality Gate
Before submitting any pull request or commit:
1. `npm test` -> 100% pass (all 36+ tests).
2. `npm run lint` -> 0 errors, 0 warnings.
3. `npm run build` -> Clean bundle in `< 1.5s`.
