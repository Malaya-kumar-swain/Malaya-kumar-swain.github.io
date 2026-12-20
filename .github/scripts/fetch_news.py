#!/usr/bin/env python3
"""Builds data/news.json for the "AI pulse" line on malayakumarswain.com.

Runs every 6 hours in GitHub Actions (see .github/workflows/ai-news.yml).
Standard library only. Guardrails:
  * allowlist of official AI-lab feeds (no general news sites),
  * word blocklist (employer, competitors, negative or political topics),
  * data/news_hide.json lets you hide any headline by a word or phrase,
  * max 2 items per source, 14-day freshness window, headlines are never edited
    (anything too long is skipped, not cut).
The mix is about 40% your own updates, 40% lab announcements, 20% paper of the day.
"""
import gzip, json, re, sys, urllib.request, html
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
OUT = DATA / "news.json"

LAB_FEEDS = [
    ("OpenAI", "https://openai.com/news/rss.xml"),
    ("Google DeepMind", "https://deepmind.google/blog/rss.xml"),
    ("Google Research", "https://research.google/blog/rss/"),
    ("Hugging Face", "https://huggingface.co/blog/feed.xml"),
    ("Microsoft Research", "https://www.microsoft.com/en-us/research/feed/"),
    ("NVIDIA", "https://blogs.nvidia.com/feed/"),
]
PAPERS_API = "https://huggingface.co/api/daily_papers?limit=20"

BLOCK = [
    # employer and competitors: never show news about them next to your name
    "jio", "reliance", "airtel", "vodafone", "bsnl", "ambani",
    # negative, legal or political topics
    "lawsuit", "sue", "sued", "court", "fraud", "scam", "layoff", "laid off", "fired",
    "death", "dies", "died", "kill", "killed", "suicide", "war", "weapon", "military", "missile",
    "scandal", "boycott", "cancel", "ban", "banned", "breach", "hack", "hacked", "leak", "leaked",
    "crisis", "controversy", "whistleblower", "investigation", "probe", "arrest", "election",
    "politic", "trump", "modi", "congress", "senate", "tariff", "porn", "nsfw", "deepfake",
    "abuse", "harm", "danger", "threat", "attack", "exploit", "victim", "racist",
    "mandate", "antitrust", "regulator", "lobby", "policy", "risk", "europe", "china", "government",
]
MAX_LEN = 120
MAX_PER_SOURCE = 2
FRESH_DAYS = 14
UA = "malayakumarswain.com AI-pulse bot (+https://malayakumarswain.com)"


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=25) as r:
        data = r.read()
    return gzip.decompress(data) if data[:2] == b"\x1f\x8b" else data


def clean(text):
    text = html.unescape(re.sub(r"<[^>]+>", "", text or ""))
    return re.sub(r"\s+", " ", text).strip()


def blocked(title, extra):
    """True if an outside headline hits the word blocklist or your hide list."""
    low = " " + title.lower() + " "
    for w in BLOCK + extra:
        w = w.lower().strip()
        if not w:
            continue
        if re.search(r"(?<![a-z])" + re.escape(w), low):
            return True
    return False


def parse_date(s):
    if not s:
        return None
    try:
        d = parsedate_to_datetime(s)
    except Exception:
        try:
            d = datetime.fromisoformat(s.replace("Z", "+00:00"))
        except Exception:
            return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def feed_items(xml_bytes):
    root = ET.fromstring(xml_bytes)
    out = []
    for el in root.iter():
        tag = el.tag.split("}")[-1]
        if tag not in ("item", "entry"):
            continue
        title, date = None, None
        for c in el:
            ct = c.tag.split("}")[-1]
            if ct == "title":
                title = clean(c.text)
            elif ct in ("pubDate", "published", "updated", "date") and not date:
                date = parse_date((c.text or "").strip())
        if title:
            out.append((title, date))
    return out


def main():
    now = datetime.now(timezone.utc)
    hide = json.loads((DATA / "news_hide.json").read_text()) if (DATA / "news_hide.json").exists() else []
    own = json.loads((DATA / "own_updates.json").read_text()) if (DATA / "own_updates.json").exists() else []

    labs = []
    for source, url in LAB_FEEDS:
        try:
            items = feed_items(get(url))
        except Exception as e:
            print(f"skip {source}: {e}", file=sys.stderr)
            continue
        kept = 0
        for title, date in items:
            if kept >= MAX_PER_SOURCE:
                break
            if not date or now - date > timedelta(days=FRESH_DAYS):
                continue
            if len(title) > MAX_LEN or blocked(title, hide):
                continue
            labs.append({"source": source, "title": title, "kind": "lab", "date": date.date().isoformat()})
            kept += 1
    labs.sort(key=lambda x: x["date"], reverse=True)

    papers = []
    try:
        for p in json.loads(get(PAPERS_API)):
            t = clean((p.get("paper") or {}).get("title") or p.get("title"))
            if t and len(t) <= MAX_LEN and not blocked(t, hide):
                papers.append({"source": "Paper of the day", "title": t, "kind": "paper",
                               "date": now.date().isoformat()})
                break
    except Exception as e:
        print(f"skip papers: {e}", file=sys.stderr)

    mine = [{"source": o.get("source", "My work"), "title": o["title"], "kind": "own", "date": o.get("date", "")}
            for o in own if o.get("title") and not any(h.lower() in o["title"].lower() for h in hide if h)]

    # interleave: own, lab, own, lab, paper ... (about 40/40/20)
    labs, mine = labs[:6], mine[:6]
    items, li, mi = [], 0, 0
    while li < len(labs) or mi < len(mine):
        if mi < len(mine): items.append(mine[mi]); mi += 1
        if li < len(labs): items.append(labs[li]); li += 1
        if len(items) in (4, 5) and papers:
            items.append(papers.pop(0))
    items += papers
    items = items[:15]

    if len([i for i in items if i["kind"] != "own"]) == 0:
        print("no outside items fetched; keeping the previous file", file=sys.stderr)
        return

    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    if old.get("items") == items:
        print("no change")
        return
    OUT.write_text(json.dumps({"updated": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "items": items},
                              ensure_ascii=False, indent=1) + "\n")
    print(f"wrote {len(items)} items")


if __name__ == "__main__":
    main()
