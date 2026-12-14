"""从各来源抓取新闻，统一成 dict 结构。"""
from __future__ import annotations

import calendar
import hashlib
import html
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import feedparser
import httpx
from bs4 import BeautifulSoup

UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0 Safari/537.36"
)
TIMEOUT = 20
DEFAULT_LIMIT = 40
SUMMARY_MAX = 200

_TRACKING = re.compile(r"^(utm_|fbclid|gclid|ref$|ref_src|source$|from$|spm)", re.I)


def normalize_url(url: str) -> str:
    parts = urlsplit(url.strip())
    query = [(k, v) for k, v in parse_qsl(parts.query) if not _TRACKING.match(k)]
    path = parts.path.rstrip("/") or "/"
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), path, urlencode(query), ""))


def make_id(url: str) -> str:
    return hashlib.sha1(normalize_url(url).encode()).hexdigest()[:12]


def clean_text(raw: str | None, limit: int = SUMMARY_MAX) -> str:
    if not raw:
        return ""
    text = BeautifulSoup(raw, "html.parser").get_text(" ")
    text = re.sub(r"\s+", " ", html.unescape(text)).strip()
    # 去掉常见的 RSS 尾巴
    text = re.sub(r"(The post .* appeared first on .*|Continue reading.*|Read more.*|阅读全文.*|点击查看原文.*|查看原文.*)$",
                  "", text, flags=re.I).strip()
    if len(text) > limit:
        text = text[:limit].rstrip() + "…"
    return text


def _iso(ts: float | None) -> str:
    dt = datetime.fromtimestamp(ts, timezone.utc) if ts else datetime.now(timezone.utc)
    return dt.isoformat(timespec="seconds")


def _item(src: dict, url: str, title: str, summary: str, ts: float | None, score: int | None = None, **extra) -> dict:
    return {
        "id": make_id(url),
        "source": src["name"],
        "url": url,
        "title": re.sub(r"\s+", " ", html.unescape(title)).strip(),
        "summary": summary,
        "published": _iso(ts),
        "score": score,
        "hint": src.get("category"),
        **extra,
    }


def _get(client: httpx.Client, url: str, retries: int = 1) -> httpx.Response:
    for attempt in range(retries + 1):
        try:
            r = client.get(url)
            r.raise_for_status()
            return r
        except (httpx.TimeoutException, httpx.NetworkError):
            if attempt == retries:
                raise


def fetch_rss(client: httpx.Client, src: dict) -> list[dict]:
    feed = feedparser.parse(_get(client, src["url"]).content)
    items = []
    for e in feed.entries[: src.get("limit", DEFAULT_LIMIT)]:
        link, title = e.get("link"), e.get("title")
        if not link or not title:
            continue
        t = e.get("published_parsed") or e.get("updated_parsed")
        ts = calendar.timegm(t) if t else None
        summary = clean_text(e.get("summary") or e.get("description"))
        items.append(_item(src, link, title, summary, ts))
    return items


def fetch_hn(client: httpx.Client, src: dict) -> list[dict]:
    base = src["url"]
    ids = _get(client, f"{base}/topstories.json").json()[: src.get("limit", 30)]

    def one(i: int):
        try:
            return _get(client, f"{base}/item/{i}.json").json()
        except Exception:
            return None

    with ThreadPoolExecutor(10) as ex:
        stories = list(ex.map(one, ids))
    items = []
    for s in stories:
        if not s or s.get("type") != "story" or not s.get("title"):
            continue
        discuss = f"https://news.ycombinator.com/item?id={s['id']}"
        url = s.get("url") or discuss
        items.append(
            _item(src, url, s["title"], "", s.get("time"), s.get("score"),
                  comments=s.get("descendants", 0), discuss=discuss)
        )
    return items


def fetch_github_trending(client: httpx.Client, src: dict) -> list[dict]:
    soup = BeautifulSoup(_get(client, src["url"]).text, "html.parser")
    items = []
    for art in soup.select("article.Box-row")[: src.get("limit", 25)]:
        a = art.select_one("h2 a")
        if not a:
            continue
        repo = re.sub(r"\s+", "", a.get_text())
        desc = art.select_one("p")
        lang = art.select_one("[itemprop=programmingLanguage]")
        today = art.find(string=re.compile(r"stars? today"))
        stars = int(re.sub(r"\D", "", today)) if today else None
        title = repo + (f"（{lang.get_text(strip=True)}）" if lang else "")
        # 仓库名不翻译，只翻译描述
        items.append(
            _item(src, "https://github.com" + a["href"], title,
                  clean_text(desc.get_text() if desc else ""), None, stars, lang="en", title_zh=title)
        )
    return items


FETCHERS = {"rss": fetch_rss, "hn": fetch_hn, "github_trending": fetch_github_trending}


def fetch_all(sources: list[dict]) -> tuple[list[dict], dict[str, str], dict[str, int]]:
    """返回 (items, errors{source: msg}, counts{source: n})。"""
    errors: dict[str, str] = {}
    counts: dict[str, int] = {}
    with httpx.Client(headers={"User-Agent": UA}, timeout=TIMEOUT, follow_redirects=True) as client:

        def run(src):
            try:
                return src, FETCHERS[src["type"]](client, src), None
            except Exception as ex:  # 单个来源失败不影响整体
                return src, [], f"{type(ex).__name__}: {ex}"[:200]

        with ThreadPoolExecutor(8) as ex:
            results = list(ex.map(run, sources))

    items = []
    for src, got, err in results:
        counts[src["name"]] = len(got)
        if err:
            errors[src["name"]] = err
        items.extend(got)
    return items, errors, counts
