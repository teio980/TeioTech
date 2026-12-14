"""免费机器翻译：Google gtx 接口为主，MyMemory 兜底。无需 API Key。"""
from __future__ import annotations

import re
import time

import httpx

GOOGLE = "https://translate.googleapis.com/translate_a/single"
MYMEMORY = "https://api.mymemory.translated.net/get"
CHUNK = 4000  # 每批最大字符数
PAUSE = 0.5   # 请求间隔，防限流

_CJK = re.compile(r"[㐀-鿿豈-﫿]")
_LATIN = re.compile(r"[A-Za-z]")


def is_chinese(text: str) -> bool:
    cjk = len(_CJK.findall(text))
    latin = len(_LATIN.findall(text))
    return cjk > 0 and cjk >= latin * 0.3


def _google(client: httpx.Client, text: str) -> str:
    r = client.post(GOOGLE, params={"client": "gtx", "sl": "auto", "tl": "zh-CN", "dt": "t"}, data={"q": text})
    r.raise_for_status()
    return "".join(seg[0] for seg in r.json()[0] if seg and seg[0])


def _mymemory(client: httpx.Client, text: str) -> str:
    r = client.get(MYMEMORY, params={"q": text[:480], "langpair": "en|zh-CN"})
    r.raise_for_status()
    out = r.json()["responseData"]["translatedText"]
    if not out or "MYMEMORY WARNING" in out:
        raise RuntimeError("mymemory quota")
    return out


def _one(client: httpx.Client, text: str) -> str:
    for fn in (_google, _mymemory):
        try:
            time.sleep(PAUSE)
            return fn(client, text).strip()
        except Exception:
            continue
    return ""


def translate_many(texts: list[str]) -> list[str]:
    """批量翻译。每条一行拼接请求；行数对不上时逐条回退。失败的返回空串。"""
    texts = [re.sub(r"\s+", " ", t).strip() for t in texts]
    out = [""] * len(texts)
    todo = [i for i, t in enumerate(texts) if t]

    batches: list[list[int]] = []
    cur: list[int] = []
    size = 0
    for i in todo:
        n = len(texts[i]) + 1
        if cur and size + n > CHUNK:
            batches.append(cur)
            cur, size = [], 0
        cur.append(i)
        size += n
    if cur:
        batches.append(cur)

    with httpx.Client(timeout=20) as client:
        for batch in batches:
            joined = "\n".join(texts[i] for i in batch)
            lines: list[str] = []
            try:
                time.sleep(PAUSE)
                lines = _google(client, joined).split("\n")
            except Exception:
                pass
            if len(lines) == len(batch):
                for i, line in zip(batch, lines):
                    out[i] = line.strip()
            else:
                for i in batch:
                    out[i] = _one(client, texts[i])
    return out
