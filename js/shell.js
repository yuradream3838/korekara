// 「これから」と「夜の冒険」を切り替える外枠
const VIEW_KEY = "korekara:view";
const views = { kimeru: document.querySelector("#kimeru"), adventure: document.querySelector("#adventure") };

// 画面の外側（余白・ステータスバー）の色を、いま見ている画面に合わせる
export function applyTheme() {
  const el = document.body.dataset.view === "adventure" ? views.adventure : document.documentElement;
  const bg = getComputedStyle(el).getPropertyValue("--bg").trim();
  document.body.style.background = bg;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", bg));
}

function setView(view) {
  if (!views[view]) view = "kimeru";
  document.body.dataset.view = view;
  for (const [k, el] of Object.entries(views)) el.hidden = k !== view;
  document.querySelectorAll(".tabs [data-view]").forEach((b) => b.setAttribute("aria-current", String(b.dataset.view === view)));
  try {
    localStorage.setItem(VIEW_KEY, view);
  } catch {}
  applyTheme();
  scrollTo(0, 0);
}

document.querySelectorAll(".tabs [data-view]").forEach((b) => (b.onclick = () => setView(b.dataset.view)));

let initial = "kimeru";
try {
  initial = localStorage.getItem(VIEW_KEY) ?? initial;
} catch {}
setView(initial);
