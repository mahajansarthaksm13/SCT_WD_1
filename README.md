# Lamborghini — The Unveiling

**A cinematic, scroll-driven responsive landing page.** Vanilla HTML/CSS/JS. No framework, no build step, no template. One brief — a fixed, interactive navigation menu — pushed to an award-site-grade experience: a 270-frame canvas unveiling scrubbed by scroll, glassmorphism UI, and a performance budget that survives a phone on hotspot data.

![HTML5](https://img.shields.io/badge/HTML5-semantic-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-no%20framework-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla%20ES6-F7DF1E?logo=javascript&logoColor=black)
![A11y](https://img.shields.io/badge/a11y-WCAG%20AA%20targeted-6f42c1)

---

## The brief

> *Create an interactive navigation menu that changes color or style when scrolled or when hovering over a menu item. The navigation menu should have a fixed position and be visible on all pages.*

## What was delivered

The nav requirement — and then the site it deserves:

| Brief requirement | Implementation |
|---|---|
| Fixed, always visible | Glassmorphic pill nav, `position: fixed`, slides in after the loader |
| Style change on scroll | Past 60px it compresses, darkens to onyx, and gains a turmeric rim (`is-scrolled`) |
| Hover interaction | Per-link gold underline sweep + text glow; brand crest lights up |
| *(beyond brief)* | Scrollspy — the active section stays highlighted from both the pinned scenes **and** below-fold sections; mobile burger opens a dropdown sheet with `aria-expanded` |

---

## Experience

- **270-frame scroll scrub** — a full vehicle unveiling rendered to canvas, driven by GSAP ScrollTrigger through a 700vh pinned stage. Six narrative scenes (Ignition → Reveal → Interior → Engineering → Features → Signature) fade through progress bands.
- **Glassmorphism system** — one `.glass` primitive: backdrop blur, specular streak, pointer-tracked champagne highlight, gilded hover rim. Reused by nav, chips, cards, spec panel, footer.
- **3D flip gallery** — hover (desktop), tap (touch), or keyboard focus flips each card to its story. Responsive `srcset` images with locked aspect ratios — zero layout shift.
- **Interactive spec sheet** — tabbed panes (Engine / Transmission / Dynamics / Safety) with staggered row animation, proper `role="tab"` + `aria-selected`.
- **Side progress rail** — numbered dots track the six scenes; click to travel.
- **Detail pass** — film grain, vignette, gold shimmer headings, cascade character roll-up on hover, cursor-reactive neon-tube footer (three.js, lazy-loaded only when the footer nears the viewport).

## Engineering

**Progressive frame pipeline.** The loader fetches every 4th frame first (~68 images) and unlocks the site; the rest stream in the background. A nearest-loaded-frame fallback means scrubbing never shows a gap, and the exact frame re-renders the moment it lands. Perceived load drops from 13 MB to ~3 MB.

**Adaptive delivery.** Small screens get a dedicated 960×540 WebP frame set — 55% lighter. Gallery images ship 960w/full-res `srcset` pairs with explicit dimensions. Hero fonts are preloaded with `font-display: swap`.

**One clock.** Lenis smooth-scroll is driven by GSAP's ticker — never double-rAF'd — so the scrub stays jank-free. All animation is `dt`-normalized or compositor-friendly (transform/opacity only).

**Zero external runtime.** GSAP, ScrollTrigger, Lenis, and the tubes background are self-hosted and `defer`red. No CDN single point of failure. The three.js footer is a dynamic `import()` behind an `IntersectionObserver`.

**Accessibility is not an afterthought.** Semantic landmarks and a real `<h1>`; labeled rail buttons; tablist semantics; `:focus-visible` outlines; keyboard-flippable gallery; AA-checked text contrast; `prefers-reduced-motion` collapses animations, grain, smooth-scroll, tilt, and cascade effects.

## Structure

```
Responsive Landing Page/
├── index.html              # single page, semantic sections
├── css/style.css           # design tokens → primitives → components → responsive
├── js/
│   ├── main.js             # frame engine, scroll, scenes, nav, tabs, tilt, cascade
│   └── vendor/             # gsap, ScrollTrigger, lenis, tubes1 (self-hosted)
└── assets/
    ├── frames/             # 270 JPG frames + 540/ WebP mobile set
    ├── img/                # gallery images + 960w srcset variants
    └── fonts/              # Core Raptor, Droid Logo
```

## Run it

```bash
cd "Responsive Landing Page"
python -m http.server 8000    # any static server works
# → http://localhost:8000
```

A server is required (ES-module import for the footer background); everything else is static.

## Credits & legal

Cockpit photograph by [Alexander Migl](https://commons.wikimedia.org/wiki/File:Lamborghini_Aventador_S_Roadster_Cockpit_IMG_0711.jpg), CC BY-SA 4.0.
Design tribute for educational purposes — not affiliated with Automobili Lamborghini S.p.A.

---

*Built as the Responsive Landing Page task for the SkillCraft Technology internship.*
