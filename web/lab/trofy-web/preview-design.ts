import "./stitch.css";

export const redesign = !import.meta.env.TROFY_PACKAGED_WEB && new URLSearchParams(location.search).get("design") === "stitch";
export const themeKey = redesign ? "trofy-web-stitch-theme" : "trofy-web-theme";

if (redesign) {
  document.documentElement.dataset.design = "stitch";
  document.documentElement.dataset.theme = "light";
}
try {
  const theme = localStorage.getItem(themeKey);
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch {}
