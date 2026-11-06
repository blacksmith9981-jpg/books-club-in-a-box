# Decisions

## Discovery collection
Keep sample books in a separate data module. Search and genre filters combine; native details controls expose descriptions accessibly.

## Front covers — user design correction
Cover objects reserve an explicit 2:3 aspect ratio; images are positioned within that box to avoid unresolved percentage-height sizing.
Real edition artwork is the default, including in the demo. Open Library ISBN cover URLs supply sample artwork; use consistent neutral display frames, object-fit containment, reserved space, lazy loading, and understated hover movement. A typographic fallback appears only on image failure. Future Google Books integration must preserve this presentation and supply the matching edition cover. External cover availability is not guaranteed.

## 2026-11-06 — Frontend-first delivery
Build and visually verify the complete interface with local mock data before connecting backend services. This follows the project brief and reduces integration churn.

## 2026-11-06 — Local-first scaffold
Use a Vite React single-page application locally during initial development. Deployment and provider accounts remain deferred until explicit approval.

## 2026-11-06 — Editorial foundation
Use paper ivory, oxblood, and antique-brass accents with a serif-led typographic system. The initial shell prioritizes spacious, publication-like reading over dashboard-style panels and respects reduced-motion preferences.
