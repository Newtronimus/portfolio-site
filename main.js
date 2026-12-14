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
    return `<a class="card${p.featured ? " featured" : ""}" href="project.html?p=${encodeURIComponent(p.slug)}" data-type="${esc(p.type)}">
      <div class="card-media">${img(p.thumb, p.title, p.slug, p.colors, "")}${loop}
        <span class="badge">${p.type === "motion" ? '<i class="play" aria-hidden="true"></i>' : ""}${esc(typeLabel(p.type))}</span>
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

    const types = [...new Set(P.map(p => p.type))];
    const filters = $("#filters");
    if (filters && types.length > 1) {
      const opts = [["all", "All", P.length], ...types.map(t => [t, typeLabel(t, true), P.filter(p => p.type === t).length])];
      filters.innerHTML = opts.map(([k, l, n], i) =>
        `<button class="chip" type="button" data-filter="${esc(k)}" aria-pressed="${i === 0}">${esc(l)}<span class="count">${n}</span></button>`).join("");
      filters.addEventListener("click", e => {
        const b = e.target.closest(".chip"); if (!b) return;
        $$(".chip", filters).forEach(c => c.setAttribute("aria-pressed", String(c === b)));
        const f = b.dataset.filter;
        $$(".card", grid).forEach(c => (c.hidden = f !== "all" && c.dataset.type !== f));
      });
    }
    loops(grid);
    reveal($$(".card", grid));
    about();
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

    let media = "";
    if (p.type === "motion" || hasVideo(p.video)) {
      if (hasVideo(p.video)) media += videoEmbed(p.video, p.title);
      else { const r = ratioOf(p.video); media += `<div class="embed${r.h > r.w ? " vertical" : ""}" style="aspect-ratio:${r.w}/${r.h}">${ph(p.slug, p.colors, "Add your video in the editor")}</div>`; }
    }
    const images = (p.images || []).filter(Boolean);
    if (images.length) {
      const gallery = images.length > 2;
      if (gallery) media += `<div class="p-gallery">`;
      media += images.map((src, n) => `<button class="zoom" type="button" data-src="${esc(src)}" aria-label="View image ${n + 1} full size">
        <img src="${esc(src)}" alt="${esc(p.title)}${images.length > 1 ? ` (image ${n + 1})` : ""}"${n ? ' loading="lazy"' : ""} decoding="async"${gallery ? ' onload="if(this.naturalWidth>this.naturalHeight*1.5)this.parentNode.classList.add(\'wide\')"' : ""}></button>`).join("");
      if (gallery) media += `</div>`;
    } else if (p.type !== "motion") {
      media += `<div class="ph-box">${ph(p.slug, p.colors, "Add your image in the editor")}</div>`;
    }

    const desc = paras(p.description).map(t => `<p>${esc(t)}</p>`).join("");

    const ba = p.beforeAfter && (p.beforeAfter.before || p.beforeAfter.after) ? p.beforeAfter : null;
    const baHtml = ba ? `<section class="p-section"><h2>Before / after</h2><figure>
      <div class="ba" style="aspect-ratio:${esc(ba.ratio || "4/3")}">
        <div class="ba-layer">${img(ba.after, "After", p.slug, p.colors)}</div>
        <div class="ba-layer ba-before">${ba.before ? img(ba.before, "Before") : ph(p.slug, p.colors, "", "is-before")}</div>
        <div class="ba-line" aria-hidden="true"><span></span></div>
        <span class="ba-tag l">Before</span><span class="ba-tag r">After</span>
        <input type="range" min="0" max="100" value="50" aria-label="Drag to compare before and after">
      </div>${ba.caption ? `<figcaption>${esc(ba.caption)}</figcaption>` : ""}</figure></section>` : "";

    const steps = (p.process || []).filter(s => s && (s.src || s.caption));
    const proc = steps.length ? `<section class="p-section"><h2>Process</h2><div class="process">${steps.map((s, n) => `<figure>${
      s.src ? `<button class="zoom" type="button" data-src="${esc(s.src)}" aria-label="View process image full size"><img src="${esc(s.src)}" alt="${esc(s.caption || "Process shot")}" loading="lazy" decoding="async"></button>`
            : `<div class="ph-box">${ph(p.slug + n, p.colors, "Process shot")}</div>`
    }${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ""}</figure>`).join("")}</div></section>` : "";

    const prev = P[(i - 1 + P.length) % P.length], next = P[(i + 1) % P.length];
    const pager = P.length > 1 ? `<nav class="pager" aria-label="More projects">
      <a href="project.html?p=${encodeURIComponent(prev.slug)}"><small>← Previous</small><strong>${esc(prev.title)}</strong></a>
      <a class="next" href="project.html?p=${encodeURIComponent(next.slug)}"><small>Next →</small><strong>${esc(next.title)}</strong></a></nav>` : "";

    root.innerHTML = `
      <a class="back" href="./#work">← All work</a>
      <header class="p-head">
        <span class="badge static">${p.type === "motion" ? '<i class="play" aria-hidden="true"></i>' : ""}${esc(typeLabel(p.type))}</span>
        <h1 class="p-title">${esc(p.title)}</h1>
        <dl class="meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      </header>
      <div class="p-media">${media}</div>
      ${desc ? `<div class="p-text">${desc}</div>` : ""}
      ${baHtml}${proc}${pager}`;

    $$(".ba", root).forEach(b => {
      const r = $("input", b);
      const set = () => b.style.setProperty("--pos", r.value + "%");
      r.addEventListener("input", set); set();
    });
    root.addEventListener("click", e => {
      const z = e.target.closest(".zoom");
      if (z) openModal(`<img src="${esc(z.dataset.src)}" alt="">`, "is-image");
    });
  }

  fillSite();
  header();
  const page = document.body.dataset.page;
  if (page === "home") home();
  else if (page === "project") project();
})();
