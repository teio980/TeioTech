# TeioTech 每日科技

每日科技数码新闻聚合站。自动抓取 35 个中英文科技来源（科技媒体、数码评测、Hacker News、GitHub Trending 等），新闻默认显示英文原文，英文标题与摘要预先机器翻译成中文，可一键切换，按分类整理，部署在 GitHub Pages。

- 每 3 小时由 GitHub Actions 自动抓取、翻译、提交数据并部署
- 按北京时间（UTC+8）分日存储，保留最近 90 天，可回看历史
- 界面默认英文；顶部「中文」开关把全部新闻切成中文（记住选择），每条英文新闻也有单独的 Translate 按钮
- 支持分类 / 来源筛选、搜索、深浅色

## 本地运行

```bash
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m crawler.main          # 抓取并写入 site/data/
./serve.sh                                # 打开 http://localhost:8765
```

## 结构

| 路径 | 说明 |
| --- | --- |
| `crawler/sources.yaml` | 新闻来源清单，增删来源改这里 |
| `crawler/fetch.py` | RSS / Hacker News API / GitHub Trending 抓取 |
| `crawler/translate.py` | 免费翻译（Google gtx 接口，MyMemory 兜底），无需 Key |
| `crawler/classify.py` | 关键词分类，调整分类词典改这里 |
| `crawler/main.py` | 去重、翻译、分类、按日合并写入 |
| `site/` | 静态前端，`site/data/` 为爬虫输出 |

翻译失败的条目会留空并在下次运行时自动补翻。

## 部署

仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**，然后在 Actions 页面手动运行一次 “抓取新闻并部署”。
