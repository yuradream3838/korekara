import { ROLES, TOOLS } from "./roles.js";
import { applyTheme } from "../shell.js";

const STORE_KEY = "yoru:v1";
const $ = (sel) => document.querySelector(sel);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const state = load();
let mission = null;

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s) return { role: s.role ?? null, size: s.size ?? "short", notes: s.notes ?? [] };
  } catch {}
  return { role: null, size: "short", notes: [] };
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {}
}

// --- 任務の生成 ---

function fill(text, words) {
  return text.replace(/\{(\w+)\}/g, (_, k) => words[k] ?? k);
}

function code(role) {
  const no = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  return `No.${no}「${pick(role.codename)}」`;
}

function generate(roleKey, seed) {
  const role = ROLES[roleKey];
  let title, brief, tools, questions;
  if (seed) {
    ({ title, brief } = role.followUp);
    brief = fill(brief, { seed });
    tools = [TOOLS.search(seed), TOOLS.wiki(seed), TOOLS.map(seed)];
    questions = ["前回から何がわかった？", "新しく気になったことは？"];
  } else {
    const tpl = pick(role.templates);
    const words = Object.fromEntries(Object.entries(role.words).map(([k, v]) => [k, pick(v)]));
    title = fill(tpl.title, words);
    brief = fill(tpl.brief, words);
    tools = tpl.tools(words);
    questions = tpl.questions;
  }
  // 5分なら問いは1つだけ。じっくりなら寄り道のすすめを足す
  if (state.size === "short") questions = questions.slice(0, 1);
  else questions = [...questions, "気になったリンクを3回たどって、最初と違う場所まで行ってみよう"];
  return { role: roleKey, code: code(role), title, brief, tools, questions, seed: seed ?? null, at: Date.now() };
}

// --- 画面 ---

function show(id) {
  for (const s of document.querySelectorAll("#adventure > main > section")) s.hidden = s.id !== `adv-${id}`;
  $("#adv-nav").hidden = id === "select";
  $("#adventure").dataset.role = id === "select" ? "" : state.role;
  applyTheme();
  scrollTo(0, 0);
}

function renderSelect() {
  const list = $("#role-list");
  list.innerHTML = "";
  for (const [key, role] of Object.entries(ROLES)) {
    const b = document.createElement("button");
    b.className = "role-card";
    b.dataset.role = key;
    b.innerHTML = `<b></b><small></small>`;
    b.querySelector("b").textContent = role.name;
    b.querySelector("small").textContent = `${role.mission}を受け取り、${role.notebook}に記録する`;
    b.onclick = () => {
      state.role = key;
      save();
      newMission();
    };
    list.append(b);
  }
  document.querySelectorAll("[data-size]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.size === state.size));
    b.onclick = () => {
      state.size = b.dataset.size;
      save();
      renderSelect();
    };
  });
}

function newMission(seed) {
  mission = generate(state.role, seed);
  renderMission();
  show("mission");
}

function renderMission() {
  const role = ROLES[mission.role];
  $("#greeting").textContent = role.greeting;
  $("#m-kind").textContent = `${role.mission} ${mission.code}`;
  $("#m-title").textContent = mission.title;
  $("#m-brief").textContent = mission.brief;
  $("#m-tools-label").textContent = role.tool;
  $("#m-tools").innerHTML = "";
  for (const t of mission.tools) {
    const a = document.createElement("a");
    a.href = t.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = t.label;
    $("#m-tools").append(a);
  }
  $("#m-questions").innerHTML = "";
  for (const text of mission.questions) {
    const li = document.createElement("li");
    li.textContent = text;
    $("#m-questions").append(li);
  }
  $("#f-finding-label").textContent = role.finding;
  $("#f-question-label").textContent = `${role.question}（1行に1つ）`;
  $("#adv-record").reset();
  $("#m-saved").hidden = true;
  $("#nav-notebook").textContent = role.notebook;
}

function saveRecord(e) {
  e.preventDefault();
  const finding = $("#f-finding").value.trim();
  const questions = $("#f-question").value.split("\n").map((s) => s.trim()).filter(Boolean);
  if (!finding && !questions.length) return;
  state.notes.unshift({ id: crypto.randomUUID?.() ?? String(Date.now()), mission, finding, questions, at: Date.now() });
  save();
  $("#adv-record").reset();
  $("#m-saved").hidden = false;
}

function renderNotebook() {
  const role = ROLES[state.role];
  $("#nb-title").textContent = role.notebook;
  const list = $("#nb-list");
  list.innerHTML = "";
  const notes = state.notes.filter((n) => n.mission.role === state.role);
  $("#nb-empty").hidden = notes.length > 0;
  for (const n of notes) {
    const li = document.createElement("li");
    li.className = "note";
    const date = new Date(n.at).toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" });
    li.innerHTML = `<small class="kind"></small><h3></h3><p class="finding"></p><ul class="qs"></ul><button class="del" aria-label="削除">×</button>`;
    li.querySelector(".kind").textContent = `${date}・${role.mission} ${n.mission.code}`;
    li.querySelector("h3").textContent = n.mission.title;
    li.querySelector(".finding").textContent = n.finding;
    li.querySelector(".finding").hidden = !n.finding;
    for (const text of n.questions) {
      const q = document.createElement("li");
      q.innerHTML = `<span></span><button class="follow">この続きを追う</button>`;
      q.querySelector("span").textContent = text;
      q.querySelector(".follow").onclick = () => newMission(text);
      li.querySelector(".qs").append(q);
    }
    li.querySelector(".del").onclick = () => {
      if (!confirm("この記録を削除しますか？")) return;
      state.notes = state.notes.filter((x) => x.id !== n.id);
      save();
      renderNotebook();
    };
    list.append(li);
  }
  show("notebook");
}

$("#adv-record").onsubmit = saveRecord;
$("#m-reroll").onclick = () => newMission();
$("#nav-role").onclick = () => {
  renderSelect();
  show("select");
};
$("#nav-notebook").onclick = renderNotebook;
$("#nb-back").onclick = () => (mission ? show("mission") : newMission());

renderSelect();
if (state.role) newMission();
else show("select");
