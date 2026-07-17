/* =========================================================
   LAMBORGHINI — THE UNVEILING
   Frame-sequence scrubbing · GSAP ScrollTrigger · Lenis
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Config ---------- */
  const FRAME_COUNT = 270;
  /* Small screens get the 960×540 WebP set — 55% lighter than the JPGs */
  const SMALL_SCREEN = Math.min(window.innerWidth, window.innerHeight) <= 768;
  const FRAME_PATH = (i) =>
    SMALL_SCREEN
      ? `assets/frames/540/frame-${String(i).padStart(3, "0")}.webp`
      : `assets/frames/ezgif-frame-${String(i).padStart(3, "0")}.jpg`;

  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* ---------- Elements ---------- */
  const canvas = document.getElementById("frames");
  const ctx = canvas.getContext("2d", { alpha: false });
  const loader = document.getElementById("loader");
  const loaderFill = document.getElementById("loaderFill");
  const loaderCount = document.getElementById("loaderCount");
  const nav = document.getElementById("nav");
  const rail = document.getElementById("rail");
  const stage = document.getElementById("stage");
  const scenes = Array.from(document.querySelectorAll("[data-scene]"));
  const railDots = Array.from(document.querySelectorAll(".rail__dot"));

  /* Scene progress bands [start, end] within the pinned stage (0..1) */
  const BANDS = [
    [0.0, 0.15], // hero
    [0.152, 0.3], // reveal
    [0.302, 0.42], // inside
    [0.422, 0.7], // anatomy
    [0.702, 0.8], // features
    [0.802, 1.0], // signature
  ];

  /* ---------- State ---------- */
  const images = new Array(FRAME_COUNT);
  let loaded = 0;
  let currentFrame = -1;
  let desiredFrame = 0; /* frame the scroll position actually wants */
  let activeScene = -1;

  /* =========================================================
     CANVAS SIZING + DRAW (cover-fit)
     ========================================================= */
  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    drawFrame(currentFrame < 0 ? 0 : currentFrame, true);
  }

  function drawFrame(index, force) {
    index = Math.max(0, Math.min(FRAME_COUNT - 1, index));
    if (index === currentFrame && !force) return;
    const img = images[index];
    if (!img || !img.complete || !img.naturalWidth) return;
    currentFrame = index;

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(cw / iw, ch / ih);
    const w = iw * scale;
    const h = ih * scale;
    const x = (cw - w) * 0.5;
    const y = (ch - h) * 0.5;

    ctx.fillStyle = "#060607";
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, x, y, w, h);
  }

  /* Nearest already-loaded frame, so scrubbing never shows black gaps */
  function drawNearest(index) {
    if (images[index] && images[index].complete) return drawFrame(index);
    for (let d = 1; d < FRAME_COUNT; d++) {
      const a = index - d,
        b = index + d;
      if (a >= 0 && images[a] && images[a].complete) return drawFrame(a);
      if (b < FRAME_COUNT && images[b] && images[b].complete)
        return drawFrame(b);
    }
  }

  /* =========================================================
     PRELOAD
     ========================================================= */
  /* Two-pass progressive preload: every 4th frame first so the site
     unlocks fast (drawNearest fills the gaps), then the rest stream in. */
  function preload() {
    const STEP = 4;
    const firstPass = [];
    const rest = [];
    for (let i = 0; i < FRAME_COUNT; i++) {
      (i % STEP === 0 || i === FRAME_COUNT - 1 ? firstPass : rest).push(i);
    }

    const loadOne = (i, onDone) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = img.onerror = () => {
        if (i === 0) drawFrame(0, true);
        onDone();
      };
      img.src = FRAME_PATH(i + 1);
      images[i] = img;
    };

    let restStarted = false;
    const startRest = () => {
      if (restStarted) return;
      restStarted = true;
      /* Background pass: redraw if a sharper frame lands where we sit */
      rest.forEach((i) =>
        loadOne(i, () => {
          if (i === desiredFrame) drawFrame(i, true);
        })
      );
    };

    firstPass.forEach((i) =>
      loadOne(i, () => {
        loaded++;
        const pct = Math.round((loaded / firstPass.length) * 100);
        loaderFill.style.width = pct + "%";
        loaderCount.textContent = pct + "%";
        if (loaded === firstPass.length) {
          onLoaded();
          startRest();
        }
      })
    );

    /* Failsafe: a stalled request must never trap the user on the
       loader — reveal anyway, drawNearest papers over the gaps. */
    setTimeout(() => {
      onLoaded();
      startRest();
    }, 12000);
  }

  /* =========================================================
     SCENES + RAIL
     ========================================================= */
  /* Nav scrollspy — scenes 1-3 map to nav anchors; gallery/specs via IO */
  const navLinks = Array.from(document.querySelectorAll(".nav__links a"));
  const SCENE_HASH = [null, "#reveal", "#inside", "#anatomy", null, null];
  function setNavActive(hash) {
    navLinks.forEach((a) =>
      a.classList.toggle("is-active", a.getAttribute("href") === hash)
    );
  }

  function setScene(idx) {
    if (idx === activeScene) return;
    activeScene = idx;
    scenes.forEach((s, i) => s.classList.toggle("is-active", i === idx));
    railDots.forEach((d, i) => d.classList.toggle("is-active", i === idx));
    setNavActive(SCENE_HASH[idx]);
  }

  function progressToScene(p) {
    /* Last band whose start we've passed — gapless, no flicker at edges */
    for (let i = BANDS.length - 1; i >= 0; i--) {
      if (p >= BANDS[i][0]) return i;
    }
    return 0;
  }

  function onProgress(p) {
    desiredFrame = Math.round(p * (FRAME_COUNT - 1));
    drawNearest(desiredFrame);
    setScene(progressToScene(p));
  }

  /* =========================================================
     REVEAL SITE
     ========================================================= */
  let revealed = false;
  function onLoaded() {
    if (revealed) return;
    revealed = true;
    loader.classList.add("is-done");
    document.body.style.overflow = "";
    setTimeout(() => {
      nav.classList.add("is-in");
      rail.classList.add("is-in");
      setScene(0);
    }, 300);
  }

  /* =========================================================
     SCROLL ENGINE
     ========================================================= */
  function initScroll() {
    const hasGSAP = window.gsap && window.ScrollTrigger;
    const hasLenis = typeof window.Lenis === "function";

    /* --- Lenis smooth scroll --- */
    let lenis = null;
    if (hasLenis && !prefersReduced) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      /* Drive Lenis from exactly one clock: GSAP's ticker when available
         (added below), else our own rAF loop. Double-driving causes jank. */
      if (!hasGSAP) {
        const raf = (time) => {
          lenis.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }
    }

    /* --- GSAP ScrollTrigger drives the frames --- */
    if (hasGSAP) {
      gsap.registerPlugin(ScrollTrigger);
      if (lenis) {
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add((t) => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
      }
      ScrollTrigger.create({
        trigger: stage,
        start: "top top",
        end: "bottom bottom",
        scrub: prefersReduced ? true : 0.5,
        onUpdate: (self) => onProgress(self.progress),
        onLeave: () => rail.classList.remove("is-in"),
        onEnterBack: () => rail.classList.add("is-in"),
      });
    } else {
      /* --- Fallback: raw scroll → frame --- */
      const update = () => {
        const rect = stage.getBoundingClientRect();
        const total = stage.offsetHeight - window.innerHeight;
        const p = Math.max(0, Math.min(1, -rect.top / total));
        onProgress(p);
      };
      window.addEventListener("scroll", () => requestAnimationFrame(update), {
        passive: true,
      });
      update();
    }

    /* --- Nav scrolled state --- */
    const onNavScroll = () =>
      nav.classList.toggle("is-scrolled", window.scrollY > 60);
    window.addEventListener("scroll", onNavScroll, { passive: true });
    onNavScroll();

    /* --- Mobile menu toggle --- */
    const menuBtn = nav.querySelector(".nav__menu");
    if (menuBtn) {
      menuBtn.addEventListener("click", () => {
        const open = nav.classList.toggle("nav--open");
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      document.querySelectorAll(".nav__links a").forEach((a) =>
        a.addEventListener("click", () => {
          nav.classList.remove("nav--open");
          menuBtn.setAttribute("aria-expanded", "false");
        })
      );
    }

    /* --- Rail + anchor navigation --- */
    function scrollToTarget(sel) {
      const el = document.querySelector(sel);
      if (!el) return;
      /* Scenes are stacked inside the sticky stage, so their own rect is
         meaningless as a scroll target — convert scene index to the scroll
         offset of its progress band instead. */
      let y = null;
      const idx = scenes.indexOf(el);
      if (idx >= 0) {
        const total = stage.offsetHeight - window.innerHeight;
        y = stage.offsetTop + (BANDS[idx][0] + 0.001) * total;
      }
      if (lenis) lenis.scrollTo(y != null ? y : el, { offset: 0, duration: 1.4 });
      else if (y != null) window.scrollTo({ top: y, behavior: "smooth" });
      else el.scrollIntoView({ behavior: "smooth" });
    }
    railDots.forEach((dot) => {
      dot.addEventListener("click", () =>
        scrollToTarget(dot.dataset.target)
      );
    });
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        if (id.length > 1 && document.querySelector(id)) {
          e.preventDefault();
          scrollToTarget(id);
        }
      });
    });
  }

  /* =========================================================
     SPEC TABS
     ========================================================= */
  function initTabs() {
    const tabs = document.querySelectorAll(".specs__tab");
    const panes = document.querySelectorAll(".specs__pane");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        tabs.forEach((t) => {
          t.classList.remove("is-active");
          t.setAttribute("aria-selected", "false");
        });
        panes.forEach((p) => p.classList.remove("is-active"));
        tab.classList.add("is-active");
        tab.setAttribute("aria-selected", "true");
        const pane = document.querySelector(
          `[data-pane="${tab.dataset.tab}"]`
        );
        if (pane) pane.classList.add("is-active");
      });
    });
  }

  /* =========================================================
     GALLERY FLIP — tap on touch devices (hover covers desktop,
     :focus-within covers keyboard in CSS)
     ========================================================= */
  function initFlip() {
    if (!window.matchMedia("(hover: none)").matches) return;
    document.querySelectorAll(".gallery__item").forEach((item) => {
      item.addEventListener("click", () =>
        item.classList.toggle("is-flipped")
      );
    });
  }

  /* Below-stage sections drive the nav highlight */
  function initNavSpy() {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setNavActive("#" + e.target.id);
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    ["gallery", "specs"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  /* =========================================================
     GLASS POINTER LIGHT — champagne highlight follows the cursor
     ========================================================= */
  function initGlassPointer() {
    if (window.matchMedia("(hover: none)").matches) return; // skip touch
    const els = document.querySelectorAll(".glass");
    els.forEach((el) => {
      el.addEventListener(
        "pointermove",
        (e) => {
          const r = el.getBoundingClientRect();
          el.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
          el.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
        },
        { passive: true }
      );
    });
  }

  /* =========================================================
     CASCADE TEXT — staggered char roll-up on heading hover
     (vanilla port of cascade-text.tsx)
     ========================================================= */
  function initCascade() {
    if (prefersReduced || window.matchMedia("(hover: none)").matches) return;

    const wrapNode = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3 && n.textContent.trim()) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
              return;
            }
            const line = document.createElement("span");
            line.className = "cas-line";
            Array.from(part).forEach((ch) => {
              const s = document.createElement("span");
              s.className = "cas-char";
              s.dataset.ch = ch;
              s.textContent = ch;
              line.appendChild(s);
            });
            frag.appendChild(line);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") {
          wrapNode(n);
        }
      });
    };

    document
      .querySelectorAll(".display, .nav__brand-text")
      .forEach((root) => {
        if (root.querySelector(".cas-char")) return;
        root.setAttribute("aria-label", root.textContent.trim());
        wrapNode(root);
        root.querySelectorAll(".cas-line").forEach((l) =>
          l.setAttribute("aria-hidden", "true")
        );
        let i = 0;
        root
          .querySelectorAll(".cas-char")
          .forEach((c) => c.style.setProperty("--i", i++));
        root.addEventListener("mouseenter", () =>
          root.classList.add("cas-hover")
        );
        root.addEventListener("mouseleave", () =>
          root.classList.remove("cas-hover")
        );
      });
  }

  /* =========================================================
     CURSOR TILT / PRESS — [data-tilt] bends toward the pointer
     ========================================================= */
  function initTilt() {
    if (prefersReduced || window.matchMedia("(hover: none)").matches) return;
    const MAX = 6; // degrees
    document.querySelectorAll("[data-tilt]").forEach((el) => {
      el.addEventListener(
        "pointermove",
        (e) => {
          const r = el.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          el.style.setProperty("--rx", (-py * MAX).toFixed(2) + "deg");
          el.style.setProperty("--ry", (px * MAX).toFixed(2) + "deg");
          el.style.setProperty("--pz", "0.985");
        },
        { passive: true }
      );
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
        el.style.setProperty("--pz", "1");
      });
    });
  }

  /* =========================================================
     NEON TUBES — cursor-reactive footer background
     (threejs-components tubes1 · turmeric palette)
     ========================================================= */
  function initTubes() {
    const canvas = document.getElementById("tubesCanvas");
    if (
      !canvas ||
      prefersReduced ||
      window.matchMedia("(hover: none)").matches
    )
      return;

    const GOLDS = [
      "#ffbe0b", "#ffd24d", "#c79200", "#fff3d6",
      "#ffaa00", "#e6c35c", "#b8860b", "#ffe08a",
    ];
    const pick = (n) =>
      Array.from({ length: n }, () => GOLDS[(Math.random() * GOLDS.length) | 0]);

    /* Lazy-load the three.js lib only when the footer approaches view */
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        import("./vendor/tubes1.min.js")
          .then((m) => {
            const app = m.default(canvas, {
              tubes: {
                colors: ["#ffbe0b", "#ffd24d", "#c79200"],
                lights: {
                  intensity: 200,
                  colors: ["#ffd24d", "#ffbe0b", "#fff3d6", "#c79200"],
                },
              },
            });
            /* Click randomizes within the gold family only */
            canvas.closest(".footer").addEventListener("click", () => {
              app.tubes.setColors(pick(3));
              app.tubes.setLightsColors(pick(4));
            });
          })
          .catch((e) => console.error("Tubes background failed to load:", e));
      },
      { rootMargin: "300px" }
    );
    io.observe(canvas);
  }

  /* =========================================================
     BOOT
     ========================================================= */
  function init() {
    document.body.style.overflow = "hidden";
    sizeCanvas();
    let rt;
    window.addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(sizeCanvas, 120);
    });
    preload();
    initScroll();
    initTabs();
    initFlip();
    initNavSpy();
    initGlassPointer();
    initTilt();
    initCascade();
    initTubes();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
