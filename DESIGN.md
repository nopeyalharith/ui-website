# PhishLens DL — Design System (`DESIGN.md`)

## Visual Thesis: Forensic Signal Observatory

PhishLens DL is an interactive deep-learning research and live email-inference studio built on **82,486 emails** across six public corpora (`CEAS_08`, `Enron`, `Ling`, `Nazario`, `Nigerian_Fraud`, `SpamAssasin`), showcasing how parallel `k = 3, 4, 5` 1D convolutional filters detect phishing phrases against a sequential BiLSTM baseline.

Rather than generic SaaS marketing cards, blurred neon blobs, or gradient-clipped headlines, every surface follows an **instrument-grade forensic observatory** aesthetic: framed architectural grids with L-corner ticks, hairline data ledgers, paired cause-and-effect controls (*Taste Skill* `switchboard` + `proof`), and a live **Three.js r188 3D Convolutional Receptive-Field Lattice** driven directly by the active email's 200-token tensor.

---

## Semantic Color Tokens (`src/index.css`)

All foreground text meets WCAG AA (`>= 4.5:1`) against dark instrument surfaces, using cool hue-tinted slate rather than neutral gray.

| Token | Value | Role |
| :--- | :--- | :--- |
| `--bg-void` | `#06080D` | Root canvas ground |
| `--bg-surface` | `#0B1018` | Primary framed instrument panel |
| `--bg-elevated` | `#101724` | Active control, selected row, or elevated header |
| `--bg-recessed` | `#070A10` | Recessed code, tensor, and chart wells |
| `--ink-primary` | `#F4F7FB` | Primary headings, active metrics, and key copy |
| `--ink-secondary` | `#B8C4D6` | Primary prose and technical descriptions (`>= 7.5:1`) |
| `--ink-tertiary` | `#8494AC` | Secondary captions and axis labels (`>= 4.8:1`) |
| `--line-subtle` | `rgba(180, 198, 226, 0.11)` | `1px` architectural frame & ledger dividers |
| `--line-strong` | `rgba(180, 198, 226, 0.36)` | L-shaped corner brackets & active borders |
| `--signal-cyan` | `#38BDF8` | Diagnostic accent & `Conv1D` window highlight |
| `--signal-legit` | `#34D399` | Legitimate Class `0` signal |
| `--signal-threat` | `#FB7185` | Phishing / Spam Class `1` signal |
| `--signal-warn` | `#FBBF24` | Cue-token & external domain-shift warning |

---

## Typography

- **Display (`--font-display`)**: `'Archivo'`, sans-serif (`600`–`700`, `-0.03em` tracking, `text-wrap: balance`). No gradient text, no single-word italic accents, and no tracked-out ALL-CAPS eyebrow pills above headings.
- **Body & Controls (`--font-sans`)**: `'Plus Jakarta Sans'`, sans-serif (`400`–`600`, `<= 72ch` line measure).
- **Telemetry & Code (`--font-mono`)**: `'JetBrains Mono'`, monospace (`font-variant-numeric: tabular-nums`), strictly reserved for token streams, integer tensors, probabilities, logits, thresholds, and code identifiers.

---

## Motion, Touch & Anti-Slop Guardrails

1. **Explicit Properties & Curves (*Emil Kowalski*)**:
   - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`
   - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`
   - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`
   - Never use `transition: all`. Interactive controls respond on `:active` with `transform: scale(0.97)` over `140ms var(--ease-out)`. Hover transforms are gated behind `@media (hover: hover) and (pointer: fine)`.
2. **GSAP Choreography (*GSAP React*)**:
   - Scoped via `useGSAP({ scope })` and `gsap.matchMedia()` so `(prefers-reduced-motion: reduce)` skips spatial transforms immediately.
3. **Mobile-Native Baseline**:
   - `viewport-fit=cover`, per-scheme `theme-color`, `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`, and `16px` minimum input font size on coarse pointers to prevent iOS Safari auto-zoom.
4. **3D Lifecycle (*Three.js r188 & ThreeUI*)**:
   - Uses `THREE.Timer` connected to `document`, `renderer.setAnimationLoop`, capped `devicePixelRatio <= 2`, `IntersectionObserver` offscreen pause, `ResizeObserver`, and full geometry/material/renderer disposal on unmount.
