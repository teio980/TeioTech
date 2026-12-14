(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);

  // 数据里的分类键是中文；h = 颜色色相，gray = 低饱和
  const CATS = {
    "AI": { en: "AI", zh: "AI", h: 262 },
    "手机": { en: "Phones", zh: "手机", h: 199 },
    "苹果": { en: "Apple", zh: "苹果", h: 215, gray: true },
    "电脑硬件": { en: "PC & Hardware", zh: "电脑硬件", h: 24 },
    "游戏": { en: "Gaming", zh: "游戏", h: 330 },
    "汽车出行": { en: "EVs & Mobility", zh: "汽车出行", h: 152 },
    "互联网": { en: "Internet", zh: "互联网", h: 42 },
    "开发者": { en: "Developers", zh: "开发者", h: 230 },
    "安全": { en: "Security", zh: "安全", h: 0 },
    "科学航天": { en: "Science & Space", zh: "科学航天", h: 178 },
    "新产品": { en: "New Products", zh: "新产品", h: 290 },
    "综合": { en: "General", zh: "综合", h: 220, gray: true },
  };
  const CAT_ORDER = Object.keys(CATS);

  const T = {
    en: {
      htmlLang: "en", title: "TeioTech Daily", tagline: "Daily tech briefing",
      loading: "Loading…", all: "All stories", allShort: "All", allSources: "All sources",
      categories: "Categories", sources: "Sources", trending: "Trending now",
      search: "Search stories…", empty: "No stories match your filters",
      sourceStatus: "Source status", failed: "failed", n: (n) => `${n}`,
      footer: "Updated every 5 minutes · Chinese translations are machine-generated · Click a story to read the original",
      themeTitle: "Toggle dark mode", ghTitle: "View source on GitHub", prev: "Previous day", next: "Next day", date: "Choose date", source: "Source",
      toTop: "Back to top", langGroup: "Language",
      today: "Today", yesterday: "Yesterday",
      dayTitle: (d) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "Asia/Shanghai" }),
      dayShort: (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "Asia/Shanghai" }),
      year: (d) => d.toLocaleDateString("en-US", { year: "numeric", timeZone: "Asia/Shanghai" }),
      ago: (m) => (m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`),
      meta: (n, en, zh, upd) => `${n} stories · ${en} English · ${zh} Chinese${upd ? ` · Updated ${upd}` : ""}`,
      filteredMeta: (n) => `${n} matching`,
      loadFail: (e) => `Failed to load: ${e}`, noData: "No data yet",
      translate: "Translate", original: "Original", pending: "translation pending",
      today_: "today", points: "points", comments: "comments", stars: "stars today",
    },
    zh: {
      htmlLang: "zh-CN", title: "TeioTech 每日科技", tagline: "每日科技简报",
      loading: "加载中…", all: "全部新闻", allShort: "全部", allSources: "全部来源",
      categories: "分类", sources: "来源", trending: "热门",
      search: "搜索新闻…", empty: "没有符合条件的新闻",
      sourceStatus: "来源状态", failed: "抓取失败", n: (n) => `${n} 条`,
      footer: "每 5 分钟自动更新 · 中文为机器翻译，仅供参考 · 点击新闻阅读原文",
      themeTitle: "切换深浅色", ghTitle: "在 GitHub 查看源代码", prev: "前一天", next: "后一天", date: "选择日期", source: "来源",
      toTop: "回到顶部", langGroup: "语言",
      today: "今天", yesterday: "昨天",
      dayTitle: (d) => d.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "long", timeZone: "Asia/Shanghai" }),
      dayShort: (d) => d.toLocaleDateString("zh-CN", { month: "long", day: "numeric", timeZone: "Asia/Shanghai" }),
      year: (d) => d.toLocaleDateString("zh-CN", { year: "numeric", timeZone: "Asia/Shanghai" }),
      ago: (m) => (m < 1 ? "刚刚" : m < 60 ? `${m} 分钟前` : m < 1440 ? `${Math.round(m / 60)} 小时前` : `${Math.round(m / 1440)} 天前`),
      meta: (n, en, zh, upd) => `共 ${n} 条 · 英文 ${en} · 中文 ${zh}${upd ? ` · ${upd}更新` : ""}`,
      filteredMeta: (n) => `筛选出 ${n} 条`,
      loadFail: (e) => `加载失败：${e}`, noData: "暂无数据",
      translate: "翻译", original: "原文", pending: "待翻译",
      today_: "今日", points: "分", comments: "评论", stars: "今日星标",
    },
  };

  const ICON_TRANSLATE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/></svg>';
  const GH_SVG = document.querySelector(".badge.gh")?.innerHTML || "";

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
  };

  const state = {
    index: null, date: null, items: [], cat: "", source: "", q: "",
    lang: store.get("lang") === "zh" ? "zh" : "en", // 默认英文
    flipped: new Set(), // 与全局语言相反显示的单条新闻 id
  };
  const t = () => T[state.lang];

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const catName = (c) => (CATS[c] ? CATS[c][state.lang] : c);
  const catStyle = (c) => `--h:${CATS[c]?.h ?? 220}`;
  const isForeign = (it) => it.lang !== "zh";
  const showZh = (it) => isForeign(it) && ((state.lang === "zh") !== state.flipped.has(it.id));
  const titleOf = (it) => (showZh(it) && it.title_zh ? it.title_zh : it.title);

  function hue(s) {
    let h = 0;
    for (const ch of s) h = (h * 31 + ch.codePointAt(0)) % 360;
    return h;
  }
  function initials(name) {
    if (/^[㐀-鿿]/.test(name)) return name[0];
    const words = name.replace(/['’]/g, "").split(/[\s-]+/).filter((w) => w && !/^the$/i.test(w));
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    const w = words[0] || name;
    const caps = w.match(/[A-Z0-9]/g);
    return (caps && caps.length >= 2 ? caps.slice(0, 2).join("") : w.slice(0, 2)).replace(/^./, (c) => c.toUpperCase());
  }
  const shanghai = (iso, opts) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Shanghai", hour12: false, ...opts });
  const fmtTime = (iso) => shanghai(iso, { hour: "2-digit", minute: "2-digit" });
  const hourOf = (iso) => shanghai(iso, { hour: "2-digit" });
  const todayStr = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
  const dayDate = (day) => new Date(day + "T12:00:00+08:00");
  function relDay(day) {
    const diff = Math.round((dayDate(todayStr()) - dayDate(day)) / 864e5);
    return diff === 0 ? t().today : diff === 1 ? t().yesterday : null;
  }
  const minsAgo = (iso) => Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));

  async function getJSON(path) {
    const r = await fetch(path, { cache: "no-cache" });
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r.json();
  }

  // ---------- 状态 <-> URL hash ----------
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    state.cat = p.get("cat") || "";
    state.source = p.get("src") || "";
    state.q = p.get("q") || "";
    return p.get("date");
  }
  function writeHash() {
    const p = new URLSearchParams();
    if (state.date && state.date !== state.index.dates[0]?.date) p.set("date", state.date);
    if (state.cat) p.set("cat", state.cat);
    if (state.source) p.set("src", state.source);
    if (state.q) p.set("q", state.q);
    const h = p.toString();
    history.replaceState(null, "", h ? `#${h}` : location.pathname + location.search);
  }

  // ---------- 静态文字 ----------
  function applyChrome() {
    const L = t();
    document.documentElement.lang = L.htmlLang;
    $("tagline").textContent = L.tagline;
    $("search").placeholder = L.search;
    $("empty").textContent = L.empty;
    $("statusSummary").textContent = L.sourceStatus;
    $("footNote").textContent = L.footer;
    $("navCatsTitle").textContent = L.categories;
    $("navSrcTitle").textContent = L.sources;
    $("stripTitle").textContent = L.trending;
    const attrs = { themeBtn: L.themeTitle, ghBtn: L.ghTitle, prevDay: L.prev, nextDay: L.next, dateSel: L.date, sourceSel: L.source, toTop: L.toTop, langSeg: L.langGroup };
    for (const [id, label] of Object.entries(attrs)) { $(id).setAttribute("aria-label", label); $(id).title = label; }
    document.querySelectorAll("#langSeg button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === state.lang));
  }

  // ---------- 渲染 ----------
  function filtered() {
    const q = state.q.trim().toLowerCase();
    return state.items.filter((it) =>
      (!state.cat || it.category === state.cat) &&
      (!state.source || it.source === state.source) &&
      (!q || [it.title, it.title_zh, it.summary, it.summary_zh, it.source].some((s) => s && s.toLowerCase().includes(q)))
    );
  }

  function renderDayHead() {
    const L = t(), d = dayDate(state.date), rel = relDay(state.date);
    $("eyebrow").textContent = rel || L.year(d);
    $("dayTitle").textContent = L.dayTitle(d);
    const n = state.items.length, en = state.items.filter(isForeign).length;
    const upd = state.index.updated ? L.ago(minsAgo(state.index.updated)) : "";
    const shown = filtered().length;
    $("dayMeta").textContent = L.meta(n, en, n - en, upd) + (shown !== n ? ` · ${L.filteredMeta(shown)}` : "");
    const i = state.index.dates.findIndex((x) => x.date === state.date);
    $("nextDay").disabled = i <= 0;
    $("prevDay").disabled = i < 0 || i >= state.index.dates.length - 1;
  }

  function renderCats() {
    const L = t();
    const base = state.items.filter((it) => !state.source || it.source === state.source);
    const counts = {};
    base.forEach((it) => { counts[it.category] = (counts[it.category] || 0) + 1; });
    const cats = CAT_ORDER.filter((c) => counts[c]).concat(Object.keys(counts).filter((c) => !CATS[c]));
    $("cats").innerHTML = [["", L.allShort, base.length], ...cats.map((c) => [c, catName(c), counts[c]])]
      .map(([v, label, n]) => `<button class="chip" data-cat="${esc(v)}" aria-pressed="${state.cat === v}">${esc(label)}<b>${n}</b></button>`)
      .join("");
    $("navCats").innerHTML = [["", L.all, base.length], ...cats.map((c) => [c, catName(c), counts[c]])]
      .map(([v, label, n]) => `<li><button data-cat="${esc(v)}" aria-pressed="${state.cat === v}">
        <span class="dot${v ? "" : " all"}" style="${catStyle(v)}${CATS[v]?.gray ? ";--dot-s:12%" : ""}"></span>
        <span class="name">${esc(label)}</span><span class="n">${n}</span></button></li>`)
      .join("");
  }

  function renderSources() {
    const L = t();
    const base = state.items.filter((it) => !state.cat || it.category === state.cat);
    const counts = {};
    base.forEach((it) => { counts[it.source] = (counts[it.source] || 0) + 1; });
    const names = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
    if (state.source && !counts[state.source]) names.unshift(state.source);
    $("sourceSel").innerHTML = `<option value="">${esc(L.allSources)} (${base.length})</option>` +
      names.map((n) => `<option value="${esc(n)}">${esc(n)} (${counts[n] || 0})</option>`).join("");
    $("sourceSel").value = state.source;
    $("navSources").innerHTML = [["", L.allSources, base.length], ...names.map((n) => [n, n, counts[n] || 0])]
      .map(([v, label, n]) => `<li><button data-src="${esc(v)}" aria-pressed="${state.source === v}">
        ${v ? `<span class="avatar mini" style="--h:${hue(v)}">${esc(initials(v))}</span>` : '<span class="dot all"></span>'}
        <span class="name">${esc(label)}</span><span class="n">${n}</span></button></li>`)
      .join("");
  }

  function card(it) {
    const L = t(), zh = showZh(it), foreign = isForeign(it);
    const pending = zh && !it.title_zh;
    const desc = zh ? (it.summary_zh || it.summary || "") : (it.summary || "");
    const gh = it.source === "GitHub Trending";
    const score = it.score != null ? `<span class="sep"></span><span class="hot">${gh ? "★" : "▲"} ${it.score}${gh ? ` ${L.today_}` : ""}</span>` : "";
    const discuss = it.discuss ? `<span class="sep"></span><a class="discuss" href="${esc(it.discuss)}" target="_blank" rel="noopener">💬 ${it.comments ?? 0}</a>` : "";
    const tbtn = foreign ? `<button class="tbtn" type="button" data-id="${esc(it.id)}" aria-pressed="${zh}" aria-label="${zh ? L.original : L.translate}">${ICON_TRANSLATE}<span>${zh ? L.original : L.translate}</span></button>` : "";
    const cat = CATS[it.category];
    return `<li class="card" data-id="${esc(it.id)}">
      <span class="avatar" style="--h:${hue(it.source)}" aria-hidden="true">${esc(initials(it.source))}</span>
      <div class="card-body">
        <div class="meta"><span class="src">${esc(it.source)}</span><span class="sep"></span><span>${fmtTime(it.published)}</span>
          <span class="pill${cat?.gray ? " gray" : ""}" style="${catStyle(it.category)}">${esc(catName(it.category))}</span>${score}${discuss}${tbtn}</div>
        <a class="title" href="${esc(it.url)}" target="_blank" rel="noopener">${esc(titleOf(it))}${pending ? `<span class="pending">${L.pending}</span>` : ""}</a>
        ${zh && it.title_zh && it.title_zh !== it.title ? `<p class="orig">${esc(it.title)}</p>` : ""}
        ${desc ? `<p class="desc">${esc(desc)}</p>` : ""}
      </div>
    </li>`;
  }

  function renderFeed() {
    const list = filtered();
    const groups = [];
    for (const it of list) {
      const h = hourOf(it.published);
      if (!groups.length || groups[groups.length - 1].h !== h) groups.push({ h, items: [] });
      groups[groups.length - 1].items.push(it);
    }
    $("feed").innerHTML = groups.map((g) =>
      `<section class="group"><h2 class="group-head">${g.h}:00</h2><ol class="list">${g.items.map(card).join("")}</ol></section>`
    ).join("");
    $("empty").hidden = list.length > 0;
  }

  function renderSide() {
    const L = t();
    const hn = state.items.filter((it) => it.source === "Hacker News").sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 10);
    const gh = state.items.filter((it) => it.source === "GitHub Trending").sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 8);
    $("hnList").innerHTML = hn.map((it) => `<li><div>
      <a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(titleOf(it))}</a>
      <span class="sub">▲ ${it.score ?? 0} ${L.points} · <a class="discuss" href="${esc(it.discuss)}" target="_blank" rel="noopener" style="display:inline">${it.comments ?? 0} ${L.comments}</a></span>
    </div></li>`).join("");
    $("ghList").innerHTML = gh.map((it) => {
      const desc = showZh(it) ? it.summary_zh || it.summary : it.summary;
      return `<li><div>
        <a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.title.replace(/（.*）$/, ""))}</a>
        ${desc ? `<span class="sub2">${esc(desc)}</span>` : ""}
        <span class="sub">★ ${it.score ?? 0} ${L.stars}${/（(.*)）$/.test(it.title) ? ` · ${esc(it.title.match(/（(.*)）$/)[1])}` : ""}</span>
      </div></li>`;
    }).join("");
    $("hnList").closest(".panel").hidden = !hn.length;
    $("ghList").closest(".panel").hidden = !gh.length;

    // 手机：横向滑动热榜（HN 与 GitHub 交替）
    const mixed = [];
    for (let i = 0; i < Math.max(hn.length, gh.length) && mixed.length < 12; i++) {
      if (hn[i]) mixed.push(hn[i]);
      if (gh[i] && i < 5) mixed.push(gh[i]);
    }
    $("stripRow").innerHTML = mixed.map((it) => {
      const isGh = it.source === "GitHub Trending";
      return `<li><a href="${esc(it.url)}" target="_blank" rel="noopener">
        <span class="k">${isGh ? `<span class="badge gh">${GH_SVG}</span>★ ${it.score ?? 0}` : `<span class="badge hn">Y</span>▲ ${it.score ?? 0} · 💬 ${it.comments ?? 0}`}</span>
        <span class="t">${esc(isGh ? it.title.replace(/（.*）$/, "") : titleOf(it))}</span>
      </a></li>`;
    }).join("");
    $("strip").hidden = !mixed.length || !!(state.cat || state.source || state.q);
  }

  function render() {
    if (!state.index || !state.date) return; // 数据未加载
    renderDayHead();
    renderCats();
    renderSources();
    renderFeed();
    renderSide();
    document.title = `${t().title} · ${state.date}`;
    writeHash();
  }

  function renderIndex() {
    const idx = state.index, L = t();
    $("dateSel").innerHTML = idx.dates.map((d) => {
      const rel = relDay(d.date);
      return `<option value="${d.date}">${rel ? `${rel} · ` : ""}${L.dayShort(dayDate(d.date))} (${d.count})</option>`;
    }).join("");
    if (state.date) $("dateSel").value = state.date;
    const srcs = Object.entries(idx.sources || {}).sort((a, b) => a[0].localeCompare(b[0], "zh"));
    $("sourceStatus").innerHTML = srcs
      .map(([n, s]) => `<li${s.error ? ' class="err"' : ""}>${esc(n)}: ${s.error ? L.failed : L.n(s.count)}</li>`)
      .join("");
  }

  async function loadDate(date) {
    state.date = date;
    $("dateSel").value = date;
    $("feed").innerHTML = "";
    $("dayMeta").textContent = t().loading;
    try {
      state.items = (await getJSON(`data/${date}.json`)).items || [];
    } catch (e) {
      state.items = [];
      $("dayMeta").textContent = t().loadFail(e.message);
    }
    render();
  }

  function setLang(lang) {
    if (lang === state.lang) return;
    state.lang = lang;
    state.flipped.clear();
    store.set("lang", lang);
    applyChrome();
    if (state.index) renderIndex();
    render();
  }

  // ---------- 事件 ----------
  function bind() {
    const pick = (fn) => (e) => { const b = e.target.closest("button"); if (b) { fn(b); render(); } };
    $("cats").addEventListener("click", pick((b) => { state.cat = b.dataset.cat; }));
    $("navCats").addEventListener("click", pick((b) => { state.cat = b.dataset.cat; }));
    $("navSources").addEventListener("click", pick((b) => { state.source = b.dataset.src; }));
    $("sourceSel").addEventListener("change", (e) => { state.source = e.target.value; render(); });
    $("feed").addEventListener("click", (e) => {
      const b = e.target.closest(".tbtn");
      if (!b) return;
      const id = b.dataset.id;
      state.flipped.has(id) ? state.flipped.delete(id) : state.flipped.add(id);
      const it = state.items.find((x) => x.id === id);
      const li = b.closest(".card");
      if (it && li) li.outerHTML = card(it);
    });
    let timer;
    $("search").addEventListener("input", (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => { state.q = e.target.value; render(); }, 150);
    });
    $("dateSel").addEventListener("change", (e) => loadDate(e.target.value));
    const step = (dir) => {
      if (!state.index) return;
      const ds = state.index.dates, i = ds.findIndex((d) => d.date === state.date);
      if (ds[i + dir]) loadDate(ds[i + dir].date);
    };
    $("prevDay").addEventListener("click", () => step(1));
    $("nextDay").addEventListener("click", () => step(-1));
    $("langSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setLang(b.dataset.lang); });

    const root = document.documentElement;
    const savedTheme = store.get("theme");
    if (savedTheme) root.dataset.theme = savedTheme;
    $("themeBtn").addEventListener("click", () => {
      const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      root.dataset.theme = dark ? "light" : "dark";
      store.set("theme", root.dataset.theme);
    });

    const toTop = $("toTop");
    addEventListener("scroll", () => { toTop.hidden = scrollY < 900; }, { passive: true });
    toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
  }

  async function init() {
    applyChrome();
    bind();
    const wanted = readHash();
    $("search").value = state.q;
    $("dayMeta").textContent = t().loading;
    try {
      state.index = await getJSON("data/index.json");
    } catch (e) {
      $("dayMeta").textContent = `${t().noData} (${e.message})`;
      return;
    }
    renderIndex();
    const dates = state.index.dates.map((d) => d.date);
    if (!dates.length) { $("dayMeta").textContent = t().noData; return; }
    await loadDate(dates.includes(wanted) ? wanted : dates[0]);
    setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
  }

  // ---------- 自动刷新：每分钟检查一次新数据，顺便更新“X 分钟前” ----------
  let refreshing = false;
  async function refresh() {
    if (refreshing || document.hidden || !state.index) return;
    refreshing = true;
    try {
      const idx = await getJSON("data/index.json");
      if (idx.updated !== state.index.updated) {
        const wasLatest = state.date === state.index.dates[0]?.date;
        state.index = idx;
        renderIndex();
        const date = wasLatest && idx.dates[0] ? idx.dates[0].date : state.date;
        state.date = date;
        $("dateSel").value = date;
        state.items = (await getJSON(`data/${date}.json`)).items || [];
        render();
      } else {
        renderDayHead();
      }
    } catch (e) {
      /* 网络错误时静默，下次再试 */
    } finally {
      refreshing = false;
    }
  }

  init();
})();
