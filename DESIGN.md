# MedWise (药懂你) V4.0 — Design System Specification

> **Design Stance**: Clinical Monograph Precision (Operate Mode · Restrained Clinical Authority)  
> **Scope**: Pure static zero-backend medical web application (`index.html`, `styles.css`, `js/*`)

---

## Visual Theme & Atmosphere

MedWise V4.0 adopts a **Clinical Monograph & Swiss Pharmacopoeia** visual direction calibrated for an **Operate-mode healthcare tool**. Rather than resembling a marketing SaaS template with decorative gradients and oversized hero banners, the interface behaves like a precision clinical instrument: calm, authoritative, high-trust, and immediately operational on first load.

- **Surface Philosophy**: Warm-mineral clinical alabaster canvas (`#F6F7F5`) paired with pure paper-white workspace panes (`#FFFFFF`) separated by crisp `1px` architectural hairlines (`#DEE5E1`). Elevation relies on border contrast and surface layering rather than heavy drop shadows.
- **Visual Temperature**: Restrained, medical-grade calm. Color is reserved strictly for primary interactive actions and clinical risk semantics—never for decorative fills or gradients.
- **First-Viewport Commitment**: Every module opens directly into its working clinical surface (compact editorial header strip + immediate interactive controls above the fold at `1440×900` and `1024×768`).
- **Signature Visual Motif**: An authentic **Clinical Monograph / Hospital Summary Sheet** treatment for the 1-Minute Clinic Card and Daily Schedule, combined with a crisp **Clinical Triage Status Rail** for live medication audit results.

---

## Color

All color tokens satisfy WCAG 2.1 AA contrast (`>= 4.5:1` normal text, `>= 3:1` UI controls & large text). **Purple, violet, and indigo are strictly prohibited across the entire UI, SVG graphs, and charts.**

| Role | Token | Hex | Contrast / Usage |
| :--- | :--- | :--- | :--- |
| Canvas Background | `--bg-canvas` | `#F6F7F5` | Page backdrop; subtle mineral alabaster |
| Primary Surface | `--bg-surface` | `#FFFFFF` | Workspace panes, modals, monograph sheet |
| Recessed Surface | `--bg-subtle` | `#F0F3F1` | Toolbars, table headers, code panels, empty states |
| Hairline Border | `--border-default` | `#DEE5E1` | Primary pane dividers, horizontal rules |
| Strong Border | `--border-strong` | `#C3D0C9` | Inputs, interactive outlines, hover borders |
| Primary Ink | `--ink-primary` | `#0F1F1D` | Headings, drug names, critical metrics (`16.2:1` on white) |
| Secondary Ink | `--ink-secondary` | `#364946` | Clinical explanations, body prose (`8.9:1` on white) |
| Muted Ink | `--ink-muted` | `#556864` | Units, citations, metadata (`5.6:1` on white) |
| Brand Primary | `--brand` | `#0B5D56` | Primary CTA, active tab rule, clinical brand mark (`7.8:1` with white) |
| Brand Hover | `--brand-hover` | `#084742` | Hover state for primary buttons |
| Brand Soft Surface | `--brand-soft` | `#E8F3F1` | Selected chips, active scenario highlight |
| Brand Soft Border | `--brand-border` | `#B5D8D2` | Active chip outlines, focus halo base |
| High Risk / Emergency | `--danger` / `--danger-bg` / `--danger-border` | `#BE123C` / `#FFF1F3` / `#F8C4CF` | High-risk DDI, pregnancy/Beers red-lines, 120 emergency alerts (`#9F1239` text) |
| Caution / Timing | `--warn` / `--warn-bg` / `--warn-border` | `#B45309` / `#FFFBEB` / `#F3D598` | Spacing intervals, dose ceilings, moderate alerts (`#92400E` text) |
| Clinical Info / Enzyme | `--info` / `--info-bg` / `--info-border` | `#1D4ED8` / `#EFF6FF` / `#BFD7FA` | Active ingredients, live API states, counseling tips (`#1E40AF` text) |
| Safe / Verified Pass | `--safe` / `--safe-bg` / `--safe-border` | `#047857` / `#ECFDF5` / `#A7E3C9` | Zero-conflict summary, PASS benchmark, local privacy (`#065F46` text) |
| Conservative Refusal | `--refusal` / `--refusal-bg` / `--refusal-border` | `#475569` / `#F1F5F9` / `#CBD5E1` | Uncataloged drug safe refusal (Slate ink, replacing legacy violet) |

### Browser Chrome & Native Surface Tokens
- `::selection`: background `#D2EBE6`, color `#0F1F1D`.
- `caret-color`: `#0B5D56`.
- `:focus-visible`: `2px solid #0B5D56` with `2px` outline offset on every interactive control.
- `text-underline-offset`: `3px`.

---

## Typography

Healthcare typography prioritizes **unambiguous glyph distinction** (`1/I/l`, `0/O`, decimal dosages like `eGFR 28.2`, `5.6 mmol/L`, `2000 mg`) for both clinicians and elderly patients.

