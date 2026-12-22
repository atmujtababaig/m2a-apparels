/* ==========================================================================
   M2A Apparels — site behaviour (multi-page)
   Needs: gsap, ScrollTrigger, SplitText, Flip, Lenis (js/vendor) + js/data.js
   Every module checks that its markup is on the page, so one file serves all pages.
   ========================================================================== */
(() => {
  "use strict";

  /* ------------------------------------------------------------------
     CONFIG — the only block that needs editing before launch
     ------------------------------------------------------------------ */
  const SITE = {
    whatsapp: "923278309118",          // digits only, with country code
    instagram: "m2aapparels",
    email: "",                         // add an inbox if M2A wants one (empty = hidden everywhere)
  };

  const DATA = window.M2A || { designs: [], gear: [], deals: [], hero: [] };
  const DESIGNS = DATA.designs;
  const DEALS = DATA.deals;
  const HERO = DATA.hero;
  const BY = Object.fromEntries(DESIGNS.map((d) => [d.slug, d]));

  const C = { blaze: "#ff421b", volt: "#d1f404", chalk: "#ffffff", ink: "#000000", ink4: "#2b2b2b" };
  const ACC = [C.volt, C.blaze];

  const root = document.documentElement;
  const BASE = root.dataset.base || "";
  const IMG = (slug, kind) => `${BASE}assets/img/jerseys/${slug}-${kind}.webp`;
  const SHOW = (d) => IMG(d.slug, d.split ? "front" : "card");
  const PAGE = (p) => BASE + p;
  const WA = (text) => `https://wa.me/${SITE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
  const WA_SVG = '<svg class="wa-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  if (reduced) root.classList.add("reduced");

  gsap.registerPlugin(ScrollTrigger, SplitText, Flip);
  if ("scrollRestoration" in history && !location.hash) history.scrollRestoration = "manual";

  /* ------------------------------------------------------------------
     Paint splat geometry (seeded) — shared by canvas, masks and panels
     ------------------------------------------------------------------ */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function splatPath(seed, r = 50, { drops = true, spread = 1 } = {}) {
    const R = rng(seed);
    const pts = [];
    const n = 20 + Math.floor(R() * 8);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (R() - 0.5) * 0.18;
      const rad = r * (0.74 + R() * 0.26);
      if (R() < 0.32) {
        const tip = r * (1.18 + R() * 0.62 * spread);
        const w = 0.05 + R() * 0.05;
        pts.push([a - w, rad * 0.95], [a - w * 0.35, tip * 0.92], [a, tip], [a + w * 0.35, tip * 0.92], [a + w, rad * 0.95]);
      } else pts.push([a, rad]);
    }
    const P = pts.map(([a, d]) => [Math.cos(a) * d, Math.sin(a) * d]);
    const f = (v) => v.toFixed(2);
    let d = `M${f(P[0][0])} ${f(P[0][1])}`;
    for (let i = 0; i < P.length; i++) {
      const p0 = P[(i - 1 + P.length) % P.length], p1 = P[i], p2 = P[(i + 1) % P.length], p3 = P[(i + 2) % P.length];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
    }
    d += "Z";
    if (drops) {
      const k = 7 + Math.floor(R() * 9);
      for (let i = 0; i < k; i++) {
        const a = R() * Math.PI * 2;
        const dist = r * (1.15 + R() * 1.15 * spread);
        const s = r * (0.025 + R() * (dist > r * 1.7 ? 0.05 : 0.1));
        const x = Math.cos(a) * dist, y = Math.sin(a) * dist;
        d += `M${f(x - s)} ${f(y)}a${f(s)} ${f(s)} 0 1 0 ${f(s * 2)} 0a${f(s)} ${f(s)} 0 1 0 ${f(-s * 2)} 0Z`;
      }
    }
    return d;
  }
  const splatSVG = (seed, fill = "#000", spread = 1, vb = 110) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-vb} ${-vb} ${vb * 2} ${vb * 2}"><path fill="${fill}" d="${splatPath(seed, 50, { spread })}"/></svg>`;
  const splatURL = (seed) => `url("data:image/svg+xml,${encodeURIComponent(splatSVG(seed))}")`;

  function setMask(el, seed) {
    const u = splatURL(seed);
    el.style.setProperty("-webkit-mask-image", u);
    el.style.setProperty("mask-image", u);
    el.style.setProperty("-webkit-mask-size", "var(--ms) var(--ms)");
    el.style.setProperty("mask-size", "var(--ms) var(--ms)");
  }
  function clearMask(el) {
    ["-webkit-mask-image", "mask-image", "-webkit-mask-size", "mask-size"].forEach((p) => el.style.removeProperty(p));
  }

  // Any element with data-splat="<seed>" gets a static splat drawn in a logo ink
  $$("[data-splat]").forEach((el) => {
    const ink = C[el.dataset.splatInk] || C.blaze;
    el.innerHTML = splatSVG(+el.dataset.splat || 9, ink, +(el.dataset.splatSpread || 0.55), 72);
    const s = el.firstElementChild; s.setAttribute("width", "100%"); s.setAttribute("height", "100%");
  });

  /* ------------------------------------------------------------------
     Smooth scroll
     ------------------------------------------------------------------ */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ lerp: 0.16, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.m2aLenis = lenis;
  }
  const scrollTo = (target) => {
    const el = typeof target === "string" ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -80, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  };
  document.addEventListener("click", (e) => {
    const top = e.target.closest("[data-top]");
    if (top) { e.preventDefault(); lenis ? lenis.scrollTo(0, { duration: 1.4 }) : window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || url.hash.length < 2) return;
    const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!el) return;
    e.preventDefault();
    closeMenu();
    history.replaceState(null, "", url.hash);
    scrollTo(el);
  });

  /* ------------------------------------------------------------------
     Site config → contact links
     ------------------------------------------------------------------ */
  const waLabel = () => "+" + SITE.whatsapp.replace(/^(\d{2})(\d{3})(\d{7})$/, "$1 $2 $3");
  function applySite() {
    $$('[data-site="email"]').forEach((a) => {
      if (!SITE.email) { (a.closest("li") || a).remove(); return; }
      a.href = `mailto:${SITE.email}`; a.textContent = SITE.email;
    });
    $$('[data-site="whatsapp"]').forEach((a) => {
      if (!SITE.whatsapp) { (a.closest("li") || a).remove(); return; }
      a.href = WA(); a.target = "_blank"; a.rel = "noopener"; a.textContent = waLabel();
    });
    $$('[data-site="whatsapp-link"], [data-wa-float]').forEach((a) => {
      if (!SITE.whatsapp) { a.remove(); return; }
      a.href = WA("Hi M2A Apparels! I'd like a kit for my team."); a.target = "_blank"; a.rel = "noopener";
    });
    $$("[data-wa-text]").forEach((a) => { a.href = WA(a.dataset.waText); });
    $$('[data-site="instagram"]').forEach((a) => {
      if (!SITE.instagram) { (a.closest("li") || a).remove(); return; }
      a.href = `https://instagram.com/${SITE.instagram}`; a.textContent = "@" + SITE.instagram;
    });
    $$("[data-year]").forEach((s) => (s.textContent = new Date().getFullYear()));
  }
  applySite();

  /* ------------------------------------------------------------------
     Paint gun: click to splat (canvas)
     ------------------------------------------------------------------ */
  const Paint = (() => {
    const cv = $(".splat-canvas");
    const ctx = cv.getContext("2d");
    const splats = [];
    const colors = [C.blaze, C.volt, C.chalk];
    let ci = 0, dpr = 1, running = false, seed = 7;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    };
    resize();
    addEventListener("resize", resize);

    function fire(x, y, opts = {}) {
      const r = opts.r || 26 + Math.random() * 26;
      const R = rng(++seed * 977);
      const drips = [];
      const nd = 1 + Math.floor(R() * 3);
      for (let i = 0; i < nd; i++) drips.push({ dx: (R() - 0.5) * r * 1.1, w: r * (0.07 + R() * 0.07), max: r * (0.6 + R() * 1.6), d: 0.6 + R() * 1.2 });
      splats.push({
        x, y, r, born: performance.now(), color: opts.color || colors[ci++ % colors.length],
        path: new Path2D(splatPath(seed * 31, r, { spread: 1 })),
        shine: new Path2D(splatPath(seed * 31 + 1, r * 0.42, { drops: false })),
        rot: R() * Math.PI * 2, drips, life: opts.life || 2600,
      });
      if (splats.length > 22) splats.shift();
      if (!running) { running = true; requestAnimationFrame(tick); }
    }
    function tick(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = splats.length - 1; i >= 0; i--) {
        const s = splats[i];
        const t = now - s.born;
        const fade = t > s.life ? 1 - (t - s.life) / 1100 : 1;
        if (fade <= 0) { splats.splice(i, 1); continue; }
        const pop = Math.min(t / 140, 1);
        const sc = 0.35 + 0.65 * (1 - Math.pow(1 - pop, 3)) + (pop < 1 ? 0 : 0);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(s.x, s.y);
        // drips (screen-down, not rotated)
        ctx.fillStyle = s.color; ctx.strokeStyle = s.color; ctx.lineCap = "round";
        s.drips.forEach((d) => {
          const p = Math.min(Math.max((t - 180) / (d.d * 1000), 0), 1);
          if (p <= 0) return;
          const len = d.max * (1 - Math.pow(1 - p, 2));
          ctx.lineWidth = d.w;
          ctx.beginPath(); ctx.moveTo(d.dx, s.r * 0.3); ctx.lineTo(d.dx, s.r * 0.3 + len); ctx.stroke();
          ctx.beginPath(); ctx.arc(d.dx, s.r * 0.3 + len, d.w * 0.75, 0, Math.PI * 2); ctx.fill();
        });
        ctx.rotate(s.rot); ctx.scale(sc, sc);
        ctx.fill(s.path);
        ctx.globalAlpha = fade * 0.22; ctx.fillStyle = "#fff";
        ctx.translate(-s.r * 0.18, -s.r * 0.2); ctx.fill(s.shine);
        ctx.restore();
      }
      if (splats.length) requestAnimationFrame(tick);
      else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    }
    const blocked = (el) => el.closest("a,button,input,textarea,select,label,.panel,.card,.viewer,.quote,.menu,[data-no-splat]");
    document.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || blocked(e.target)) return;
      if (e.pointerType !== "mouse") return; // touch scroll stays clean; taps fire on "click" below
      fire(e.clientX, e.clientY);
    });
    document.addEventListener("click", (e) => {
      if (e.pointerType === "mouse" || blocked(e.target)) return;
      if (e.detail === 0) return;
      fire(e.clientX, e.clientY);
    });
    return { fire };
  })();

  /* ------------------------------------------------------------------
     Reticle cursor
     ------------------------------------------------------------------ */
  if (false) { /* reticle cursor removed 2026-12-20 */
    const ret = $(".reticle");
    root.classList.add("has-reticle");
    const xTo = gsap.quickTo(ret, "x", { duration: 0.18, ease: "power3" });
    const yTo = gsap.quickTo(ret, "y", { duration: 0.18, ease: "power3" });
    addEventListener("pointermove", (e) => {
      xTo(e.clientX); yTo(e.clientY);
      ret.classList.toggle("is-link", !!e.target.closest("a,button,.panel,.card,label,[role=tab]"));
    }, { passive: true });
    document.addEventListener("mouseleave", () => gsap.to(ret, { opacity: 0, duration: 0.2 }));
    document.addEventListener("mouseenter", () => gsap.to(ret, { opacity: 1, duration: 0.2 }));
    addEventListener("pointerdown", () => gsap.fromTo(ret, { scale: 0.7 }, { scale: 1, duration: 0.4, ease: "back.out(3)" }));
  }

  /* ------------------------------------------------------------------
     Nav: solid on scroll, hide on scroll-down, mobile menu
     ------------------------------------------------------------------ */
  const nav = $("[data-nav]");
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-solid", y > 40 || !$("[data-hero]"));
    if (!root.classList.contains("menu-open")) nav.classList.toggle("is-hidden", y > 300 && y > lastY);
    lastY = y;
    const fl = $("[data-wa-float]");
    if (fl) {
      const q = $("[data-quote]"), qr = q && q.getBoundingClientRect();
      const overQuote = qr && qr.top < innerHeight && qr.bottom > 0;
      fl.classList.toggle("is-on", y > 500 && !overQuote);
    }
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const burger = $("[data-burger]");
  function closeMenu() {
    root.classList.remove("menu-open");
    burger.setAttribute("aria-expanded", "false");
    $("[data-menu]").setAttribute("aria-hidden", "true");
    lenis && lenis.start();
  }
  burger.addEventListener("click", () => {
    const open = !root.classList.contains("menu-open");
    if (!open) return closeMenu();
    root.classList.add("menu-open");
    nav.classList.remove("is-hidden");
    burger.setAttribute("aria-expanded", "true");
    $("[data-menu]").setAttribute("aria-hidden", "false");
    lenis && lenis.stop();
    gsap.from($$(".menu__links a"), { yPercent: 60, opacity: 0, stagger: 0.05, duration: 0.8, ease: "expo.out", delay: 0.25 });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("menu-open")) closeMenu(); });

  /* ------------------------------------------------------------------
     Home hero: design swapper with splat-mask transition
     ------------------------------------------------------------------ */
  const Hero = (() => {
    const hero = $("[data-hero]");
    if (!hero) return null;
    const stage = $("[data-hero-stage]");
    const nameEl = $("[data-hero-name]"), catEl = $("[data-hero-cat]"), linkEl = $("[data-hero-link]");
    const idxEl = $("[data-hero-index]"), numEl = $("[data-hero-num]"), bar = $("[data-hero-bar]");
    let i = 0, busy = false, timer = null, visible = true, seed = 11;
    const DUR = 5.5;
    HERO.forEach((s) => { const im = new Image(); im.src = IMG(s, "front-xl"); });

    function setMeta(d) {
      nameEl.textContent = d.name; catEl.textContent = d.cat;
      linkEl.href = PAGE(`design/${d.slug}.html`);
      idxEl.textContent = String(i + 1).padStart(2, "0");
      hero.style.setProperty("--accent", ACC[i % 2]);
    }
    function rollNum(n) {
      if (!numEl) return;
      if (reduced) { numEl.textContent = n; return; }
      gsap.to(numEl, { yPercent: -100, opacity: 0, duration: 0.45, ease: "power3.in", onComplete: () => {
        numEl.textContent = n;
        gsap.fromTo(numEl, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, ease: "expo.out" });
      } });
    }
    function runBar() {
      if (timer) timer.kill();
      gsap.set(bar, { scaleX: 0 });
      timer = gsap.to(bar, { scaleX: 1, duration: DUR, ease: "none", paused: !visible || reduced, onComplete: () => go(i + 1) });
    }
    async function go(n) {
      if (busy) return;
      busy = true;
      i = (n + HERO.length) % HERO.length;
      const d = BY[HERO[i]];
      const layer = document.createElement("a");
      layer.className = "hero__jersey";
      layer.href = PAGE(`design/${d.slug}.html`);
      layer.setAttribute("aria-label", `See the ${d.name} design`);
      const img = new Image();
      img.src = IMG(d.slug, "front-xl"); img.alt = `${d.name} custom paintball jersey, front`;
      img.width = 1444; img.height = 1700;
      layer.appendChild(img);
      try { await img.decode(); } catch (_) {}
      const old = $$(".hero__jersey", stage);
      setMask(layer, ++seed * 13);
      layer.style.setProperty("--ms", "0%");
      stage.appendChild(layer);
      setMeta(d);
      rollNum(String(i + 1).padStart(2, "0"));
      const r = stage.getBoundingClientRect();
      if (!reduced && r.bottom > 0 && r.top < innerHeight) Paint.fire(r.left + r.width * 0.5, r.top + r.height * 0.42, { color: ACC[i % 2], r: 46, life: 500 });
      const tl = gsap.timeline({ onComplete: () => { old.forEach((o) => o.remove()); clearMask(layer); busy = false; } });
      tl.to(layer, { "--ms": "380%", duration: reduced ? 0.01 : 1.15, ease: "power3.inOut" }, 0)
        .fromTo(img, { scale: 1.12, rotate: -3 }, { scale: 1, rotate: 0, duration: 1.4, ease: "expo.out" }, 0)
        .to(old.map((o) => o.firstElementChild), { scale: 0.92, opacity: 0.2, duration: 0.9, ease: "power2.inOut" }, 0);
      runBar();
    }
    $("[data-hero-next]").addEventListener("click", () => go(i + 1));
    $("[data-hero-prev]").addEventListener("click", () => go(i - 1));
    ScrollTrigger.create({ trigger: hero, start: "top bottom", end: "bottom top", onToggle: (s) => { visible = s.isActive; timer && (visible ? timer.play() : timer.pause()); } });
    document.addEventListener("visibilitychange", () => timer && (document.hidden ? timer.pause() : visible && timer.play()));

    if (finePointer && !reduced) {
      const rx = gsap.quickTo(stage, "rotationY", { duration: 0.8, ease: "power3" });
      const ry = gsap.quickTo(stage, "rotationX", { duration: 0.8, ease: "power3" });
      const tx = gsap.quickTo(stage, "x", { duration: 0.8, ease: "power3" });
      gsap.set(stage, { transformPerspective: 1200 });
      hero.addEventListener("pointermove", (e) => {
        const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
        rx(nx * 10); ry(-ny * 6); tx(nx * 24);
      });
    }
    if (!reduced) {
      gsap.to(stage, { yPercent: 12, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
      gsap.to(".hero__num", { yPercent: -30, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    }

    function intro() {
      setMeta(BY[HERO[0]]);
      if (reduced) { runBar(); return; }
      const split = SplitText.create(".hero__title", { type: "lines", mask: "lines" });
      const tl = gsap.timeline({ defaults: { ease: "expo.out" }, onComplete: runBar });
      tl.from(split.lines, { yPercent: 110, duration: 1.1, stagger: 0.08 }, 0)
        .from([".hero__lead", ".hero__actions"], { y: 30, opacity: 0, duration: 1, stagger: 0.1 }, 0.5)
        .from(".hero__jersey img", { yPercent: 18, rotate: 7, scale: 0.85, opacity: 0, duration: 1.6 }, 0.1)
        .from(".hero__num span", { yPercent: 100, opacity: 0, duration: 1.4 }, 0.2)
        .from(".hero__meta > *", { y: 20, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.8)
        .add(() => {
          const r = stage.getBoundingClientRect();
          Paint.fire(r.left + r.width * 0.32, r.top + r.height * 0.3, { color: C.volt, r: 34, life: 900 });
        }, 0.55);
    }
    return { intro };
  })();

  /* ------------------------------------------------------------------
     Tape marquee (scroll velocity aware)
     ------------------------------------------------------------------ */
  (() => {
    const tracks = $$("[data-tape]");
    if (!tracks.length) return;
    const words = ["Custom jerseys", "Joggers", "Headbands", "Full sublimation", "Any name, any number", "Full set deals", "Proof before print"];
    tracks.forEach((track, k) => {
      const list = (k ? [...words].reverse() : words).map((w) => `<span>${w}</span>`).join("");
      track.innerHTML = list + list + list + list;
      if (reduced) return;
      const dir = Number(track.dataset.tape);
      const tw = gsap.fromTo(track, { xPercent: dir > 0 ? 0 : -50 }, { xPercent: dir > 0 ? -50 : 0, duration: 38, ease: "none", repeat: -1 });
      ScrollTrigger.create({
        trigger: ".tape", start: "top bottom", end: "bottom top",
        onUpdate: (s) => {
          const boost = 1 + Math.min(Math.abs(s.getVelocity()) / 300, 6);
          gsap.to(tw, { timeScale: boost * (s.direction < 0 ? -1 : 1), duration: 0.2, overwrite: true });
          gsap.to(tw, { timeScale: s.direction < 0 ? -1 : 1, duration: 1.2, delay: 0.25 });
        },
      });
    });
  })();

  /* ------------------------------------------------------------------
     Headings + generic reveals
     ------------------------------------------------------------------ */
  if (!reduced) {
    document.fonts.ready.then(() => {
      $$(".h-d1, .h-d2, .phead__title, .pdp__name").forEach((h) => {
        const sp = SplitText.create(h, { type: "lines", mask: "lines" });
        gsap.fromTo(sp.lines, { yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: 0.08, ease: "expo.out", ...(ScrollTrigger.isInViewport(h) ? { delay: 0.15 } : { scrollTrigger: { trigger: h, start: "clamp(top 90%)", once: true } }) });
      });
      $$(".sec-label").forEach((l) => gsap.from(l, { x: -20, opacity: 0, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: l, start: "top 92%" } }));
    });
    const reveal = (sel, trig, vars = {}) => {
      const els = $$(sel);
      if (!els.length) return;
      const { y = 50, ...rest } = vars;
      const tEl = (trig && $(trig)) || els[0];
      gsap.fromTo(els, { y, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.08, ease: "expo.out", ...rest, ...(ScrollTrigger.isInViewport(tEl) ? {} : { scrollTrigger: { trigger: tEl, start: "clamp(top 88%)", once: true } }) });
    };
    reveal(".tile", ".tiles");
    reveal(".mini-step", ".mini-steps");
    reveal(".squad", ".squads__list");
    reveal(".faq__item", ".faq__list", { y: 24 });
    reveal(".deal-notes li", ".deal-notes", { y: 24 });
    reveal(".band", ".bands__grid");
    reveal(".phead__lead, .phead .crumbs", ".phead", { y: 24, delay: 0.25 });
    reveal(".pdp__info > *", ".pdp__info", { y: 28, stagger: 0.06 });
    reveal(".pdp__main", ".pdp__gallery", { y: 60, duration: 1.3 });
    reveal(".quote", ".quote", { y: 80, duration: 1.3 });
    if ($(".ctaband__bg")) gsap.fromTo(".ctaband__bg", { xPercent: 10 }, { xPercent: -10, ease: "none", scrollTrigger: { trigger: ".ctaband", start: "top bottom", end: "bottom top", scrub: true } });
    if ($(".order__bg")) gsap.fromTo(".order__bg", { xPercent: 10 }, { xPercent: -10, ease: "none", scrollTrigger: { trigger: ".order", start: "top bottom", end: "bottom top", scrub: true } });
    if ($(".foot__word")) gsap.fromTo(".foot__word", { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: ".foot__word", start: "top 95%" } });
  }

  /* ------------------------------------------------------------------
     Home: signature series — pinned horizontal scroll
     ------------------------------------------------------------------ */
  (() => {
    const track = $("[data-collection-track]");
    if (!track) return;
    const section = $("[data-collection]");
    const bar = $("[data-collection-bar]");
    const mm = gsap.matchMedia();
    mm.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
      const dist = () => track.scrollWidth - innerWidth;
      const tw = gsap.to(track, {
        x: () => -dist(), ease: "none",
        scrollTrigger: {
          trigger: section, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 0.8,
          invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: (s) => gsap.set(bar, { scaleX: s.progress }),
        },
      });
      $$(".panel__img", track).forEach((el) => {
        gsap.fromTo(el, { xPercent: 10 }, { xPercent: -10, ease: "none", scrollTrigger: { trigger: el.closest(".panel"), containerAnimation: tw, start: "left right", end: "right left", scrub: true } });
      });
      $$(".panel__splat", track).forEach((el) => {
        gsap.fromTo(el, { scale: 0.6, rotate: -20 }, { scale: 1, rotate: 0, ease: "none", scrollTrigger: { trigger: el.closest(".panel"), containerAnimation: tw, start: "left right", end: "left 40%", scrub: true } });
      });
    });
  })();

  /* ------------------------------------------------------------------
     Designs page — category filters (GSAP Flip); cards are real links
     ------------------------------------------------------------------ */
  (() => {
    const filters = $("[data-filters]");
    const grid = $("[data-rack]");
    if (!filters || !grid) return;
    let current = "All";
    const apply = (cat, animate = true) => {
      current = cat;
      $$(".filter", filters).forEach((f) => { const on = f.dataset.cat === cat; f.classList.toggle("is-on", on); f.setAttribute("aria-selected", on); });
      const cards = $$(".card", grid);
      const state = Flip.getState(cards);
      cards.forEach((c) => (c.hidden = !(cat === "All" || c.dataset.cat === cat)));
      if (!animate) return;
      Flip.from(state, {
        duration: reduced ? 0 : 0.7, ease: "power3.inOut", scale: true, absolute: true, stagger: 0.02,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.6, ease: "expo.out" }),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.85, duration: 0.4 }),
        onComplete: () => ScrollTrigger.refresh(),
      });
    };
    filters.addEventListener("click", (e) => {
      const b = e.target.closest(".filter");
      if (!b || b.dataset.cat === current) return;
      apply(b.dataset.cat);
      history.replaceState(null, "", b.dataset.cat === "All" ? location.pathname : `?cat=${encodeURIComponent(b.dataset.cat)}`);
    });
    const q = new URLSearchParams(location.search).get("cat");
    if (q && $(`.filter[data-cat="${CSS.escape(q)}"]`, filters)) apply(q, false);
  })();

  // Card entrance (any grid of cards)
  if (!reduced) {
    const cards = $$(".rack__grid .card");
    if (cards.length) {
      gsap.set(cards, { opacity: 0 });
      ScrollTrigger.batch(cards, {
        start: "top 94%", once: true,
        onEnter: (b) => gsap.fromTo(b, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.07, ease: "expo.out", overwrite: true }),
      });
    }
  }

  /* ------------------------------------------------------------------
     Design page — gallery views
     ------------------------------------------------------------------ */
  (() => {
    const g = $("[data-gallery]");
    if (!g) return;
    const main = $("[data-gallery-img]", g);
    const thumbs = $$("[data-view-src]", g);
    thumbs.forEach((t) => {
      const im = new Image(); im.src = t.dataset.viewSrc;
      t.addEventListener("click", () => {
        if (t.classList.contains("is-on")) return;
        thumbs.forEach((x) => { x.classList.toggle("is-on", x === t); x.setAttribute("aria-pressed", x === t); });
        main.closest("[data-gallery-main]").dataset.view = t.querySelector("span").textContent.toLowerCase();
        gsap.to(main, { opacity: 0, y: 14, duration: 0.2, ease: "power2.in", onComplete: () => {
          main.src = t.dataset.viewSrc;
          (main.decode ? main.decode().catch(() => {}) : Promise.resolve()).then(() => gsap.to(main, { opacity: 1, y: 0, duration: 0.6, ease: "expo.out" }));
        } });
      });
    });
  })();

  /* ------------------------------------------------------------------
     How it works — sticky visual follows the active step
     ------------------------------------------------------------------ */
  (() => {
    const vis = $("[data-process-visual]");
    if (!vis) return;
    const num = $("[data-process-num]");
    const front = $(".pv__front", vis);
    let cur = 1;
    function set(n) {
      if (n === cur) return;
      const prev = cur;
      cur = n;
      vis.dataset.step = n;
      $$("[data-step-item]").forEach((s) => s.classList.toggle("is-on", +s.dataset.stepItem === n));
      gsap.fromTo(num, { yPercent: n > prev ? 60 : -60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: "expo.out" });
      num.textContent = String(n).padStart(2, "0");
      if (n === 3 && prev < 3 && !reduced) {
        setMask(front, 4242);
        gsap.fromTo(front, { "--ms": "0%" }, { "--ms": "420%", duration: 1.3, ease: "power3.inOut", onComplete: () => clearMask(front) });
      }
    }
    $$("[data-step-item]").forEach((s) => {
      ScrollTrigger.create({ trigger: s, start: "top 62%", end: "bottom 62%", onToggle: (st) => st.isActive && set(+s.dataset.stepItem) });
    });
    $('[data-step-item="1"]').classList.add("is-on");
  })();

  /* ------------------------------------------------------------------
     Personalize — live name & number on the back
     ------------------------------------------------------------------ */
  (() => {
    const stage = $("[data-p-stage]");
    if (!stage) return;
    const nameIn = $("[data-p-name]"), numIn = $("[data-p-num]");
    const nameOut = $("[data-pp-name]"), numOut = $("[data-pp-num]");
    const print = $(".personal__print");
    const img = $("[data-p-img]");
    const use = $("[data-p-use]");
    const state = { name: "RAIDER", num: "07", ink: "ink", base: "riptide" };
    const INK = { ink: "black", blaze: "blaze orange", volt: "volt", chalk: "white" };
    const sync = () => {
      const note = `Name/number test: ${state.name || "-"} #${state.num || "00"}, ${INK[state.ink]} ink`;
      use.href = `${PAGE("order.html")}?design=${state.base}&note=${encodeURIComponent(note)}`;
    };
    const bump = () => { print.classList.remove("is-bump"); void print.offsetWidth; print.classList.add("is-bump"); };
    nameIn.addEventListener("input", () => {
      state.name = nameIn.value.replace(/[^\p{L}\p{N} .'-]/gu, "").toUpperCase().slice(0, 12);
      nameIn.value = state.name; nameOut.textContent = state.name || " "; sync();
    });
    numIn.addEventListener("input", () => {
      state.num = numIn.value.replace(/\D/g, "").slice(0, 2);
      numIn.value = state.num; numOut.textContent = state.num || "00"; bump(); sync();
    });
    $("[data-p-ink]").addEventListener("click", (e) => {
      const b = e.target.closest("[data-ink]"); if (!b) return;
      $$("[data-ink]", e.currentTarget).forEach((x) => x.classList.toggle("is-on", x === b));
      state.ink = b.dataset.ink; stage.dataset.ink = state.ink; bump(); sync();
    });
    $("[data-p-base]").addEventListener("click", (e) => {
      const b = e.target.closest("[data-base]"); if (!b || b.dataset.base === state.base) return;
      $$("[data-base]", e.currentTarget).forEach((x) => x.classList.toggle("is-on", x === b));
      state.base = b.dataset.base; sync();
      gsap.to(img, { opacity: 0, duration: 0.25, onComplete: () => {
        img.src = IMG(state.base, "pair"); stage.dataset.base = state.base;
        img.decode().catch(() => {}).then(() => gsap.to(img, { opacity: 1, duration: 0.35 }));
      } });
    });
    sync();
    if (!reduced) gsap.fromTo(stage, { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: stage, start: "top 85%" } });
  })();

  /* ------------------------------------------------------------------
     Order page — 4-step brief → WhatsApp. Prefills from ?design= ?kind= ?note=
     ------------------------------------------------------------------ */
  (() => {
    const form = $("[data-quote]");
    if (!form) return;
    const panes = $$(".qpane", form);
    const stepEl = $("[data-q-step]"), bar = $("[data-q-bar]");
    const prev = $("[data-q-prev]"), next = $("[data-q-next]");
    const err = $("[data-q-err]");
    const pick = $("[data-design-pick]");
    const notes = $("[data-q-notes]");
    let step = 1, design = "";

    pick.innerHTML = `<button type="button" class="dp-scratch is-on" data-slug="">From<br>scratch</button>` +
      DESIGNS.map((d) => `<button type="button" data-slug="${d.slug}" aria-label="${d.name}"><img src="${SHOW(d)}" alt="" loading="lazy" decoding="async"><span>${d.name}</span></button>`).join("");
    pick.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setDesign(b.dataset.slug); });
    function setDesign(slug) {
      design = BY[slug] ? slug : "";
      $$("button", pick).forEach((x) => x.classList.toggle("is-on", x.dataset.slug === design));
      const on = $("button.is-on", pick);
      if (on && design) on.scrollIntoView({ block: "nearest" });
    }

    const qty = $("[data-qty]"), qtyOut = $("[data-qty-out]");
    const syncQty = () => {
      qtyOut.textContent = qty.value === qty.max ? qty.max + "+" : qty.value;
      qty.style.setProperty("--p", ((qty.value - qty.min) / (qty.max - qty.min)) * 100 + "%");
    };
    qty.addEventListener("input", syncQty); syncQty();

    function go(n) {
      step = n;
      panes.forEach((p) => p.classList.toggle("is-on", +p.dataset.pane === n));
      stepEl.textContent = Math.min(n, 4);
      bar.style.width = Math.min(n, 4) * 25 + "%";
      prev.hidden = n === 1 || n === 5;
      next.hidden = n === 5;
      $("span", next).textContent = n === 4 ? "Send brief" : "Next";
      err.textContent = "";
    }
    function message() {
      const f = new FormData(form);
      const d = design ? BY[design].name : "From scratch";
      return [
        `New kit request — M2A Apparels`, ``,
        `What: ${f.get("kind")}`,
        `Team: ${f.get("team") || "—"}`,
        `Quantity: ${qtyOut.textContent}`,
        `Needed by: ${f.get("date") || "—"}`,
        `Starting design: ${d}`,
        `Notes: ${f.get("notes") || "—"}`, ``,
        `Name: ${f.get("name")}`,
        `WhatsApp/phone: ${f.get("phone") || "—"}`,
        `Email: ${f.get("email") || "—"}`,
      ].join("\n");
    }
    next.addEventListener("click", () => {
      if (step < 4) return go(step + 1);
      const name = form.elements.name, email = form.elements.email, phone = form.elements.phone;
      if (!name.value.trim()) { err.textContent = "Add your name so we know who to reply to."; name.focus(); return; }
      if (phone.value.replace(/\D/g, "").length < 7) { err.textContent = "Add a WhatsApp or phone number we can reach."; phone.focus(); return; }
      if (email.value && !email.validity.valid) { err.textContent = "That email doesn't look right."; email.focus(); return; }
      const body = message();
      if (SITE.whatsapp) window.open(WA(body), "_blank", "noopener");
      else if (SITE.email) window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent("Kit request")}&body=${encodeURIComponent(body)}`;
      form.classList.add("is-done");
      go(5);
      const r = form.getBoundingClientRect();
      Paint.fire(r.left + r.width / 2, r.top + r.height / 2, { color: C.volt, r: 60, life: 1400 });
    });
    prev.addEventListener("click", () => step > 1 && go(step - 1));
    form.addEventListener("submit", (e) => e.preventDefault());
    form.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "radio") { e.preventDefault(); next.click(); }
    });

    // prefill from the link that brought the visitor here
    const q = new URLSearchParams(location.search);
    const kind = q.get("kind"), note = q.get("note"), d = q.get("design");
    if (kind) { const r = $$('input[name="kind"]', form).find((x) => x.value === kind || x.value.startsWith(kind)); if (r) r.checked = true; }
    if (note) notes.value = note.slice(0, 400);
    setDesign(d && d !== "scratch" ? d : "");
    go(1);
    if (d && BY[d]) {
      const chip = document.createElement("p");
      chip.className = "quote__chosen";
      chip.innerHTML = `<img src="${SHOW(BY[d])}" alt=""><span><small>Starting design</small>${BY[d].name}</span>`;
      $(".quote__top", form).after(chip);
    }
  })();

  /* ------------------------------------------------------------------
     Gear page — jogger hotspots linked to the feature list
     ------------------------------------------------------------------ */
  (() => {
    const hots = $$("[data-hot]"), feats = $$("[data-feat]");
    if (!hots.length) return;
    const on = (n) => {
      hots.forEach((h) => h.classList.toggle("is-on", h.dataset.hot === n));
      feats.forEach((f) => f.classList.toggle("is-on", f.dataset.feat === n));
    };
    hots.forEach((h) => { h.addEventListener("mouseenter", () => on(h.dataset.hot)); h.addEventListener("click", () => on(h.dataset.hot)); });
    feats.forEach((f) => f.addEventListener("mouseenter", () => on(f.dataset.feat)));
    on("1");
    if (!reduced) {
      gsap.fromTo(".joggers__img", { y: 120, rotate: 4, opacity: 0 }, { y: 0, rotate: 0, opacity: 1, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: ".joggers__stage", start: "top 80%" } });
      gsap.fromTo(".joggers__splat", { scale: 0.2, rotate: -40, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1.2, ease: "back.out(1.6)", scrollTrigger: { trigger: ".joggers__stage", start: "top 75%" } });
      gsap.from(".hot", { scale: 0, duration: 0.6, stagger: 0.12, ease: "back.out(3)", clearProps: "transform", scrollTrigger: { trigger: ".joggers__stage", start: "top 55%" } });
      gsap.fromTo(".jfeat li", { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: ".jfeat", start: "top 85%" } });
    }
  })();

  /* ------------------------------------------------------------------
     Deals page — bundles that open WhatsApp with the deal named
     ------------------------------------------------------------------ */
  (() => {
    const grid = $("[data-deals]");
    if (!grid) return;
    grid.innerHTML = DEALS.map((d) => `
      <article class="deal${d.hero ? " deal--hero" : ""}">
        <div class="deal__stage">
          <span class="deal__badge">${d.badge}</span>
          ${d.imgs.map(([src, st]) => `<img src="${BASE}assets/img/${src}" alt="" loading="lazy" decoding="async" style="${st}">`).join("")}
        </div>
        <div class="deal__body">
          <h3 class="deal__name">${d.name}</h3>
          <ul class="deal__items">${d.items.map((x) => `<li>${x}</li>`).join("")}</ul>
          <p class="deal__price"><small>Bundle price</small>${d.price || "On WhatsApp"}</p>
          <div class="deal__cta">
            <a class="btn btn--blaze btn--sm" href="${WA(`Hi M2A Apparels! I'm interested in the ${d.name} deal (${d.items.join(", ")}). What's the price?`)}" target="_blank" rel="noopener">${WA_SVG}<span>Get the deal</span></a>
            <a class="link-arrow" href="${PAGE("order.html")}?kind=${encodeURIComponent(d.name === "Jersey + Headband" ? "Jerseys" : "Full set")}&note=${encodeURIComponent(`Deal: ${d.name}`)}">Add to my brief</a>
          </div>
        </div>
      </article>`).join("");
    if (!reduced) {
      gsap.fromTo(".deal", { y: 90, rotate: (i) => [-3, 2, -2][i % 3], opacity: 0 }, { y: 0, rotate: 0, opacity: 1, clearProps: "transform", duration: 1.2, stagger: 0.12, ease: "expo.out", scrollTrigger: { trigger: grid, start: "top 90%" } });
      gsap.fromTo(".deals__bg img", { scale: 1.15, yPercent: -6 }, { scale: 1, yPercent: 6, ease: "none", scrollTrigger: { trigger: ".deals", start: "top bottom", end: "bottom top", scrub: true } });
    }
  })();

  /* ------------------------------------------------------------------
     FAQ — one open at a time
     ------------------------------------------------------------------ */
  $$(".faq__item").forEach((d) => d.addEventListener("toggle", () => {
    if (d.open) $$(".faq__item").forEach((o) => o !== d && (o.open = false));
    ScrollTrigger.refresh();
  }));

  /* ------------------------------------------------------------------
     Loader (home only, first visit per session) → hero intro
     ------------------------------------------------------------------ */
  (async () => {
    const loader = $(".loader");
    if (!loader) { Hero && Hero.intro(); return; }
    const count = $("[data-count]");
    const quick = reduced || sessionStorage.getItem("m2a-seen");
    sessionStorage.setItem("m2a-seen", "1");
    lenis && lenis.stop();
    window.scrollTo(0, 0);
    const heroImg = $(".hero__jersey img");
    const ready = Promise.race([new Promise((r) => setTimeout(r, 2500)), Promise.all([
      document.fonts.ready,
      heroImg && heroImg.decode ? heroImg.decode().catch(() => {}) : Promise.resolve(),
      new Promise((r) => setTimeout(r, quick ? 150 : 1300)),
    ])]);
    const o = { v: 0 };
    const counter = gsap.to(o, { v: 92, duration: quick ? 0.2 : 1.2, ease: "power2.out", onUpdate: () => (count.textContent = String(Math.round(o.v)).padStart(2, "0")) });
    if (!quick) gsap.from(".loader__logo", { scale: 0.7, opacity: 0, duration: 0.9, ease: "back.out(2)" });
    await ready;
    counter.kill();
    await gsap.to(o, { v: 100, duration: 0.25, onUpdate: () => (count.textContent = String(Math.round(o.v)).padStart(2, "0")) });
    const toTop = () => { if (location.hash.length > 1) return; window.scrollTo(0, 0); lenis && lenis.scrollTo(0, { immediate: true, force: true }); };
    toTop();
    const tl = gsap.timeline({ onComplete: () => { loader.remove(); lenis && lenis.start(); toTop(); ScrollTrigger.refresh(); } });
    setTimeout(() => { if (loader.isConnected) tl.progress(1); }, 4000); // never trap the visitor
    if (quick) tl.to(loader, { opacity: 0, duration: 0.3 });
    else {
      tl.to(".loader__logo", { scale: 1.15, duration: 0.25, ease: "power2.in" })
        .add(() => Paint.fire(innerWidth / 2, innerHeight / 2, { color: C.blaze, r: 120, life: 700 }))
        .to(".loader__inner", { scale: 0.6, opacity: 0, duration: 0.35, ease: "power3.in" })
        .to(loader, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "expo.inOut" }, "-=0.1");
    }
    if (Hero) tl.add(Hero.intro, quick ? 0.05 : "-=0.55");
  })();

  // arriving with #hash from another page: land on it once layout has settled
  if (location.hash.length > 1) {
    addEventListener("load", () => setTimeout(() => { const el = document.getElementById(location.hash.slice(1)); if (el) scrollTo(el); }, 250));
  }
  addEventListener("load", () => ScrollTrigger.refresh());
})();
