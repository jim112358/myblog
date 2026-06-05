const fs = require("fs");
const path = "C:/Users/112358/Documents/AIcoding/mywebsite/js/app.js";
let js = fs.readFileSync(path, "utf-8");

// 1. Update Giscus repo (already jim112358, but ensure it's right)
js = js.replace('repo: "jim112358/myblog",', 'repo: "jim112358/myblog",');

// 2. Add progress bar + back-to-top logic at the bottom (before init)
const uxLogic = `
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
`;

// Insert before initTheme() call at the bottom
js = js.replace("// --- Init ---", uxLogic + "\n  // --- Init ---");

// 3. In setTheme(), also call syncHighlightTheme()
js = js.replace(
  "function setTheme(theme) {",
  "function setTheme(theme) {\n    syncHighlightTheme();"
);

// 4. In renderPost(), after set innerHTML, add syntax highlighting + external links
js = js.replace(
  "mainContent.innerHTML = html;\n    loadGiscus();",
  "mainContent.innerHTML = html;\n    if (typeof hljs !== \"undefined\") hljs.highlightAll();\n    fixExternalLinks();\n    loadGiscus();"
);

// 5. In render(), call fixExternalLinks for any rendered content
// We already call it in renderPost, that's enough

// 6. In initTheme() also sync syntax theme
js = js.replace(
  "function initTheme() {",
  "function initTheme() {\n    syncHighlightTheme();"
);

fs.writeFileSync(path, js, "utf-8");
console.log("app.js patched successfully");