- **Primary UI & Clinical Prose Stack**:  
  `'Atkinson Hyperlegible', 'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif`
  - Loaded via Google Fonts with `display=swap` and instant local CJK/system fallbacks so offline `file://` opens without layout breakage.
- **Editorial Brand & Monograph Header Accent** (used strictly on the MedWise wordmark and Clinic Monograph sheet title—never on buttons, form labels, or data cells):  
  `'Newsreader', 'Noto Serif SC', Georgia, serif`
- **Clinical Code & Numerical Identifiers** (LOINC, NCT IDs, Case IDs, FHIR JSON):  
  `'JetBrains Mono', ui-monospace, 'SFMono-Regular', Consolas, monospace`

### Fixed Modular Scale (Operate Mode — No Fluid `clamp()` Noise)
| Element | Size | Weight | Line Height | Tracking / Features |
| :--- | :--- | :--- | :--- | :--- |
| Module Title (`h1`) | `1.5rem` (`24px`) | `700` | `1.28` | `-0.02em`, `text-wrap: balance` |
| Panel Heading (`h2`) | `1.0625rem` (`17px`) | `700` | `1.35` | `-0.01em`, `text-wrap: balance` |
| Alert / Card Heading (`h3`) | `0.975rem` (`15.6px`) | `700` | `1.4` | — |
| Body Copy (Standard) | `1rem` (`16px`) | `400` | `1.62` | Max prose measure `68ch` |
| Body Copy (Elder Mode) | `1.1875rem` (`19px`) | `400` | `1.68` | Activated via `body.elder-mode` |
| Secondary / Helper Text | `0.875rem` (`14px`) | `400–500` | `1.5` | Contrast `>= 5.6:1` |
| Micro Label / Pill / Code | `0.78rem` (`12.5px`) | `600` | `1.3` | `tabular-nums` for numbers |
| KPI Hero Figure | `1.75rem` (`28px`) | `700` | `1.15` | `font-variant-numeric: tabular-nums` |

---

## Spacing & Grid

- **Base Unit**: `4px` (`0.25rem`) rhythmic spacing scale (`4 / 8 / 12 / 16 / 20 / 24 / 32 / 48px`).
- **Max Container Width**: `1280px` with `24px` horizontal gutters on desktop (`16px` on mobile `< 640px`, respecting `env(safe-area-inset-left/right)`).
- **Primary Clinical Grid**:
  - Desktop (`>= 1024px`): Asymmetric functional split (`minmax(380px, 460px) 1fr`) on Drug Checker & Clinic Card so input tools sit tightly on the left and reading-heavy clinical evidence expands comfortably on the right; equal `1fr 1fr` on Lab & Clinical Trial split views; `5` equal columns on the Daily 5-Slot Schedule (`repeat(5, minmax(0, 1fr))` collapsing cleanly to `2` columns at `<= 1080px` and `1` column at `<= 640px`).
  - Tablet (`768px–1023px`): Single-column stacked workspace panes with `16px` vertical gap; 2-column preset strip.
  - Mobile (`375px–767px`): Single-column layout, zero horizontal overflow (`overflow-x: clip`), horizontally scrollable tab rail with visible affordance, `>= 44px` minimum touch target height for all buttons and pills.

---

## Layout & Composition

1. **Sticky Clinical Utility Header (`56px`)**: Single clean row carrying Brand Mark + Wordmark, zero-upload local indicator, Local Persist toggle, Evidence AI trigger, Elder Mode toggle, and Reset control. No clutter, no multi-line subtitle wrapping on desktop.
2. **Slim Compliance Boundary Bar (`34px`)**: Calm mineral-amber hairline notice clearly establishing the non-diagnostic medical boundary without towering visual noise.
3. **Architectural Tab Rail (`48px`)**: WAI-ARIA `tablist` with 6 clean clinical tabs, uniform `16px` `1.75px`-stroke SVG icons, `2px` crisp bottom active indicator bar, and tabular count badges. Keyboard navigable with `ArrowLeft` / `ArrowRight` / `Home` / `End`.
4. **Compact Workspace Header Strip**: Replaces legacy tall gradient banners. Displays `H1`, 1 concise clinical scope sentence, and directly embedded quick-scenario selector strip so core controls sit in the first viewport.
5. **Flat Architectural Panes (Zero Card-in-Card Nesting)**: Top-level workspace sections are `#FFFFFF` panes (`border: 1px solid var(--border-default)`, `border-radius: 12px`). Inside panes, sub-blocks use `1px` top dividers, subtle recessed strips (`--bg-subtle`), or clean semantic containers—never rounded cards nested inside rounded cards with heavy drop shadows.

---

## Components

Every interactive component defines explicit `default`, `hover` (gated by `@media (hover: hover) and (pointer: fine)`), `focus-visible`, `active`, `selected/pressed`, and `disabled` states.

