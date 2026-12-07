# MedWise V4.0 — Implementation Handoff

## Binding Build Contract
- **Architecture**: Zero-backend, zero-build static web app (`index.html`, `styles.css`, `js/icons.js`, `js/engine.js`, `js/graph.js`, `js/charts.js`, `js/live-apis.js`, `js/app.js`, `data/*`). Must work identically over `https://` and local `file://`.
- **Visual System**: Follow `DESIGN.md` tokens verbatim:
  - Canvas `#F6F7F5`, Surface `#FFFFFF`, Subtle `#F0F3F1`, Border `#DEE5E1`, Ink `#0F1F1D` / `#364946` / `#556864`, Brand `#0B5D56`.
  - Semantic hues: Danger `#BE123C`, Warn `#B45309`, Info `#1D4ED8`, Safe `#047857`, Refusal `#475569`. **Zero purple/violet.**
  - Fonts: `Atkinson Hyperlegible` + `Noto Sans SC` (UI/data, `16px` base, `19px` Elder Mode, `tabular-nums`), `Newsreader` (wordmark & clinic monograph header only), `JetBrains Mono` (codes/FHIR).
- **Icons (`js/icons.js`)**: Expose `window.MEDWISE_ICONS` returning crisp `1.75px`-stroke inline `<svg aria-hidden="true">` strings. Remove all UI emojis from `index.html`, `js/app.js`, `js/graph.js`, `js/charts.js`, and `js/engine.js` schedule/slot strings (without altering any keyword matched by `data/eval-benchmark.js`).
- **Motion (`emil-design-eng`)**:
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`.
  - Zero `transition: all`; `:active { transform: scale(0.975) }`; `@media (hover: hover) and (pointer: fine)` hover rules; modal `scale(0.96)` entry; origin-aware suggestion popover; `prefers-reduced-motion` support.
- **Accessibility & UX Engineering**:
  - Add `.skip-link` to `#main-content`.
  - Upgrade `#main-tabs` to `role="tablist"` / `role="tab"` / `aria-selected` / `aria-controls` with `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard switching and URL `?tab=` synchronization.
  - `Escape` closes modals & search dropdown and restores focus; modals move focus on open.
  - Shimmer skeleton states for OpenFDA & ClinicalTrials.gov async fetches.
  - Mobile touch targets `>= 44px`, zero horizontal overflow at `375px`.

## Acceptance Verification Commands
1. Run deterministic 70-case benchmark verification via Node (`70/70 PASS`).
2. Push to GitHub `main` + tag `v4.0.0`, verify Cloudflare Pages live build.
3. Run live browser visual + functional design review on `https://medwise-ai.pages.dev/` at `1440×900`, `768×1024`, and `375×812`, verifying 0 console errors, 0 failed requests, 0 UI emojis, 70/70 benchmark PASS, and inspecting rendered screenshots directly.
4. Validate rendered evidence JSON with `frontend-design-direction/scripts/check-evidence.js`.
