(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const slug = (s) => String(s || "item").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 42) || "item";
  const DRAFT_KEY = "sr_atelier_draft_v4";

  let content = null;
  let ghConnected = false;
  let dirty = false;
  let avatarCropBlob = null;
  let pendingFiles = { cert: null, proj: null, shots: [], gal: [], lab: null };
  let editing = { proj: -1, skill: -1, cert: -1, tl: -1, lab: -1, bk: -1, edu: -1, comp: -1 };

  const toast = (msg) => {
    const t = $("#toast"); if (!t) return;
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._tm);
    toast._tm = setTimeout(() => t.classList.remove("show"), 2800);
  };
  const setStatus = (msg) => {
    if ($("#admin-status")) $("#admin-status").textContent = msg;
    if ($("#studio-save-state")) $("#studio-save-state").textContent = dirty ? "DRAFT MODIFIED" : "SYNCED";
  };
  const setProgress = (pct) => {
    const wrap = $("#upload-prog-wrap"), fill = $("#upload-prog-fill");
    if (!wrap || !fill) return;
    wrap.hidden = pct <= 0 || pct >= 100;
    fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  };
  const markDirty = (isDirty = true) => {
    dirty = isDirty;
    if ($("#dirty-badge")) $("#dirty-badge").hidden = !dirty;
    if ($("#studio-save-state")) $("#studio-save-state").textContent = dirty ? "UNSAVED DRAFT" : "SYNCED";
    if (dirty && content) {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(content)); } catch {}
    } else if (!dirty) {
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
    }
  };

  // Theme
  document.documentElement.setAttribute("data-theme", localStorage.getItem("sr-theme") || "dark");
  $("#theme-toggle")?.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("sr-theme", next);
  });

  // Security: GitHub PAT lives in sessionStorage ONLY (never localStorage, never committed!)
  const savedTok = sessionStorage.getItem("sr_gh_pat") || "";
  if (savedTok && $("#gh-token")) $("#gh-token").value = savedTok;

  // Sidebar Tabs
  const activateTab = (k) => {
    $$("[data-atab]").forEach((b) => b.classList.toggle("active", b.getAttribute("data-atab") === k));
    $$("[data-apane]").forEach((p) => p.classList.toggle("active", p.getAttribute("data-apane") === k));
  };
  $$("[data-atab]").forEach((btn) => btn.addEventListener("click", () => activateTab(btn.getAttribute("data-atab"))));
  if (location.hash) {
    const h = location.hash.replace("#", "");
    if ($(`[data-atab="${h}"]`)) activateTab(h);
  }

  // Image Processing & Base64
  async function compressImage(file, maxDim = 1600, allowCompress = true) {
    if (!allowCompress || !file.type.startsWith("image/") || file.type === "image/svg+xml" || file.size < 360 * 1024) {
      const ab = await file.arrayBuffer();
      const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
      return { bytes: new Uint8Array(ab), ext, blob: file };
    }
    return new Promise((resolve) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let { width, height } = img;
        if (Math.max(width, height) > maxDim) {
          const r = maxDim / Math.max(width, height);
          width = Math.round(width * r); height = Math.round(height * r);
        }
        const cv = document.createElement("canvas");
        cv.width = width; cv.height = height;
        cv.getContext("2d").drawImage(img, 0, 0, width, height);
        cv.toBlob(async (blob) => {
          const ab = await blob.arrayBuffer();
          resolve({ bytes: new Uint8Array(ab), ext: "webp", blob });
        }, "image/webp", 0.84);
      };
      img.onerror = async () => {
        URL.revokeObjectURL(url);
        const ab = await file.arrayBuffer();
        resolve({ bytes: new Uint8Array(ab), ext: (file.name.split(".").pop() || "jpg").toLowerCase(), blob: file });
      };
      img.src = url;
    });
  }

  function bytesToBase64(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function downloadBlob(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  // GitHub Contents API
  async function ghRequest(path, method = "GET", body = null) {
    const owner = $("#gh-owner").value.trim(), repo = $("#gh-repo").value.trim(), tok = $("#gh-token").value.trim();
    if (!tok) throw new Error("Add your GitHub Personal Access Token first.");
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${path}`, {
      method,
      headers: { Authorization: `Bearer ${tok}`, Accept: "application/vnd.github+json", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.message || `GitHub HTTP ${res.status}`);
    return j;
  }
  async function ghPutFile(repoPath, base64Content, commitMsg) {
    let sha;
    try { const existing = await ghRequest(repoPath, "GET"); sha = existing.sha; } catch {}
    const out = await ghRequest(repoPath, "PUT", { message: commitMsg, content: base64Content, ...(sha ? { sha } : {}) });
    if (!out || !out.commit) throw new Error("Commit verification failed.");
    return out.commit.sha;
  }
  async function publishContentJson(msg = "chore: update portfolio content.json via Studio") {
    setProgress(40);
    const bytes = new TextEncoder().encode(JSON.stringify(content, null, 2) + "\n");
    const sha = await ghPutFile("data/content.json", bytesToBase64(bytes), msg);
    setProgress(100);
    markDirty(false);
    setStatus(`Published & verified commit ${sha.slice(0, 7)}. GitHub Pages updates in ~30–60s.`);
    toast("Published live to GitHub!");
  }
  async function saveOrDownloadAsset(folder, file, baseName, compress = true) {
    setProgress(25);
    const proc = await compressImage(file, 1600, compress);
    const filename = `${slug(baseName)}-${Date.now().toString(36)}.${proc.ext}`;
    const repoPath = `${folder}/${filename}`;
    if (ghConnected) {
      setStatus(`Uploading ${repoPath}...`);
      setProgress(65);
      await ghPutFile(repoPath, bytesToBase64(proc.bytes), `feat: upload ${repoPath}`);
      setProgress(100);
    } else {
      downloadBlob(proc.blob, filename);
      setProgress(100);
      setStatus(`Downloaded ${filename} — place inside ${folder}/ on GitHub with exported content.json.`);
    }
    return repoPath;
  }

  // Dropzones
  function wireDrop(zoneSel, inputSel, hintSel, imgSel, pdfSel, onFiles, multi = false) {
    const zone = $(zoneSel), input = $(inputSel);
    if (!zone || !input) return;
    const handle = (fileList) => {
      const files = Array.from(fileList || []);
      if (!files.length) return;
      onFiles(multi ? files : files[0]);
      const f = files[0];
      if (imgSel && f.type.startsWith("image/")) {
        const r = new FileReader();
        r.onload = () => { $(imgSel).src = r.result; $(imgSel).hidden = false; if (pdfSel) $(pdfSel).hidden = true; if (hintSel) $(hintSel).hidden = true; };
        r.readAsDataURL(f);
      } else if (pdfSel && f.type === "application/pdf") {
        const url = URL.createObjectURL(f);
        $(pdfSel).src = url; $(pdfSel).hidden = false;
        if (imgSel) $(imgSel).hidden = true;
        if (hintSel) { $(hintSel).hidden = false; $(hintSel).innerHTML = `<strong>${esc(f.name)}</strong><span>${(f.size / 1024).toFixed(0)} KB PDF ready</span>`; }
      } else if (hintSel) {
        $(hintSel).innerHTML = `<strong>${files.length} file(s) selected</strong><span>Ready to process</span>`;
      }
    };
    zone.addEventListener("click", () => input.click());
    input.addEventListener("change", () => handle(input.files));
    zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("drag"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("drag"));
    zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("drag"); handle(e.dataTransfer.files); });
  }

  wireDrop("#proj-dropzone", "#proj-file", "#proj-drop-hint", "#proj-preview", null, (f) => { pendingFiles.proj = f; });
  wireDrop("#proj-shots-dropzone", "#proj-shots-file", "#proj-shots-hint", null, null, (fs) => { pendingFiles.shots = fs; }, true);
  wireDrop("#cert-dropzone", "#cert-file", "#cert-drop-hint", "#cert-preview", "#cert-pdf-preview", (f) => { pendingFiles.cert = f; });
  wireDrop("#gal-dropzone", "#gal-file", "#gal-drop-hint", "#gal-preview", null, (fs) => { pendingFiles.gal = fs; }, true);
  wireDrop("#lab-dropzone", "#lab-file", "#lab-drop-hint", "#lab-preview", null, (f) => { pendingFiles.lab = f; });

  // Avatar square 1:1 canvas cropper
  wireDrop("#avatar-dropzone", "#avatar-file", "#avatar-drop-hint", null, null, (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const cv = $("#avatar-crop-canvas"), ctx = cv.getContext("2d");
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2, sy = (img.height - side) / 2;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, cv.width, cv.height);
      cv.hidden = false; $("#avatar-drop-hint").hidden = true;
      const outCv = document.createElement("canvas"); outCv.width = outCv.height = 512;
      outCv.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, 512, 512);
      outCv.toBlob((blob) => { avatarCropBlob = new File([blob], "avatar.webp", { type: "image/webp" }); }, "image/webp", 0.88);
    };
    img.src = url;
  });

  // GitHub Connection & Import/Export
  $("#btn-test-gh").addEventListener("click", async () => {
    const tok = $("#gh-token").value.trim();
    if (!tok) return toast("Paste a fine-grained PAT first.");
    sessionStorage.setItem("sr_gh_pat", tok);
    try {
      setStatus("Connecting to GitHub...");
      const meta = await ghRequest("data/content.json", "GET");
      if (meta?.content && !dirty) {
        const decoded = new TextDecoder().decode(Uint8Array.from(atob(meta.content.replace(/\s+/g, "")), (c) => c.charCodeAt(0)));
        content = JSON.parse(decoded);
        renderAll();
      }
      ghConnected = true;
      $("#gh-status-pill").textContent = "Connected ✓";
      $("#btn-publish-json").hidden = false;
      $("#btn-top-publish").hidden = false;
      setStatus("Connected! Click Publish content.json anytime to push changes live.");
      toast("GitHub connected!");
    } catch (e) {
      ghConnected = false;
      $("#gh-status-pill").textContent = "Auth Failed";
      setStatus(`GitHub error: ${e.message}`);
      toast("Connection failed.");
    }
  });
  $("#btn-clear-token").addEventListener("click", () => {
    sessionStorage.removeItem("sr_gh_pat");
    $("#gh-token").value = ""; ghConnected = false;
    $("#gh-status-pill").textContent = "Offline Mode";
    $("#btn-publish-json").hidden = true; $("#btn-top-publish").hidden = true;
    toast("Session token cleared.");
  });
  const doPublish = async () => {
    try { await publishContentJson(); } catch (e) { setProgress(0); setStatus(`Publish failed: ${e.message}`); toast("Publish failed."); }
  };
  $("#btn-publish-json").addEventListener("click", doPublish);
  $("#btn-top-publish").addEventListener("click", doPublish);
  $("#btn-export-json").addEventListener("click", () => {
    downloadBlob(new Blob([JSON.stringify(content, null, 2) + "\n"], { type: "application/json" }), "content.json");
    setStatus("Exported content.json — replace data/content.json in your GitHub repo.");
  });
  $("#import-json-input").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { content = JSON.parse(await f.text()); ensureSchema(); markDirty(true); renderAll(); toast("Imported content.json."); }
    catch { toast("Invalid JSON file."); }
  });
  $("#btn-reset-draft").addEventListener("click", () => {
    if (!confirm("Discard unsaved local draft and reload data/content.json?")) return;
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
    dirty = false; location.reload();
  });

  function ensureSchema() {
    content = content || {};
    content.schemaVersion = 3;
    content.settings = content.settings || {};
    content.settings.autoSync = content.settings.autoSync || { enabled: true, excludeRepos: ["byshivamraj", "byshivamraj.github.io", ".github"], maxArchive: 20, feeds: [] };
    content.settings.autoSync.feeds = content.settings.autoSync.feeds || [];
    content.settings.visibleSections = content.settings.visibleSections || { work: true, education: true, competitions: true, skills: true, credentials: true, posts: true, journey: true, lab: true, moments: true, engineering: true, about: true, connect: true };
    content.settings.sectionOrder = content.settings.sectionOrder || ["work", "education", "competitions", "skills", "credentials", "posts", "journey", "lab", "moments", "engineering", "about", "connect"];
    content.profile = content.profile || { about: [], socials: [], timeline: [] };
    content.projects = content.projects || [];
    content.education = content.education || [];
    content.competitions = content.competitions || [];
    content.posts = content.posts || [];
    content.skills = content.skills || [];
    content.certificates = content.certificates || [];
    content.gallery = content.gallery || [];
    content.experiments = content.experiments || [];
    content.bookPages = content.bookPages || [];
    // Migrate legacy profile.stack -> skills if empty
    if (!content.skills.length && Array.isArray(content.profile.stack)) {
      content.profile.stack.forEach((g) => (g.items || []).forEach((name, idx) => {
        content.skills.push({ id: `sk-${slug(name)}-${idx}`, name, category: g.group, description: "", icon: "code", featured: idx < 2 });
      }));
    }
  }

  // Generic Move / Delete Helper
  function reorder(arr, i, dir) {
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    markDirty(true); renderAll();
  }
  function confirmDelete(arr, i, label) {
    if (!confirm(`Permanently remove "${label}"?`)) return;
    arr.splice(i, 1);
    markDirty(true); renderAll();
    toast("Removed.");
  }

  // PROFILE & SOCIALS
  function fillProfileForm() {
    const p = content.profile;
    $("#pr-name").value = p.name || ""; $("#pr-role").value = p.role || "";
    $("#pr-avail").value = p.availability || ""; $("#pr-degree").value = p.degree || "";
    $("#pr-college").value = p.college || ""; $("#pr-loc").value = p.location || "";
    $("#pr-email").value = p.email || ""; $("#pr-gh").value = p.githubUsername || "";
    $("#pr-tagline").value = p.tagline || "";
    $("#pr-about").value = (p.about || []).join("\n\n");
  }
  $("#profile-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const p = content.profile;
    p.name = $("#pr-name").value.trim(); p.role = $("#pr-role").value.trim();
    p.availability = $("#pr-avail").value.trim(); p.degree = $("#pr-degree").value.trim();
    p.college = $("#pr-college").value.trim(); p.location = $("#pr-loc").value.trim();
    p.email = $("#pr-email").value.trim(); p.githubUsername = $("#pr-gh").value.trim();
    p.tagline = $("#pr-tagline").value.trim();
    p.about = $("#pr-about").value.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
    markDirty(true); toast("Profile saved to draft.");
  });
  $("#btn-save-avatar").addEventListener("click", async () => {
    if (!avatarCropBlob) return toast("Drop an image first.");
    try {
      const path = await saveOrDownloadAsset("uploads/gallery", avatarCropBlob, "avatar", false);
      content.profile.avatar = path;
      avatarCropBlob = null;
      markDirty(true); toast("Avatar updated!");
    } catch (e) { setStatus(`Avatar error: ${e.message}`); }
  });
  $("#social-form").addEventListener("submit", (e) => {
    e.preventDefault();
    content.profile.socials = content.profile.socials || [];
    content.profile.socials.push({ label: $("#so-label").value.trim(), handle: $("#so-handle").value.trim(), url: $("#so-url").value.trim(), icon: $("#so-icon").value });
    e.target.reset(); markDirty(true); renderAll(); toast("Social link added.");
  });

  // PROJECTS CRUD
  function resetProjForm() {
    editing.proj = -1; $("#proj-form").reset();
    $("#p-published").checked = true; $("#proj-form-title").textContent = "Add Project";
    $("#btn-save-proj").textContent = "Add Project"; $("#proj-cancel-edit").hidden = true;
    $("#proj-preview").hidden = true; $("#proj-drop-hint").hidden = false;
    pendingFiles.proj = null; pendingFiles.shots = [];
  }
  $("#proj-cancel-edit").addEventListener("click", resetProjForm);
  $("#proj-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#btn-save-proj"); btn.disabled = true;
    try {
      const title = $("#p-title").value.trim();
      const existing = editing.proj >= 0 ? content.projects[editing.proj] : {};
      let cover = existing.cover || "assets/covers/xovix.svg";
      if (pendingFiles.proj) cover = await saveOrDownloadAsset("uploads/projects", pendingFiles.proj, title, true);
      const shots = Array.isArray(existing.screenshots) ? [...existing.screenshots] : [];
      for (const sf of pendingFiles.shots) shots.push(await saveOrDownloadAsset("uploads/projects", sf, `${title}-shot`, true));
      const obj = {
        id: existing.id || `${slug(title)}-${Date.now().toString(36)}`,
        title, badge: $("#p-badge").value.trim() || "Build", category: $("#p-cat").value.trim() || "AI & Systems",
        year: $("#p-year").value.trim() || "2026", featured: $("#p-featured").checked, published: $("#p-published").checked,
        repoName: ($("#p-repo").value.split("/").pop() || "").replace(/\.git$/, ""),
        summary: $("#p-summary").value.trim(),
        stack: $("#p-stack").value.split(",").map((x) => x.trim()).filter(Boolean),
        highlights: $("#p-highlights").value.split(/\n+/).map((x) => x.trim()).filter(Boolean),
        contribution: $("#p-contrib").value.trim(), architecture: $("#p-arch").value.trim(),
        challenges: $("#p-chal").value.trim(), outcomes: $("#p-out").value.trim(),
        cover, screenshots: shots, repoUrl: $("#p-repo").value.trim(), liveUrl: $("#p-live").value.trim(),
      };
      if (editing.proj >= 0) content.projects[editing.proj] = obj;
      else content.projects.unshift(obj);
      resetProjForm(); markDirty(true); renderAll();
      toast("Project saved to draft.");
    } catch (err) { setStatus(`Error: ${err.message}`); toast("Project save failed."); }
    finally { btn.disabled = false; }
  });
  $("#search-projs").addEventListener("input", renderAll);

  // SKILLS CRUD
  function resetSkillForm() {
    editing.skill = -1; $("#skill-form").reset();
    $("#skill-form-title").textContent = "Add Skill"; $("#btn-save-skill").textContent = "Add Skill"; $("#skill-cancel-edit").hidden = true;
  }
  $("#skill-cancel-edit").addEventListener("click", resetSkillForm);
  $("#skill-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const obj = {
      id: editing.skill >= 0 ? content.skills[editing.skill].id : `sk-${slug($("#sk-name").value)}-${Date.now().toString(36)}`,
      name: $("#sk-name").value.trim(), category: $("#sk-cat").value,
      icon: $("#sk-icon").value.trim() || "code", description: $("#sk-desc").value.trim(),
      featured: $("#sk-feat").checked,
    };
    if (editing.skill >= 0) content.skills[editing.skill] = obj;
    else content.skills.push(obj);
    resetSkillForm(); markDirty(true); renderAll(); toast("Skill saved.");
  });
  $("#search-skills").addEventListener("input", renderAll);

  // CERTIFICATES CRUD
  function resetCertForm() {
    editing.cert = -1; $("#cert-form").reset(); $("#c-compress").checked = true;
    $("#cert-form-title").textContent = "Add Certificate (Image or PDF)"; $("#btn-save-cert").textContent = "Add Certificate";
    $("#cert-cancel-edit").hidden = true; $("#cert-preview").hidden = true; $("#cert-pdf-preview").hidden = true;
    $("#cert-drop-hint").hidden = false; pendingFiles.cert = null;
  }
  $("#cert-cancel-edit").addEventListener("click", resetCertForm);
  $("#cert-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const existing = editing.cert >= 0 ? content.certificates[editing.cert] : null;
    if (!pendingFiles.cert && !existing) return toast("Attach a certificate image or PDF first.");
    const btn = $("#btn-save-cert"); btn.disabled = true;
    try {
      const title = $("#c-title").value.trim();
      let file = existing?.file || "";
      if (pendingFiles.cert) file = await saveOrDownloadAsset("uploads/certificates", pendingFiles.cert, title, $("#c-compress").checked);
      const obj = {
        id: existing?.id || `${slug(title)}-${Date.now().toString(36)}`,
        title, category: $("#c-cat").value, issuer: $("#c-issuer").value.trim(),
        date: $("#c-date").value.trim(), verifyUrl: $("#c-url").value.trim(),
        alt: $("#c-alt").value.trim(), note: $("#c-note").value.trim(), file,
      };
      if (editing.cert >= 0) content.certificates[editing.cert] = obj;
      else content.certificates.unshift(obj);
      resetCertForm(); markDirty(true); renderAll(); toast("Certificate saved.");
    } catch (err) { setStatus(`Error: ${err.message}`); toast("Upload failed."); }
    finally { btn.disabled = false; }
  });

  // MOMENTS MULTI-UPLOAD
  $("#gal-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!pendingFiles.gal.length) return toast("Select one or more photos first.");
    const btn = $("#btn-save-gal"); btn.disabled = true;
    try {
      const baseCap = $("#g-caption").value.trim();
      const cat = $("#g-cat").value.trim();
      const meta = $("#g-meta").value.trim();
      const alt = $("#g-alt").value.trim();
      for (let i = 0; i < pendingFiles.gal.length; i++) {
        const fp = await saveOrDownloadAsset("uploads/gallery", pendingFiles.gal[i], `${baseCap}-${i + 1}`, true);
        content.gallery.unshift({ id: `${slug(baseCap)}-${Date.now().toString(36)}-${i}`, caption: pendingFiles.gal.length > 1 ? `${baseCap} #${i + 1}` : baseCap, category: cat, meta, alt: alt || baseCap, file: fp });
      }
      e.target.reset(); pendingFiles.gal = [];
      $("#gal-preview").hidden = true; $("#gal-drop-hint").hidden = false;
      markDirty(true); renderAll(); toast("Moment(s) saved.");
    } catch (err) { setStatus(`Error: ${err.message}`); toast("Upload failed."); }
    finally { btn.disabled = false; }
  });

  // TIMELINE CRUD
  function resetTlForm() {
    editing.tl = -1; $("#tl-form").reset();
    $("#tl-form-title").textContent = "Add Milestone"; $("#btn-save-tl").textContent = "Add Milestone"; $("#tl-cancel-edit").hidden = true;
  }
  $("#tl-cancel-edit").addEventListener("click", resetTlForm);
  $("#tl-form").addEventListener("submit", (e) => {
    e.preventDefault();
    content.profile.timeline = content.profile.timeline || [];
    const obj = { id: editing.tl >= 0 ? content.profile.timeline[editing.tl].id : `tl-${Date.now().toString(36)}`, period: $("#tl-period").value.trim(), title: $("#tl-title").value.trim(), detail: $("#tl-detail").value.trim(), linkedProjectId: $("#tl-proj").value };
    if (editing.tl >= 0) content.profile.timeline[editing.tl] = obj;
    else content.profile.timeline.unshift(obj);
    resetTlForm(); markDirty(true); renderAll(); toast("Milestone saved.");
  });

  // DIGITAL LAB CRUD
  function resetLabForm() {
    editing.lab = -1; $("#lab-form").reset();
    $("#lab-form-title").textContent = "Add Experiment"; $("#btn-save-lab").textContent = "Add Experiment";
    $("#lab-cancel-edit").hidden = true; $("#lab-preview").hidden = true; $("#lab-drop-hint").hidden = false; pendingFiles.lab = null;
  }
  $("#lab-cancel-edit").addEventListener("click", resetLabForm);
  $("#lab-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const existing = editing.lab >= 0 ? content.experiments[editing.lab] : null;
    try {
      let image = existing?.image || "";
      if (pendingFiles.lab) image = await saveOrDownloadAsset("uploads/projects", pendingFiles.lab, $("#l-title").value, true);
      const obj = { id: existing?.id || `exp-${Date.now().toString(36)}`, title: $("#l-title").value.trim(), url: $("#l-url").value.trim(), description: $("#l-desc").value.trim(), stack: $("#l-stack").value.split(",").map((x) => x.trim()).filter(Boolean), featured: $("#l-feat").checked, image };
      if (editing.lab >= 0) content.experiments[editing.lab] = obj;
      else content.experiments.unshift(obj);
      resetLabForm(); markDirty(true); renderAll(); toast("Experiment saved.");
    } catch (err) { setStatus(`Error: ${err.message}`); toast("Failed to save experiment."); }
  });

  // EDUCATION CRUD
  const resetEduForm = () => { editing.edu = -1; $("#edu-form")?.reset(); $("#edu-form-title").textContent = "Add Education"; $("#btn-save-edu").textContent = "Add Education"; $("#edu-cancel-edit").hidden = true; };
  $("#edu-cancel-edit")?.addEventListener("click", resetEduForm);
  $("#edu-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const obj = {
      id: editing.edu >= 0 ? content.education[editing.edu].id : `edu-${Date.now().toString(36)}`,
      degree: $("#ed-degree").value.trim(), institution: $("#ed-inst").value.trim(),
      location: $("#ed-loc").value.trim(), period: $("#ed-period").value.trim(),
      summary: $("#ed-sum").value.trim(),
      focus: $("#ed-focus").value.split(",").map((x) => x.trim()).filter(Boolean),
      activities: $("#ed-act").value.trim(),
    };
    if (editing.edu >= 0) content.education[editing.edu] = obj; else content.education.unshift(obj);
    resetEduForm(); markDirty(true); renderAll(); toast("Education saved.");
  });

  // COMPETITIONS CRUD
  const resetCompForm = () => { editing.comp = -1; $("#comp-form")?.reset(); $("#comp-form-title").textContent = "Add Competition / Hackathon"; $("#btn-save-comp").textContent = "Add Competition"; $("#comp-cancel-edit").hidden = true; };
  $("#comp-cancel-edit")?.addEventListener("click", resetCompForm);
  $("#comp-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const obj = {
      id: editing.comp >= 0 ? content.competitions[editing.comp].id : `comp-${Date.now().toString(36)}`,
      title: $("#co-title").value.trim(), category: $("#co-cat").value.trim() || "Hackathon",
      date: $("#co-date").value.trim(), organizer: $("#co-org").value.trim(),
      role: $("#co-role").value.trim(), url: $("#co-url").value.trim(),
      summary: $("#co-sum").value.trim(), linkedProjectId: $("#co-proj").value.trim(),
    };
    if (editing.comp >= 0) content.competitions[editing.comp] = obj; else content.competitions.unshift(obj);
    resetCompForm(); markDirty(true); renderAll(); toast("Competition saved.");
  });

  // POSTS & AUTO-FEEDS CRUD
  $("#post-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    content.posts.unshift({
      id: `post-${Date.now().toString(36)}`,
      platform: $("#po-plat").value, date: $("#po-date").value.trim(),
      url: $("#po-url").value.trim(), title: $("#po-title").value.trim(),
      summary: $("#po-sum").value.trim(),
    });
    e.target.reset(); markDirty(true); renderAll(); toast("Post added.");
  });
  $("#feed-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    content.settings.autoSync.feeds.push({ platform: $("#fd-plat").value.trim(), url: $("#fd-url").value.trim() });
    e.target.reset(); markDirty(true); renderAll(); toast("Auto-feed added — runs every 6h via GitHub Actions.");
  });

  // SETTINGS & BOOK PAGES
  function fillSettingsForm() {
    const s = content.settings;
    $("#set-kicker").value = s.heroKicker || ""; $("#set-hl1").value = s.heroHeadlineTop || "";
    $("#set-hl2").value = s.heroHeadlineBottom || ""; $("#set-ch1").value = s.connectHeading || "";
    $("#set-ch2").value = s.connectAccent || ""; $("#set-footer").value = s.footerNote || "";
    $("#set-theme").value = s.defaultTheme || "dark";
    if ($("#set-autosync")) $("#set-autosync").checked = s.autoSync?.enabled !== false;
    if ($("#set-exclude")) $("#set-exclude").value = (s.autoSync?.excludeRepos || []).join(", ");
  }
  $("#set-autosync")?.addEventListener("change", () => { content.settings.autoSync.enabled = $("#set-autosync").checked; markDirty(true); });
  $("#set-exclude")?.addEventListener("change", () => { content.settings.autoSync.excludeRepos = $("#set-exclude").value.split(",").map((x) => x.trim()).filter(Boolean); markDirty(true); });
  $("#settings-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const s = content.settings;
    s.heroKicker = $("#set-kicker").value.trim(); s.heroHeadlineTop = $("#set-hl1").value.trim();
    s.heroHeadlineBottom = $("#set-hl2").value.trim(); s.connectHeading = $("#set-ch1").value.trim();
    s.connectAccent = $("#set-ch2").value.trim(); s.footerNote = $("#set-footer").value.trim();
    s.defaultTheme = $("#set-theme").value;
    markDirty(true); toast("Site customization saved.");
  });
  function resetBookForm() {
    editing.bk = -1; $("#book-page-form").reset();
    $("#bp-form-title").textContent = "Add Book Page"; $("#btn-save-bk").textContent = "Add Book Page"; $("#bk-cancel-edit").hidden = true;
  }
  $("#bk-cancel-edit").addEventListener("click", resetBookForm);
  $("#book-page-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const obj = {
      label: $("#bk-label").value.trim(), title: $("#bk-title").value.trim(), accent: $("#bk-accent").value.trim(),
      body: $("#bk-body").value.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean),
      bullets: $("#bk-bullets").value.split(/\n+/).map((x) => x.trim()).filter(Boolean),
      stamp: $("#bk-stamp").value.trim(), sign: $("#bk-sign").value.trim(),
    };
    if (editing.bk >= 0) content.bookPages[editing.bk] = obj;
    else content.bookPages.push(obj);
    resetBookForm(); markDirty(true); renderAll(); toast("Book page saved.");
  });

  // Render All Management Lists
  function renderAll() {
    const projs = content.projects || [], skills = content.skills || [], certs = content.certificates || [];
    const gal = content.gallery || [], tl = content.profile.timeline || [], lab = content.experiments || [];
    const edus = content.education || [], comps = content.competitions || [], posts = content.posts || [];
    $("#st-proj").textContent = $("#nav-c-proj").textContent = String(projs.length);
    $("#st-skill").textContent = $("#nav-c-skill").textContent = String(skills.length);
    $("#st-cert").textContent = $("#nav-c-cert").textContent = String(certs.length);
    $("#st-gal").textContent = $("#nav-c-gal").textContent = String(gal.length);
    $("#st-lab").textContent = $("#nav-c-lab").textContent = String(lab.length);
    $("#st-tl").textContent = $("#nav-c-tl").textContent = String(tl.length);
    if ($("#nav-c-edu")) $("#nav-c-edu").textContent = String(edus.length);
    if ($("#nav-c-comp")) $("#nav-c-comp").textContent = String(comps.length);
    if ($("#nav-c-post")) $("#nav-c-post").textContent = String(posts.length);

    if ($("#list-edu")) {
      $("#list-edu").innerHTML = edus.map((e, i) => `
        <div class="manage-item"><div class="manage-item-info"><div><strong>${esc(e.degree)}</strong><span>${esc(e.institution)} · ${esc(e.period || "")}</span></div></div>
        <div class="item-btns"><button class="btn-mini" data-eded="${i}">Edit</button><button class="btn-danger" data-eddel="${i}">Delete</button></div></div>`).join("") || `<p class="muted">No education entries.</p>`;
      $$("[data-eddel]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.education, Number(b.dataset.eddel), content.education[Number(b.dataset.eddel)].degree)));
      $$("[data-eded]").forEach((b) => b.addEventListener("click", () => {
        const i = Number(b.dataset.eded), e = content.education[i]; editing.edu = i;
        $("#ed-degree").value = e.degree || ""; $("#ed-inst").value = e.institution || ""; $("#ed-loc").value = e.location || "";
        $("#ed-period").value = e.period || ""; $("#ed-sum").value = e.summary || ""; $("#ed-focus").value = (e.focus || []).join(", "); $("#ed-act").value = e.activities || "";
        $("#edu-form-title").textContent = `Editing: ${e.institution}`; $("#btn-save-edu").textContent = "Update Education"; $("#edu-cancel-edit").hidden = false;
      }));
    }

    if ($("#list-comps")) {
      $("#list-comps").innerHTML = comps.map((c, i) => `
        <div class="manage-item"><div class="manage-item-info"><div><strong>${esc(c.title)}</strong><span>${esc(c.category)} · ${esc(c.role || "")} · ${esc(c.date || "")}</span></div></div>
        <div class="item-btns"><button class="btn-mini" data-coed="${i}">Edit</button><button class="btn-danger" data-codel="${i}">Delete</button></div></div>`).join("") || `<p class="muted">No competitions yet.</p>`;
      $$("[data-codel]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.competitions, Number(b.dataset.codel), content.competitions[Number(b.dataset.codel)].title)));
      $$("[data-coed]").forEach((b) => b.addEventListener("click", () => {
        const i = Number(b.dataset.coed), c = content.competitions[i]; editing.comp = i;
        $("#co-title").value = c.title || ""; $("#co-cat").value = c.category || ""; $("#co-date").value = c.date || "";
        $("#co-org").value = c.organizer || ""; $("#co-role").value = c.role || ""; $("#co-url").value = c.url || "";
        $("#co-sum").value = c.summary || ""; $("#co-proj").value = c.linkedProjectId || "";
        $("#comp-form-title").textContent = `Editing: ${c.title}`; $("#btn-save-comp").textContent = "Update Competition"; $("#comp-cancel-edit").hidden = false;
      }));
    }

    if ($("#list-posts")) {
      $("#list-posts").innerHTML = posts.map((p, i) => `
        <div class="manage-item"><div class="manage-item-info"><div><strong>${esc(p.title)}</strong><span>${esc(p.platform)} · ${esc(p.date || "")}</span></div></div>
        <div class="item-btns"><button class="btn-danger" data-podel="${i}">Delete</button></div></div>`).join("") || `<p class="muted">No posts added yet.</p>`;
      $$("[data-podel]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.posts, Number(b.dataset.podel), content.posts[Number(b.dataset.podel)].title)));
    }
    if ($("#list-feeds")) {
      const feeds = content.settings.autoSync?.feeds || [];
      $("#list-feeds").innerHTML = feeds.map((f, i) => `
        <div class="manage-item"><div class="manage-item-info"><div><strong>${esc(f.platform || "Feed")}</strong><span>${esc(f.url || f)}</span></div></div>
        <div class="item-btns"><button class="btn-danger" data-fddel="${i}">Remove</button></div></div>`).join("") || `<p class="muted">No auto-feeds configured yet.</p>`;
      $$("[data-fddel]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.settings.autoSync.feeds, Number(b.dataset.fddel), "feed")));
    }

    $("#tl-proj").innerHTML = `<option value="">None</option>` + projs.map((p) => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join("");

    // Socials
    $("#list-socials").innerHTML = (content.profile.socials || []).map((s, i) => `
      <div class="manage-item"><div class="manage-item-info"><div><strong>${esc(s.label)}</strong><span>${esc(s.handle)} · ${esc(s.url)}</span></div></div>
      <div class="item-btns"><button class="btn-danger" data-sdel="${i}">Remove</button></div></div>`).join("");
    $$("[data-sdel]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.profile.socials, Number(b.dataset.sdel), content.profile.socials[Number(b.dataset.sdel)].label)));

    // Projects
    const pq = ($("#search-projs").value || "").toLowerCase();
    $("#list-projs").innerHTML = projs.map((p, i) => {
      if (pq && !p.title.toLowerCase().includes(pq) && !(p.category || "").toLowerCase().includes(pq)) return "";
      return `
      <div class="manage-item">
        <div class="manage-item-info">
          <img class="manage-thumb" src="${esc(p.cover || "assets/covers/xovix.svg")}" alt="" />
          <div><strong>${esc(p.title)} ${p.published === false ? "(DRAFT)" : ""}</strong><span>${esc(p.badge || "")} · ${esc(p.category)} · ${esc(p.year || "")}</span></div>
        </div>
        <div class="item-btns">
          <button class="btn-mini" data-pmv="${i}:-1">↑</button><button class="btn-mini" data-pmv="${i}:1">↓</button>
          <button class="btn-mini" data-ped="${i}">Edit</button>
          <button class="btn-danger" data-pdel="${i}">Delete</button>
        </div>
      </div>`;
    }).join("") || `<p class="muted">No matching projects.</p>`;
    $$("[data-pmv]").forEach((b) => b.addEventListener("click", () => { const [i, d] = b.dataset.pmv.split(":").map(Number); reorder(content.projects, i, d); }));
    $$("[data-pdel]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.projects, Number(b.dataset.pdel), content.projects[Number(b.dataset.pdel)].title)));
    $$("[data-ped]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.ped), p = content.projects[i]; editing.proj = i;
      $("#p-title").value = p.title || ""; $("#p-cat").value = p.category || ""; $("#p-badge").value = p.badge || "";
      $("#p-year").value = p.year || ""; $("#p-repo").value = p.repoUrl || ""; $("#p-live").value = p.liveUrl || "";
      $("#p-summary").value = p.summary || ""; $("#p-stack").value = (p.stack || []).join(", ");
      $("#p-highlights").value = (p.highlights || []).join("\n"); $("#p-contrib").value = p.contribution || "";
      $("#p-arch").value = p.architecture || ""; $("#p-chal").value = p.challenges || ""; $("#p-out").value = p.outcomes || "";
      $("#p-featured").checked = !!p.featured; $("#p-published").checked = p.published !== false;
      $("#proj-form-title").textContent = `Editing: ${p.title}`; $("#btn-save-proj").textContent = "Update Project"; $("#proj-cancel-edit").hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }));

    // Skills
    const sq = ($("#search-skills").value || "").toLowerCase();
    $("#list-skills").innerHTML = skills.map((s, i) => {
      if (sq && !s.name.toLowerCase().includes(sq) && !(s.category || "").toLowerCase().includes(sq)) return "";
      return `
      <div class="manage-item">
        <div class="manage-item-info"><div><strong>${esc(s.name)} ${s.featured ? "★" : ""}</strong><span>${esc(s.category)} · ${esc(s.description || "")}</span></div></div>
        <div class="item-btns">
          <button class="btn-mini" data-smv="${i}:-1">↑</button><button class="btn-mini" data-smv="${i}:1">↓</button>
          <button class="btn-mini" data-sed="${i}">Edit</button><button class="btn-danger" data-sdel2="${i}">Delete</button>
        </div>
      </div>`;
    }).join("") || `<p class="muted">No matching skills.</p>`;
    $$("[data-smv]").forEach((b) => b.addEventListener("click", () => { const [i, d] = b.dataset.smv.split(":").map(Number); reorder(content.skills, i, d); }));
    $$("[data-sdel2]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.skills, Number(b.dataset.sdel2), content.skills[Number(b.dataset.sdel2)].name)));
    $$("[data-sed]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.sed), s = content.skills[i]; editing.skill = i;
      $("#sk-name").value = s.name; $("#sk-cat").value = s.category; $("#sk-icon").value = s.icon || "code";
      $("#sk-desc").value = s.description || ""; $("#sk-feat").checked = !!s.featured;
      $("#skill-form-title").textContent = `Editing: ${s.name}`; $("#btn-save-skill").textContent = "Update Skill"; $("#skill-cancel-edit").hidden = false;
    }));

    // Certificates
    $("#list-certs").innerHTML = certs.map((c, i) => `
      <div class="manage-item">
        <div class="manage-item-info">
          ${(c.file || "").toLowerCase().endsWith(".pdf") ? `<div class="manage-thumb" style="display:grid;place-items:center;font-family:var(--font-mono);font-size:10px;color:var(--amber);">PDF</div>` : `<img class="manage-thumb" src="${esc(c.file)}" alt="" />`}
          <div><strong>${esc(c.title)}</strong><span>${esc(c.category)} · ${esc(c.issuer)} · ${esc(c.date)}</span></div>
        </div>
        <div class="item-btns">
          <button class="btn-mini" data-ced="${i}">Edit</button><button class="btn-danger" data-cdel="${i}">Delete</button>
        </div>
      </div>`).join("") || `<p class="muted">No certificates uploaded yet.</p>`;
    $$("[data-cdel]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.certificates, Number(b.dataset.cdel), content.certificates[Number(b.dataset.cdel)].title)));
    $$("[data-ced]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.ced), c = content.certificates[i]; editing.cert = i;
      $("#c-title").value = c.title; $("#c-cat").value = c.category; $("#c-issuer").value = c.issuer;
      $("#c-date").value = c.date; $("#c-url").value = c.verifyUrl || ""; $("#c-alt").value = c.alt || ""; $("#c-note").value = c.note || "";
      $("#cert-form-title").textContent = `Editing: ${c.title}`; $("#btn-save-cert").textContent = "Update Certificate"; $("#cert-cancel-edit").hidden = false;
    }));

    // Gallery
    $("#list-gal").innerHTML = gal.map((g, i) => `
      <div class="manage-item">
        <div class="manage-item-info">
          <img class="manage-thumb" src="${esc(g.file)}" alt="" />
          <div><strong>${esc(g.caption)}</strong><span>${esc(g.category || "Moment")} · ${esc(g.meta || "")}</span></div>
        </div>
        <div class="item-btns">
          <button class="btn-mini" data-gmv="${i}:-1">↑</button><button class="btn-mini" data-gmv="${i}:1">↓</button>
          <button class="btn-danger" data-gdel="${i}">Delete</button>
        </div>
      </div>`).join("") || `<p class="muted">No moments yet.</p>`;
    $$("[data-gmv]").forEach((b) => b.addEventListener("click", () => { const [i, d] = b.dataset.gmv.split(":").map(Number); reorder(content.gallery, i, d); }));
    $$("[data-gdel]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.gallery, Number(b.dataset.gdel), content.gallery[Number(b.dataset.gdel)].caption)));

    // Timeline
    $("#list-tl").innerHTML = tl.map((t, i) => `
      <div class="manage-item">
        <div class="manage-item-info"><div><strong>${esc(t.title)}</strong><span>${esc(t.period)}</span></div></div>
        <div class="item-btns">
          <button class="btn-mini" data-tmv="${i}:-1">↑</button><button class="btn-mini" data-tmv="${i}:1">↓</button>
          <button class="btn-mini" data-ted="${i}">Edit</button><button class="btn-danger" data-tdel="${i}">Delete</button>
        </div>
      </div>`).join("");
    $$("[data-tmv]").forEach((b) => b.addEventListener("click", () => { const [i, d] = b.dataset.tmv.split(":").map(Number); reorder(content.profile.timeline, i, d); }));
    $$("[data-tdel]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.profile.timeline, Number(b.dataset.tdel), content.profile.timeline[Number(b.dataset.tdel)].title)));
    $$("[data-ted]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.ted), t = content.profile.timeline[i]; editing.tl = i;
      $("#tl-period").value = t.period || ""; $("#tl-title").value = t.title || ""; $("#tl-detail").value = t.detail || ""; $("#tl-proj").value = t.linkedProjectId || "";
      $("#tl-form-title").textContent = `Editing: ${t.title}`; $("#btn-save-tl").textContent = "Update Milestone"; $("#tl-cancel-edit").hidden = false;
    }));

    // Lab
    $("#list-lab").innerHTML = lab.map((x, i) => `
      <div class="manage-item">
        <div class="manage-item-info"><div><strong>${esc(x.title)}</strong><span>${esc((x.stack || []).join(", "))}</span></div></div>
        <div class="item-btns">
          <button class="btn-mini" data-led="${i}">Edit</button><button class="btn-danger" data-ldel="${i}">Delete</button>
        </div>
      </div>`).join("") || `<p class="muted">No lab experiments yet.</p>`;
    $$("[data-ldel]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.experiments, Number(b.dataset.ldel), content.experiments[Number(b.dataset.ldel)].title)));
    $$("[data-led]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.led), x = content.experiments[i]; editing.lab = i;
      $("#l-title").value = x.title || ""; $("#l-url").value = x.url || ""; $("#l-desc").value = x.description || "";
      $("#l-stack").value = (x.stack || []).join(", "); $("#l-feat").checked = !!x.featured;
      $("#lab-form-title").textContent = `Editing: ${x.title}`; $("#btn-save-lab").textContent = "Update Experiment"; $("#lab-cancel-edit").hidden = false;
    }));

    // Sections Order & Visibility
    const order = content.settings.sectionOrder;
    const vis = content.settings.visibleSections;
    $("#list-sections").innerHTML = order.map((key, i) => `
      <div class="manage-item">
        <label class="check-inline"><input type="checkbox" data-svis="${esc(key)}" ${vis[key] !== false ? "checked" : ""} /> <strong>${esc(key.toUpperCase())}</strong></label>
        <div class="item-btns"><button class="btn-mini" data-secmv="${i}:-1">↑</button><button class="btn-mini" data-secmv="${i}:1">↓</button></div>
      </div>`).join("");
    $$("[data-svis]").forEach((ch) => ch.addEventListener("change", () => { content.settings.visibleSections[ch.dataset.svis] = ch.checked; markDirty(true); }));
    $$("[data-secmv]").forEach((b) => b.addEventListener("click", () => { const [i, d] = b.dataset.secmv.split(":").map(Number); reorder(content.settings.sectionOrder, i, d); }));

    // Book Pages
    $("#list-book-pages").innerHTML = (content.bookPages || []).map((pg, i) => `
      <div class="manage-item">
        <div class="manage-item-info"><div><strong>${esc(pg.title)} ${esc(pg.accent || "")}</strong><span>${esc(pg.label || "")}</span></div></div>
        <div class="item-btns">
          <button class="btn-mini" data-bkmv="${i}:-1">↑</button><button class="btn-mini" data-bkmv="${i}:1">↓</button>
          <button class="btn-mini" data-bked="${i}">Edit</button><button class="btn-danger" data-bkdel="${i}">Delete</button>
        </div>
      </div>`).join("");
    $$("[data-bkmv]").forEach((b) => b.addEventListener("click", () => { const [i, d] = b.dataset.bkmv.split(":").map(Number); reorder(content.bookPages, i, d); }));
    $$("[data-bkdel]").forEach((b) => b.addEventListener("click", () => confirmDelete(content.bookPages, Number(b.dataset.bkdel), content.bookPages[Number(b.dataset.bkdel)].title)));
    $$("[data-bked]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.bked), pg = content.bookPages[i]; editing.bk = i;
      $("#bk-label").value = pg.label || ""; $("#bk-title").value = pg.title || ""; $("#bk-accent").value = pg.accent || "";
      $("#bk-body").value = (pg.body || []).join("\n\n"); $("#bk-bullets").value = (pg.bullets || []).join("\n");
      $("#bk-stamp").value = pg.stamp || ""; $("#bk-sign").value = pg.sign || "";
      $("#bp-form-title").textContent = `Editing Page ${i + 1}`; $("#btn-save-bk").textContent = "Update Page"; $("#bk-cancel-edit").hidden = false;
    }));
  }

  // Boot: restore local draft if present, else fetch data/content.json
  const cachedDraft = (() => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch { return null; } })();
  if (cachedDraft && cachedDraft.profile) {
    content = cachedDraft; ensureSchema(); dirty = true;
    fillProfileForm(); fillSettingsForm(); renderAll();
    $("#dirty-badge").hidden = false;
    setStatus("Restored unsaved local draft. Connect GitHub or Export JSON to publish.");
  } else {
    fetch("data/content.json?t=" + Date.now())
      .then((r) => r.json())
      .then((j) => { content = j; ensureSchema(); fillProfileForm(); fillSettingsForm(); renderAll(); setStatus("Ready. Loaded data/content.json (schema v2)."); })
      .catch(() => { content = {}; ensureSchema(); renderAll(); setStatus("Could not load data/content.json — running empty draft."); });
  }
})();