- **Radius Hierarchy** (never one uniform radius):
  - `4px` (`--r-xs`): Clinical badges, LOINC codes, NCT IDs, enzyme tags
  - `8px` (`--r-sm`): Buttons, text inputs, selects, quick chips, scenario pills
  - `12px` (`--r-md`): Primary workspace panes, audit alert rows, schedule columns
  - `16px` (`--r-lg`): Modals and monograph sheet outer frame
  - `9999px` (`--r-pill`): Status dots, count pills, medication removal chips
- **Buttons**: Consistent `38px` default height (`44px` on mobile touch viewports), `8px` radius, `white-space: nowrap`, crisp `15px` inline SVG icon + concise label (no trailing `→` arrows). Variants: `primary` (solid `--brand`), `outline` (`1px solid --border-strong`, `#FFFFFF`), `ghost` (transparent with subtle hover), `danger` (solid `--danger`, emergency actions only).
- **Clinical Alert Blocks (Zero One-Sided Left Stripes)**: Full `1px` semantic border (`--danger-border`, `--warn-border`, `--info-border`, `--safe-border`, `--refusal-border`), subtle semantic header bar with crisp SVG severity icon + label badge, readable prose body, hairline-separated Doctor Questions list, and clean `<details>` Pharmacology Mechanism disclosure.
- **Icon System (`js/icons.js`)**: Custom uniform `1.75px` stroke-width minimalist clinical SVG icon set (`aria-hidden="true"`). **Zero emojis in UI chrome.**
- **Data Visualizations (`js/graph.js`, `js/charts.js`)**: Pure native SVG using the exact `DESIGN.md` semantic palette (deep teal `#0B5D56`, clinical cobalt `#1D4ED8`, warm ochre `#B45309`, clinical crimson `#BE123C`, slate `#475569`—zero violet).
- **Async States**: Clean animated shimmer skeleton rows while querying OpenFDA FAERS or ClinicalTrials.gov API v2, explicit timeout fallback messages, and actionable empty states with direct CTA buttons.
- **Dialogs & Popovers**: Centered modals with backdrop blur (`4px`), Escape-to-close, backdrop-click-to-close (non-emergency), automatic focus management, and origin-aware search suggestion popover (`transform-origin: top center`).

---

## Motion & Interaction

Follows Emil Kowalski's design-engineering discipline: fast, purposeful, state-driven, zero decorative choreography.

- **Easing Tokens**:
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (primary curve for entrances, tab switches, popovers, button release)
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` (progress meters, state shifts)
- **Durations**:
  - Micro-interactions (hover, active press, chip toggle): `140ms–160ms`
  - Popovers, dropdowns, toasts: `180ms` enter / `120ms` exit
  - Modals: `200ms` enter from `scale(0.96) translateY(6px); opacity: 0` (never `scale(0)`)
- **Tactile Press Feedback**: All clickable buttons, chips, and tabs respond with `transform: scale(0.975)` on `:active`.
- **Strict Property Transitions**: `transition: all` is strictly forbidden. Every transition enumerates exact compositor-friendly properties (`transform`, `opacity`, `background-color`, `border-color`, `color`).
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` disables transforms, shimmer animations, and smooth scrolling while retaining crisp opacity/color state transitions.

---

## Voice & Brand

- **Clinical Tone**: Calm, clear, evidence-backed, empathetic to elderly patients and family caregivers, and strictly non-diagnostic.
- **Safety Boundaries**: Every high/medium alert preserves the mandatory "切勿擅自停用处方药" reminder and provides verbatim doctor-ready questions.
- **Formatting Discipline**: Proper Chinese/English spacing, typographic ellipsis (`…` instead of `...`), no eyebrow kicker labels above headings, no middle-dot (`·`) decorative meta chains in primary navigation or headings, no exclamation-mark spam in standard clinical UI copy.

---

## Anti-patterns

The following defects automatically fail V4.0 design review and are strictly banned:

1. **Emoji-as-Icons**: Never use Unicode emojis (`💊`, `⏰`, `🔴`, `⚡`, `🚨`, `📥`, `🤖`, `📊`, `👍`) in navigation tabs, buttons, badges, card headers, or SVG labels.
2. **One-Sided Colored Stripes**: Never place `border-left: 4px/5px solid` colored stripes on rounded cards or alert boxes.
3. **Purple / Violet / Indigo Accents**: Never use `#6366f1`, `#7c3aed`, `#4f46e5`, or any purple gradient anywhere in CSS, SVG graphs, or charts.
4. **Giant Gradient Hero Banners**: Never stack large gradient marketing banners above working Operate-mode clinical controls.
5. **Nested Card-in-Card Boxes**: Never place bordered rounded boxes inside bordered rounded cards inside outer cards.
6. **Transition All & Scale-Zero Motion**: Never write `transition: all` or animate modals/popovers from `scale(0)`.
7. **Unverified Medical Overreach**: Never omit non-diagnostic disclaimers, never invent data for uncataloged drugs, and never modify clinical rule wording in a way that breaks any of the 70 benchmark evaluation cases.
8. **Tiny Touch Targets or Horizontal Overflow**: Never ship `< 44px` mobile buttons or cause horizontal page scroll at `375px` viewport width.
