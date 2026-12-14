(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);

  // 数据里的分类键是中文，这里给出显示名
  const CATS = {
    "AI": { en: "AI", zh: "AI" },
    "手机": { en: "Phones", zh: "手机" },
    "苹果": { en: "Apple", zh: "苹果" },
    "电脑硬件": { en: "PC & Hardware", zh: "电脑硬件" },
    "游戏": { en: "Gaming", zh: "游戏" },
    "汽车出行": { en: "EVs & Mobility", zh: "汽车出行" },
    "互联网": { en: "Internet", zh: "互联网" },
    "开发者": { en: "Developers", zh: "开发者" },
    "安全": { en: "Security", zh: "安全" },
    "科学航天": { en: "Science & Space", zh: "科学航天" },
    "新产品": { en: "New Products", zh: "新产品" },
    "综合": { en: "General", zh: "综合" },
  };
  const CAT_ORDER = Object.keys(CATS);

  const T = {
    en: {
      htmlLang: "en",
      title: "TeioTech Daily",
      loading: "Loading…",
      all: "All",
      allSources: "All sources",
      search: "Search titles & summaries…",
      empty: "No stories match your filters",
      sourceStatus: "Source status",
      failed: "failed",
      n: (n) => `${n}`,
      footer: "Updated every 3 hours · Chinese translations are machine-generated · Click a title to read the original",
      langBtn: "中文",
      langTitle: "Translate all stories to Chinese",
      themeTitle: "Toggle dark mode",
      prev: "Previous day", next: "Next day", date: "Choose date", source: "Source",
      today: "Today",
      fmtDate: (d) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "Asia/Shanghai" }),
      updated: (m) => `Updated ${m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`}`,
      summary: (date, n, en, zh) => `${date} · ${n} stories (${en} English · ${zh} Chinese)`,
      loadFail: (e) => `Failed to load: ${e}`,
      noData: "No data yet",
      translate: "Translate", original: "Original",
      pending: "translation pending",
      starsToday: "today",
    },
    zh: {
      htmlLang: "zh-CN",
      title: "TeioTech 每日科技",
      loading: "加载中…",
      all: "全部",
      allSources: "全部来源",
      search: "搜索标题 / 摘要…",
      empty: "没有符合条件的新闻",
      sourceStatus: "来源状态",
      failed: "抓取失败",
      n: (n) => `${n} 条`,
      footer: "每 3 小时自动更新 · 中文为机器翻译，仅供参考 · 点击标题阅读原文",
      langBtn: "English",
      langTitle: "显示英文原文",
      themeTitle: "切换深浅色",
      prev: "前一天", next: "后一天", date: "选择日期", source: "来源",
      today: "今天",
      fmtDate: (d) => d.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short", timeZone: "Asia/Shanghai" }),
      updated: (m) => `更新于 ${m < 1 ? "刚刚" : m < 60 ? `${m} 分钟前` : m < 1440 ? `${Math.round(m / 60)} 小时前` : `${Math.round(m / 1440)} 天前`}`,
      summary: (date, n, en, zh) => `${date} · 共 ${n} 条（英文 ${en} · 中文 ${zh}）`,
      loadFail: (e) => `加载失败：${e}`,
      noData: "暂无数据",
      translate: "翻译", original: "原文",
      pending: "待翻译",
      starsToday: "今日",
    },
  };

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
  };

  const state = {
    index: null, date: null, items: [], cat: "", source: "", q: "",
    lang: store.get("lang") === "zh" ? "zh" : "en", // 默认英文
    flipped: new Set(), // 单条与全局设置相反的新闻 id
  };
  const t = () => T[state.lang];

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const catName = (c) => (CATS[c] ? CATS[c][state.lang] : c);

  function fmtTime(iso) {
    return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Shanghai" });
  }
  function fmtDate(day) {
    const todayStr = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
    const label = t().fmtDate(new Date(day + "T12:00:00+08:00"));
    return day === todayStr ? `${t().today} · ${label}` : label;
  }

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

  // ---------- 渲染 ----------
  function applyChrome() {
    const L = t();
    document.documentElement.lang = L.htmlLang;
    $("search").placeholder = L.search;
    $("empty").textContent = L.empty;
    $("statusSummary").textContent = L.sourceStatus;
    $("footNote").textContent = L.footer;
    $("langBtn").textContent = L.langBtn;
    $("langBtn").title = L.langTitle;
    $("langBtn").setAttribute("aria-pressed", state.lang === "zh");
    $("themeBtn").title = L.themeTitle;
    $("themeBtn").setAttribute("aria-label", L.themeTitle);
    $("prevDay").setAttribute("aria-label", L.prev);
    $("nextDay").setAttribute("aria-label", L.next);
    $("dateSel").setAttribute("aria-label", L.date);
    $("sourceSel").setAttribute("aria-label", L.source);
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    return state.items.filter((it) =>
      (!state.cat || it.category === state.cat) &&
      (!state.source || it.source === state.source) &&
      (!q || [it.title, it.title_zh, it.summary, it.summary_zh, it.source].some((s) => s && s.toLowerCase().includes(q)))
    );
  }

  function renderCats() {
    const base = state.items.filter((it) => !state.source || it.source === state.source);
    const counts = {};
    base.forEach((it) => { counts[it.category] = (counts[it.category] || 0) + 1; });
    const cats = CAT_ORDER.filter((c) => counts[c]).concat(Object.keys(counts).filter((c) => !CATS[c]));
    $("cats").innerHTML = [["", t().all, base.length], ...cats.map((c) => [c, catName(c), counts[c]])]
      .map(([v, label, n]) => `<button class="chip" data-cat="${esc(v)}" aria-pressed="${state.cat === v}">${esc(label)}<b>${n}</b></button>`)
      .join("");
  }

  function renderSources() {
    const counts = {};
    state.items.forEach((it) => { counts[it.source] = (counts[it.source] || 0) + 1; });
    const names = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    if (state.source && !counts[state.source]) names.unshift(state.source);
    $("sourceSel").innerHTML = `<option value="">${esc(t().allSources)}</option>` +
      names.map((n) => `<option value="${esc(n)}">${esc(n)} (${counts[n] || 0})</option>`).join("");
    $("sourceSel").value = state.source;
  }

  function card(it) {
    const L = t();
    const foreign = it.lang !== "zh"; // 英文新闻才有翻译
    const showZh = foreign && ((state.lang === "zh") !== state.flipped.has(it.id));
    const pending = showZh && !it.title_zh;
    const title = showZh && it.title_zh ? it.title_zh : it.title;
    const desc = showZh ? (it.summary_zh || it.summary || "") : (it.summary || "");
    const gh = it.source === "GitHub Trending";
    const score = it.score != null ? `<span class="score">${gh ? "★" : "▲"} ${it.score}${gh ? ` ${L.starsToday}` : ""}</span>` : "";
    const discuss = it.discuss ? `<a class="discuss" href="${esc(it.discuss)}" target="_blank" rel="noopener">💬 ${it.comments ?? 0}</a>` : "";
    const tbtn = foreign
      ? `<button class="tbtn" data-id="${esc(it.id)}" aria-pressed="${showZh}">${showZh ? L.original : L.translate}</button>` : "";
    return `<li class="item" data-id="${esc(it.id)}">
      <div class="meta"><span class="src">${esc(it.source)}</span><span>${fmtTime(it.published)}</span>
        <span class="tag">${esc(catName(it.category))}</span>${score}${discuss}${tbtn}</div>
      <a class="title" href="${esc(it.url)}" target="_blank" rel="noopener">${esc(title)}${pending ? `<span class="pending">${L.pending}</span>` : ""}</a>
      ${showZh && it.title_zh && it.title_zh !== it.title ? `<p class="orig">${esc(it.title)}</p>` : ""}
      ${desc ? `<p class="desc">${esc(desc)}</p>` : ""}
    </li>`;
  }

  function render() {
    if (!state.index || !state.date) return; // 数据未加载
    renderCats();
    const list = filtered();
    $("list").innerHTML = list.map(card).join("");
    $("empty").hidden = list.length > 0;
    const en = list.filter((it) => it.lang !== "zh").length;
    $("summaryLine").textContent = t().summary(fmtDate(state.date), list.length, en, list.length - en);
    const i = state.index.dates.findIndex((d) => d.date === state.date);
    $("nextDay").disabled = i <= 0;
    $("prevDay").disabled = i < 0 || i >= state.index.dates.length - 1;
    document.title = `${t().title} · ${state.date}`;
    writeHash();
  }

  function renderIndex() {
    const idx = state.index, L = t();
    $("updated").textContent = idx.updated ? L.updated(Math.round((Date.now() - new Date(idx.updated)) / 60000)) : "";
    $("dateSel").innerHTML = idx.dates.map((d) => `<option value="${d.date}">${fmtDate(d.date)} (${d.count})</option>`).join("");
    if (state.date) $("dateSel").value = state.date;
    const srcs = Object.entries(idx.sources || {}).sort((a, b) => a[0].localeCompare(b[0], "zh"));
    $("sourceStatus").innerHTML = srcs
      .map(([n, s]) => `<li${s.error ? ' class="err"' : ""}>${esc(n)}: ${s.error ? L.failed : L.n(s.count)}</li>`)
      .join("");
  }

  async function loadDate(date) {
    state.date = date;
    $("dateSel").value = date;
    $("list").innerHTML = "";
    $("summaryLine").textContent = t().loading;
    try {
      state.items = (await getJSON(`data/${date}.json`)).items || [];
    } catch (e) {
      state.items = [];
      $("summaryLine").textContent = t().loadFail(e.message);
    }
    renderSources();
    render();
  }

  function setLang(lang) {
    state.lang = lang;
    state.flipped.clear();
    store.set("lang", lang);
    applyChrome();
    if (state.index) { renderIndex(); renderSources(); }
    render();
  }

  // ---------- 事件 ----------
  function bind() {
    $("cats").addEventListener("click", (e) => {
      const b = e.target.closest(".chip");
      if (!b) return;
      state.cat = b.dataset.cat;
      render();
    });
    $("list").addEventListener("click", (e) => {
      const b = e.target.closest(".tbtn");
      if (!b) return;
      const id = b.dataset.id;
      state.flipped.has(id) ? state.flipped.delete(id) : state.flipped.add(id);
      const it = state.items.find((x) => x.id === id);
      const li = b.closest(".item");
      if (it && li) li.outerHTML = card(it);
    });
    $("sourceSel").addEventListener("change", (e) => { state.source = e.target.value; render(); });
    let timer;
    $("search").addEventListener("input", (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => { state.q = e.target.value; render(); }, 150);
    });
    $("dateSel").addEventListener("change", (e) => loadDate(e.target.value));
    const step = (dir) => {
      if (!state.index) return;
      const ds = state.index.dates, i = ds.findIndex((d) => d.date === state.date);
      const j = i + dir;
      if (j >= 0 && j < ds.length) loadDate(ds[j].date);
    };
    $("prevDay").addEventListener("click", () => step(1));
    $("nextDay").addEventListener("click", () => step(-1));
    $("langBtn").addEventListener("click", () => setLang(state.lang === "zh" ? "en" : "zh"));

    const root = document.documentElement;
    const savedTheme = store.get("theme");
    if (savedTheme) root.dataset.theme = savedTheme;
    $("themeBtn").addEventListener("click", () => {
      const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      root.dataset.theme = dark ? "light" : "dark";
      store.set("theme", root.dataset.theme);
    });
  }

  async function init() {
    applyChrome();
    bind();
    const wanted = readHash();
    $("search").value = state.q;
    $("updated").textContent = t().loading;
    try {
      state.index = await getJSON("data/index.json");
    } catch (e) {
      $("updated").textContent = "";
      $("summaryLine").textContent = `${t().noData} (${e.message})`;
      return;
    }
    renderIndex();
    const dates = state.index.dates.map((d) => d.date);
    if (!dates.length) { $("summaryLine").textContent = t().noData; return; }
    await loadDate(dates.includes(wanted) ? wanted : dates[0]);
  }

  init();
})();
