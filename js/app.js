(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const ICONS = {
    github: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.55v-2.16c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.24 3.33.95.1-.74.4-1.24.73-1.53-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a11 11 0 015.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.66.8.55A11.51 11.51 0 0023.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>`,
    linkedin: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M19 3A2 2 0 0121 5v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14zM8.34 17v-7H6v7h2.34zM7.17 8.95a1.36 1.36 0 100-2.72 1.36 1.36 0 000 2.72zM18 17v-3.8c0-2.04-1.09-2.99-2.54-2.99a2.2 2.2 0 00-1.99 1.09V10h-2.34v7h2.34v-3.7c0-.98.19-1.93 1.4-1.93 1.2 0 1.22 1.12 1.22 1.99V17H18z"/></svg>`,
    unstop: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M5.5 4.5v7.8a6.5 6.5 0 0013 0V4.5h-3v7.6a3.5 3.5 0 01-7 0V4.5h-3z"/><circle cx="18.2" cy="18.2" r="2"/></svg>`,
    telegram: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M21.9 3.6L2.4 11.1c-1.3.5-1.3 1.3-.2 1.6l5 1.6 11.6-7.3c.5-.3 1-.1.6.2L9.9 15.8l-.4 5.2c.5 0 .8-.2 1.1-.5l2.6-2.5 5.4 4c1 .5 1.7.3 1.9-.9l3.5-16.5c.3-1.4-.5-2-2.1-1z"/></svg>`,
    leetcode: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3L6 12a3 3 0 000 4.2l4.2 4.2a3 3 0 004.2 0l2.8-2.8M10 14h9"/></svg>`,
    x: `<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M18.2 2.2h3.4l-7.4 8.5L23 22h-6.8l-5.3-7L4.8 22H1.4l7.9-9L1 2.2h7l4.8 6.4 5.4-6.4zm-1.2 17.8h1.9L7 4.1H5l12 15.9z"/></svg>`,
    discord: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M20.3 4.4A19.8 19.8 0 0015.4 3l-.6 1.2a18 18 0 00-5.6 0L8.6 3a19.8 19.8 0 00-4.9 1.5C.6 9.1-.2 13.7.2 18.2a20 20 0 006 3l1.3-2.1a13 13 0 01-2-1l.5-.4a14 14 0 0012 0l.5.4a13 13 0 01-2 1l1.3 2.1a20 20 0 006-3c.5-5.2-.8-9.7-3.5-13.8zM8 15.3c-1.2 0-2.1-1.1-2.1-2.4S6.8 10.5 8 10.5s2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4zm8 0c-1.2 0-2.1-1.1-2.1-2.4s1-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4z"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="M2.5 5.5L12 13l9.5-7.5"/></svg>`,
  };

  let state = { data: null, ghRepos: {}, projFilter: "All", certFilter: "All", lbItems: [], lbIdx: 0 };

  function showToast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast._tm);
    showToast._tm = setTimeout(() => t.classList.remove("show"), 2600);
  }

  // Theme
  const savedTheme = localStorage.getItem("sr-theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  $("#theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("sr-theme", next);
  });

  // Mobile nav
  const navLinks = $("#nav-links");
  $("#mobile-menu-btn").addEventListener("click", () => navLinks.classList.toggle("open"));
  $$("#nav-links a").forEach((a) => a.addEventListener("click", () => navLinks.classList.remove("open")));

  // Scroll progress + header + active nav spy
  const header = $("#site-header"), prog = $("#scroll-progress");
  const sections = ["work", "credentials", "gallery", "about", "connect"].map((id) => $("#" + id)).filter(Boolean);
  function onScroll() {
    const y = window.scrollY;
    header.classList.toggle("scrolled", y > 24);
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    prog.style.transform = `scaleX(${Math.min(1, y / max)})`;
    let activeId = "";
    for (const sec of sections) {
      if (y + 180 >= sec.offsetTop) activeId = sec.id;
    }
    $$("#nav-links a").forEach((a) => a.classList.toggle("active", a.getAttribute("data-nav") === activeId));
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Reveal observer
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); revealObs.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  const watchReveals = (root = document) => $$(".reveal:not(.in)", root).forEach((el) => revealObs.observe(el));

  // Desktop-only pointer enhancements (cursor + spotlight + 3D micro-tilt + magnetic buttons)
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (finePointer && !reducedMotion) {
    document.body.classList.add("has-cursor");
    const dot = $("#cursor-dot"), ring = $("#cursor-ring"), lbl = $("#cursor-label");
    let tx = -100, ty = -100, rx = -100, ry = -100;
    window.addEventListener("mousemove", (e) => {
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = `translate(${tx}px, ${ty}px)`;
      const spot = e.target.closest(".spotlight");
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
        spot.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
      const interactive = e.target.closest("a, button, [data-cursor]");
      const cursorText = interactive?.getAttribute("data-cursor") || "";
      if (cursorText) {
        lbl.textContent = cursorText;
        ring.classList.add("is-label");
        ring.classList.remove("is-hover");
      } else if (interactive) {
        ring.classList.add("is-hover");
        ring.classList.remove("is-label");
      } else {
        ring.classList.remove("is-hover", "is-label");
      }
    }, { passive: true });
    function tick() {
      rx += (tx - rx) * 0.16;
      ry += (ty - ry) * 0.16;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    // Subtle damped 3D tilt + magnetic button pull
    document.addEventListener("mousemove", (e) => {
      const card = e.target.closest(".tilt");
      if (card) {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-py * 4.5).toFixed(2)}deg) rotateY(${(px * 4.5).toFixed(2)}deg) translateY(-2px)`;
      }
      const mag = e.target.closest(".magnetic");
      if (mag) {
        const r = mag.getBoundingClientRect();
        const dx = ((e.clientX - r.left) / r.width - 0.5) * 10;
        const dy = ((e.clientY - r.top) / r.height - 0.5) * 8;
        mag.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      }
    }, { passive: true });
    document.addEventListener("mouseout", (e) => {
      const card = e.target.closest?.(".tilt");
      if (card && !card.contains(e.relatedTarget)) card.style.transform = "";
      const mag = e.target.closest?.(".magnetic");
      if (mag && !mag.contains(e.relatedTarget)) mag.style.transform = "";
    });

    // Subtle sparse constellation canvas on hero (desktop ONLY — 0% mobile CPU!)
    initHeroCanvas();
  }

  function initHeroCanvas() {
    const canvas = $("#hero-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0, h = 0, pts = [], mx = -999, my = -999, active = true;
    function resize() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(44, Math.max(22, Math.floor((w * h) / 28000)));
      pts = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
      }));
    }
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", (e) => { const r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }, { passive: true });
    document.addEventListener("visibilitychange", () => { active = !document.hidden; });
    function frame() {
      if (active) {
        ctx.clearRect(0, 0, w, h);
        const light = document.documentElement.getAttribute("data-theme") === "light";
        const base = light ? "15,23,42" : "148,163,184";
        const acc = light ? "2,132,199" : "56,189,248";
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
          const dm = Math.hypot(p.x - mx, p.y - my);
          ctx.fillStyle = dm < 150 ? `rgba(${acc},0.65)` : `rgba(${base},0.28)`;
          ctx.beginPath(); ctx.arc(p.x, p.y, dm < 150 ? 2.1 : 1.4, 0, Math.PI * 2); ctx.fill();
          for (let j = i + 1; j < pts.length; j++) {
            const q = pts[j], d = Math.hypot(p.x - q.x, p.y - q.y);
            if (d < 130) {
              ctx.strokeStyle = `rgba(${dm < 150 ? acc : base},${(1 - d / 130) * (dm < 150 ? 0.24 : 0.1)})`;
              ctx.lineWidth = 0.8;
              ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
            }
          }
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function renderProfile(p) {
    $("#hero-name").textContent = p.name;
    $("#hero-role").textContent = p.role;
    $("#hero-tagline").textContent = p.tagline;
    $("#hero-college").textContent = p.college;
    $("#hero-degree").textContent = p.degree;
    $("#hero-availability").textContent = p.availability;
    $("#hero-gh-handle").textContent = `@${p.githubUsername}`;
    $("#hero-avatar").src = p.avatar || "assets/avatar-placeholder.svg";
    $("#footer-year").textContent = String(new Date().getFullYear());
    $("#copy-email-btn").addEventListener("click", () => {
      navigator.clipboard?.writeText(p.email).then(() => showToast("Email copied to clipboard.")).catch(() => { window.location.href = `mailto:${p.email}`; });
    });

    $("#about-copy").innerHTML = `<p class="mono-label" style="margin-bottom:14px;">OVERVIEW</p>` + p.about.map((x) => `<p>${esc(x)}</p>`).join("");
    $("#stack-grid").innerHTML = p.stack.map((g) => `<div class="stack-group"><h4>${esc(g.group)}</h4><div class="chips">${g.items.map((i) => `<span class="chip">${esc(i)}</span>`).join("")}</div></div>`).join("");
    $("#timeline-list").innerHTML = p.timeline.map((t) => `<li><div class="tl-period">${esc(t.period)}</div><div class="tl-title">${esc(t.title)}</div><div class="tl-detail">${esc(t.detail)}</div></li>`).join("");
    $("#socials-grid").innerHTML = p.socials.map((s) => `
      <a class="social-tile" href="${esc(s.url)}" ${s.url.startsWith("http") ? 'target="_blank" rel="noopener"' : ""} data-cursor="OPEN">
        <span class="social-ico">${ICONS[s.icon] || ICONS.github}</span>
        <span class="social-meta"><strong>${esc(s.label)}</strong><span>${esc(s.handle)}</span></span>
      </a>`).join("");
  }

  function renderFilterBar(el, options, current, onPick) {
    el.innerHTML = options.map((o) => `<button type="button" class="filter-btn ${o === current ? "active" : ""}" data-val="${esc(o)}">${esc(o)}</button>`).join("");
    $$(".filter-btn", el).forEach((b) => b.addEventListener("click", () => onPick(b.getAttribute("data-val"))));
  }

  function renderProjects() {
    const projs = state.data.projects || [];
    const cats = ["All", ...new Set(projs.map((p) => p.category).filter(Boolean))];
    renderFilterBar($("#project-filters"), cats, state.projFilter, (v) => { state.projFilter = v; renderProjects(); });
    const list = state.projFilter === "All" ? projs : projs.filter((p) => p.category === state.projFilter);
    $("#metric-projects").textContent = String(projs.length);
    $("#projects-grid").innerHTML = list.map((p, idx) => {
      const gh = state.ghRepos[(p.repoName || "").toLowerCase()];
      const meta = gh ? `${gh.stargazers_count} ★ · ${gh.language || "Code"}` : esc(p.category);
      const isFeat = p.featured && state.projFilter === "All";
      return `
        <article class="proj-card spotlight tilt reveal ${isFeat ? "featured" : ""}" style="--delay:${Math.min(idx * 60, 220)}ms" data-proj-id="${esc(p.id)}" data-cursor="VIEW">
          <div class="proj-cover"><img src="${esc(p.cover || "assets/covers/xovix.svg")}" alt="${esc(p.title)}" loading="lazy" /></div>
          <div class="proj-body">
            <div class="proj-top"><span class="mono-tag">${esc(p.badge || p.category)}</span><span class="repo-meta">${esc(p.year || "")} · ${meta}</span></div>
            <h3 class="proj-title">${esc(p.title)}</h3>
            <p class="proj-summary">${esc(p.summary)}</p>
            <div class="chips">${(p.stack || []).slice(0, isFeat ? 6 : 4).map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
            <div class="proj-foot">
              <div class="proj-links">
                ${p.liveUrl ? `<a href="${esc(p.liveUrl)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Live Demo ↗</a>` : ""}
                ${p.repoUrl ? `<a href="${esc(p.repoUrl)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Source ↗</a>` : ""}
              </div>
              <span class="repo-meta">Details →</span>
            </div>
          </div>
        </article>`;
    }).join("");
    $$("[data-proj-id]").forEach((card) => card.addEventListener("click", () => openProjectModal(card.getAttribute("data-proj-id"))));
    watchReveals($("#projects-grid"));
  }

  function openProjectModal(id) {
    const p = (state.data.projects || []).find((x) => x.id === id);
    if (!p) return;
    $("#pm-img").src = p.cover || "assets/covers/xovix.svg";
    $("#pm-img").alt = p.title;
    $("#pm-badge").textContent = p.badge || p.category;
    $("#pm-year").textContent = p.year || "";
    $("#pm-title").textContent = p.title;
    $("#pm-summary").textContent = p.summary;
    $("#pm-highlights").innerHTML = (p.highlights || []).map((h) => `<li>${esc(h)}</li>`).join("");
    $("#pm-stack").innerHTML = (p.stack || []).map((s) => `<span class="chip">${esc(s)}</span>`).join("");
    $("#pm-actions").innerHTML = [
      p.liveUrl ? `<a class="btn btn-primary" href="${esc(p.liveUrl)}" target="_blank" rel="noopener">Open Live Demo ↗</a>` : "",
      p.repoUrl ? `<a class="btn btn-ghost" href="${esc(p.repoUrl)}" target="_blank" rel="noopener">View Repository ↗</a>` : "",
    ].join("");
    const m = $("#project-modal");
    m.hidden = false; m.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function renderCerts() {
    const certs = state.data.certificates || [];
    $("#metric-certs").textContent = String(certs.length);
    const cats = ["All", "Hackathons", "Courses", "Awards"];
    renderFilterBar($("#cert-filters"), cats, state.certFilter, (v) => { state.certFilter = v; renderCerts(); });
    const list = state.certFilter === "All" ? certs : certs.filter((c) => c.category === state.certFilter);
    const grid = $("#certs-grid");
    if (!list.length) {
      grid.innerHTML = `
        <div class="empty-state reveal">
          <span class="mono-tag">${state.certFilter === "All" ? "READY FOR UPLOADS" : esc(state.certFilter.toUpperCase())}</span>
          <strong>No certificates uploaded yet</strong>
          <p>Drop your hackathon, course, or award certificates (image or PDF) using the built-in Studio — they appear right here with full-screen zoom.</p>
          <a href="admin.html" class="btn btn-primary">Open Upload Studio →</a>
        </div>`;
      watchReveals(grid);
      return;
    }
    grid.innerHTML = list.map((c, idx) => {
      const isPdf = (c.file || "").toLowerCase().endsWith(".pdf");
      const media = isPdf
        ? `<div class="pdf-tile"><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 15h8M8 11h3"/></svg><span>PDF CERTIFICATE</span></div>`
        : `<img src="${esc(c.file)}" alt="${esc(c.title)}" loading="lazy" />`;
      return `
        <article class="cert-card spotlight tilt reveal" style="--delay:${Math.min(idx * 55, 220)}ms" data-cert-idx="${idx}" data-cursor="ZOOM">
          <div class="cert-media">${media}</div>
          <div class="cert-body">
            <div class="proj-top"><span class="mono-tag">${esc(c.category)}</span><span class="repo-meta">${esc(c.date)}</span></div>
            <h3 class="cert-title">${esc(c.title)}</h3>
            <p class="cert-sub">${esc(c.issuer)}${c.note ? " · " + esc(c.note) : ""}</p>
          </div>
        </article>`;
    }).join("");
    $$("[data-cert-idx]", grid).forEach((el) => el.addEventListener("click", () => {
      const items = list.map((c) => ({ title: c.title, tag: c.category, sub: `${c.issuer} · ${c.date}${c.note ? " — " + c.note : ""}`, src: c.file, verifyUrl: c.verifyUrl }));
      openLightbox(items, Number(el.getAttribute("data-cert-idx")));
    }));
    watchReveals(grid);
  }

  function renderGallery() {
    const photos = state.data.gallery || [];
    const grid = $("#gallery-grid");
    if (!photos.length) {
      grid.innerHTML = `
        <div class="empty-state reveal">
          <span class="mono-tag">PHOTO WALL</span>
          <strong>Add event &amp; project snapshots</strong>
          <p>Upload hackathon team photos, demo days, or workspace shots anytime via the Studio — automatically optimized for mobile and desktop.</p>
          <a href="admin.html#gallery" class="btn btn-ghost">Upload Photos →</a>
        </div>`;
      watchReveals(grid);
      return;
    }
    grid.innerHTML = photos.map((g, idx) => `
      <figure class="gal-card reveal" style="--delay:${Math.min(idx * 55, 220)}ms" data-gal-idx="${idx}" data-cursor="ZOOM">
        <img src="${esc(g.file)}" alt="${esc(g.caption)}" loading="lazy" />
        <figcaption class="gal-cap"><strong>${esc(g.caption)}</strong><span>${esc(g.meta || "")}</span></figcaption>
      </figure>`).join("");
    $$("[data-gal-idx]", grid).forEach((el) => el.addEventListener("click", () => {
      const items = photos.map((g) => ({ title: g.caption, tag: "MOMENT", sub: g.meta || "", src: g.file }));
      openLightbox(items, Number(el.getAttribute("data-gal-idx")));
    }));
    watchReveals(grid);
  }

  function openLightbox(items, idx) {
    state.lbItems = items; state.lbIdx = idx;
    updateLightbox();
    const m = $("#lightbox-modal");
    m.hidden = false; m.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function updateLightbox() {
    const item = state.lbItems[state.lbIdx];
    if (!item) return;
    const isPdf = (item.src || "").toLowerCase().endsWith(".pdf");
    $("#lb-media").innerHTML = isPdf ? `<iframe src="${esc(item.src)}" title="${esc(item.title)}"></iframe>` : `<img src="${esc(item.src)}" alt="${esc(item.title)}" />`;
    $("#lb-title").textContent = item.title;
    $("#lb-tag").textContent = item.tag || "";
    $("#lb-sub").textContent = item.sub || "";
    $("#lb-links").innerHTML = [
      item.verifyUrl ? `<a href="${esc(item.verifyUrl)}" target="_blank" rel="noopener">Verify Credential ↗</a>` : "",
      `<a href="${esc(item.src)}" target="_blank" rel="noopener">Open Original ↗</a>`,
    ].join("");
    const multi = state.lbItems.length > 1;
    $("#lb-prev").style.display = multi ? "grid" : "none";
    $("#lb-next").style.display = multi ? "grid" : "none";
  }
  function closeAllModals() {
    $$(".modal").forEach((m) => { m.hidden = true; m.setAttribute("aria-hidden", "true"); });
    document.body.style.overflow = "";
  }
  $$("[data-close-modal]").forEach((el) => el.addEventListener("click", closeAllModals));
  $("#lb-prev").addEventListener("click", () => { state.lbIdx = (state.lbIdx - 1 + state.lbItems.length) % state.lbItems.length; updateLightbox(); });
  $("#lb-next").addEventListener("click", () => { state.lbIdx = (state.lbIdx + 1) % state.lbItems.length; updateLightbox(); });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllModals();
    if (!$("#lightbox-modal").hidden && state.lbItems.length > 1) {
      if (e.key === "ArrowLeft") $("#lb-prev").click();
      if (e.key === "ArrowRight") $("#lb-next").click();
    }
  });

  async function init() {
    try {
      const r = await fetch("data/content.json?t=" + Date.now());
      state.data = await r.json();
    } catch (err) {
      showToast("Could not load data/content.json");
      return;
    }
    renderProfile(state.data.profile);
    renderProjects();
    renderCerts();
    renderGallery();
    watchReveals();

    // Non-blocking GitHub live enrichment (stars, public repo count)
    const user = state.data.profile?.githubUsername;
    if (user) {
      fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100`)
        .then((r) => (r.ok ? r.json() : []))
        .then((repos) => {
          if (!Array.isArray(repos)) return;
          const own = repos.filter((x) => !x.fork);
          $("#metric-repos").textContent = String(own.length);
          repos.forEach((x) => { state.ghRepos[String(x.name || "").toLowerCase()] = x; });
          renderProjects();
        })
        .catch(() => {});
    }
  }
  init();
})();
