import { FIXED, COMBO_SLOTS, TEMPLATES, WORDS, TIME_LABELS } from "./data.js";

const STORE_KEY = "korekara:v1";

const state = loadState();

function loadState() {
  const base = {
    mode: "fixed", // fixed | combo | auto | mix
    time: "all",
    // 組み合わせ用: スロットごとの { word: 有効か } と追加ワード
    combo: Object.fromEntries(
      COMBO_SLOTS.map((s) => [s.key, { enabled: Object.fromEntries(s.words.map((w) => [w, true])), custom: [] }])
    ),
    history: [], // { text, mode, at, done }
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY));
    if (saved) {
      for (const s of COMBO_SLOTS) {
        const c = saved.combo?.[s.key];
        if (c) base.combo[s.key] = { enabled: { ...base.combo[s.key].enabled, ...c.enabled }, custom: c.custom ?? [] };
      }
      base.mode = saved.mode ?? base.mode;
      base.time = saved.time ?? base.time;
      base.history = saved.history ?? [];
    }
  } catch {
    // 保存できない環境でも動くようにする
  }
  return base;
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {}
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const matchTime = (item) => state.time === "all" || item.time === state.time;

// --- 3つの作り方 ---

function fromFixed() {
  const pool = FIXED.filter(matchTime);
  return pick(pool.length ? pool : FIXED).text;
}

function activeWords(slot) {
  const c = state.combo[slot.key];
  return [...slot.words, ...c.custom].filter((w) => c.enabled[w]);
}

function fromCombo() {
  const parts = {};
  for (const slot of COMBO_SLOTS) {
    const words = activeWords(slot);
    if (!words.length) return null;
    parts[slot.key] = pick(words);
  }
  return `${parts.when}、${parts.where}で、${parts.how}${parts.what}`;
}

function fromAuto() {
  const pool = TEMPLATES.filter(matchTime);
  const tpl = pick(pool.length ? pool : TEMPLATES);
  return tpl.t.replace(/\{(\w+)\}/g, (_, k) => pick(WORDS[k] ?? [k]));
}

const GENERATORS = { fixed: fromFixed, combo: fromCombo, auto: fromAuto };

function generate() {
  const mode = state.mode === "mix" ? pick(["fixed", "combo", "auto"]) : state.mode;
  const text = GENERATORS[mode]();
  if (!text && state.mode === "mix") return { text: fromAuto(), mode: "auto" };
  return text ? { text, mode } : null;
}

// --- 画面 ---

const $ = (sel) => document.querySelector(sel);
const resultEl = $("#result");
const resultText = $("#result-text");
const resultMeta = $("#result-meta");
const rollBtn = $("#roll");
const MODE_LABELS = { fixed: "定番", combo: "組み合わせ", auto: "自動生成", mix: "おまかせ" };

let current = null;
let rolling = false;

function roll() {
  if (rolling) return;
  const first = generate();
  if (!first) {
    resultText.textContent = "組み合わせのワードを各項目ひとつ以上えらんでね";
    resultMeta.textContent = "";
    return;
  }
  rolling = true;
  rollBtn.disabled = true;
  $("#actions").hidden = true;
  resultEl.classList.add("rolling");
  resultEl.classList.remove("landed");

  // スロットっぽく候補をパラパラ見せてから決定
  let ticks = 0;
  const total = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 14;
  const spin = () => {
    ticks++;
    if (ticks < total) {
      resultText.textContent = generate()?.text ?? first.text;
      setTimeout(spin, 40 + ticks * 12);
      return;
    }
    current = first;
    resultText.textContent = first.text;
    resultMeta.textContent = MODE_LABELS[first.mode];
    resultEl.classList.remove("rolling");
    resultEl.classList.add("landed");
    $("#actions").hidden = false;
    rolling = false;
    rollBtn.disabled = false;
  };
  spin();
}

function decide() {
  if (!current || rolling) return;
  state.history.unshift({ text: current.text, mode: current.mode, at: Date.now(), done: false });
  state.history = state.history.slice(0, 100);
  save();
  renderHistory();
  $("#actions").hidden = true;
  resultMeta.textContent = "これからやること に追加しました";
}

