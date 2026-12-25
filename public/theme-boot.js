// Apply the saved theme before first paint (every page, including the standalone Showcase window).
try {
  var t = localStorage.getItem("sparkdash-theme");
  if (t === "white" || t === "light" || t === "dark" || t === "oled") {
    document.documentElement.setAttribute("data-theme", t);
  }
} catch (e) {}
