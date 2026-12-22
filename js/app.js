(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => {
    const s = String(u || "").trim();
    if (!s) return "";
    if (/^https?:\/\/|^mailto:/i.test(s)) return s;
    if (/^(assets|uploads|data)\/[a-zA-Z0-9._\-/%]+$/i.test(s)) return s;
    return "";
  };

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

  const BP_STAGES = [
    { tag: "STAGE 01 // DECOMPOSITION", text: "Start with first principles: map the real user workflow, edge cases, hardware limits, and security boundaries before touching implementation." },
    { tag: "STAGE 02 // ARCHITECTURE", text: "Design clean interfaces, explicit state machines, recovery strategies, and data schemas so components compose reliably under failure." },
    { tag: "STAGE 03 // IMPLEMENTATION", text: "Write crisp, lean code across Python, C++, JavaScript, and WebGL — prioritizing responsiveness and clear separation of responsibilities." },
    { tag: "STAGE 04 // VERIFICATION", text: "Never confuse a convincing response with working software. Validate real execution paths, DOM states, file outputs, and responsive viewports." },
    { tag: "STAGE 05 // SHIPPING", text: "Document honestly, automate updates cleanly, monitor diagnostics, and iterate based on real-world usage rather than assumptions." },
  ];

  let state = {
    data: null,
    ghRepos: {},
    projFilter: "All",
    compFilter: "All",
    certFilter: "All",
    skillFilter: "All",
    galFilter: "All",
    selectedSkillId: "",
    lbItems: [],
    lbIdx: 0,
    bookOpen: false,
    bookSpread: 0,
    doorsOpen: false,
  };

  function makeAutoCoverSvg(title, cat, year) {
    const safeT = String(title || "BUILD").slice(0, 22).replace(/[<>&"']/g, "");
    const safeC = String(cat || "SYSTEM").slice(0, 18).toUpperCase().replace(/[<>&"']/g, "");
    const safeY = String(year || "2026").slice(0, 8).replace(/[<>&"']/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#070d1c"/><stop offset="100%" stop-color="#11102a"/></linearGradient><linearGradient id="a" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#22d3ee"/><stop offset="100%" stop-color="#8b5cf6"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><rect x="34" y="34" width="732" height="382" rx="14" fill="none" stroke="rgba(148,179,224,0.2)"/><circle cx="640" cy="225" r="115" fill="rgba(59,130,246,0.12)" stroke="rgba(34,211,238,0.25)"/><text x="74" y="102" font-family="monospace" font-size="18" letter-spacing="4" fill="#22d3ee">${safeC} · ${safeY}</text><text x="74" y="232" font-family="Segoe UI,sans-serif" font-weight="800" font-size="56" fill="#f8fafc">${safeT}</text><text x="74" y="284" font-family="monospace" font-size="17" fill="#94a3b8">AUTO-SYNCED BUILD</text><path d="M74 342 H260 M240 326 L260 342 L240 358" fill="none" stroke="url(#a)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function mergeLiveReposIntoProjects(repos) {
    const cfg = state.data?.settings?.autoSync || {};
    if (cfg.enabled === false || !Array.isArray(repos) || !repos.length) return;
    const uname = String(state.data?.profile?.githubUsername || "byshivamraj").toLowerCase();
    const excludes = new Set((cfg.excludeRepos || [uname, `${uname}.github.io`, ".github"]).map((x) => String(x).toLowerCase()));
    const maxArchive = Number(cfg.maxArchive || 20);

    const valid = repos
      .filter((r) => r && !r.fork && !r.archived && !excludes.has(String(r.name || "").toLowerCase()) && !String(r.name || "").startsWith("."))
      .sort((a, b) => String(b.pushed_at || "").localeCompare(String(a.pushed_at || "")));
    if (!valid.length) return;

    const existing = state.data.projects || [];
    const byRepo = {};
    const manualOnly = [];
    existing.forEach((p) => {
      if (p.repoName) byRepo[String(p.repoName).toLowerCase()] = p;
      else manualOnly.push({ ...p, featured: false });
    });

    const pretty = (nm) => {
      const s = String(nm || "").replace(/[_-]+/g, " ").trim();
      return s.toUpperCase() === s && s.length <= 8 ? s : s.replace(/\b\w/g, (m) => m.toUpperCase());
    };

    const merged = valid.slice(0, maxArchive + 1).map((r, idx) => {
      const rname = String(r.name || "");
      const cur = byRepo[rname.toLowerCase()];
      const pushed = String(r.pushed_at || "");
      const year = pushed.slice(0, 4) || String(new Date().getFullYear());
      const isLatest = idx === 0;
      if (cur) {
        return {
          ...cur,
          featured: isLatest,
          badge: isLatest ? "Latest Build" : (cur.badge === "Latest Build" ? "Archive Build" : (cur.badge || "Archive Build")),
          pushedAt: pushed,
          stars: r.stargazers_count || 0,
          primaryLanguage: r.language || cur.primaryLanguage || "",
          liveUrl: cur.liveUrl || r.homepage || "",
        };
      }
      const lang = r.language || "";
      const topics = Array.isArray(r.topics) ? r.topics : [];
      return {
        id: rname.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        title: pretty(rname),
        badge: isLatest ? "Latest Build" : "Archive Build",
        category: topics.some((t) => /ai|ml/i.test(t)) ? "AI & Systems" : (lang || "Software"),
        year,
        featured: isLatest,
        published: true,
        autoSynced: true,
        repoName: rname,
        pushedAt: pushed,
        stars: r.stargazers_count || 0,
        primaryLanguage: lang,
        summary: r.description || `${pretty(rname)} — recently shipped software build.`,
        highlights: [lang ? `Primary language: ${lang}.` : "Software engineering build.", `Automatically detected from latest update (${pushed.slice(0, 10)}).`],
        stack: [lang, ...topics.slice(0, 4)].filter(Boolean),
        cover: "",
        screenshots: [],
        repoUrl: r.html_url || "",
        liveUrl: r.homepage || "",
      };
    });

    state.data.projects = [...merged, ...manualOnly];
    const badge = $("#auto-sync-badge");
    if (badge) badge.innerHTML = `<i></i>SYNCED · ${valid.length} BUILDS`;
  }

  // Split Hero Display letters for crisp scan reveal
  $$("[data-split-chars]").forEach((row, rIdx) => {
    const text = row.getAttribute("data-split-chars") || row.textContent;
    row.innerHTML = text.split("").map((ch, i) =>
      `<span class="ch" style="--cd:${rIdx * 130 + i * 42}ms">${ch === " " ? "&nbsp;" : esc(ch)}</span>`
    ).join("");
  });

  // 1. Sleek Non-blocking Loader Curtain (~540ms)
  function runLoader(onDone) {
    const pre = $("#preloader"), arc = $("#loader-arc"), pct = $("#preloader-pct");
    if (!pre || reducedMotion) {
      document.body.classList.remove("is-loading");
      document.body.classList.add("is-ready");
      pre?.remove();
      onDone && onDone();
      return;
    }
    const t0 = performance.now(), dur = 540, circ = 326.7;
    function frame(now) {
      const k = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - k, 3);
      if (arc) arc.style.strokeDashoffset = String(circ * (1 - ease));
      if (pct) pct.textContent = String(Math.round(ease * 100)).padStart(2, "0");
      if (k < 1) requestAnimationFrame(frame);
      else {
        pre.classList.add("is-done");
        document.body.classList.remove("is-loading");
        setTimeout(() => document.body.classList.add("is-ready"), 110);
        setTimeout(() => pre.remove(), 820);
        onDone && onDone();
      }
    }
    requestAnimationFrame(frame);
  }

  function showToast(msg) {
    const t = $("#toast"); if (!t) return;
    t.textContent = msg; t.classList.add("show");
    clearTimeout(showToast._tm);
    showToast._tm = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function animateCounter(el, target) {
    if (!el) return;
    const end = Number(target) || 0;
    if (reducedMotion || end === 0) { el.textContent = String(end); return; }
    const t0 = performance.now(), dur = 680;
    function tick(now) {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = String(Math.round((1 - Math.pow(1 - k, 3)) * end));
      if (k < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // Theme Toggle
  function applyTheme(t) {
    const mode = t === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", mode);
  }
  applyTheme(localStorage.getItem("sr-theme") || "dark");
  $("#theme-toggle")?.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem("sr-theme", next);
  });

  // Mobile Architectural Drawer
  const drawer = $("#mobile-drawer");
  const openDrawer = () => {
    if (!drawer) return;
    drawer.hidden = false; drawer.setAttribute("aria-hidden", "false");
    $("#mobile-menu-btn")?.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  };
  const closeDrawer = () => {
    if (!drawer) return;
    drawer.hidden = true; drawer.setAttribute("aria-hidden", "true");
    $("#mobile-menu-btn")?.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  };
  $("#mobile-menu-btn")?.addEventListener("click", openDrawer);
  $("#mobile-drawer-close")?.addEventListener("click", closeDrawer);
  $$("#mobile-drawer a").forEach((a) => a.addEventListener("click", closeDrawer));

  // Sliding Filter Bar Helper
  function renderFilterBar(el, options, current, onPick) {
    if (!el) return;
    el.innerHTML = `<span class="filter-indicator" aria-hidden="true"></span>` +
      options.map((o) => `<button type="button" role="tab" aria-selected="${o === current}" class="filter-btn ${o === current ? "active" : ""}" data-val="${esc(o)}">${esc(o)}</button>`).join("");
    const ind = $(".filter-indicator", el);
    const moveTo = (btn) => {
      if (!ind || !btn) return;
      ind.style.width = btn.offsetWidth + "px";
      ind.style.transform = `translateX(${btn.offsetLeft - 4}px)`;
    };
    requestAnimationFrame(() => moveTo($(".filter-btn.active", el)));
    $$(".filter-btn", el).forEach((b) => b.addEventListener("click", () => {
      $$(".filter-btn", el).forEach((x) => { x.classList.remove("active"); x.setAttribute("aria-selected", "false"); });
      b.classList.add("active"); b.setAttribute("aria-selected", "true");
      moveTo(b);
      onPick(b.getAttribute("data-val"));
    }));
  }

  // Reveal Observer (low threshold so tall sections reveal reliably on fast scroll or anchor jumps)
  const fxObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); fxObs.unobserve(e.target); }
    });
  }, { threshold: 0.04, rootMargin: "0px 0px -24px 0px" });
  const observeFX = (root = document) => {
    $$(".fx-reveal:not(.in), .work-panel:not(.in), .cert-card:not(.in), .lab-card:not(.in), .gal-card:not(.in), .blueprint-panel:not(.in)", root)
      .forEach((el) => fxObs.observe(el));
  };

  // Engineering Blueprint Stage Switcher
  $$("#bp-stages .bp-node").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-bp") || 0);
      const st = BP_STAGES[idx] || BP_STAGES[0];
      $$("#bp-stages .bp-node").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", String(on));
      });
      $("#bp-detail-tag").textContent = st.tag;
      $("#bp-detail-text").textContent = st.text;
    });
  });

  // Scroll Sync: Progress, Sliding Nav Pill, Vertical Chapter Arrow, Timeline Beam
  function updateScrollSync() {
    const y = window.scrollY, vh = window.innerHeight;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    const pct = Math.min(1, Math.max(0, y / max));

    $("#site-header")?.classList.toggle("scrolled", y > 24);
    if ($("#scroll-progress")) $("#scroll-progress").style.transform = `scaleX(${pct.toFixed(4)})`;
    if ($("#rail-pct")) $("#rail-pct").textContent = `${String(Math.round(pct * 100)).padStart(2, "0")}%`;

    const railArrow = $("#rail-arrow"), railTrack = $(".rail-arrow-track");
    if (railArrow && railTrack) {
      const travel = Math.max(0, railTrack.clientHeight - 16);
      railArrow.style.transform = `translateY(${(pct * travel).toFixed(1)}px)`;
    }

    const sectionNodes = $$(".section-node").filter((s) => !s.hidden);
    let activeSec = sectionNodes[0];
    for (const s of sectionNodes) if (y + vh * 0.36 >= s.offsetTop) activeSec = s;
    const activeId = activeSec?.id || "hero";
    if ($("#nav-chapter-readout") && activeSec) {
      $("#nav-chapter-readout").textContent = activeSec.getAttribute("data-label") || "01 // HOME";
    }

    let activeLink = null;
    $$("#nav-links a[data-nav]").forEach((a) => {
      const isAct = a.getAttribute("data-nav") === activeId;
      a.classList.toggle("active", isAct);
      if (isAct) activeLink = a;
    });
    const navInd = $("#nav-indicator");
    if (navInd) {
      if (activeLink && window.innerWidth > 1024) {
        navInd.style.opacity = "1";
        navInd.style.width = activeLink.offsetWidth + "px";
        navInd.style.transform = `translateX(${activeLink.offsetLeft - 4}px)`;
      } else {
        navInd.style.opacity = "0";
      }
    }
    $$("#chapter-rail a").forEach((c) => c.classList.toggle("active", c.getAttribute("data-ch") === activeId));

    // Force-reveal any block already scrolled past or inside viewport (anchor jumps!)
    $$(".fx-reveal:not(.in), .work-panel:not(.in), .archive-card:not(.in), .cert-card:not(.in), .lab-card:not(.in), .gal-card:not(.in), .blueprint-panel:not(.in)").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.96 && r.bottom > 0) el.classList.add("in");
    });

    // Glowing Circuit Timeline
    const tlList = $("#timeline-list"), tlBeam = $("#timeline-beam"), tlHead = $("#timeline-head");
    if (tlList && tlBeam) {
      const rect = tlList.getBoundingClientRect();
      const reached = Math.max(0, Math.min(rect.height, vh * 0.72 - rect.top));
      const frac = rect.height > 0 ? reached / rect.height : 0;
      tlBeam.style.transform = `scaleY(${frac.toFixed(3)})`;
      if (tlHead) tlHead.style.transform = `translate(-50%, ${Math.max(0, reached - 10).toFixed(1)}px)`;
      $$("li", tlList).forEach((li) => li.classList.toggle("lit", li.getBoundingClientRect().top < vh * 0.78));
    }
  }
  window.addEventListener("scroll", updateScrollSync, { passive: true });
  window.addEventListener("resize", () => { updateScrollSync(); drawSkillLinks(); });

  // Desktop Vector Cursor, Magnetic Elements & Topology Schematic Canvas
  function initDesktopPhysics() {
    if (!finePointer || reducedMotion) return;
    document.body.classList.add("has-cursor");
    const dot = $("#cursor-dot"), ring = $("#cursor-ring"), lbl = $("#cursor-label");
    let tx = -120, ty = -120, rx = -120, ry = -120, lastAng = 0;

    window.addEventListener("mousemove", (e) => {
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = `translate(${tx}px, ${ty}px)`;

      const inter = e.target.closest("a, button, [data-cursor]");
      const cText = inter?.getAttribute("data-cursor") || "";
      if (cText) { lbl.textContent = cText; ring.classList.add("is-label"); ring.classList.remove("is-hover"); }
      else if (inter) { ring.classList.add("is-hover"); ring.classList.remove("is-label"); }
      else { ring.classList.remove("is-hover", "is-label"); }

      const mag = e.target.closest(".magnetic");
      if (mag) {
        const r = mag.getBoundingClientRect();
        mag.style.transform = `translate(${(((e.clientX - r.left) / r.width - 0.5) * 12).toFixed(1)}px, ${(((e.clientY - r.top) / r.height - 0.5) * 9).toFixed(1)}px)`;
      }

      const stage = $("#schematic-stage");
      if (stage) {
        const frame = $(".schematic-frame", stage), r = stage.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight) {
          const px = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 380));
          const py = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 380));
          frame.style.transform = `rotateY(${(px * 6).toFixed(2)}deg) rotateX(${(-py * 5).toFixed(2)}deg)`;
          frame.style.setProperty("--sx", `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`);
          frame.style.setProperty("--sy", `${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`);
        }
      }
    }, { passive: true });

    document.addEventListener("mouseout", (e) => {
      const mag = e.target.closest?.(".magnetic");
      if (mag && !mag.contains(e.relatedTarget)) mag.style.transform = "";
    });

    (function cursorLoop() {
      const dx = tx - rx, dy = ty - ry;
      rx += dx * 0.17; ry += dy * 0.17;
      if (Math.hypot(dx, dy) > 1.2) lastAng = Math.atan2(dy, dx);
      const isLbl = ring.classList.contains("is-label");
      ring.style.transform = isLbl
        ? `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`
        : `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px) rotate(${lastAng.toFixed(2)}rad)`;
      requestAnimationFrame(cursorLoop);
    })();
  }

  // Interactive Hero Engineering Topology Graph (lightweight 2D Canvas, real projects & technologies!)
  function initTopologyCanvas() {
    const cv = $("#topology-canvas");
    if (!cv || window.innerWidth <= 620) return;
    const ctx = cv.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0, h = 0, mx = 0.5, my = 0.5, t = 0, running = true;

    const nodes = [
      { id: "core", label: "SHIVAM.CORE", sub: "AI & SYSTEMS", x: 0.5, y: 0.5, r: 26, c: "#22d3ee", hub: true },
      { id: "xovix", label: "XOVIX", sub: "AI AGENT", x: 0.2, y: 0.22, r: 17, c: "#3b82f6" },
      { id: "kernel", label: "KERNEL CORE", sub: "SECURITY", x: 0.8, y: 0.22, r: 17, c: "#8b5cf6" },
      { id: "nasa", label: "NASA JUKEBOX", sub: "WEBGL/AUDIO", x: 0.19, y: 0.78, r: 17, c: "#34d399" },
      { id: "stack", label: "PY · C++ · JS", sub: "FOUNDATION", x: 0.81, y: 0.78, r: 17, c: "#f59e0b" },
      { id: "rt", label: "WEBRTC", sub: "REALTIME", x: 0.5, y: 0.14, r: 12, c: "#22d3ee" },
      { id: "uia", label: "OS AUTOMATION", sub: "CONTROL", x: 0.5, y: 0.87, r: 12, c: "#8b5cf6" },
    ];
    const edges = [
      [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 5], [1, 6], [2, 4], [3, 4],
    ];
    const pulses = edges.map((e, i) => ({ edge: e, u: (i * 0.19) % 1, spd: 0.004 + (i % 3) * 0.0018 }));

    function resize() {
      w = cv.clientWidth; h = cv.clientHeight;
      if (!w || !h) return;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);
    cv.addEventListener("mousemove", (e) => {
      const r = cv.getBoundingClientRect();
      mx = (e.clientX - r.left) / Math.max(1, r.width);
      my = (e.clientY - r.top) / Math.max(1, r.height);
    }, { passive: true });
    document.addEventListener("visibilitychange", () => { running = !document.hidden; });

    function drawArrowOnBezier(x0, y0, cx, cy, x1, y1, u, color) {
      const iu = 1 - u;
      const px = iu * iu * x0 + 2 * iu * u * cx + u * u * x1;
      const py = iu * iu * y0 + 2 * iu * u * cy + u * u * y1;
      const tx = 2 * iu * (cx - x0) + 2 * u * (x1 - cx);
      const ty = 2 * iu * (cy - y0) + 2 * u * (y1 - cy);
      const ang = Math.atan2(ty, tx);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, -3.5); ctx.lineTo(2, 0); ctx.lineTo(-6, 3.5);
      ctx.stroke();
      ctx.restore();
    }

    function loop() {
      requestAnimationFrame(loop);
      if (!running || !w || !h) return;
      t += reducedMotion ? 0 : 0.012;
      ctx.clearRect(0, 0, w, h);

      const light = document.documentElement.getAttribute("data-theme") === "light";
      const ox = (mx - 0.5) * 14, oy = (my - 0.5) * 10;

      // Subtle concentric radar rings
      const gx = w * 0.5 + ox * 0.3, gy = h * 0.5 + oy * 0.3;
      ctx.strokeStyle = light ? "rgba(15,23,42,0.08)" : "rgba(148,179,224,0.09)";
      ctx.lineWidth = 1;
      for (const rad of [62, 114, 162]) {
        ctx.beginPath(); ctx.setLineDash([4, 6]); ctx.arc(gx, gy, rad, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([]);

      const pos = nodes.map((n, i) => ({
        x: n.x * w + ox * (n.hub ? 0.45 : 0.9) + Math.sin(t + i * 1.3) * 3.5,
        y: n.y * h + oy * (n.hub ? 0.45 : 0.9) + Math.cos(t * 0.9 + i) * 3.5,
      }));

      // Draw curved edges & traveling arrow pulses
      edges.forEach(([a, b], idx) => {
        const pa = pos[a], pb = pos[b];
        const cx = (pa.x + pb.x) * 0.5 + (idx % 2 === 0 ? 18 : -18);
        const cy = (pa.y + pb.y) * 0.5 + (idx % 2 === 0 ? -14 : 14);
        ctx.strokeStyle = light ? "rgba(29,78,216,0.22)" : "rgba(148,179,224,0.22)";
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.quadraticCurveTo(cx, cy, pb.x, pb.y); ctx.stroke();
        const pl = pulses[idx];
        pl.u = (pl.u + pl.spd) % 1;
        drawArrowOnBezier(pa.x, pa.y, cx, cy, pb.x, pb.y, pl.u, nodes[b].c);
      });

      // Draw nodes
      nodes.forEach((n, i) => {
        const p = pos[i];
        ctx.fillStyle = light ? "#ffffff" : "#0b1324";
        ctx.strokeStyle = n.c;
        ctx.lineWidth = n.hub ? 2.2 : 1.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = n.c;
        ctx.globalAlpha = 0.22;
        ctx.beginPath(); ctx.arc(p.x, p.y, n.r + 6 + Math.sin(t * 2 + i) * 2, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;

        ctx.fillStyle = light ? "#0b1220" : "#eef2ff";
        ctx.font = n.hub ? "700 10px 'JetBrains Mono', monospace" : "600 9px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText(n.label, p.x, p.y + n.r + 14);
      });
    }
    loop();
  }

  // Normalize Skills from schema v2 OR legacy profile.stack
  function getSkillsList(data) {
    if (Array.isArray(data.skills) && data.skills.length) return data.skills;
    const out = [];
    (data.profile?.stack || []).forEach((g) => {
      (g.items || []).forEach((name, idx) => {
        out.push({ id: `sk-${g.group}-${idx}`, name, category: g.group, description: `Used inside Shivam's ${g.group} stack.`, featured: idx < 2 });
      });
    });
    return out;
  }

  // Normalize Book Pages
  function getBookPages(data) {
    if (Array.isArray(data.bookPages) && data.bookPages.length >= 2) return data.bookPages;
    const p = data.profile || {};
    return [
      { label: "PAGE 01 // ABOUT", title: "Who I", accent: "Am.", body: p.about || [], sign: `— ${p.name || "Shivam Raj"}` },
      { label: "PAGE 02 // MANIFESTO", title: "How I", accent: "Build.", bullets: p.manifesto || ["Ship working systems over slide decks.", "Verify live, kill fake fallbacks."], stamp: "code(); verify(); ship();" },
    ];
  }

  function renderBookPageHtml(pg, idx) {
    if (!pg) return "";
    const num = String(idx + 1).padStart(2, "0");
    const bodyHtml = Array.isArray(pg.body) && pg.body.length
      ? pg.body.map((b) => `<p>${esc(b)}</p>`).join("") : "";
    const bulletsHtml = Array.isArray(pg.bullets) && pg.bullets.length
      ? `<ul class="page-bullets">${pg.bullets.map((b, i) => `<li><b>${String(i + 1).padStart(2, "0")}.</b><span>${esc(b)}</span></li>`).join("")}</ul>` : "";
    return `
      <div class="page-head"><span>${esc(pg.label || `PAGE ${num}`)}</span><span class="page-num">${num}</span></div>
      <h3>${esc(pg.title || "")} <em>${esc(pg.accent || "")}</em></h3>
      ${bodyHtml}
      ${bulletsHtml}
      ${pg.stamp ? `<div class="code-stamp"><code>${esc(pg.stamp)}</code></div>` : ""}
      ${pg.sign ? `<span class="page-sign">${esc(pg.sign)}</span>` : ""}
    `;
  }

  function updateBookUI() {
    const pages = getBookPages(state.data || {});
    const totalSpreads = Math.max(1, Math.ceil(pages.length / 2));
    state.bookSpread = Math.max(0, Math.min(totalSpreads - 1, state.bookSpread));
    const leftIdx = state.bookSpread * 2;
    const rightIdx = leftIdx + 1;
    if ($("#book-left-page")) $("#book-left-page").innerHTML = renderBookPageHtml(pages[leftIdx], leftIdx);
    if ($("#book-right-page")) $("#book-right-page").innerHTML = renderBookPageHtml(pages[rightIdx] || pages[leftIdx], rightIdx < pages.length ? rightIdx : leftIdx);
    $("#book-scene")?.classList.toggle("is-open", state.bookOpen);
    $("#book-cover-wrap")?.setAttribute("aria-expanded", String(state.bookOpen));
    const btnSpan = $("#toggle-book-btn span");
    if (btnSpan) btnSpan.textContent = state.bookOpen ? "Close Book" : "Open Book";
    if ($("#book-page-indicator")) {
      $("#book-page-indicator").textContent = state.bookOpen
        ? `PAGES ${String(leftIdx + 1).padStart(2, "0")}–${String(Math.min(pages.length, rightIdx + 1)).padStart(2, "0")} / ${String(pages.length).padStart(2, "0")}`
        : `COVER // ${String(pages.length).padStart(2, "0")} PAGES`;
    }
    const mob = $("#book-mobile-reader");
    if (mob) {
      mob.innerHTML = pages.map((pg, i) => `<article class="book-mobile-card">${renderBookPageHtml(pg, i)}</article>`).join("");
    }
  }

  $("#book-cover-wrap")?.addEventListener("click", () => { state.bookOpen = !state.bookOpen; updateBookUI(); });
  $("#book-cover-wrap")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); state.bookOpen = !state.bookOpen; updateBookUI(); }
  });
  $("#toggle-book-btn")?.addEventListener("click", () => { state.bookOpen = !state.bookOpen; updateBookUI(); });
  $("#book-next-btn")?.addEventListener("click", () => {
    const pages = getBookPages(state.data || {});
    const total = Math.max(1, Math.ceil(pages.length / 2));
    if (!state.bookOpen) { state.bookOpen = true; state.bookSpread = 0; }
    else state.bookSpread = (state.bookSpread + 1) % total;
    updateBookUI();
  });
  $("#book-prev-btn")?.addEventListener("click", () => {
    const pages = getBookPages(state.data || {});
    const total = Math.max(1, Math.ceil(pages.length / 2));
    if (!state.bookOpen) { state.bookOpen = true; state.bookSpread = total - 1; }
    else if (state.bookSpread === 0) state.bookOpen = false;
    else state.bookSpread -= 1;
    updateBookUI();
  });

  // Blast-Door Skill Vault Toggle
  function setDoorsOpen(open) {
    state.doorsOpen = Boolean(open);
    $("#vault-frame")?.classList.toggle("is-open", state.doorsOpen);
    const btnSpan = $("#toggle-doors-btn span");
    if (btnSpan) btnSpan.textContent = state.doorsOpen ? "Lock Vault" : "Unlock Vault";
    if (state.doorsOpen) setTimeout(drawSkillLinks, 360);
  }
  $("#vault-lock-btn")?.addEventListener("click", () => setDoorsOpen(true));
  $("#toggle-doors-btn")?.addEventListener("click", () => setDoorsOpen(!state.doorsOpen));

  // Auto-open Skill Vault gently once scrolled into view (still manually lockable!)
  let vaultAutoDone = false;
  const vaultObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting && !vaultAutoDone) {
        vaultAutoDone = true;
        setTimeout(() => setDoorsOpen(true), 420);
      }
    });
  }, { threshold: 0.28 });
  if ($("#vault-frame")) vaultObs.observe($("#vault-frame"));

  // Skill Constellation Map + SVG Dynamic Lines
  function drawSkillLinks() {
    const svg = $("#skill-links-svg"), grid = $("#skill-nodes-grid");
    if (!svg || !grid || !state.doorsOpen) return;
    const gr = grid.getBoundingClientRect();
    if (!gr.width || !gr.height) return;
    svg.setAttribute("viewBox", `0 0 ${Math.round(gr.width)} ${Math.round(gr.height)}`);
    const nodes = $$(".skill-node", grid);
    const activeCat = nodes.find((n) => n.getAttribute("data-skill-id") === state.selectedSkillId)?.getAttribute("data-cat") || "";
    const pts = nodes.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - gr.left + r.width / 2, y: r.top - gr.top + r.height / 2, cat: el.getAttribute("data-cat") };
    });
    const lines = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[i].cat === pts[j].cat) {
          const dist = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          if (dist < 240) {
            const hi = activeCat && pts[i].cat === activeCat;
            lines.push(`<line x1="${pts[i].x.toFixed(1)}" y1="${pts[i].y.toFixed(1)}" x2="${pts[j].x.toFixed(1)}" y2="${pts[j].y.toFixed(1)}" stroke="${hi ? "#22d3ee" : "rgba(148,179,224,0.22)"}" stroke-width="${hi ? 1.4 : 0.9}" />`);
          }
        }
      }
    }
    svg.innerHTML = lines.join("");
  }

  function renderSkills(keepBar = false) {
    const all = getSkillsList(state.data || {});
    const cats = ["All", ...new Set(all.map((s) => s.category).filter(Boolean))];
    if (!keepBar) {
      renderFilterBar($("#skill-filters"), cats, state.skillFilter, (v) => { state.skillFilter = v; renderSkills(true); });
    }
    const list = state.skillFilter === "All" ? all : all.filter((s) => s.category === state.skillFilter);
    $("#skill-count-tag").textContent = `${list.length} TECHNOLOGIES`;
    if (!state.selectedSkillId && list[0]) state.selectedSkillId = list[0].id;
    const grid = $("#skill-nodes-grid");
    grid.innerHTML = list.map((s) => `
      <button type="button" class="skill-node ${s.featured ? "is-featured" : ""} ${s.id === state.selectedSkillId ? "active" : ""}" data-skill-id="${esc(s.id)}" data-cat="${esc(s.category)}">
        <i></i><span>${esc(s.name)}</span>
      </button>`).join("");

    const showSkill = (sk) => {
      if (!sk) return;
      $("#si-category").textContent = sk.category.toUpperCase();
      $("#si-name").textContent = sk.name;
      $("#si-desc").textContent = sk.description || `Core technology in ${sk.category}.`;
      const rel = (state.data.projects || []).filter((p) =>
        (p.stack || []).some((t) => t.toLowerCase().includes(sk.name.toLowerCase().split(" ")[0]))
      );
      $("#si-related").innerHTML = rel.length
        ? rel.map((p) => `<a class="mono-tag" href="project.html?id=${encodeURIComponent(p.id)}">${esc(p.title)} ↗</a>`).join("")
        : `<span class="mono-micro">No direct project tag yet</span>`;
    };
    showSkill(list.find((x) => x.id === state.selectedSkillId) || list[0]);

    $$(".skill-node", grid).forEach((btn) => btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-skill-id");
      state.selectedSkillId = id;
      $$(".skill-node", grid).forEach((x) => x.classList.toggle("active", x === btn));
      showSkill(all.find((x) => x.id === id));
      drawSkillLinks();
    }));
    requestAnimationFrame(drawSkillLinks);
  }

  function applySettingsAndOrder(data) {
    const s = data.settings || {};
    if (s.heroKicker) $("#hero-kicker").textContent = s.heroKicker;
    if (s.heroHeadlineTop) $("#hero-hl-top").textContent = s.heroHeadlineTop;
    if (s.heroHeadlineBottom) $("#hero-hl-bottom").textContent = s.heroHeadlineBottom;
    if (s.labHeading) $("#lab-heading").textContent = s.labHeading;
    if (s.connectHeading) $("#connect-heading").textContent = s.connectHeading;
    if (s.connectAccent) $("#connect-accent").textContent = s.connectAccent;
    if (s.footerNote) $("#footer-note").textContent = s.footerNote;

    const root = $("#sections-root");
    const order = Array.isArray(s.sectionOrder) ? s.sectionOrder : [];
    const vis = s.visibleSections || {};
    if (root && order.length) {
      order.forEach((key) => {
        const el = $(`[data-section="${key}"]`, root);
        if (el) root.appendChild(el);
      });
    }
    $$("[data-section]", root || document).forEach((el) => {
      const k = el.getAttribute("data-section");
      if (k in vis && vis[k] === false) el.hidden = true;
    });
  }

  function renderProfile(p) {
    $("#hero-tagline").textContent = p.tagline || "";
    $("#hero-college").textContent = p.college || "";
    $("#hero-availability").textContent = p.availability || "Open to collaborate";
    $("#hero-gh-handle").textContent = `@${p.githubUsername || "byshivamraj"}`;
    $("#hero-gh-link").href = `https://github.com/${encodeURIComponent(p.githubUsername || "byshivamraj")}`;
    $("#hero-avatar").src = safeUrl(p.avatar) || "assets/avatar-placeholder.svg";
    $("#about-degree").textContent = p.degree || "";
    $("#about-college").textContent = p.college || "";
    $("#about-location").textContent = p.location || "";
    $("#about-copy-side").innerHTML = (p.about || []).map((x) => `<p>${esc(x)}</p>`).join("");
    $("#mailto-btn").href = `mailto:${encodeURIComponent(p.email || "")}`;
    $("#copy-email-btn").addEventListener("click", () => {
      navigator.clipboard?.writeText(p.email || "")
        .then(() => { $("#copy-email-label").textContent = "Email Copied ✓"; showToast("Email copied to clipboard."); setTimeout(() => { $("#copy-email-label").textContent = "Copy Email Address"; }, 2200); })
        .catch(() => { window.location.href = `mailto:${p.email}`; });
    });

    $("#timeline-list").innerHTML = (p.timeline || []).map((t) => `
      <li>
        <div class="tl-period">${esc(t.period || t.date || "")}</div>
        <div class="tl-title">${esc(t.title)}</div>
        <div class="tl-detail">${esc(t.detail)}</div>
        ${t.linkedProjectId ? `<a class="tl-link" href="project.html?id=${encodeURIComponent(t.linkedProjectId)}">Inspect Case Study →</a>` : ""}
      </li>`).join("");

    $("#socials-grid").innerHTML = (p.socials || []).map((s) => {
      const u = safeUrl(s.url);
      return `
        <a class="social-tile" href="${esc(u)}" ${u.startsWith("http") ? 'target="_blank" rel="noopener"' : ""} data-cursor="OPEN">
          <span class="social-ico">${ICONS[s.icon] || ICONS.github}</span>
          <span class="social-meta"><strong>${esc(s.label)}</strong><span>${esc(s.handle)}</span></span>
          <span class="arr-diag" aria-hidden="true">↗</span>
        </a>`;
    }).join("");
  }

  function renderProjects(keepBar = false) {
    const projs = (state.data.projects || []).filter((p) => p.published !== false);
    if (!keepBar) {
      const cats = ["All", ...new Set(projs.map((p) => p.category).filter(Boolean))];
      renderFilterBar($("#project-filters"), cats, state.projFilter, (v) => { state.projFilter = v; renderProjects(true); });
    }
    const list = state.projFilter === "All" ? projs : projs.filter((p) => p.category === state.projFilter);
    $("#metric-projects").textContent = String(projs.length);
    const grid = $("#projects-grid");
    if (!list.length) {
      grid.innerHTML = `<div class="archive-box-wrap"><div class="archive-box opened"><div class="box-inside"><strong>No builds in this category yet</strong><p>New builds appear automatically when pushed, or add entries via Content Studio.</p><a href="admin.html#project" class="btn-atelier btn-primary compact">Open Studio →</a></div></div></div>`;
      return;
    }

    const latest = list.find((p) => p.featured) || list[0];
    const archive = list.filter((p) => p !== latest);
    const coverFor = (p) => safeUrl(p.cover) || makeAutoCoverSvg(p.title, p.category, p.year);
    const metaFor = (p) => {
      const lang = p.primaryLanguage || state.ghRepos[(p.repoName || "").toLowerCase()]?.language || p.category || "";
      const dateTag = p.pushedAt ? `UPDATED ${p.pushedAt.slice(0, 7)}` : esc(p.year || "");
      return `${dateTag}${lang ? " · " + esc(lang) : ""}`;
    };

    const latestHtml = `
      <div class="work-zone-head">
        <strong>01 // LATEST SPOTLIGHT</strong>
        <span>Auto-promoted from your newest shipped build</span>
      </div>
      <article class="work-panel in" data-proj-id="${esc(latest.id)}">
        <div class="work-media" data-cursor="INSPECT">
          <span class="work-index-badge">LATEST // ${esc(latest.year || "2026")}</span>
          <img src="${coverFor(latest)}" alt="${esc(latest.title)}" loading="eager" />
        </div>
        <div class="work-body">
          <div>
            <div class="work-top">
              <span class="mono-tag">${esc(latest.badge || "Latest Build")}</span>
              <span class="mono-micro">${metaFor(latest)}</span>
            </div>
            <h3 class="work-title" style="margin: 10px 0 8px;">${esc(latest.title)}</h3>
            <p class="work-summary">${esc(latest.summary)}</p>
          </div>
          ${(latest.highlights || []).length ? `<ul class="work-bullets">${latest.highlights.slice(0, 3).map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
          <div class="chips">${(latest.stack || []).slice(0, 6).map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
          <div class="work-foot">
            <div class="work-links">
              ${safeUrl(latest.liveUrl) ? `<a href="${esc(safeUrl(latest.liveUrl))}" target="_blank" rel="noopener">Live Demo ↗</a>` : ""}
              ${safeUrl(latest.repoUrl) ? `<a href="${esc(safeUrl(latest.repoUrl))}" target="_blank" rel="noopener">View Code ↗</a>` : ""}
              <button type="button" class="quick-view-btn" data-qv="${esc(latest.id)}" style="font-family:var(--font-mono);font-size:11px;letter-spacing:0.06em;text-transform:uppercase;color:var(--ink-3);">Quick View</button>
            </div>
            <a class="work-case-btn" href="project.html?id=${encodeURIComponent(latest.id)}" data-cursor="STUDY">
              <span>Case Study</span>
              <svg viewBox="0 0 28 12" width="28" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6h24M20 1.5l5 4.5-5 4.5"/></svg>
            </a>
          </div>
        </div>
      </article>`;

    const archiveHtml = archive.length ? `
      <div class="work-zone-head" style="margin-top:10px;">
        <strong>02 // ARCHIVE &amp; EARLIER BUILDS (${archive.length})</strong>
        <span>Previous work moves here automatically when a newer build ships</span>
      </div>
      <div class="archive-grid">
        ${archive.map((p, idx) => `
          <article class="archive-card" style="--delay:${Math.min(idx * 70, 240)}ms" data-proj-id="${esc(p.id)}">
            <div class="archive-media" data-qv="${esc(p.id)}" data-cursor="INSPECT">
              <span class="work-index-badge">${esc(p.year || "2026")}</span>
              <img src="${coverFor(p)}" alt="${esc(p.title)}" loading="lazy" />
            </div>
            <div class="archive-body">
              <div class="work-top">
                <span class="mono-tag">${esc(p.badge || p.category)}</span>
                <span class="mono-micro">${esc(p.primaryLanguage || p.category || "")}</span>
              </div>
              <h3>${esc(p.title)}</h3>
              <p>${esc(p.summary)}</p>
              <div class="chips">${(p.stack || []).slice(0, 4).map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
              <div class="work-foot">
                <div class="work-links">
                  ${safeUrl(p.liveUrl) ? `<a href="${esc(safeUrl(p.liveUrl))}" target="_blank" rel="noopener">Live ↗</a>` : ""}
                  ${safeUrl(p.repoUrl) ? `<a href="${esc(safeUrl(p.repoUrl))}" target="_blank" rel="noopener">Code ↗</a>` : ""}
                </div>
                <a class="work-case-btn" href="project.html?id=${encodeURIComponent(p.id)}">
                  <span>Study</span>
                  <svg viewBox="0 0 22 12" width="22" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6h18M14 1.5l5 4.5-5 4.5"/></svg>
                </a>
              </div>
            </div>
          </article>`).join("")}
      </div>` : "";

    grid.innerHTML = latestHtml + archiveHtml;
    $$("[data-qv]", grid).forEach((b) => b.addEventListener("click", () => openProjectModal(b.getAttribute("data-qv"))));
    $$(".work-media", grid).forEach((m) => m.addEventListener("click", () => {
      const id = m.closest("[data-proj-id]")?.getAttribute("data-proj-id");
      if (id) openProjectModal(id);
    }));
    $$(".archive-card", grid).forEach((el) => fxObs.observe(el));
    observeFX(grid);
  }

  function renderEducation() {
    const items = state.data.education || [];
    const grid = $("#education-grid");
    if (!grid) return;
    if (!items.length) {
      grid.innerHTML = `<div class="edu-card"><span class="mono-tag">EDUCATION</span><h3>Add your college or academic details</h3><p>Manage degrees, coursework, and campus activities in Content Studio.</p></div>`;
      return;
    }
    grid.innerHTML = items.map((e) => `
      <article class="edu-card">
        <div class="work-top">
          <span class="mono-tag">${esc(e.period || "ONGOING")}</span>
          <span class="mono-micro">${esc(e.location || "")}</span>
        </div>
        <h3>${esc(e.degree || "")}</h3>
        <div class="edu-inst">${esc(e.institution || "")}</div>
        <p>${esc(e.summary || "")}</p>
        ${(e.focus || []).length ? `<div class="chips">${e.focus.map((f) => `<span class="chip">${esc(f)}</span>`).join("")}</div>` : ""}
        ${e.activities ? `<p style="font-size:13px;color:var(--ink-3);margin-top:4px;">${esc(e.activities)}</p>` : ""}
      </article>`).join("");
  }

  function renderCompetitions(keepBar = false) {
    const all = state.data.competitions || [];
    if ($("#metric-comps")) $("#metric-comps").textContent = String(all.length);
    const cats = ["All", ...new Set(all.map((c) => c.category).filter(Boolean))];
    if (!keepBar && cats.length > 1) {
      renderFilterBar($("#comp-filters"), cats, state.compFilter, (v) => { state.compFilter = v; renderCompetitions(true); });
    } else if (!keepBar && $("#comp-filters")) {
      $("#comp-filters").innerHTML = "";
    }
    const list = state.compFilter === "All" ? all : all.filter((c) => c.category === state.compFilter);
    const grid = $("#competitions-grid");
    if (!grid) return;
    if (!list.length) {
      grid.innerHTML = `
        <div class="archive-box-wrap">
          <div class="archive-box opened">
            <div class="box-inside">
              <span class="mono-tag">COMPETITIONS</span>
              <strong>Ready for hackathons &amp; contests</strong>
              <p>Add college competitions, coding contests, Unstop challenges, and team hackathons from Content Studio.</p>
              <a href="admin.html#competitions" class="btn-atelier btn-ghost compact">Add Competition →</a>
            </div>
          </div>
        </div>`;
      return;
    }
    grid.innerHTML = list.map((c) => `
      <article class="comp-card">
        <div class="work-top">
          <span class="mono-tag">${esc(c.category || "COMPETITION")}</span>
          <span class="mono-micro">${esc(c.date || "")}</span>
        </div>
        <h3>${esc(c.title)}</h3>
        ${c.role || c.organizer ? `<span class="mono-micro" style="color:var(--cyan);">${esc([c.organizer, c.role].filter(Boolean).join(" · "))}</span>` : ""}
        <p>${esc(c.summary || "")}</p>
        <div class="post-foot">
          ${c.linkedProjectId ? `<a class="link-arrow" href="project.html?id=${encodeURIComponent(c.linkedProjectId)}"><span>Build Study</span><span>→</span></a>` : `<span></span>`}
          ${safeUrl(c.url) ? `<a class="link-arrow" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener"><span>Open</span><span>↗</span></a>` : ""}
        </div>
      </article>`).join("");
  }

  function renderPosts() {
    const items = state.data.posts || [];
    const grid = $("#posts-grid");
    if (!grid) return;
    if (!items.length) {
      grid.innerHTML = `
        <div class="archive-box-wrap">
          <div class="archive-box" id="posts-box" data-cursor="OPEN">
            <div class="box-inside">
              <span class="mono-tag">SOCIAL &amp; POSTS</span>
              <strong>Feed &amp; updates hub ready</strong>
              <p>Share LinkedIn, X/Twitter, Telegram, Unstop, or YouTube posts here — or add any public RSS/YouTube feed URL in Studio for automatic 6-hour sync.</p>
              <a href="admin.html#posts" class="btn-atelier btn-ghost compact">Add Post or Auto-Feed →</a>
            </div>
            <div class="box-lid">
              <div class="box-seal">05</div>
              <strong>SOCIAL FEED</strong>
              <span>HOVER OR TAP TO LIFT LID ↑</span>
            </div>
          </div>
        </div>`;
      $("#posts-box")?.addEventListener("click", (e) => { if (!e.target.closest("a")) $("#posts-box").classList.toggle("opened"); });
      return;
    }
    grid.innerHTML = items.map((p) => `
      <article class="post-card">
        <div class="work-top">
          <span class="post-platform">${esc(p.platform || "POST")}</span>
          <span class="mono-micro">${esc(p.date || (p.autoFeed ? "AUTO-FEED" : ""))}</span>
        </div>
        <h3>${esc(p.title)}</h3>
        ${p.summary ? `<p>${esc(p.summary)}</p>` : ""}
        ${safeUrl(p.url) ? `<div class="post-foot"><span class="mono-micro">${p.autoFeed ? "AUTO-SYNCED" : "HIGHLIGHT"}</span><a class="link-arrow" href="${esc(safeUrl(p.url))}" target="_blank" rel="noopener"><span>Read Post</span><span>↗</span></a></div>` : ""}
      </article>`).join("");
  }

  function openProjectModal(id) {
    const p = (state.data.projects || []).find((x) => x.id === id); if (!p) return;
    $("#pm-img").src = safeUrl(p.cover) || "assets/covers/xovix.svg"; $("#pm-img").alt = p.title;
    $("#pm-badge").textContent = p.badge || p.category; $("#pm-year").textContent = p.year || "";
    $("#pm-title").textContent = p.title; $("#pm-summary").textContent = p.summary;
    $("#pm-highlights").innerHTML = (p.highlights || []).map((h) => `<li>${esc(h)}</li>`).join("");
    $("#pm-stack").innerHTML = (p.stack || []).map((s) => `<span class="chip">${esc(s)}</span>`).join("");
    $("#pm-actions").innerHTML = [
      `<a class="btn-atelier btn-primary compact" href="project.html?id=${encodeURIComponent(p.id)}">Full Case Study →</a>`,
      safeUrl(p.liveUrl) ? `<a class="btn-atelier btn-ghost compact" href="${esc(safeUrl(p.liveUrl))}" target="_blank" rel="noopener">Live Demo ↗</a>` : "",
      safeUrl(p.repoUrl) ? `<a class="btn-atelier btn-ghost compact" href="${esc(safeUrl(p.repoUrl))}" target="_blank" rel="noopener">Repository ↗</a>` : "",
    ].join("");
    const m = $("#project-modal"); m.hidden = false; m.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function renderCerts(keepBar = false) {
    const certs = state.data.certificates || [];
    $("#metric-certs").textContent = String(certs.length);
    if (!keepBar) {
      renderFilterBar($("#cert-filters"), ["All", "Hackathons", "Courses", "Awards"], state.certFilter, (v) => { state.certFilter = v; renderCerts(true); });
    }
    const list = state.certFilter === "All" ? certs : certs.filter((c) => c.category === state.certFilter);
    const grid = $("#certs-grid");
    if (!list.length) {
      grid.innerHTML = `
        <div class="archive-box-wrap">
          <div class="archive-box" id="cert-box" data-cursor="OPEN">
            <div class="box-inside">
              <span class="mono-tag">${state.certFilter === "All" ? "ARCHIVE EMPTY" : esc(state.certFilter.toUpperCase())}</span>
              <strong>Ready for verified credentials</strong>
              <p>Upload hackathon certificates, courses, or awards (PDF or images) inside the Content Studio — they render here with interactive inspection.</p>
              <a href="admin.html#cert" class="btn-atelier btn-primary compact">Open Content Studio →</a>
            </div>
            <div class="box-lid">
              <div class="box-seal">05</div>
              <strong>CREDENTIALS</strong>
              <span>HOVER OR TAP TO LIFT LID ↑</span>
            </div>
          </div>
        </div>`;
      $("#cert-box")?.addEventListener("click", (e) => { if (!e.target.closest("a")) $("#cert-box").classList.toggle("opened"); });
      return;
    }
    grid.innerHTML = list.map((c, idx) => {
      const f = safeUrl(c.file);
      const isPdf = f.toLowerCase().endsWith(".pdf");
      const media = isPdf
        ? `<div class="pdf-tile"><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 15h8M8 11h3"/></svg><span>PDF DOCUMENT</span></div>`
        : `<img src="${esc(f)}" alt="${esc(c.alt || c.title)}" loading="lazy" />`;
      return `
        <article class="cert-card" style="--delay:${Math.min(idx * 80, 280)}ms" data-cert-idx="${idx}" data-cursor="VIEW">
          <div class="cert-media">${media}</div>
          <div class="cert-body">
            <div class="work-top"><span class="mono-tag">${esc(c.category)}</span><span class="mono-micro">${esc(c.date)}</span></div>
            <h3 class="cert-title">${esc(c.title)}</h3>
            <p class="cert-sub">${esc(c.issuer)}${c.note ? " · " + esc(c.note) : ""}</p>
          </div>
        </article>`;
    }).join("");
    $$("[data-cert-idx]", grid).forEach((el) => el.addEventListener("click", () => {
      openLightbox(list.map((c) => ({ title: c.title, tag: c.category, sub: `${c.issuer} · ${c.date}${c.note ? " — " + c.note : ""}`, src: safeUrl(c.file), verifyUrl: safeUrl(c.verifyUrl) })), Number(el.getAttribute("data-cert-idx")));
    }));
    observeFX(grid);
  }

  function renderLab() {
    const items = state.data.experiments || [];
    const grid = $("#lab-grid");
    if (!items.length) {
      grid.innerHTML = `
        <div class="archive-box-wrap">
          <div class="archive-box" id="lab-box" data-cursor="OPEN">
            <div class="box-inside">
              <span class="mono-tag">DIGITAL LAB</span>
              <strong>Experimental sandbox ready</strong>
              <p>Publish prototypes, creative coding studies, shaders, and unfinished AI explorations separately from flagship builds using Content Studio.</p>
              <a href="admin.html#lab" class="btn-atelier btn-ghost compact">Add First Experiment →</a>
            </div>
            <div class="box-lid">
              <div class="box-seal">07</div>
              <strong>THE LAB</strong>
              <span>HOVER OR TAP TO LIFT LID ↑</span>
            </div>
          </div>
        </div>`;
      $("#lab-box")?.addEventListener("click", (e) => { if (!e.target.closest("a")) $("#lab-box").classList.toggle("opened"); });
      return;
    }
    grid.innerHTML = items.map((x, idx) => `
      <article class="lab-card" style="--delay:${Math.min(idx * 80, 260)}ms">
        ${safeUrl(x.image) ? `<div class="lab-media"><img src="${esc(safeUrl(x.image))}" alt="${esc(x.title)}" loading="lazy" /></div>` : ""}
        <div class="lab-body">
          <div class="work-top">
            <span class="mono-tag">${x.featured ? "FEATURED LAB" : "EXPERIMENT"}</span>
            ${safeUrl(x.url) ? `<a class="link-arrow" href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">Open ↗</a>` : ""}
          </div>
          <h3 class="lab-title">${esc(x.title)}</h3>
          <p class="lab-desc">${esc(x.description || "")}</p>
          <div class="chips">${(x.stack || []).map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
        </div>
      </article>`).join("");
    observeFX(grid);
  }

  function renderGallery(keepBar = false) {
    const photos = state.data.gallery || [];
    const cats = ["All", ...new Set(photos.map((g) => g.category).filter(Boolean))];
    if (!keepBar) {
      if (cats.length > 1) {
        renderFilterBar($("#gallery-filters"), cats, state.galFilter, (v) => { state.galFilter = v; renderGallery(true); });
      } else {
        $("#gallery-filters").innerHTML = "";
      }
    }
    const list = state.galFilter === "All" ? photos : photos.filter((g) => g.category === state.galFilter);
    const grid = $("#gallery-grid");
    if (!list.length) {
      grid.innerHTML = `
        <div class="archive-box-wrap">
          <div class="archive-box" id="gal-box" data-cursor="OPEN">
            <div class="box-inside">
              <span class="mono-tag">ARCHIVE EMPTY</span>
              <strong>Behind-the-scenes gallery ready</strong>
              <p>Upload hackathon photos, stage demos, and build snapshots via Content Studio to populate this editorial archive.</p>
              <a href="admin.html#gallery" class="btn-atelier btn-ghost compact">Upload Photos →</a>
            </div>
            <div class="box-lid">
              <div class="box-seal">08</div>
              <strong>MOMENTS</strong>
              <span>HOVER OR TAP TO LIFT LID ↑</span>
            </div>
          </div>
        </div>`;
      $("#gal-box")?.addEventListener("click", (e) => { if (!e.target.closest("a")) $("#gal-box").classList.toggle("opened"); });
      return;
    }
    grid.innerHTML = list.map((g, idx) => `
      <figure class="gal-card" style="--delay:${Math.min(idx * 80, 260)}ms" data-gal-idx="${idx}" data-cursor="VIEW">
        <img src="${esc(safeUrl(g.file))}" alt="${esc(g.alt || g.caption)}" loading="lazy" />
        <figcaption class="gal-cap"><strong>${esc(g.caption)}</strong><span>${esc(g.meta || g.date || "")}</span></figcaption>
      </figure>`).join("");
    $$("[data-gal-idx]", grid).forEach((el) => el.addEventListener("click", () => {
      openLightbox(list.map((g) => ({ title: g.caption, tag: g.category || "MOMENT", sub: g.meta || g.date || "", src: safeUrl(g.file) })), Number(el.getAttribute("data-gal-idx")));
    }));
    observeFX(grid);
  }

  // Lightbox
  function openLightbox(items, idx) { state.lbItems = items; state.lbIdx = idx; updateLightbox(); const m = $("#lightbox-modal"); m.hidden = false; m.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; }
  function updateLightbox() {
    const item = state.lbItems[state.lbIdx]; if (!item) return;
    const isPdf = (item.src || "").toLowerCase().endsWith(".pdf");
    $("#lb-media").innerHTML = isPdf ? `<iframe src="${esc(item.src)}" title="${esc(item.title)}"></iframe>` : `<img src="${esc(item.src)}" alt="${esc(item.title)}" />`;
    $("#lb-title").textContent = item.title; $("#lb-tag").textContent = item.tag || ""; $("#lb-sub").textContent = item.sub || "";
    $("#lb-links").innerHTML = [item.verifyUrl ? `<a href="${esc(item.verifyUrl)}" target="_blank" rel="noopener">Verify ↗</a>` : "", `<a href="${esc(item.src)}" target="_blank" rel="noopener">Open Original ↗</a>`].join("");
    const multi = state.lbItems.length > 1;
    $("#lb-prev").style.display = multi ? "grid" : "none";
    $("#lb-next").style.display = multi ? "grid" : "none";
  }
  function closeAllModals() { $$(".modal").forEach((m) => { m.hidden = true; m.setAttribute("aria-hidden", "true"); }); document.body.style.overflow = ""; }
  $$("[data-close-modal]").forEach((el) => el.addEventListener("click", closeAllModals));
  $("#lb-prev")?.addEventListener("click", () => { state.lbIdx = (state.lbIdx - 1 + state.lbItems.length) % state.lbItems.length; updateLightbox(); });
  $("#lb-next")?.addEventListener("click", () => { state.lbIdx = (state.lbIdx + 1) % state.lbItems.length; updateLightbox(); });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeAllModals(); closeDrawer(); }
    if (!$("#lightbox-modal").hidden && state.lbItems.length > 1) {
      if (e.key === "ArrowLeft") $("#lb-prev").click();
      if (e.key === "ArrowRight") $("#lb-next").click();
    }
  });

  async function init() {
    try {
      const r = await fetch("data/content.json?t=" + Date.now());
      if (!r.ok) throw new Error("HTTP " + r.status);
      state.data = await r.json();
    } catch {
      showToast("Could not load data/content.json");
      runLoader();
      return;
    }

    if (state.data.settings?.defaultTheme && !localStorage.getItem("sr-theme")) {
      applyTheme(state.data.settings.defaultTheme);
    }

    applySettingsAndOrder(state.data);
    renderProfile(state.data.profile || {});
    renderProjects();
    renderEducation();
    renderCompetitions();
    renderPosts();
    renderSkills();
    renderCerts();
    renderLab();
    renderGallery();
    updateBookUI();
    observeFX();
    updateScrollSync();
    initDesktopPhysics();
    initTopologyCanvas();

    runLoader(() => {
      animateCounter($("#metric-projects"), (state.data.projects || []).filter((p) => p.published !== false).length);
      animateCounter($("#metric-comps"), (state.data.competitions || []).length);
      animateCounter($("#metric-certs"), (state.data.certificates || []).length);
    });

    const user = state.data.profile?.githubUsername;
    if (user && state.data.settings?.autoSync?.enabled !== false) {
      fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed&direction=desc`)
        .then((r) => (r.ok ? r.json() : []))
        .then((repos) => {
          if (!Array.isArray(repos)) return;
          repos.forEach((x) => { state.ghRepos[String(x.name || "").toLowerCase()] = x; });
          mergeLiveReposIntoProjects(repos);
          renderProjects(false);
          animateCounter($("#metric-projects"), (state.data.projects || []).filter((p) => p.published !== false).length);
        })
        .catch(() => {});
    }
  }
  init();
})();
