/* Site logic. You shouldn't need to edit this: content lives in site.json and projects.json
   (edit it with Pages CMS, see README). */
(async () => {
  "use strict";
  let S = {}, P = [];
  try {
    const get = u => fetch(u, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
    const [site, data] = await Promise.all([get("site.json"), get("projects.json")]);
    S = site || {};
    P = ((data && data.projects) || []).filter(p => p && p.slug);
  } catch (err) {
    document.body.insertAdjacentHTML("afterbegin", `<p style="position:fixed;bottom:0;left:0;right:0;z-index:999;margin:0;padding:1rem;background:#111;color:#fff;font:14px/1.4 system-ui">Couldn't load the content files. If you opened index.html straight from your computer, preview it through a local server instead (see README).</p>`);
    console.error(err);
  }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const paras = v => (Array.isArray(v) ? v : String(v || "").split(/\n\s*\n/)).map(t => String(t).trim()).filter(Boolean);
  const areasOf = p => (Array.isArray(p.areas) ? p.areas : [p.areas]).map(a => String(a || "").trim()).filter(Boolean);
  const typeLabel = (t, plural) => t === "motion" ? "Motion" : t === "still" ? (plural ? "Stills" : "Still") : String(t || "");

  /* ---------- placeholders (shown until real images are added) ---------- */
  function phStyle(seed, colors) {
    return colors && colors[0] ? `background:${colors[0]};` : "";
  }
  const ph = (seed, colors, label = "", cls = "") =>
    `<div class="ph ${cls}" style="${esc(phStyle(seed, colors))}">${label ? `<span>${esc(label)}</span>` : ""}</div>`;
  const img = (src, alt, seed, colors, label) =>
    src ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">` : ph(seed, colors, label);

  /* ---------- video ---------- */
  const hasVideo = v => !!v && ((v.type === "youtube" || v.type === "vimeo") ? !!v.id : v.type === "file" ? !!v.src : false);
  function ratioOf(v) { const [w, h] = String((v && v.ratio) || "16/9").split("/").map(Number); return w > 0 && h > 0 ? { w, h } : { w: 16, h: 9 }; }
  function videoEmbed(v, title, autoplay = false) {
    if (!hasVideo(v)) return "";
    const r = ratioOf(v);
    let inner;
    if (v.type === "youtube") inner = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?rel=0&playsinline=1${autoplay ? "&autoplay=1" : ""}" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    else if (v.type === "vimeo") inner = `<iframe src="https://player.vimeo.com/video/${encodeURIComponent(v.id)}?dnt=1&title=0&byline=0&portrait=0${autoplay ? "&autoplay=1" : ""}" title="${esc(title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    else inner = `<video src="${esc(v.src)}" poster="${esc(v.poster || String(v.src).replace(/\.(mp4|mov|webm)$/i, "-poster.jpg"))}" controls playsinline preload="metadata"${autoplay ? " autoplay" : ""}></video>`;
    return `<div class="embed${r.h > r.w ? " vertical" : ""}" style="aspect-ratio:${r.w}/${r.h}">${inner}</div>`;
  }

  /* ---------- shared bits ---------- */
  function fillSite() {
    $$("[data-site]").forEach(el => { const v = S[el.dataset.site]; if (v) el.textContent = v; });
    $$(".js-year").forEach(el => (el.textContent = new Date().getFullYear()));
    if (document.body.dataset.page === "home" && S.name) document.title = `${S.name} | Portfolio`;
  }
  function themeToggle() {
    const b = $(".theme-toggle"); if (!b) return;
    const root = document.documentElement;
    const sync = () => {
      const dark = root.dataset.theme !== "light";
      b.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      const m = $('meta[name="theme-color"]'); if (m) m.content = dark ? "#0e0e0d" : "#ffffff";
    };
    b.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
      try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
      sync();
    });
    sync();
  }
  function header() {
    const h = $(".site-header"); if (!h) return;
    const on = () => h.classList.toggle("scrolled", window.scrollY > 24);
    on(); window.addEventListener("scroll", on, { passive: true });
  }

  const modal = $("#modal"), modalBody = $("#modal-body");
  let lastFocus = null;
  function openModal(html, cls = "") {
    if (!modal) return;
    lastFocus = document.activeElement;
    modalBody.className = "modal-content " + cls;
    modalBody.innerHTML = html;
    modal.hidden = false;
    document.body.classList.add("locked");
    $(".modal-close", modal).focus();
  }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true; modalBody.innerHTML = "";
    document.body.classList.remove("locked");
    if (lastFocus) lastFocus.focus();
  }
  if (modal) {
    modal.addEventListener("click", e => {
      if (e.target === modal || e.target.closest(".modal-close") || e.target.tagName === "IMG") closeModal();
    });
    window.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
  }

  function reveal(els) {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    els.forEach(el => el.classList.add("reveal"));
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -6% 0px" });
    els.forEach(el => io.observe(el));
  }

  /* ---------- home page ---------- */
  function card(p, i) {
    const loop = p.loop && !reduceMotion ? `<video class="loop" src="${esc(p.loop)}" muted loop playsinline preload="none" aria-hidden="true"></video>` : "";
    return `<a class="card${p.featured ? " featured" : ""}" href="project.html?p=${encodeURIComponent(p.slug)}" data-areas="${esc(areasOf(p).join("|"))}">
      <div class="card-media">${img(p.thumb, p.title, p.slug, p.colors, "")}${loop}
        ${areasOf(p).length ? `<span class="badge">${p.loop ? '<i class="play" aria-hidden="true"></i>' : ""}${esc(areasOf(p)[0])}</span>` : ""}
      </div>
      <div class="card-info"><span class="num">${String(i + 1).padStart(2, "0")}</span><h3>${esc(p.title)}</h3><p>${esc(p.category || "")}${p.year ? ` · ${esc(p.year)}` : ""}</p></div>
    </a>`;
  }

  function loops(root) {
    if (reduceMotion) return;
    const cards = $$(".card", root).filter(c => $("video.loop", c));
    const play = c => { const v = $("video.loop", c); const pr = v.play(); if (pr) pr.then(() => c.classList.add("playing")).catch(() => {}); };
    const stop = c => { $("video.loop", c).pause(); c.classList.remove("playing"); };
    if (canHover) cards.forEach(c => { c.addEventListener("mouseenter", () => play(c)); c.addEventListener("mouseleave", () => stop(c)); });
    else if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? play(e.target) : stop(e.target))), { threshold: 0.6 });
      cards.forEach(c => io.observe(c));
    }
  }

  function about() {
    const body = $("#about-body");
    if (body) {
      const bio = paras(S.bio).map(t => `<p>${esc(t)}</p>`).join("");
      const toolList = (S.tools || []).filter(Boolean);
      const tools = toolList.length ? `<h3>Tools</h3><ul class="tags">${toolList.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
      body.innerHTML = bio + tools;
    }
    const mail = $("#mail");
    if (mail) { if (S.email) { mail.href = `mailto:${S.email}`; mail.textContent = S.email; } else mail.hidden = true; }
    const so = $("#socials");
    if (so) so.innerHTML = (S.socials || []).filter(s => s && s.url).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} <span aria-hidden="true">↗</span></a></li>`).join("");
  }

  function home() {
    if (S.heroImage) {
      const hero = $(".hero");
      $(".hero-photo", hero).style.backgroundImage = `url("${encodeURI(S.heroImage)}")`;
      hero.classList.add("has-photo");
    }
    if (S.heroLoop) {
      $(".hero-inner").insertAdjacentHTML("afterend", `<div class="hero-media"><video src="${esc(S.heroLoop)}"${reduceMotion ? " controls" : " autoplay"} muted loop playsinline></video></div>`);
    }
    const rb = $("#reel-btn");
    if (rb && hasVideo(S.reel)) { rb.hidden = false; rb.addEventListener("click", () => openModal(videoEmbed(S.reel, "Showreel", true), "is-video")); }

    const grid = $("#grid");
    grid.innerHTML = P.map(card).join("") || `<p class="empty">No projects yet.</p>`;
    const rest = P.filter(p => !p.featured).length;
    grid.dataset.cols = rest % 3 === 0 || rest % 2 === 1 ? "3" : "2";

    const areas = [...new Set(P.flatMap(areasOf))];
    const filters = $("#filters");
    if (filters && areas.length > 1) {
      const opts = [["all", "All", P.length], ...areas.map(a => [a, a, P.filter(p => areasOf(p).includes(a)).length])];
      filters.innerHTML = opts.map(([k, l, n], i) =>
        `<button class="chip" type="button" data-filter="${esc(k)}" aria-pressed="${i === 0}">${esc(l)}<span class="count">${n}</span></button>`).join("");
      filters.addEventListener("click", e => {
        const b = e.target.closest(".chip"); if (!b) return;
        $$(".chip", filters).forEach(c => c.setAttribute("aria-pressed", String(c === b)));
        const f = b.dataset.filter;
        $$(".card", grid).forEach(c => (c.hidden = f !== "all" && !c.dataset.areas.split("|").includes(f)));
      });
    }
    loops(grid);
    reveal($$(".card", grid));
    about();
  }

  /* ---------- project page ---------- */
  /* shared pieces for project pages */
  const WIDE = `onload="if(this.naturalWidth>this.naturalHeight*1.5)this.closest('.zoom').classList.add('wide')"`;
  const zoomImg = (src, alt, lazy = true) => `<button class="zoom" type="button" data-src="${esc(src)}" aria-label="View full size">
    <img src="${esc(src)}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ""} decoding="async" ${WIDE}></button>`;
  const BA_FIT = `onload="var b=this.closest('.ba');b.style.aspectRatio=this.naturalWidth+'/'+this.naturalHeight;if(this.naturalWidth>this.naturalHeight)b.closest('figure').classList.add('wide')"`;
  function baFigure(x, seed, colors) {
    const after = x.after ? `<img src="${esc(x.after)}" alt="After" loading="lazy" decoding="async" ${BA_FIT}>` : ph(seed, colors);
    const before = x.before ? `<img src="${esc(x.before)}" alt="Before" loading="lazy" decoding="async">` : ph(seed, colors, "", "is-before");
    return `<figure><div class="ba" style="aspect-ratio:${esc(x.ratio || "2/3")}">
        <div class="ba-layer">${after}</div>
        <div class="ba-layer ba-before">${before}</div>
        <div class="ba-line" aria-hidden="true"><span></span></div>
        <span class="ba-tag l">Before</span><span class="ba-tag r">After</span>
        <input type="range" min="0" max="100" value="50" aria-label="Drag to compare before and after">
      </div>${x.caption ? `<figcaption>${esc(x.caption)}</figcaption>` : ""}</figure>`;
  }

  /* ---------- project page ---------- */
  function project() {
    const root = $("#project");
    const slug = new URLSearchParams(location.search).get("p");
    const i = P.findIndex(p => p.slug === slug);
    if (i < 0) {
      root.innerHTML = `<a class="back" href="./#work">← All work</a><h1 class="p-title">Not found</h1><p class="p-text">That project doesn't exist (yet).</p>`;
      return;
    }
    const p = P[i];
    document.title = `${p.title} | ${S.name || "Portfolio"}`;

    const meta = [["Type", p.category || typeLabel(p.type)], ["Year", p.year], ["Tools", (p.tools || []).filter(Boolean).join(", ")], ["Client", p.client]].filter(m => m[1]);

    const vids = (p.videos || []).filter(v => v && v.src);
    const comps = (p.comparisons || []).filter(x => x && x.before && x.after);
    const secs = (p.sections || []).map(s => ({ ...s, images: (s && s.images || []).filter(Boolean) })).filter(s => s.images.length);
    const car = p.carousel || {};
    const slides = (car.slides || []).filter(Boolean);

    let media = "";
    if (hasVideo(p.video)) media += videoEmbed(p.video, p.title);
    else if (p.type === "motion" && !vids.length) { const r = ratioOf(p.video); media += `<div class="embed${r.h > r.w ? " vertical" : ""}" style="aspect-ratio:${r.w}/${r.h}">${ph(p.slug, p.colors, "Add your video in the editor")}</div>`; }
    const images = (p.images || []).filter(Boolean);
    if (images.length > 2) media += `<div class="p-gallery">${images.map((src, n) => zoomImg(src, `${p.title} (image ${n + 1})`, n > 0)).join("")}</div>`;
    else if (images.length) media += images.map((src, n) => zoomImg(src, p.title, n > 0)).join("");
    else if (p.type !== "motion" && !secs.length && !comps.length && !slides.length && !car.panorama) media += `<div class="ph-box">${ph(p.slug, p.colors, "Add your image in the editor")}</div>`;

    const vidFig = v => `<figure>${videoEmbed({ type: "file", src: v.src, poster: v.poster, ratio: v.ratio || "9/16" }, v.title || p.title)}${
        v.title ? `<figcaption><strong>${esc(v.title)}</strong>${v.note ? `<br>${esc(v.note)}` : ""}</figcaption>` : ""}</figure>`;
    const groups = [];
    vids.forEach(v => { const r = v.ratio || "9/16"; let g = groups.find(x => x.r === r); if (!g) groups.push(g = { r, items: [] }); g.items.push(v); });
    const vidHtml = vids.length ? `<section class="p-section"><h2>${esc(p.videosTitle || "Videos")}</h2>${groups.map(g => {
        const r = ratioOf({ ratio: g.r }); const tall = r.h / r.w > 1.3;
        return `<div class="p-videos n${Math.min(g.items.length, tall ? 4 : 3)}${tall ? "" : " feed"}">${g.items.map(vidFig).join("")}</div>`; }).join("")}</section>` : "";

    const desc = paras(p.description).map(t => `<p>${esc(t)}</p>`).join("");

    const secHtml = secs.map(s => `<section class="p-section"><h2>${esc(s.title || "")}</h2>${s.note ? `<p class="p-note">${esc(s.note)}</p>` : ""}
      <div class="p-gallery">${s.images.map((src, n) => zoomImg(src, `${s.title || p.title} (${n + 1})`)).join("")}</div></section>`).join("");

    const strips = [].concat(p.carousels || []);
    if (slides.length || car.panorama) strips.unshift({ title: car.title, note: car.note, slides: slides.length ? slides : [car.panorama] });
    const carHtml = strips.map(s => ({ ...s, slides: (s.slides || []).filter(Boolean) })).filter(s => s.slides.length).map(s =>
      `<section class="p-section"><h2>${esc(s.title || "Carousel")}</h2>${s.note ? `<p class="p-note">${esc(s.note)}</p>` : ""}
      <div class="strip" tabindex="0" aria-label="${esc(s.title || "Carousel")}: drag or scroll sideways">${s.slides.map((src, n) =>
        `<img src="${esc(src)}" alt="Slide ${n + 1} of ${s.slides.length}" loading="lazy" decoding="async" draggable="false">`).join("")}</div>
      <p class="strip-hint"><span aria-hidden="true">←</span> Drag to explore <span aria-hidden="true">→</span></p></section>`).join("");

    const compHtml = comps.length ? `<section class="p-section"><h2>${esc(p.comparisonsTitle || "Before / after")}</h2>${p.comparisonsNote ? `<p class="p-note">${esc(p.comparisonsNote)}</p>` : ""}
      <div class="p-compare">${comps.map(x => baFigure(x, p.slug, p.colors)).join("")}</div></section>` : "";

    const ba = p.beforeAfter && (p.beforeAfter.before || p.beforeAfter.after) ? p.beforeAfter : null;
    const baHtml = ba ? `<section class="p-section"><h2>Before / after</h2>${baFigure(ba, p.slug, p.colors)}</section>` : "";

    const steps = (p.process || []).filter(s => s && (s.src || s.caption));
    const proc = steps.length ? `<section class="p-section"><h2>${esc(p.processTitle || "Process")}</h2>${p.processNote ? paras(p.processNote).map(t => `<p class="p-note">${esc(t)}</p>`).join("") : ""}<div class="process">${steps.map((s, n) => `<figure>${
      s.src ? zoomImg(s.src, s.title || s.caption || "Process shot") : `<div class="ph-box">${ph(p.slug + n, p.colors, "Process shot")}</div>`
    }${s.title || s.caption ? `<figcaption>${s.title ? `<strong><span class="step-n">${String(n + 1).padStart(2, "0")}</span> ${esc(s.title)}</strong>` : ""}${s.title && s.caption ? "<br>" : ""}${s.caption ? esc(s.caption) : ""}</figcaption>` : ""}</figure>`).join("")}</div></section>` : "";

    const prev = P[(i - 1 + P.length) % P.length], next = P[(i + 1) % P.length];
    const pager = P.length > 1 ? `<nav class="pager" aria-label="More projects">
      <a href="project.html?p=${encodeURIComponent(prev.slug)}"><small>← Previous</small><strong>${esc(prev.title)}</strong></a>
      <a class="next" href="project.html?p=${encodeURIComponent(next.slug)}"><small>Next →</small><strong>${esc(next.title)}</strong></a></nav>` : "";

    const bg = p.bgVideo ? `<div class="p-bg" aria-hidden="true"><video src="${esc(p.bgVideo)}" muted loop playsinline preload="auto"${reduceMotion ? "" : " autoplay"}></video></div>` : "";
    root.innerHTML = `
      <div class="p-top${bg ? " has-bg" : ""}">${bg}
      <a class="back" href="./#work">← All work</a>
      <header class="p-head">
        ${areasOf(p).length ? `<span class="badge static">${esc(areasOf(p).join(" · "))}</span>` : ""}
        <h1 class="p-title">${esc(p.title)}</h1>
        <dl class="meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      </header>
      ${bg && desc ? `<div class="p-text">${desc}</div>` : ""}
      </div>
      ${media ? `<div class="p-media">${media}</div>` : ""}
      ${!bg && desc ? `<div class="p-text">${desc}</div>` : ""}
      ${proc}${vidHtml}${secHtml}${carHtml}${compHtml}${baHtml}${pager}`;

    $$(".ba", root).forEach(b => {
      const r = $("input", b);
      const set = () => b.style.setProperty("--pos", r.value + "%");
      r.addEventListener("input", set); set();
    });
    $$(".strip", root).forEach(s => {
      let down = false, startX = 0, startL = 0, moved = 0, v = 0, lastX = 0, lastT = 0, raf = 0;
      s.addEventListener("pointerdown", e => {
        if (e.pointerType !== "mouse") return;
        down = true; moved = 0; startX = lastX = e.clientX; startL = s.scrollLeft; lastT = performance.now(); v = 0;
        cancelAnimationFrame(raf); s.classList.add("dragging"); s.setPointerCapture(e.pointerId);
      });
      s.addEventListener("pointermove", e => {
        if (!down) return;
        const dx = e.clientX - startX; moved = Math.max(moved, Math.abs(dx));
        s.scrollLeft = startL - dx;
        const now = performance.now(); v = (e.clientX - lastX) / Math.max(1, now - lastT); lastX = e.clientX; lastT = now;
      });
      const end = () => {
        if (!down) return; down = false; s.classList.remove("dragging");
        if (reduceMotion) return;
        let vel = -v * 16;
        const glide = () => { if (Math.abs(vel) < 0.5) return; s.scrollLeft += vel; vel *= 0.94; raf = requestAnimationFrame(glide); };
        glide();
      };
      s.addEventListener("pointerup", end); s.addEventListener("pointercancel", end);
      s.addEventListener("keydown", e => {
        const step = s.clientWidth * 0.6;
        if (e.key === "ArrowRight") { e.preventDefault(); s.scrollBy({ left: step, behavior: reduceMotion ? "auto" : "smooth" }); }
        if (e.key === "ArrowLeft") { e.preventDefault(); s.scrollBy({ left: -step, behavior: reduceMotion ? "auto" : "smooth" }); }
      });
    });
    const bgv = $(".p-bg video", root);
    if (bgv && !reduceMotion) { const pr = bgv.play(); if (pr) pr.catch(() => {}); }
    root.addEventListener("click", e => {
      const z = e.target.closest(".zoom");
      if (z) openModal(`<img src="${esc(z.dataset.src)}" alt="">`, "is-image");
    });
  }

  fillSite();
  header();
  themeToggle();
  const page = document.body.dataset.page;
  if (page === "home") home();
  else if (page === "project") project();
})();
