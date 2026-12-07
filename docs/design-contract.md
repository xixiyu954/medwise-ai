# MedWise V4.0 — Reference Design Contract

## 1. Target Artifact & Audience

- **Target Artifact**: **药懂你 (MedWise) V4.0** — a zero-backend, local-first, 6-module clinical medication safety web application hosted at `https://medwise-ai.pages.dev/` (primary) and `https://xixiyu954.github.io/medwise-ai/` (mirror), also runnable via offline `file://` double-click.
- **Primary Audience**:
  1. **Patients & Family Caregivers** (including 65+ elderly users using Elder Mode and printing fridge-magnet daily schedules & 1-minute clinic cards).
  2. **Healthcare Product / AI Strategy / CRO / Medical Data Evaluators** (inspecting the 60-drug/34-rule engine, SVG pharmacology graph, OpenFDA FAERS & ClinicalTrials.gov v2 live integrations, HL7 FHIR R4 Bundle export, Compliance Linter, and 70-case 10-dimension benchmark).
- **Chosen Coherent Visual Stance**: **Clinical Monograph Precision (Operate Mode · Restrained Clinical Authority)** — one unified design direction combining Swiss pharmacopoeia typographic clarity with Linear/Radix-level interaction craft.

## 2. Evidence & Reference Inputs

| Source | Artifact / Evidence | Type |
| :--- | :--- | :--- |
| Live V3.0.1 Screenshots | `final_step_34.png`, `final_step_49.png`, `final_step_69.png` (captured from `https://medwise-ai.pages.dev/`) | Observed visual baseline |
| `ui-ux-pro-max` Healthcare Intelligence | CLI query `healthcare clinical medication safety dashboard --density 6 --motion 4` | Domain design system reference |
| Installed Skill Specifications | All 10 installed skills (`frontend-design-direction`, `frontend-design`, `ui-ux-pro-max`, `design-review`, `shadcn`, `frontend-ui-engineering`, `reference-design-contract`, `taste-skill`, `impeccable`, `emil-design-eng`) | Authoritative craft & QA gates |
| Codebase Audit | `index.html`, `styles.css`, `js/app.js`, `js/graph.js`, `js/charts.js`, `js/engine.js`, `data/eval-benchmark.js` | Verified functional baseline (70/70 benchmark passing) |

> **Inference Label**: Where external hospital monographs (NEJM / Mayo Clinic / Swiss pharmacopoeia) and modern tool surfaces (Linear / Radix) are cited as stylistic touchpoints, they are **design-direction inferences** synthesized into explicit hex, spacing, and motion tokens in `DESIGN.md`—not copied brand assets.

## 3. Reference Extraction Matrix (Keep / Change / Do Not Copy)

| Reference Source | Keep | Change | Do Not Copy |
| :--- | :--- | :--- | :--- |
| **MedWise V3.0.1 Baseline** | All 6 clinical modules, 60-drug KB, 34 rules, 4 special-population guards, 5-slot schedule constraint solver, CKD-EPI 2021 eGFR, SVG graph & trend charts, OpenFDA & ClinicalTrials.gov v2 live APIs, HL7 FHIR R4 export, PNG generators, BYOK AI guard, 70/70 benchmark, zero-backend static architecture. | Replace oversized gradient hero banners with compact above-the-fold editorial workspace headers; replace emojis with custom 1.75px SVG icons; replace `border-left` stripe cards and nested cards with flat hairline-separated architectural panes; remove all purple/violet tokens; upgrade typography to Atkinson Hyperlegible + `16px` base; add Emil Kowalski easing & tactile states. | Do not copy V3.0.1's `hero-card-pro` purple gradient, `border-left: 5px solid` alert stripes, emoji icons, `transition: all`, or nested boxes-inside-boxes. |
| **UI/UX Pro Max (Healthcare Profile)** | `Atkinson Hyperlegible` clinical font choice, calm low-glare neutral paper surface, strict WCAG AA contrast, high-trust teal primary (`#0B5D56`), semantic alert differentiation, `tabular-nums` for clinical data, `>= 44px` mobile touch targets. | Adapt palette to warm-mineral alabaster (`#F6F7F5`) + deeper pharmacopoeia teal (`#0B5D56`) so contrast reaches AAA (`7.8:1`) and feels distinctly editorial rather than generic cyan `#0891B2`. | Do not use glossy glassmorphism, soft cyan glow shadows, or marketing landing-page section rhythm on an Operate-mode clinical workspace. |
| **Impeccable (Operate Mode) + Emil Design-Eng** | Calm hairline surface hierarchy, single UI sans family for all labels/controls/data, fixed `rem` scale, explicit property transitions, `cubic-bezier(0.23, 1, 0.32, 1)`, `:active` scale `0.975`, `@media (hover: hover)` hover gating, `scale(0.96)` modal entry, skeleton loading, accessible focus rings. | Allow `Newsreader / Noto Serif SC` strictly on the brand wordmark and printable Clinic Monograph header (never on UI controls or data). | Do not add decorative entrance choreography, floating particles, eyebrow kickers above headings, or dark-mode marketing theatrics. |

