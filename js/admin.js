(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let content = null;
  let pendingFiles = { cert: null, proj: null, gal: null, avatar: null };
  let ghConnected = false;

  const setStatus = (msg) => { $("#admin-status").textContent = msg; };
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._tm);
    toast._tm = setTimeout(() => t.classList.remove("show"), 2800);
  }

  // Restore session token (NEVER localStorage/git!)
  const savedTok = sessionStorage.getItem("sr_gh_pat") || "";
  if (savedTok) $("#gh-token").value = savedTok;

  // Tabs
  $$("[data-atab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.getAttribute("data-atab");
      $$("[data-atab]").forEach((b) => b.classList.toggle("active", b === btn));
      $$("[data-apane]").forEach((p) => p.classList.toggle("active", p.getAttribute("data-apane") === k));
    });
  });
  if (location.hash === "#gallery") $('[data-atab="gallery"]')?.click();

  // Dropzone wiring
  function wireDrop(key, zoneId, inputId, hintId, previewId) {
    const zone = $(zoneId), input = $(inputId), hint = $(hintId), prev = $(previewId);
    const pick = (file) => {
      if (!file) return;
      pendingFiles[key] = file;
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = () => { prev.src = reader.result; prev.classList.remove("hidden"); hint.classList.add("hidden"); };
        reader.readAsDataURL(file);
      } else {
        prev.classList.add("hidden");
        hint.classList.remove("hidden");
        hint.innerHTML = `<strong>${esc(file.name)}</strong><span>Ready to upload (${(file.size / 1024).toFixed(0)} KB)</span>`;
      }
    };
    zone.addEventListener("click", () => input.click());
    input.addEventListener("change", () => pick(input.files[0]));
    zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("drag"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("drag"));
    zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("drag"); pick(e.dataTransfer.files[0]); });
  }
  wireDrop("cert", "#cert-dropzone", "#cert-file", "#cert-drop-hint", "#cert-preview");
  wireDrop("proj", "#proj-dropzone", "#proj-file", "#proj-drop-hint", "#proj-preview");
  wireDrop("gal", "#gal-dropzone", "#gal-file", "#gal-drop-hint", "#gal-preview");
  wireDrop("avatar", "#avatar-dropzone", "#avatar-file", "#avatar-drop-hint", "#avatar-preview");

  function slug(s) {
    return String(s || "item").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "item";
  }

  async function compressImageIfNeeded(file, maxDim = 1600, allowCompress = true) {
    if (!allowCompress || !file.type.startsWith("image/") || file.type === "image/svg+xml" || file.size < 450 * 1024) {
      const ab = await file.arrayBuffer();
      const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
      return { bytes: new Uint8Array(ab), ext, blob: file };
    }
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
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
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
        resolve({ bytes: new Uint8Array(ab), ext, blob: file });
      };
      img.src = url;
    });
  }

  function bytesToBase64(bytes) {
    let bin = "";
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      bin += String.fromCharCode(...bytes.subarray(i, i + step));
    }
    return btoa(bin);
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  async function ghRequest(path, method = "GET", body = null) {
    const owner = $("#gh-owner").value.trim(), repo = $("#gh-repo").value.trim(), tok = $("#gh-token").value.trim();
    if (!tok) throw new Error("Add your GitHub Personal Access Token first.");
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${tok}`,
        Accept: "application/vnd.github+json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.message || `GitHub HTTP ${res.status}`);
    return j;
  }

  async function ghPutFile(repoPath, base64Content, commitMsg) {
    let sha = undefined;
    try {
      const existing = await ghRequest(repoPath, "GET");
      sha = existing.sha;
    } catch (_) {}
    await ghRequest(repoPath, "PUT", { message: commitMsg, content: base64Content, ...(sha ? { sha } : {}) });
  }

  async function publishContentJson(msg = "chore: update portfolio content.json") {
    const text = JSON.stringify(content, null, 2) + "\n";
    const bytes = new TextEncoder().encode(text);
    await ghPutFile("data/content.json", bytesToBase64(bytes), msg);
  }

  $("#btn-test-gh").addEventListener("click", async () => {
    const tok = $("#gh-token").value.trim();
    if (!tok) return toast("Paste a fine-grained PAT first.");
    sessionStorage.setItem("sr_gh_pat", tok);
    try {
      setStatus("Verifying GitHub access...");
      const meta = await ghRequest("data/content.json", "GET");
      if (meta && meta.content) {
        const decoded = new TextDecoder().decode(Uint8Array.from(atob(meta.content.replace(/\s+/g, "")), (c) => c.charCodeAt(0)));
        content = JSON.parse(decoded);
        renderAllLists();
      }
      ghConnected = true;
      $("#gh-status-pill").textContent = "GitHub Connected ✓";
      $("#btn-publish-json").hidden = false;
      setStatus("Connected! Every new upload publishes directly to GitHub Pages.");
      toast("GitHub connected!");
    } catch (e) {
      ghConnected = false;
      $("#gh-status-pill").textContent = "Connection Failed";
      setStatus(`GitHub error: ${e.message}`);
      toast("Could not connect — check token scope.");
    }
  });

  $("#btn-clear-token").addEventListener("click", () => {
    sessionStorage.removeItem("sr_gh_pat");
    $("#gh-token").value = "";
    ghConnected = false;
    $("#gh-status-pill").textContent = "Offline Export Mode";
    $("#btn-publish-json").hidden = true;
    toast("Token cleared from session.");
  });

  $("#btn-export-json").addEventListener("click", () => {
    downloadBlob(new Blob([JSON.stringify(content, null, 2) + "\n"], { type: "application/json" }), "content.json");
    setStatus("Exported content.json — drop it inside data/content.json on GitHub.com.");
  });

  $("#btn-publish-json").addEventListener("click", async () => {
    try {
      setStatus("Pushing data/content.json...");
      await publishContentJson("chore: sync content.json via Studio");
      setStatus("Published data/content.json! GitHub Pages refreshes in ~30 seconds.");
      toast("Published to GitHub!");
    } catch (e) { setStatus(`Publish failed: ${e.message}`); }
  });

  $("#import-json-input").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      content = JSON.parse(await f.text());
      renderAllLists();
      toast("Imported content.json");
    } catch { toast("Invalid JSON file."); }
  });

  async function saveOrDownloadAsset(folder, file, baseName, compress) {
    const processed = await compressImageIfNeeded(file, 1600, compress);
    const filename = `${slug(baseName)}-${Date.now().toString(36)}.${processed.ext}`;
    const repoPath = `${folder}/${filename}`;
    if (ghConnected) {
      setStatus(`Uploading ${repoPath} to GitHub...`);
      await ghPutFile(repoPath, bytesToBase64(processed.bytes), `feat: upload ${repoPath}`);
    } else {
      downloadBlob(processed.blob, filename);
      setStatus(`Downloaded ${filename} — place it in ${folder}/ on GitHub.com along with exported content.json.`);
    }
    return repoPath;
  }

  // Save Certificate
  $("#cert-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!pendingFiles.cert) return toast("Please attach a certificate image or PDF.");
    const btn = $("#btn-save-cert"); btn.disabled = true; btn.textContent = "Saving...";
    try {
      const title = $("#c-title").value.trim();
      const repoPath = await saveOrDownloadAsset("uploads/certificates", pendingFiles.cert, title, $("#c-compress").checked);
      content.certificates = content.certificates || [];
      content.certificates.unshift({
        id: slug(title) + "-" + Date.now().toString(36),
        title,
        category: $("#c-cat").value,
        issuer: $("#c-issuer").value.trim(),
        date: $("#c-date").value.trim(),
        verifyUrl: $("#c-url").value.trim(),
        note: $("#c-note").value.trim(),
        file: repoPath,
      });
      if (ghConnected) await publishContentJson(`feat: add certificate "${title}"`);
      e.target.reset(); pendingFiles.cert = null;
      $("#cert-preview").classList.add("hidden"); $("#cert-drop-hint").classList.remove("hidden");
      renderAllLists();
      toast(ghConnected ? "Certificate published live!" : "Certificate added — export content.json too.");
    } catch (err) { setStatus(`Error: ${err.message}`); toast("Upload failed."); }
    finally { btn.disabled = false; btn.textContent = "Add Certificate"; }
  });

  // Save Project
  $("#proj-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#btn-save-proj"); btn.disabled = true; btn.textContent = "Saving...";
    try {
      const title = $("#p-title").value.trim();
      let cover = "assets/covers/xovix.svg";
      if (pendingFiles.proj) cover = await saveOrDownloadAsset("uploads/projects", pendingFiles.proj, title, true);
      content.projects = content.projects || [];
      content.projects.unshift({
        id: slug(title) + "-" + Date.now().toString(36),
        title,
        badge: $("#p-badge").value.trim() || "New Build",
        category: $("#p-cat").value,
        year: $("#p-year").value.trim() || "2026",
        featured: $("#p-featured").checked,
        repoName: ($("#p-repo").value.split("/").pop() || "").replace(/\.git$/, ""),
        summary: $("#p-summary").value.trim(),
        highlights: $("#p-highlights").value.split(/\n+/).map((x) => x.trim()).filter(Boolean),
        stack: $("#p-stack").value.split(",").map((x) => x.trim()).filter(Boolean),
        cover,
        repoUrl: $("#p-repo").value.trim(),
        liveUrl: $("#p-live").value.trim(),
      });
      if (ghConnected) await publishContentJson(`feat: add project "${title}"`);
      e.target.reset(); pendingFiles.proj = null;
      $("#proj-preview").classList.add("hidden"); $("#proj-drop-hint").classList.remove("hidden");
      renderAllLists();
      toast(ghConnected ? "Project published live!" : "Project added — export content.json.");
    } catch (err) { setStatus(`Error: ${err.message}`); toast("Upload failed."); }
    finally { btn.disabled = false; btn.textContent = "Add Project"; }
  });

  // Save Gallery Photo
  $("#gal-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!pendingFiles.gal) return toast("Drop a photo first.");
    const btn = $("#btn-save-gal"); btn.disabled = true; btn.textContent = "Saving...";
    try {
      const caption = $("#g-caption").value.trim();
      const repoPath = await saveOrDownloadAsset("uploads/gallery", pendingFiles.gal, caption, true);
      content.gallery = content.gallery || [];
      content.gallery.unshift({ id: slug(caption) + "-" + Date.now().toString(36), caption, meta: $("#g-meta").value.trim(), file: repoPath });
      if (ghConnected) await publishContentJson(`feat: add photo "${caption}"`);
      e.target.reset(); pendingFiles.gal = null;
      $("#gal-preview").classList.add("hidden"); $("#gal-drop-hint").classList.remove("hidden");
      renderAllLists();
      toast(ghConnected ? "Photo published live!" : "Photo added — export content.json.");
    } catch (err) { setStatus(`Error: ${err.message}`); toast("Upload failed."); }
    finally { btn.disabled = false; btn.textContent = "Add Photo"; }
  });

  // Update Avatar
  $("#avatar-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!pendingFiles.avatar) return toast("Choose a profile photo first.");
    const btn = $("#btn-save-avatar"); btn.disabled = true; btn.textContent = "Saving...";
    try {
      const repoPath = await saveOrDownloadAsset("uploads/gallery", pendingFiles.avatar, "avatar", true);
      content.profile.avatar = repoPath;
      if (ghConnected) await publishContentJson("feat: update profile avatar");
      pendingFiles.avatar = null;
      $("#avatar-preview").classList.add("hidden"); $("#avatar-drop-hint").classList.remove("hidden");
      toast(ghConnected ? "Profile photo updated live!" : "Avatar saved — export content.json.");
    } catch (err) { setStatus(`Error: ${err.message}`); }
    finally { btn.disabled = false; btn.textContent = "Update Avatar"; }
  });

  function renderAllLists() {
    const certs = content.certificates || [], projs = content.projects || [], gal = content.gallery || [];
    $("#count-certs").textContent = String(certs.length);
    $("#count-projs").textContent = String(projs.length);
    $("#count-gal").textContent = String(gal.length);

    $("#list-certs").innerHTML = certs.length ? certs.map((c, i) => `
      <div class="manage-item">
        <div class="manage-item-info">
          ${c.file.endsWith(".pdf") ? `<div class="manage-thumb" style="display:grid;place-items:center;font-size:10px;font-family:var(--font-mono)">PDF</div>` : `<img class="manage-thumb" src="${esc(c.file)}" alt="" />`}
          <div><strong>${esc(c.title)}</strong><span>${esc(c.category)} · ${esc(c.issuer)} · ${esc(c.date)}</span></div>
        </div>
        <button class="btn-danger" data-del="certificates:${i}">Remove</button>
      </div>`).join("") : `<p class="muted">No certificates yet.</p>`;

    $("#list-projs").innerHTML = projs.map((p, i) => `
      <div class="manage-item">
        <div class="manage-item-info">
          <img class="manage-thumb" src="${esc(p.cover || "assets/covers/xovix.svg")}" alt="" />
          <div><strong>${esc(p.title)}</strong><span>${esc(p.badge || p.category)} · ${esc(p.year || "")}</span></div>
        </div>
        <button class="btn-danger" data-del="projects:${i}">Remove</button>
      </div>`).join("");

    $("#list-gal").innerHTML = gal.length ? gal.map((g, i) => `
      <div class="manage-item">
        <div class="manage-item-info">
          <img class="manage-thumb" src="${esc(g.file)}" alt="" />
          <div><strong>${esc(g.caption)}</strong><span>${esc(g.meta || "")}</span></div>
        </div>
        <button class="btn-danger" data-del="gallery:${i}">Remove</button>
      </div>`).join("") : `<p class="muted">No photos yet.</p>`;

    $$("[data-del]").forEach((b) => b.addEventListener("click", async () => {
      const [key, idx] = b.getAttribute("data-del").split(":");
      content[key].splice(Number(idx), 1);
      renderAllLists();
      if (ghConnected) {
        try { await publishContentJson(`chore: remove item from ${key}`); toast("Updated live on GitHub."); }
        catch (err) { setStatus(`Delete sync failed: ${err.message}`); }
      } else {
        setStatus("Removed locally — click Export content.json to save changes.");
      }
    }));
  }

  fetch("data/content.json?t=" + Date.now())
    .then((r) => r.json())
    .then((j) => { content = j; renderAllLists(); })
    .catch(() => { content = { profile: {}, projects: [], certificates: [], gallery: [] }; setStatus("Could not load data/content.json — running empty draft."); });
})();
