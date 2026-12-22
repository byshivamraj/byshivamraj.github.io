"""Auto-syncs Shivam Raj's portfolio (data/content.json + sitemap.xml).

- Pulls public repositories via GitHub REST API (zero secrets required).
- Automatically promotes the most recently pushed build to Latest (`featured: true`)
  and moves older builds into Archive (`featured: false`).
- Preserves custom highlights, architecture notes, SVG covers, and screenshots.
- Optionally pulls public RSS/Atom feeds configured in `settings.autoSync.feeds`
  (e.g., YouTube channel XML, Dev.to, Medium, Substack) into `posts`.
"""
from __future__ import annotations

import json
import os
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT_PATH = ROOT / "data" / "content.json"
SITEMAP_PATH = ROOT / "sitemap.xml"


def _slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", (text or "item").lower()).strip("-")[:48] or "item"


def _pretty_title(repo_name: str) -> str:
    raw = (repo_name or "").replace("_", " ").replace("-", " ").strip()
    if raw.isupper() and len(raw) <= 8:
        return raw
    return " ".join(w if w.isupper() and len(w) <= 4 else w.capitalize() for w in raw.split())


def _fetch_json(url: str) -> object:
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "byshivamraj-portfolio-sync/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "byshivamraj-portfolio-sync/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read().decode("utf-8", errors="replace")


def sync_repos(data: dict) -> bool:
    settings = data.get("settings") or {}
    cfg = settings.get("autoSync") or {}
    if cfg.get("enabled") is False:
        return False

    username = ((data.get("profile") or {}).get("githubUsername") or "byshivamraj").strip()
    excludes = {x.lower() for x in (cfg.get("excludeRepos") or [username, f"{username}.github.io", ".github"])}
    max_archive = int(cfg.get("maxArchive") or 20)

    repos = _fetch_json(f"https://api.github.com/users/{username}/repos?per_page=100&sort=pushed&direction=desc")
    if not isinstance(repos, list):
        return False

    valid = [
        r for r in repos
        if isinstance(r, dict)
        and not r.get("fork")
        and not r.get("archived")
        and str(r.get("name") or "").lower() not in excludes
        and not str(r.get("name") or "").startswith(".")
    ]
    valid.sort(key=lambda r: str(r.get("pushed_at") or r.get("updated_at") or ""), reverse=True)
    if not valid:
        return False

    existing_list = data.get("projects") or []
    by_repo = {str(p.get("repoName") or "").lower(): p for p in existing_list if p.get("repoName")}
    manual_only = [p for p in existing_list if not p.get("repoName")]

    merged: list[dict] = []
    for idx, r in enumerate(valid[: max_archive + 1]):
        rname = str(r.get("name") or "")
        rkey = rname.lower()
        pushed_iso = str(r.get("pushed_at") or r.get("updated_at") or "")
        year = pushed_iso[:4] if len(pushed_iso) >= 4 else str(datetime.now(timezone.utc).year)
        desc = (r.get("description") or "").strip()
        lang = (r.get("language") or "").strip()
        topics = [t for t in (r.get("topics") or []) if t]
        live = (r.get("homepage") or "").strip()
        is_latest = idx == 0

        cur = dict(by_repo.get(rkey) or {})
        if cur:
            cur["featured"] = is_latest
            cur["pushedAt"] = pushed_iso
            cur["stars"] = int(r.get("stargazers_count") or 0)
            if lang:
                cur["primaryLanguage"] = lang
            if live and not cur.get("liveUrl"):
                cur["liveUrl"] = live
            if is_latest:
                cur["badge"] = "Latest Build"
            elif cur.get("badge") == "Latest Build":
                cur["badge"] = "Archive Build"
            merged.append(cur)
        else:
            stack = ([lang] if lang else []) + [t.replace("-", " ").title() for t in topics[:5]]
            merged.append({
                "id": _slug(rname),
                "title": _pretty_title(rname),
                "badge": "Latest Build" if is_latest else "Archive Build",
                "category": "AI & Systems" if any("ai" in t or "ml" in t for t in topics) else (lang or "Software"),
                "year": year,
                "featured": is_latest,
                "published": True,
                "autoSynced": True,
                "repoName": rname,
                "pushedAt": pushed_iso,
                "stars": int(r.get("stargazers_count") or 0),
                "primaryLanguage": lang,
                "summary": desc or f"{_pretty_title(rname)} — recently shipped software build.",
                "highlights": [f"Built with {lang}." if lang else "Open-source engineering build.", f"Automatically synced from latest push ({pushed_iso[:10]})."],
                "stack": stack[:6],
                "cover": "",
                "screenshots": [],
                "repoUrl": str(r.get("html_url") or f"https://github.com/{username}/{rname}"),
                "liveUrl": live,
            })

    # Keep any manually added non-repo projects right after synced items
    for mp in manual_only:
        mp = dict(mp)
        mp["featured"] = False
        merged.append(mp)

    # Preserve order for synced items; update only if meaningfully changed
    old_snap = json.dumps(existing_list, sort_keys=True)
    new_snap = json.dumps(merged, sort_keys=True)
    if old_snap == new_snap:
        return False
    data["projects"] = merged
    return True


