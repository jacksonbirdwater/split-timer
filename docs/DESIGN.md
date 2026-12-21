# split. — research, product identity and design system

## 1. Research findings

### What makes interfaces feel premium rather than generic
- **Restraint.** Linear, Vercel and Raycast use one neutral ramp plus a single accent. Colour is meaning (state, selection, success), never decoration.
- **Typographic hierarchy over boxes.** Hierarchy comes from size, weight and grey level, not from wrapping every element in a card. Headings stay small (15–20px); data is the loudest thing on screen.
- **Precise rhythm.** An 8-point grid, consistent radii and aligned edges are what readers perceive as "polished", even when they can't name it.
- **Hairline borders, not shadows.** On dark surfaces shadows barely read; 1px borders one step lighter than the surface define structure quietly.
- **Fast, short motion.** 100–200ms ease-out transitions confirm actions without making people wait. Nothing animates on its own.
- **Tabular numerals** wherever numbers change, so digits never jitter.

### Comfortable dark mode
- Avoid pure black (#000) with pure white text: the contrast causes halation. Use a near-black (#0D0D0F) and an off-white (#F4F4F5).
- Elevation = lighter surface (#151518 → #1C1C21), not shadow.
- Secondary text (#A1A1AA) still passes WCAG AA on the background; muted text (#71717A) is only used for non-essential labels at 12px+ alongside a stronger signal.
- Saturated accents are used at small areas only; large fills of saturated colour vibrate on dark backgrounds.

### What makes a speedcubing timer good
- **Zero friction to the first solve.** Open the page, read the scramble, hold space. No account, no modal, no setup.
- **Trustworthy timing.** Times must come from event timestamps on a monotonic clock, not interval ticks or render frames.
- **Clear readiness feedback.** Red while holding, green when ready, then release. Cubers rely on this muscle memory.
- **Correct statistics.** WCA-style trimmed averages, with DNF handling, are non-negotiable; cubers notice wrong Ao5s instantly.
- **Fast penalty correction.** +2 and DNF happen constantly and must be one tap or keystroke from the timer.
- **Data ownership.** Import from csTimer and export everything, so switching tools costs nothing.

### Competitor analysis

| | Strengths | Weaknesses | What split. does |
|---|---|---|---|
| **csTimer** | Every event, random-state scrambles, deep stats, import/export, works offline | Dense, dated UI; many options exposed at once; stats tables hard to read; weak on mobile | Keeps the correctness (WCA averages, random-state scrambles, csTimer import) behind a calm interface with progressive disclosure |
| **CubeDesk** | Modern look, accounts, social features, nice stats | Heavier, account-centric, more chrome around the timer, cards everywhere | Accounts are optional; the timer screen has no cards and nothing that isn't needed mid-session |
| **Monkeytype** | The gold standard for focus: minimal, keyboard-first, themeable, the content is the hero | Not a cubing tool | Borrow the focus model: the interface fades while timing, everything is keyboard-reachable, accent is themeable |

## 2. Product identity

- **Name:** *split.* — a split is the moment a solve is measured. The full stop signals finality and precision.
- **Mark:** a single-stroke cube (Lucide `box`) in the accent colour beside a lowercase wordmark.
- **Voice:** short, plain, sentence case. "Hold space to start", not "Press and hold the spacebar to begin your solve!".
- **Principle:** *The timer is the product.* Every other element must justify its presence on the timer screen.

## 3. Design system

### Colour tokens (CSS variables, `src/index.css`)

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` | #0D0D0F | #FFFFFF | page |
| `--surface` | #151518 | #F7F7F8 | menus, dialogs, hovered rows |
| `--elevated` | #1C1C21 | #EFEFF1 | selected/hovered controls |
| `--border` | #29292E | #E4E4E7 | hairlines |
| `--text` | #F4F4F5 | #09090B | primary text, the timer |
| `--text-2` | #A1A1AA | #52525B | labels, secondary values |
| `--muted` | #71717A | #71717A | hints, axis ticks |
| `--accent` | #8B5CF6 (user selectable) | #7C3AED | focus, selection, the one chart series |
| `--success` | #22C55E | #16A34A | ready state, PBs |
| `--error` | #EF4444 | #DC2626 | holding state, DNF, destructive actions |

Accent options: violet, blue, teal, amber, rose, mono. Charts with several series use a fixed, validated categorical set (violet / teal / amber) that is independent of the accent, so a user's accent choice can't make two series indistinguishable. The set was checked for lightness band, chroma, colour-vision-deficiency separation and contrast on both surfaces.

### Typography
- **Interface:** Geist (variable). 12px labels, 13px body/controls, 15px section titles, 20px page titles. No larger headings anywhere.
- **Timer:** Geist Mono with tabular numerals and tightened tracking (−0.07em), sized with `clamp()` from 76px to 176px (three user sizes). Alternatives: Geist (sans) and system mono.
- **Scrambles:** Geist Mono so move tokens align; size steps down for long scrambles (megaminx, 6×6, 7×7).

### Spacing, shape, motion
- 8-point grid (4px allowed for tight icon gaps). Page gutters 16/24px. Sections separated by 32px and a hairline.
- Radii: 6px for controls, 8px for menus and dialogs, full-round only for switches and colour swatches.
- Elevation: borders; a soft shadow only on floating layers (menus, dialogs, toasts).
- Motion: 100–200ms, ease-out `cubic-bezier(0.2,0,0,1)`; honours `prefers-reduced-motion`.
- Icons: Lucide, 13–16px, 2px stroke.

### Components (`src/components/ui`)
Button (primary / secondary / ghost / danger), IconButton, Menu (accessible listbox dropdown), Dialog and ConfirmDialog (native `<dialog>`), Switch, Segmented control, Select, Input, Kbd, Toaster.

## 4. UX decisions
- **Timer screen layout:** puzzle and session selectors → scramble → timer → one-line stats → session chart and scramble preview. History lives in a collapsible side panel (drawer on mobile).
- **Post-solve bar:** after each solve, OK / +2 / DNF / note / delete appear under the time, replacing the hint, so corrections take one click.
- **Deletion safety:** single solves are soft-deleted with an Undo toast; sessions and "clear all data" require confirmation.
- **Focus mode:** while running, everything except the digits fades to zero opacity and the whole screen becomes a stop target.
- **Keyboard safety:** shortcuts never fire while typing in a field, while a dialog or menu is open, or while timing.
- **Undo last solve** restores that solve's scramble so the attempt can be redone.
