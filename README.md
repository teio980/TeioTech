<div align="center">

<img src=".github/assets/banner.svg" alt="TeioTech — daily tech news" width="100%">

<br>

[![Open the site](https://img.shields.io/badge/Open_the_site-teio980.github.io%2FTeioTech-2563eb?style=for-the-badge&logo=googlechrome&logoColor=white)](https://teio980.github.io/TeioTech/)

[![Auto update](https://img.shields.io/github/actions/workflow/status/teio980/TeioTech/update.yml?label=auto%20update&style=flat-square&logo=githubactions&logoColor=white)](https://github.com/teio980/TeioTech/actions)
![Sources](https://img.shields.io/badge/sources-35-6b9bff?style=flat-square)
![Refresh](https://img.shields.io/badge/refresh-every_5min-22c55e?style=flat-square)
![Translation](https://img.shields.io/badge/translation-free_·_no_API_key-f59e0b?style=flat-square)
![Python](https://img.shields.io/badge/Python-3.12-3776ab?style=flat-square&logo=python&logoColor=white)

**All of today's tech & gadget news on one page.**<br>
The Verge, TechCrunch, Hacker News, GitHub Trending and more, plus top Chinese tech outlets.<br>
Collected, translated and sorted automatically.

</div>

<br>

## ✨ Just open it

👉 **[teio980.github.io/TeioTech](https://teio980.github.io/TeioTech/)** — no sign-up, nothing to install, works on phone and desktop.

| I want to… | Do this |
| --- | --- |
| 🇨🇳 **Read everything in Chinese** | Tap **「中文」** in the top-right corner. Your choice is remembered next time |
| 🔤 **Translate a single story** | Tap **Translate** under that story |
| 🏷️ **See one topic only** | Tap a category tag: AI · Apple · Phones · PC & Hardware · Gaming · EVs & Mobility · Developers · Security · Science & Space · Internet · New Products |
| 📰 **See one website only** | Use the source dropdown next to the search box |
| 🔍 **Find a keyword** | Type in the search box; it searches titles and summaries |
| 📅 **Read earlier days** | Use **‹ ›** to step through days, or pick a date from the dropdown (last 90 days are kept) |
| 🌗 **Dark / light mode** | Tap **◐** in the top-right corner |
| 🩺 **Check which sources failed today** | Scroll to the bottom and expand the source status |

> Days follow Beijing time (UTC+8). New stories are checked for every 5 minutes.

<br>

## ⚙️ How it works

<div align="center">
<img src=".github/assets/flow.svg" alt="Fetch → Translate → Classify → Publish" width="90%">
</div>

Everything runs on a GitHub Actions schedule. No server and no API keys.

<br>

## 🍴 Run your own copy

Three steps, a few minutes:

1. Click **Fork** at the top right of this repo
2. In your fork, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**
3. Open the **Actions** tab, pick **"Fetch news & deploy"**, then click **Run workflow**

When it finishes, visit `https://<your-username>.github.io/TeioTech/`. From then on it updates itself every 5 minutes.

<br>

## 🛠️ Make it yours

<details>
<summary><b>➕ Add or remove news sources</b> — edit <code>crawler/sources.yaml</code></summary>

<br>

One source per line. For most sites an RSS URL is all you need:

```yaml
- {name: The Verge, type: rss, lang: en, url: "https://www.theverge.com/rss/index.xml"}
- {name: MacRumors, type: rss, lang: en, url: "https://feeds.macrumors.com/MacRumors-All", category: 苹果}
- {name: Hacker News, type: hn, lang: en, url: "https://hacker-news.firebaseio.com/v0", limit: 30}
```

| Field | Meaning |
| --- | --- |
| `type` | `rss` (almost everything), `hn` (Hacker News), `github_trending` |
| `lang` | `en` or `zh`. English stories are translated into Chinese automatically |
| `category` | Optional. Fallback category when no keyword matches |
| `limit` | Optional. Max stories per run, default 40 |

To drop a source, just delete its line.

</details>

<details>
<summary><b>🏷️ Tweak the categories</b> — edit <code>crawler/classify.py</code></summary>

<br>

`CATEGORIES` at the top is the dictionary: category → list of keywords. Add words to a list, or add a whole new category. English keywords match whole words; Chinese keywords match anywhere in the text.

```python
"游戏": ["game", "gaming", "playstation", "nintendo", "steam", "游戏", "任天堂", ...],
```

> Category keys are stored in Chinese. Their English labels live in `CATS` at the top of `site/app.js`, so add a label there when you create a new category.

</details>

<details>
<summary><b>⏰ Change how often it updates</b> — edit <code>.github/workflows/update.yml</code></summary>

<br>

```yaml
- cron: "*/5 * * * *"   # every 5 minutes (GitHub's minimum); "0 */1 * * *" = every hour
```

</details>

<br>

## 💻 Run it on your computer

```bash
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt

.venv/bin/python -m crawler.main   # fetch the news once
./serve.sh                         # opens http://localhost:8765
```

Use `./serve.sh 9000` to pick another port.

<br>

<div align="center">
<sub>Made with ☕ by <a href="https://github.com/teio980">teio980</a> · All news content belongs to its original publishers</sub>
</div>