async function share() {
  if (!current) return;
  const text = `これからの私たちは、「${current.text}」`;
  try {
    if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      resultMeta.textContent = "コピーしました";
    }
  } catch {}
}

function renderModes() {
  document.querySelectorAll("[data-mode]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.mode === state.mode));
  });
  $("#combo-panel").hidden = state.mode !== "combo";
  $("#time-filter").hidden = state.mode === "combo";
}

function renderTime() {
  const wrap = $("#time-filter");
  wrap.innerHTML = "";
  for (const [key, label] of Object.entries(TIME_LABELS)) {
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = label;
    b.setAttribute("aria-pressed", String(state.time === key));
    b.onclick = () => {
      state.time = key;
      save();
      renderTime();
    };
    wrap.append(b);
  }
}

function renderCombo() {
  const panel = $("#combo-slots");
  panel.innerHTML = "";
  for (const slot of COMBO_SLOTS) {
    const c = state.combo[slot.key];
    const box = document.createElement("fieldset");
    box.className = "slot";
    box.innerHTML = `<legend>${slot.label}</legend>`;
    const chips = document.createElement("div");
    chips.className = "chips";
    for (const w of [...slot.words, ...c.custom]) {
      const b = document.createElement("button");
      b.className = "chip";
      b.textContent = w;
      b.setAttribute("aria-pressed", String(!!c.enabled[w]));
      b.onclick = () => {
        c.enabled[w] = !c.enabled[w];
        save();
        b.setAttribute("aria-pressed", String(c.enabled[w]));
      };
      chips.append(b);
      if (c.custom.includes(w)) {
        b.classList.add("custom");
        const del = document.createElement("button");
        del.className = "chip-del";
        del.textContent = "×";
        del.setAttribute("aria-label", `${w}を削除`);
        del.onclick = () => {
          c.custom = c.custom.filter((x) => x !== w);
          delete c.enabled[w];
          save();
          renderCombo();
        };
        chips.append(del);
      }
    }
    const form = document.createElement("form");
    form.className = "add";
    form.innerHTML = `<input type="text" maxlength="30" placeholder="ワードを追加" aria-label="${slot.label}にワードを追加"><button class="chip">＋</button>`;
    form.onsubmit = (e) => {
      e.preventDefault();
      const v = form.querySelector("input").value.trim();
      if (!v || slot.words.includes(v) || c.custom.includes(v)) return;
      c.custom.push(v);
      c.enabled[v] = true;
      save();
      renderCombo();
    };
    box.append(chips, form);
    panel.append(box);
  }
}

function renderHistory() {
  const list = $("#history-list");
  list.innerHTML = "";
  $("#history-empty").hidden = state.history.length > 0;
  state.history.forEach((h, i) => {
    const li = document.createElement("li");
    li.className = h.done ? "done" : "";
    const date = new Date(h.at).toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" });
    li.innerHTML = `<label><input type="checkbox" ${h.done ? "checked" : ""}><span></span></label><small>${date}・${MODE_LABELS[h.mode]}</small><button class="del" aria-label="削除">×</button>`;
    li.querySelector("span").textContent = h.text;
    li.querySelector("input").onchange = (e) => {
      h.done = e.target.checked;
      save();
      renderHistory();
    };
    li.querySelector(".del").onclick = () => {
      state.history.splice(i, 1);
      save();
      renderHistory();
    };
    list.append(li);
  });
}

document.querySelectorAll("[data-mode]").forEach((b) => {
  b.onclick = () => {
    state.mode = b.dataset.mode;
    save();
    renderModes();
  };
});
rollBtn.onclick = roll;
$("#decide").onclick = decide;
$("#reroll").onclick = roll;
$("#share").onclick = share;

renderModes();
renderTime();
renderCombo();
renderHistory();

// --- インストール（PWA） ---

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// Android / PC の Chrome では専用のインストールボタンを出す
let installPrompt = null;
const installBtn = $("#install");
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  installBtn.hidden = false;
});
installBtn.onclick = async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installBtn.hidden = true;
};
window.addEventListener("appinstalled", () => (installBtn.hidden = true));