## 4. Content & Interaction States Contract

| State | Modules Affected | Required UI Behavior |
| :--- | :--- | :--- |
| **Loading** | OpenFDA FAERS live fetch; ClinicalTrials.gov v2 search; BYOK AI query | Animated shimmer skeleton placeholders (respecting `prefers-reduced-motion`) + clear live status label; trigger button disabled during inflight request. |
| **Empty** | Drug tray, Audit report, Pharmacology graph, Daily schedule, Lab trend chart, Lab interpretations, Telemetry log | Calm recessed state (`--bg-subtle`) with crisp clinical SVG icon, concise explanation of what populates it, and an immediate actionable hint or one-click sample trigger. |
| **Error / Offline Fallback** | OpenFDA timeout, ClinicalTrials.gov network failure, BYOK AI missing/invalid key | Graceful inline warning callout preserving curated offline data (FAERS curated signals, 3 offline trial pre-screeners, offline evidence script) with retry guidance. |
| **Partial / In-Progress** | Lab Scr filled without age; Clinical Trial criteria partly answered; 1 lab history point recorded | Explicit inline callout explaining the exact missing variable (e.g., "补充年龄 ≥18 岁即可计算 eGFR") without blocking completed interpretations. |
| **Success / Safe** | Zero-conflict drug audit, 0-violation Compliance Linter, 70/70 benchmark PASS, PNG/FHIR export | Emerald semantic banner (`--safe`), crisp `CheckCircle` SVG icon, and non-intrusive bottom toast feedback (`aria-live="polite"`). |
| **Compliance / Red-Line Block** | Emergency symptom trigger (120 modal), Uncataloged drug safe refusal, High-risk DDI/Beers/eGFR alert | Emergency modal interrupts flow immediately (`role="alertdialog"`, focus trapped/moved to close CTA, Escape/Enter aware); uncataloged drugs show Slate conservative refusal (never fake "safe"). |

## 5. Target Viewports & Review Failure Gates

- **Mandatory Review Viewports**: Desktop `1440×900`, Small Laptop `1024×768`, Tablet `768×1024`, Mobile `375×812`.
- **Automatic Failure Conditions**:
  1. Any console error, uncaught exception, or broken local asset request.
  2. Any regression in the 70-case 10-dimension benchmark (must remain **70/70 PASS**).
  3. Any Unicode emoji remaining in UI chrome (header, tabs, buttons, badges, graph/chart headers).
  4. Any purple/violet hue or `border-left` stripe on rounded cards.
  5. Horizontal scroll (`scrollWidth > innerWidth`) at `375×812` or `768×1024`.
  6. Core Drug Checker workspace pushed out of the first desktop viewport (`1440×900`) by oversized hero chrome.
  7. Broken keyboard navigation (`Tab`, `Escape` on modals, `ArrowLeft`/`ArrowRight` on main tabs) or missing `:focus-visible` ring.
