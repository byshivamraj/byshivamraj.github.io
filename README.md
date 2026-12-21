# Shivam Raj — Portfolio (`byshivamraj.github.io`)

Clean, fast, editorial developer portfolio with smooth desktop mouse transitions (custom cursor, card spotlight, damped 3D micro-tilt, magnetic buttons, scroll reveals, lightbox viewer) and zero mobile lag.

## How to Upload Certificates, Projects & Photos Easily

### Option 1 — Built-in Visual Studio (`admin.html`) — 1-Click Publish!
1. Open **`https://byshivamraj.github.io/admin.html`** (from phone or PC).
2. *(Optional, for direct 1-click upload)* Create a **fine-grained GitHub Personal Access Token** at `github.com/settings/tokens` scoped **only** to `byshivamraj.github.io` → **Contents: Read & Write**. Paste it into the token box (stored in `sessionStorage` only — clears when tab closes, never committed to Git).
3. Drag & drop your **hackathon/course certificate (PNG/JPG/WebP/PDF)**, **photo**, **project**, or **profile picture**. Large phone photos are auto-compressed to WebP for fast loading.
4. Click **Add** — your live site updates automatically in ~30 seconds!

### Option 2 — Zero-Token Offline Export
1. Open `admin.html` without pasting a token, add your items (it downloads the renamed image/PDF), and click **Export content.json**.
2. Drag-drop the downloaded file into `uploads/certificates/` (or `uploads/gallery/` / `uploads/projects/`) and replace `data/content.json` on GitHub.com.

## File Structure
- `index.html` — Main portfolio
- `admin.html` — Visual upload studio
- `css/styles.css` — Dark/light themes, transitions, responsive layout
- `js/app.js` — Data loader, GitHub API live repo stats, cursor/tilt/spotlight/lightbox
- `js/admin.js` — Drag-drop uploader, WebP compression, GitHub Contents API publisher
- `data/content.json` — Single editable JSON for profile, projects, certificates & gallery
- `assets/covers/` — Custom crisp SVG project covers (`xovix.svg`, `kernel.svg`, `nasa.svg`)
- `uploads/` — Your uploaded certificates, project screenshots & photos
