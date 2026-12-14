"""基于关键词的简单分类。英文关键词按单词边界匹配，中文按子串匹配。"""
from __future__ import annotations

import re

CATEGORIES: dict[str, list[str]] = {
    "AI": [
        "ai", "a.i.", "artificial intelligence", "llm", "gpt", "chatgpt", "openai", "anthropic", "claude",
        "gemini", "copilot", "deepseek", "mistral", "llama", "machine learning", "neural", "agent", "agents",
        "chatbot", "generative", "diffusion", "人工智能", "大模型", "智能体", "机器学习", "生成式", "豆包", "文心",
        "通义", "千问", "kimi", "智谱", "算力", "具身智能", "机器人",
    ],
    "苹果": [
        "apple", "iphone", "ipad", "macbook", "mac", "macos", "ios", "ipados", "watchos", "visionos",
        "vision pro", "airpods", "apple watch", "tim cook", "苹果", "库克",
    ],
    "手机": [
        "smartphone", "phone", "android", "pixel", "galaxy", "samsung", "xiaomi", "oneplus", "oppo", "vivo",
        "huawei", "honor", "motorola", "foldable", "手机", "折叠屏", "安卓", "小米", "华为", "荣耀", "三星",
        "一加", "红米", "鸿蒙", "harmonyos", "影像", "旗舰",
    ],
    "电脑硬件": [
        "laptop", "pc", "cpu", "gpu", "nvidia", "amd", "intel", "ryzen", "geforce", "radeon", "rtx", "ssd",
        "motherboard", "monitor", "keyboard", "chip", "chips", "semiconductor", "tsmc", "qualcomm",
        "snapdragon", "arm", "processor", "ram", "ddr5", "笔记本", "显卡", "处理器", "芯片", "主板", "显示器",
        "键盘", "内存", "硬盘", "英伟达", "英特尔", "台积电", "高通", "骁龙", "半导体", "酷睿", "锐龙",
    ],
    "游戏": [
        "game", "games", "gaming", "playstation", "ps5", "xbox", "nintendo", "switch 2", "steam", "valve",
        "gta", "esports", "游戏", "主机", "任天堂", "索尼", "电竞", "玩家",
    ],
    "汽车出行": [
        "ev", "evs", "electric vehicle", "tesla", "byd", "rivian", "waymo", "self-driving", "autonomous",
        "car", "cars", "charging", "电动车", "新能源", "汽车", "特斯拉", "比亚迪", "蔚来", "理想", "小鹏",
        "问界", "智驾", "自动驾驶", "车型", "上市", "充电",
    ],
    "开发者": [
        "github", "open source", "open-source", "linux", "rust", "python", "javascript", "typescript",
        "developer", "developers", "programming", "compiler", "database", "kubernetes", "api", "sdk",
        "开源", "开发者", "编程", "程序员", "数据库", "框架", "代码",
    ],
    "安全": [
        "security", "hack", "hacked", "hackers", "breach", "vulnerability", "malware", "ransomware",
        "exploit", "cve", "phishing", "privacy", "安全", "漏洞", "黑客", "攻击", "隐私", "泄露", "勒索",
    ],
    "科学航天": [
        "space", "nasa", "spacex", "rocket", "satellite", "starlink", "moon", "mars", "quantum", "physics",
        "climate", "science", "scientists", "航天", "火箭", "卫星", "星链", "量子", "科学家", "研究人员",
    ],
    "互联网": [
        "google", "meta", "facebook", "instagram", "tiktok", "amazon", "microsoft", "netflix", "spotify",
        "x.com", "twitter", "musk", "startup", "funding", "raises", "ipo", "acquisition", "acquire",
        "antitrust", "regulation", "layoffs", "earnings", "revenue", "互联网", "融资", "上市", "收购", "裁员",
        "财报", "营收", "腾讯", "阿里", "字节", "百度", "京东", "美团", "拼多多", "反垄断",
    ],
}

_PATTERNS: dict[str, list[re.Pattern]] = {}
for cat, words in CATEGORIES.items():
    pats = []
    for w in words:
        if re.search(r"[㐀-鿿]", w):
            pats.append(re.compile(re.escape(w)))
        else:
            pats.append(re.compile(r"(?<![a-z0-9])" + re.escape(w) + r"(?![a-z0-9])", re.I))
    _PATTERNS[cat] = pats


def classify(item: dict) -> str:
    # 标题权重 3，摘要权重 1
    title = " ".join(filter(None, [item.get("title"), item.get("title_zh")]))
    summary = " ".join(filter(None, [item.get("summary"), item.get("summary_zh")]))
    best, best_score = None, 0
    for cat, pats in _PATTERNS.items():
        score = sum(3 for p in pats if p.search(title)) + sum(1 for p in pats if p.search(summary))
        if score > best_score:
            best, best_score = cat, score
    if best_score >= 2 or (best and not item.get("hint")):
        return best
    return item.get("hint") or best or "综合"