def sync_feeds(data: dict) -> bool:
    feeds = ((data.get("settings") or {}).get("autoSync") or {}).get("feeds") or []
    if not feeds:
        return False
    existing_posts = data.get("posts") or []
    manual_posts = [p for p in existing_posts if not p.get("autoFeed")]
    seen_urls = {str(p.get("url") or "").strip() for p in manual_posts}
    synced_posts: list[dict] = []

    for fcfg in feeds:
        if isinstance(fcfg, str):
            url, platform = fcfg, "Post"
        elif isinstance(fcfg, dict):
            url, platform = str(fcfg.get("url") or ""), str(fcfg.get("platform") or "Post")
        else:
            continue
        if not url.startswith(("https://", "http://")):
            continue
        try:
            xml_txt = _fetch_text(url)
            root = ET.fromstring(xml_txt)
        except Exception as e:
            print(f"[feed skip] {url}: {e}")
            continue
        # Support both RSS (<item>) and Atom (<entry>)
        items = root.findall(".//item")[:6]
        if items:
            for it in items:
                title = (it.findtext("title") or "").strip()
                link = (it.findtext("link") or "").strip()
                pub = (it.findtext("pubDate") or "").strip()[:16]
                desc = re.sub(r"<[^>]+>", "", it.findtext("description") or "").strip()[:220]
                if link and link not in seen_urls:
                    seen_urls.add(link)
                    synced_posts.append({
                        "id": f"feed-{_slug(title)[:28]}",
                        "platform": platform,
                        "title": title or platform,
                        "summary": desc,
                        "date": pub,
                        "url": link,
                        "autoFeed": True,
                    })
        else:
            ns = {"a": "http://www.w3.org/2005/Atom"}
            for ent in root.findall(".//a:entry", ns)[:6]:
                title = (ent.findtext("a:title", default="", namespaces=ns) or "").strip()
                link_el = ent.find("a:link", ns)
                link = (link_el.attrib.get("href", "") if link_el is not None else "").strip()
                pub = (ent.findtext("a:published", default="", namespaces=ns) or ent.findtext("a:updated", default="", namespaces=ns) or "")[:10]
                if link and link not in seen_urls:
                    seen_urls.add(link)
                    synced_posts.append({
                        "id": f"feed-{_slug(title)[:28]}",
                        "platform": platform,
                        "title": title or platform,
                        "summary": "",
                        "date": pub,
                        "url": link,
                        "autoFeed": True,
                    })

    combined = manual_posts + synced_posts[:18]
    if json.dumps(existing_posts, sort_keys=True) == json.dumps(combined, sort_keys=True):
        return False
    data["posts"] = combined
    return True


def write_sitemap(data: dict) -> bool:
    base = "https://byshivamraj.github.io"
    urls = [f"  <url>\n    <loc>{base}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>"]
    for p in data.get("projects") or []:
        if p.get("published") is False:
            continue
        pid = p.get("id")
        if pid:
            urls.append(f"  <url>\n    <loc>{base}/project.html?id={pid}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>")
    xml_out = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(urls) + "\n</urlset>\n"
    old = SITEMAP_PATH.read_text(encoding="utf-8") if SITEMAP_PATH.exists() else ""
    if old == xml_out:
        return False
    SITEMAP_PATH.write_text(xml_out, encoding="utf-8")
    return True


def main() -> int:
    data = json.loads(CONTENT_PATH.read_text(encoding="utf-8"))
    changed = False
    try:
        if sync_repos(data):
            changed = True
            print("Updated projects (Latest + Archive) from pushed repositories.")
    except Exception as e:
        print(f"[repo sync warning] {e}")
    try:
        if sync_feeds(data):
            changed = True
            print("Updated social/blog posts from configured RSS feeds.")
    except Exception as e:
        print(f"[feed sync warning] {e}")
    if changed:
        CONTENT_PATH.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if write_sitemap(data):
        changed = True
        print("Updated sitemap.xml.")
    if not changed:
        print("Already up to date — no changes.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
