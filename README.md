<div align="center">

<img src=".github/assets/banner.svg" alt="TeioTech 每日科技" width="100%">

<br>

[![在线访问](https://img.shields.io/badge/在线访问-teio980.github.io%2FTeioTech-2563eb?style=for-the-badge&logo=googlechrome&logoColor=white)](https://teio980.github.io/TeioTech/)

[![自动更新](https://img.shields.io/github/actions/workflow/status/teio980/TeioTech/update.yml?label=自动更新&style=flat-square&logo=githubactions&logoColor=white)](https://github.com/teio980/TeioTech/actions)
![来源](https://img.shields.io/badge/来源-35_个-6b9bff?style=flat-square)
![更新频率](https://img.shields.io/badge/更新-每_3_小时-22c55e?style=flat-square)
![翻译](https://img.shields.io/badge/翻译-免费_·_无需_Key-f59e0b?style=flat-square)
![Python](https://img.shields.io/badge/Python-3.12-3776ab?style=flat-square&logo=python&logoColor=white)

**一个页面看完当天的科技数码新闻。**<br>
The Verge、TechCrunch、IT之家、少数派、Hacker News、GitHub Trending……自动汇总、自动翻译、自动分类。

</div>

<br>

## ✨ 打开就能用

👉 **[teio980.github.io/TeioTech](https://teio980.github.io/TeioTech/)** —— 不用注册，不用装任何东西，手机电脑都能看。

| 想做什么 | 怎么做 |
| --- | --- |
| 🇨🇳 **全部看中文** | 点右上角 **「中文」**，英文新闻全部切成中文，下次打开自动记住 |
| 🔤 **只翻译某一条** | 点那条新闻下的 **Translate** |
| 🏷️ **只看某类新闻** | 点顶部分类标签：AI · 苹果 · 手机 · 电脑硬件 · 游戏 · 汽车出行 · 开发者 · 安全 · 科学航天 · 互联网 |
| 📰 **只看某个网站** | 用搜索框右边的来源下拉框 |
| 🔍 **找关键词** | 在搜索框输入，标题和摘要都会搜 |
| 📅 **看前几天的新闻** | 用 **‹ ›** 翻天，或直接在日期下拉框里选（保留最近 90 天） |
| 🌗 **深色 / 浅色** | 点右上角 **◐** |
| 🩺 **哪些来源今天没抓到** | 滚到页面最底部，展开来源状态 |

> 日期按北京时间（UTC+8）划分；每 3 小时有一批新新闻。

<br>

## ⚙️ 它是怎么跑起来的

<div align="center">
<img src=".github/assets/flow.svg" alt="抓取 → 翻译 → 分类 → 发布" width="90%">
</div>

全程由 GitHub Actions 定时跑，不需要服务器，也不需要任何 API Key。

<br>

## 🍴 部署一个你自己的

只要 3 步，几分钟搞定：

1. 右上角 **Fork** 这个仓库
2. 进入你的仓库 **Settings → Pages → Build and deployment → Source**，选 **GitHub Actions**
3. 打开 **Actions** 页，选 **「抓取新闻并部署」** → **Run workflow**

跑完后访问 `https://<你的用户名>.github.io/TeioTech/`。之后每 3 小时它会自己更新，不用再管。

<br>

## 🛠️ 按自己口味改

<details>
<summary><b>➕ 增删新闻来源</b> —— 改 <code>crawler/sources.yaml</code></summary>

<br>

一行一个来源，大部分网站给个 RSS 地址就行：

```yaml
- {name: 少数派, type: rss, lang: zh, url: "https://sspai.com/feed"}
- {name: MacRumors, type: rss, lang: en, url: "https://feeds.macrumors.com/MacRumors-All", category: 苹果}
- {name: Hacker News, type: hn, lang: en, url: "https://hacker-news.firebaseio.com/v0", limit: 30}
```

| 字段 | 说明 |
| --- | --- |
| `type` | `rss`（绝大多数）、`hn`（Hacker News）、`github_trending` |
| `lang` | `en` 或 `zh`，英文会自动翻译成中文 |
| `category` | 可选，关键词没命中时归到这个分类 |
| `limit` | 可选，每次最多取几条，默认 40 |

不想要某个来源，删掉那一行即可。

</details>

<details>
<summary><b>🏷️ 调整分类</b> —— 改 <code>crawler/classify.py</code></summary>

<br>

顶部的 `CATEGORIES` 就是分类词典：分类名 → 关键词列表。往列表里加词、或者加一个新分类都行。英文按整词匹配，中文按包含匹配。

```python
"游戏": ["game", "gaming", "playstation", "nintendo", "steam", "游戏", "任天堂", ...],
```

</details>

<details>
<summary><b>⏰ 改更新频率</b> —— 改 <code>.github/workflows/update.yml</code></summary>

<br>

```yaml
- cron: "0 */3 * * *"   # 每 3 小时；改成 "0 */1 * * *" 就是每小时
```

</details>

<br>

## 💻 在自己电脑上跑

```bash
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt

.venv/bin/python -m crawler.main   # 抓一次新闻
./serve.sh                         # 自动打开 http://localhost:8765
```

`./serve.sh 9000` 可以换端口。

<br>

<div align="center">
<sub>Made with ☕ by <a href="https://github.com/teio980">teio980</a> · 新闻版权归各原始来源所有</sub>
</div>
