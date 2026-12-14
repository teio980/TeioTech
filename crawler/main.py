"""入口：抓取 → 去重 → 翻译 → 分类 → 按日期(UTC+8)合并写入 site/data/。

用法：python -m crawler.main
"""
from __future__ import annotations

import json
import re
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import yaml

from .classify import classify
from .fetch import fetch_all
from .translate import is_chinese, translate_many

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "site" / "data"
SOURCES = Path(__file__).with_name("sources.yaml")

TZ = timezone(timedelta(hours=8))
MAX_AGE = timedelta(hours=48)   # 只收录最近 48 小时发布的新闻
LOOKBACK_DAYS = 3               # 与最近几天的已有数据去重
KEEP_DAYS = 90                  # 数据保留天数


def day_of(iso: str) -> str:
    return datetime.fromisoformat(iso).astimezone(TZ).strftime("%Y-%m-%d")


def title_key(title: str) -> str:
    return re.sub(r"[\W_]+", "", title.lower())


def load_day(day: str) -> dict:
    path = DATA / f"{day}.json"
    if path.exists():
        return json.loads(path.read_text("utf-8"))
    return {"date": day, "items": []}


def save_json(path: Path, obj) -> None:
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=1) + "\n", "utf-8")


def translate_items(items: list[dict]) -> None:
    """给缺少中文的条目补上 title_zh / summary_zh。"""
    need_title = [it for it in items if not it.get("title_zh")]
    need_sum = [it for it in items if it.get("summary") and not it.get("summary_zh")]
    for it in need_title:
        if is_chinese(it["title"]):
            it["lang"], it["title_zh"] = "zh", it["title"]
    for it in need_sum:
        if it.get("lang") == "zh" or is_chinese(it["summary"]):
            it["summary_zh"] = it["summary"]
    need_title = [it for it in need_title if not it.get("title_zh")]
    need_sum = [it for it in need_sum if not it.get("summary_zh")]
    for it in need_title:
        it["lang"] = "en"
    if not need_title and not need_sum:
        return
    texts = [it["title"] for it in need_title] + [it["summary"] for it in need_sum]
    out = translate_many(texts)
    for it, zh in zip(need_title, out[: len(need_title)]):
        it["title_zh"] = zh
    for it, zh in zip(need_sum, out[len(need_title):]):
        it["summary_zh"] = zh
    ok = sum(1 for x in out if x)
    print(f"翻译：{ok}/{len(texts)} 段成功")


def main() -> int:
    t0 = time.time()
    DATA.mkdir(parents=True, exist_ok=True)
    now = datetime.now(timezone.utc)
    sources = yaml.safe_load(SOURCES.read_text("utf-8"))

    fetched, errors, counts = fetch_all(sources)
    for name, n in counts.items():
        flag = f"  ✗ {errors[name]}" if name in errors else ""
        print(f"  {name:<18} {n:>3}{flag}")
    print(f"抓取：{len(fetched)} 条，失败来源 {len(errors)} 个")

    # 载入最近几天的已有数据
    today = now.astimezone(TZ).date()
    days = {(today - timedelta(days=i)).isoformat(): None for i in range(LOOKBACK_DAYS)}
    for d in days:
        days[d] = load_day(d)
    by_id = {it["id"]: it for d in days.values() for it in d["items"]}
    seen_titles = {title_key(it["title"]) for it in by_id.values()}

    new_items: list[dict] = []
    for it in fetched:
        old = by_id.get(it["id"])
        if old:  # 已收录：只刷新热度
            for k in ("score", "comments"):
                if it.get(k) is not None:
                    old[k] = it[k]
            continue
        pub = datetime.fromisoformat(it["published"])
        if pub > now:
            it["published"] = now.isoformat(timespec="seconds")
        elif now - pub > MAX_AGE:
            continue
        key = title_key(it["title"])
        if key in seen_titles:
            continue
        seen_titles.add(key)
        by_id[it["id"]] = it
        new_items.append(it)
    print(f"新增：{len(new_items)} 条")

    # 新条目 + 之前翻译失败的条目一起翻译
    pending = new_items + [it for d in days.values() for it in d["items"]
                           if not it.get("title_zh") or (it.get("summary") and not it.get("summary_zh"))]
    translate_items(pending)

    for it in new_items:
        it["category"] = classify(it)
        it.pop("hint", None)
        d = day_of(it["published"])
        if d not in days:
            days[d] = load_day(d)
        days[d]["items"].append(it)

    stamp = now.astimezone(TZ).isoformat(timespec="seconds")
    for d, data in days.items():
        if not data["items"]:
            continue
        data["items"].sort(key=lambda x: x["published"], reverse=True)
        data["updated"] = stamp
        save_json(DATA / f"{d}.json", data)

    # 清理过期数据 + 写索引
    cutoff = (today - timedelta(days=KEEP_DAYS)).isoformat()
    dates = []
    for p in sorted(DATA.glob("????-??-??.json"), reverse=True):
        if p.stem < cutoff:
            p.unlink()
            continue
        dates.append({"date": p.stem, "count": len(json.loads(p.read_text("utf-8"))["items"])})
    save_json(DATA / "index.json", {
        "updated": stamp,
        "dates": dates,
        "sources": {name: {"count": counts[name], "error": errors.get(name)} for name in counts},
    })
    print(f"完成，用时 {time.time() - t0:.1f}s")
    return 0


if __name__ == "__main__":
    sys.exit(main())
