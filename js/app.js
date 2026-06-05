/* ============================================
   杂志编辑风博客 — SPA Router & Rendering
   ============================================ */

(function () {
  "use strict";

  // --- Site Config ---
  const SITE_CONFIG = {
    name: "我的博客",
    tagline: "记录思考，书写时光。用文字对抗遗忘，用表达理清思绪。",
  };

  // --- Giscus Config ---
  const GISCUS_CONFIG = {
    repo: "jim112358/myblog",
    repoId: "YOUR_REPO_ID",
    category: "Announcements",
    categoryId: "YOUR_CATEGORY_ID",
    mapping: "pathname",
    strict: "0",
    reactionsEnabled: "1",
    emitMetadata: "0",
    inputPosition: "bottom",
    theme: "light",
    lang: "zh-CN",
  };

  // --- Theme ---
  const themeToggle = document.getElementById("theme-toggle");
  const THEME_KEY = "blog-theme";

  function getCurrentTheme() {
    return document.documentElement.getAttribute("data-theme") || "light";
  }

  function setTheme(theme) {
    syncHighlightTheme();
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    updateThemeIcon(theme);
    // Rebuild Giscus if on a post page
    const container = document.getElementById("giscus-container");
    if (container && container.querySelector(".giscus")) {
      loadGiscus();
    }
  }

  function updateThemeIcon(theme) {
    if (themeToggle) {
      themeToggle.textContent = theme === "dark" ? "🌙" : "☀️";
    }
  }

  function initTheme() {
    syncHighlightTheme();
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) {
      setTheme(saved);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setTheme("dark");
    } else {
      setTheme("light");
    }
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      setTheme(getCurrentTheme() === "dark" ? "light" : "dark");
    });
  }

  // Listen for system theme changes (only if user hasn't manually chosen)
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
      if (!localStorage.getItem(THEME_KEY)) {
        setTheme(e.matches ? "dark" : "light");
      }
    });
  }

  // --- DOM refs ---
  const mainContent = document.getElementById("main-content");
  const navHome = document.getElementById("nav-home");
  const navArchive = document.getElementById("nav-archive");
  const navAbout = document.getElementById("nav-about");
  const searchInput = document.getElementById("search-input");
  const hamburger = document.getElementById("hamburger");
  const siteNav = document.getElementById("site-nav");

  // --- Router ---
  function getRoute() {
    const hash = location.hash.slice(1) || "/";
    const [path, qs] = hash.split("?");
    const params = {};
    if (qs) {
      qs.split("&").forEach(p => {
        const [k, v] = p.split("=");
        params[k] = decodeURIComponent(v || "");
      });
    }
    return { path: path.replace(/\/$/, "") || "/", params };
  }

  function navigate(hash) {
    location.hash = hash;
  }

  function render() {
    const { path, params } = getRoute();
    const segments = path.split("/").filter(Boolean);

    [navHome, navArchive, navAbout].forEach(el => el.classList.remove("active"));

    if (path === "/") {
      navHome.classList.add("active");
      renderHome();
    } else if (segments[0] === "post" && segments[1]) {
      renderPost(segments[1]);
    } else if (segments[0] === "category" && segments[1]) {
      navHome.classList.add("active");
      renderCategory(decodeURIComponent(segments[1]));
    } else if (segments[0] === "tag" && segments[1]) {
      navHome.classList.add("active");
      renderTag(decodeURIComponent(segments[1]));
    } else if (path === "/archive") {
      navArchive.classList.add("active");
      renderArchive();
    } else if (path === "/about") {
      navAbout.classList.add("active");
      renderAbout();
    } else if (path === "/search") {
      navHome.classList.add("active");
      renderSearch(params.q || "");
    } else {
      renderNotFound();
    }

    window.scrollTo(0, 0);
  }

  // --- Helpers ---
  function formatDate(dateStr) {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      return parts[0] + "年" + parseInt(parts[1]) + "月" + parseInt(parts[2]) + "日";
    }
    return dateStr;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }
  function estimateReadingTime(content) {
    if (!content) return "1 分钟";
    const chineseChars = (content.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
    const englishWords = (content.match(/[a-zA-Z]+/g) || []).length;
    const minutes = Math.max(1, Math.ceil(Math.max(chineseChars / 400, englishWords / 200)));
    return minutes + " 分钟";
  }


  function buildTagHtml(tags) {
    return (tags || []).map(t =>
      '<a href="#/tag/' + encodeURIComponent(t) + '" class="tag">#' + escapeHtml(t) + '</a>'
    ).join(" ");
  }

  // --- Markdown Rendering ---
  function renderMarkdown(md) {
    if (typeof marked !== "undefined") {
      marked.setOptions({ breaks: true, gfm: true });
      return marked.parse(md);
    }
    return "<p>" + escapeHtml(md).replace(/\n\n/g, "</p><p>").replace(/\n/g, "<br>") + "</p>";
  }

  // --- Views ---
  function renderHome() {
    const cats = [...new Set(POSTS.map(p => p.category))].sort();
    const allTags = [...new Set(POSTS.flatMap(p => p.tags))].sort();

    let html = "";

    // Hero section
    html += '<div class="hero">';
    html += '<h1 class="hero-title">' + escapeHtml(SITE_CONFIG.name) + '</h1>';
    html += '<p class="hero-tagline">' + escapeHtml(SITE_CONFIG.tagline) + '</p>';
    html += '<hr class="hero-divider">';
    html += '</div>';

    // Category filters
    html += '<div class="filters"><span class="filters-label">分类</span>';
    html += '<a href="#/" class="category-badge" style="font-weight:600">全部</a>';
    cats.forEach(c => {
      html += '<a href="#/category/' + encodeURIComponent(c) + '" class="category-badge">' + escapeHtml(c) + '</a>';
    });
    html += '</div>';

    // Tag filters
    if (allTags.length > 0) {
      html += '<div class="filters"><span class="filters-label">标签</span>';
      allTags.forEach(t => {
        html += '<a href="#/tag/' + encodeURIComponent(t) + '" class="tag">#' + escapeHtml(t) + '</a>';
      });
      html += '</div>';
    }

    // Post list
    if (POSTS.length === 0) {
      html += '<p class="no-results">还没有文章，快去写第一篇吧 ✍️</p>';
    } else {
      html += '<ul class="post-list">';
      POSTS.forEach(p => {
        html += '<li class="post-card">';
        html += '<h2 class="post-card-title"><a href="#/post/' + encodeURIComponent(p.slug) + '">' + escapeHtml(p.title) + '</a></h2>';
        html += '<div class="post-card-meta">';
        html += '<span class="post-card-date">' + formatDate(p.date) + '</span>';
        html += '<a href="#/category/' + encodeURIComponent(p.category) + '" class="category-badge">' + escapeHtml(p.category) + '</a>';
        html += '</div>';
        if (p.excerpt) {
          html += '<p class="post-card-excerpt">' + escapeHtml(p.excerpt) + '</p>';
        }
        if (p.tags.length > 0) {
          html += '<div style="margin-top:0.5rem">' + buildTagHtml(p.tags) + '</div>';
        }
        html += '</li>';
      });
      html += '</ul>';
    }

    mainContent.innerHTML = html;
    removeGiscus();
  }

  function renderCategory(cat) {
    const filtered = POSTS.filter(p => p.category === cat);
    mainContent.innerHTML =
      '<a href="#/" class="back-link">← 返回首页</a>' +
      '<h1 class="page-title">分类：「' + escapeHtml(cat) + '」</h1>' +
      renderPostList(filtered);
    removeGiscus();
  }

  function renderTag(tag) {
    const filtered = POSTS.filter(p => p.tags.includes(tag));
    mainContent.innerHTML =
      '<a href="#/" class="back-link">← 返回首页</a>' +
      '<h1 class="page-title">标签：#' + escapeHtml(tag) + '</h1>' +
      renderPostList(filtered);
    removeGiscus();
  }

  function renderPostList(posts) {
    if (posts.length === 0) {
      return '<p class="no-results">没有找到相关文章</p>';
    }
    let html = '<ul class="post-list">';
    posts.forEach(p => {
      html += '<li class="post-card">';
      html += '<h2 class="post-card-title"><a href="#/post/' + encodeURIComponent(p.slug) + '">' + escapeHtml(p.title) + '</a></h2>';
      html += '<div class="post-card-meta">';
      html += '<span class="post-card-date">' + formatDate(p.date) + '</span>';
      html += '<a href="#/category/' + encodeURIComponent(p.category) + '" class="category-badge">' + escapeHtml(p.category) + '</a>';
      html += '</div>';
      if (p.excerpt) {
        html += '<p class="post-card-excerpt">' + escapeHtml(p.excerpt) + '</p>';
      }
      if (p.tags.length > 0) {
        html += '<div style="margin-top:0.5rem">' + buildTagHtml(p.tags) + '</div>';
      }
      html += '</li>';
    });
    html += '</ul>';
    return html;
  }

  function renderPost(slug) {
    const post = POSTS.find(p => p.slug === slug);
    if (!post) {
      renderNotFound();
      return;
    }

    let html = '';
    html += '<a href="#/" class="back-link">← 返回首页</a>';
    html += '<article>';
    html += '<header class="article-header">';
    html += '<h1 class="article-title">' + escapeHtml(post.title) + '</h1>';
    html += '<div class="article-meta">';
    html += '<span>' + formatDate(post.date) + '</span>' + '<span class="reading-time">☕ ' + estimateReadingTime(post.content) + '</span>';
    html += '<a href="#/category/' + encodeURIComponent(post.category) + '" class="category-badge">' + escapeHtml(post.category) + '</a>';
    html += '</div>';
    html += '</header>';
    html += '<div class="article-content">' + renderMarkdown(post.content) + '</div>';
    html += '<footer class="article-footer">';
    if (post.tags.length > 0) {
      html += buildTagHtml(post.tags);
    }
    html += '</footer>';
    html += '</article>';
      // Prev/Next navigation
  var currentIndex = POSTS.indexOf(post);
  html += '<nav class="post-nav">';
  if (currentIndex < POSTS.length - 1) {
    var prev = POSTS[currentIndex + 1];
    html += '<a href="#/post/' + encodeURIComponent(prev.slug) + '">← ' + escapeHtml(prev.title) + '</a>';
  } else {
    html += '<span class="post-nav-placeholder"></span>';
  }
  if (currentIndex > 0) {
    var next = POSTS[currentIndex - 1];
    html += '<a href="#/post/' + encodeURIComponent(next.slug) + '">' + escapeHtml(next.title) + ' →</a>';
  } else {
    html += '<span class="post-nav-placeholder"></span>';
  }
  html += '</nav>';

  html += '<section class="comments-section"><div id="giscus-container"></div></section>';

    mainContent.innerHTML = html;
    if (typeof hljs !== "undefined") hljs.highlightAll();
    fixExternalLinks();
    loadGiscus();
  }

  function renderArchive() {
    let html = '<h1 class="page-title">归档</h1>';

    if (POSTS.length === 0) {
      html += '<p class="no-results">还没有文章</p>';
      mainContent.innerHTML = html;
      removeGiscus();
      return;
    }

    const grouped = {};
    POSTS.forEach(p => {
      const parts = (p.date || "0000-00-00").split("-");
      const year = parts[0];
      const month = parts[1] || "00";
      if (!grouped[year]) grouped[year] = {};
      if (!grouped[year][month]) grouped[year][month] = [];
      grouped[year][month].push(p);
    });

    Object.keys(grouped).sort().reverse().forEach(year => {
      html += '<div class="archive-year">' + year + '</div>';
      Object.keys(grouped[year]).sort().reverse().forEach(month => {
        const monthNames = ["一月","二月","三月","四月","五月","六月","七月","八月","九月","十月","十一月","十二月"];
        const mIdx = parseInt(month) - 1;
        const mName = monthNames[mIdx] || month + "月";
        html += '<div class="archive-month">' + mName + '</div>';
        grouped[year][month].forEach(p => {
          html += '<div class="archive-item">';
          html += '<a href="#/post/' + encodeURIComponent(p.slug) + '">' + escapeHtml(p.title) + '</a>';
          html += '<span class="archive-item-date">' + formatDate(p.date) + '</span>';
          html += '</div>';
        });
      });
    });

    mainContent.innerHTML = html;
    removeGiscus();
  }

  function renderSearch(query) {
    const q = query.toLowerCase().trim();
    mainContent.innerHTML =
      '<h1 class="page-title">搜索</h1>' +
      '<div class="search-info">' + (q ? '关键词：「' + escapeHtml(query) + '」的结果' : '请输入搜索关键词') + '</div>';

    if (!q) {
      mainContent.innerHTML += '<p class="no-results">在上方搜索框中输入关键词</p>';
      removeGiscus();
      return;
    }

    const results = POSTS.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.excerpt.toLowerCase().includes(q) ||
      p.content.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.tags.some(t => t.toLowerCase().includes(q))
    );

    mainContent.innerHTML += renderPostList(results);
    removeGiscus();
  }

  function renderAbout() {
    mainContent.innerHTML = '\
      <div class="about-section">\
        <h1 class="page-title">关于</h1>\
        <p>你好，欢迎来到我的博客 👋</p>\
        <p>这里记录我的思考、学习和生活。喜欢简洁的设计、清晰的表达，还有不断探索新事物的过程。</p>\
        <p>你可以通过 GitHub 找到我，也欢迎在文章评论区留言交流。</p>\
        <h2>关于本站</h2>\
        <p>纯静态博客，Markdown 写作，杂志编辑风设计。没有追踪器、没有广告，只为纯粹的文字表达。</p>\
      </div>\
    ';
    removeGiscus();
  }

  function renderNotFound() {
    mainContent.innerHTML =
      '<h1 class="page-title">404</h1>' +
      '<p class="no-results">页面不存在<br><br><a href="#/" style="color:var(--c-accent)">← 返回首页</a></p>';
    removeGiscus();
  }

  // --- Giscus ---
  function loadGiscus() {
    const container = document.getElementById("giscus-container");
    if (!container) return;

    if (GISCUS_CONFIG.repo === "YOUR_USERNAME/YOUR_REPO") {
      container.innerHTML = '<p style="color:var(--c-text-tertiary);font-size:0.85rem;text-align:center;padding:2rem 0">💬 评论区：部署后请配置 Giscus 参数</p>';
      return;
    }

    const existing = document.querySelector(".giscus");
    if (existing) existing.remove();

    const script = document.createElement("script");
    script.src = "https://giscus.app/client.js";
    script.setAttribute("data-repo", GISCUS_CONFIG.repo);
    script.setAttribute("data-repo-id", GISCUS_CONFIG.repoId);
    script.setAttribute("data-category", GISCUS_CONFIG.category);
    script.setAttribute("data-category-id", GISCUS_CONFIG.categoryId);
    script.setAttribute("data-mapping", GISCUS_CONFIG.mapping);
    script.setAttribute("data-strict", GISCUS_CONFIG.strict);
    script.setAttribute("data-reactions-enabled", GISCUS_CONFIG.reactionsEnabled);
    script.setAttribute("data-emit-metadata", GISCUS_CONFIG.emitMetadata);
    script.setAttribute("data-input-position", GISCUS_CONFIG.inputPosition);
    script.setAttribute("data-theme", getCurrentTheme() === "dark" ? "dark" : "light");
    script.setAttribute("data-lang", GISCUS_CONFIG.lang);
    script.setAttribute("crossorigin", "anonymous");
    script.async = true;
    script.classList.add("giscus");
    container.innerHTML = "";
    container.appendChild(script);
  }

  function removeGiscus() {
    const existing = document.querySelector(".giscus");
    if (existing) existing.remove();
    const frame = document.querySelector(".giscus-frame");
    if (frame && frame.parentElement) frame.parentElement.innerHTML = "";
  }

  // --- Search ---
  searchInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      const q = searchInput.value.trim();
      if (q) {
        navigate("/search?q=" + encodeURIComponent(q));
      }
    }
  });

  window.addEventListener("hashchange", function () {
    const { path, params } = getRoute();
    if (path === "/search") {
      searchInput.value = params.q || "";
    }
  });

  // --- Hamburger menu ---
  hamburger.addEventListener("click", function () {
    siteNav.classList.toggle("open");
  });

  siteNav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") {
      siteNav.classList.remove("open");
    }
  });

  
  // --- Progress Bar ---
  const progressBar = document.getElementById("progress-bar");
  window.addEventListener("scroll", function () {
    if (!progressBar) return;
    var scrollTop = window.scrollY || document.documentElement.scrollTop;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    progressBar.style.width = pct + "%";
  });

  // --- Back to Top ---
  const backToTop = document.getElementById("back-to-top");
  if (backToTop) {
    window.addEventListener("scroll", function () {
      var scrollTop = window.scrollY || document.documentElement.scrollTop;
      if (scrollTop > 400) {
        backToTop.classList.add("visible");
      } else {
        backToTop.classList.remove("visible");
      }
    });
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // --- External links → new tab ---
  function fixExternalLinks() {
    var article = document.querySelector(".article-content");
    if (!article) return;
    var links = article.querySelectorAll("a[href^='http']");
    links.forEach(function (link) {
      if (!link.href.includes("jim112358.github.io")) {
        link.setAttribute("target", "_blank");
        link.setAttribute("rel", "noopener noreferrer");
      }
    });
  }

  // --- Syntax Highlight Theme Sync ---
  function syncHighlightTheme() {
    var lightCSS = document.getElementById("hljs-light");
    var darkCSS = document.getElementById("hljs-dark");
    if (!lightCSS || !darkCSS) return;
    var isDark = getCurrentTheme() === "dark";
    lightCSS.disabled = isDark;
    darkCSS.disabled = !isDark;
  }

  // --- Init ---
  initTheme();
  window.addEventListener("hashchange", render);
  render();

})();