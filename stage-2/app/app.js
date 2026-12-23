const STORAGE_KEY = "vehicle-maintenance-prototype-v1";
const WEEK = 7 * 24 * 60 * 60 * 1000;
const HALF_DAY = 12 * 60 * 60 * 1000;
const root = document.getElementById("app");
const home = document.getElementById("home-button");
const slides = [
  ["Обслуживание автомобиля под рукой", "Соберите сведения о машине и ближайших работах в одном месте."],
  ["Укажите автомобиль и пробег", "Добавьте сведения о прошлых заменах. Если не помните, выберите «Не знаю»."],
  ["Следите за ближайшими работами", "Обновляйте пробег раз в неделю и смотрите, сколько осталось до обслуживания."]
];
let saved = null;
try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch (_) {}
let screen = saved && saved.vehicle ? "dashboard" : "intro";
let slide = 0;
let draft = null;
let editing = false;
let dialog = null;
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[c]);
const km = n => new Intl.NumberFormat("ru-RU").format(n);
function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch (_) {}
}
function button(text, action, cls = "secondary") {
  return '<button type="button" class="' + cls + '" data-action="' + action + '">' + text + '</button>';
}
function render() {
  home.hidden = !(saved && saved.vehicle) || screen === "dashboard";
  if (screen === "intro") return renderIntro();
  if (screen === "vehicle") return renderVehicle();
  if (screen === "history") return renderHistory();
  renderDashboard();
}
function renderIntro() {
  const s = slides[slide];
  root.innerHTML = '<section class="panel intro narrow stack"><div class="eyebrow">Знакомство · ' + (slide + 1) + ' / 3</div>' +
    '<h1>' + s[0] + '</h1><p class="muted">' + s[1] + '</p><div class="dots">' +
    slides.map((_, i) => '<span class="' + (i === slide ? "active" : "") + '"></span>').join("") +
    '</div><div class="actions">' + (slide ? button("Назад", "prev") : "") +
    button(slide === 2 ? "Добавить автомобиль" : "Далее", "next", "primary") +
    button("Посмотреть демо", "demo", "quiet") + '</div></section>';
}
function renderVehicle() {
  const v = draft?.vehicle || {};
  root.innerHTML = '<section class="panel narrow stack"><div class="eyebrow">Автомобиль · 1 / 2</div><h2>Данные автомобиля</h2>' +
    '<form id="vehicle-form" class="stack"><div class="form-grid">' +
    field("Марка", "brand", v.brand, "text", "Например, Honda") +
    field("Модель", "model", v.model, "text", "Например, Civic") +
    field("Год", "year", v.year, "number", "Год выпуска", 'min="1950" max="2100"') +
    field("Двигатель", "engine", v.engine, "text", "Объём и тип") +
    field("Коробка передач", "gearbox", v.gearbox, "text", "Например, CVT") +
    field("Рынок выпуска", "market", v.market, "text", "Страна или регион") +
    field("Пробег, км", "mileage", v.mileage ?? "", "number", "Текущий пробег", 'min="0" step="1"') +
    '<label>Состояние при покупке<select name="condition"><option value="used" ' + (v.condition !== "new" ? "selected" : "") + '>С пробегом</option><option value="new" ' + (v.condition === "new" ? "selected" : "") + '>Новый</option></select></label>' +
    '</div><div class="actions"><button class="primary" type="submit">Далее</button>' +
    button("Назад", "back-vehicle") + '</div></form></section>';
}
function field(label, name, value, type, placeholder, extra = "") {
  return '<label>' + label + '<input required name="' + name + '" type="' + type +
    '" value="' + esc(value) + '" placeholder="' + esc(placeholder) + '" ' + extra + '></label>';
}
function renderHistory() {
  const history = draft.history || {};
  root.innerHTML = '<section class="panel narrow stack"><div class="eyebrow">Обслуживание · 2 / 2</div><h2>История замен</h2>' +
    '<p class="muted">Укажите последний известный пробег обслуживания. Если не помните, оставьте «Не знаю».</p>' +
    '<form id="history-form" class="stack">' + SERVICE_ITEMS.map(item => {
      const h = history[item.id] || { type: "unknown" };
      return '<div class="history-row"><strong>' + item.name + '</strong><label>Когда обслуживали<select name="type-' + item.id + '" data-history="' + item.id + '">' +
        [["unknown", "Не знаю"], ["exact", "На точном пробеге"], ["recent", "Менее 10 тыс. км назад"], ["never", "Не менялось"]]
          .map(([value, name]) => '<option value="' + value + '" ' + (h.type === value ? "selected" : "") + '>' + name + '</option>').join("") +
        '</select></label><label>Пробег замены<input name="km-' + item.id + '" type="number" min="0" max="' + draft.vehicle.mileage +
        '" step="1" value="' + esc(h.km ?? "") + '" ' + (h.type === "exact" ? "required" : "disabled") + '></label></div>';
    }).join("") + '<div class="actions"><button class="primary" type="submit">Показать сводку</button>' +
    button("Назад", "history-back") + '</div></form></section>';
}
function makeDemo() {
  const history = {};
  const last = [46000, 38000, 39500, 10000, 0, 17000, 40000, 44500];
  SERVICE_ITEMS.forEach((item, i) => { history[item.id] = { type: "exact", km: last[i] }; });
  saved = {
    demo: true, vehicle: { brand: "Демо", model: "автомобиль", year: 2020, engine: "Пример", gearbox: "CVT", market: "Пример", mileage: 53000, condition: "used" },
    history, intervals: {}, updatedAt: Date.now(), lastPrompt: 0
  };
  persist(); screen = "dashboard"; render();
}
function intervalFor(item) {
  if (saved.demo) return { interval: item.demoInterval, source: "Демонстрационные данные" };
  return saved.intervals?.[item.id] || null;
}
function card(item) {
  const interval = intervalFor(item);
  const h = saved.history?.[item.id] || { type: "unknown" };
  let last = h.type === "exact" ? h.km : h.type === "never" ? 0 : null;
  const elapsed = last === null ? null : Math.max(0, saved.vehicle.mileage - last);
  let status = "unknown", label = "Требует проверки", content = "";
  if (interval && elapsed !== null) {
    const ratio = elapsed / interval.interval;
    status = ratio >= 1 ? "late" : ratio >= .85 ? "due" : "good";
    label = ratio > 1 ? "Просрочено" : ratio >= .85 ? "Скоро срок" : "До срока";
    const percent = Math.min(100, Math.round(ratio * 100));
    const left = interval.interval - elapsed;
    content = '<div class="numbers"><strong>' + km(elapsed) + ' <span class="muted small">/ ' + km(interval.interval) + ' км</span></strong><span class="muted small">' +
      Math.round(ratio * 100) + '%</span></div><div class="track" role="progressbar" aria-label="Пройдено с обслуживания" aria-valuenow="' +
      percent + '" aria-valuemin="0" aria-valuemax="100"><div class="fill" style="width:' + percent + '%"></div></div>' +
      '<p class="muted small">' + (left < 0 ? 'Сверх интервала ' + km(-left) + ' км' : left === 0 ? 'Интервал достигнут' : 'Осталось ' + km(left) + ' км') + '</p>';
  } else {
    content = '<p class="muted small">' + (!interval ? 'Интервал пока не указан.' : 'Для расчёта нужен точный пробег последнего обслуживания.') + '</p>';
  }
  const source = interval ? esc(interval.source || "Введено вручную") : "Источник не найден";
  return '<article class="card ' + status + '"><div class="card-top"><span class="service-icon" aria-hidden="true">' + item.icon +
    '</span><h3>' + item.name + '</h3></div><span class="badge">' + label + '</span>' + content +
    '<p class="source">' + source + (saved.demo ? ' · не регламент' : ' · требует проверки') + '</p></article>';
}
function renderDashboard() {
  const v = saved.vehicle;
  const now = Date.now();
  const overdue = now - saved.updatedAt >= WEEK;
  const promptDue = overdue && (!saved.lastPrompt || now - saved.lastPrompt >= HALF_DAY);
  if (promptDue) {
    saved.lastPrompt = now; persist();
  }
  root.innerHTML = '<div class="stack">' +
    (saved.demo ? '<div class="notice warn">Демо-режим. Интервалы и изображение условные и не подходят для обслуживания реального автомобиля.</div>' : '') +
    (overdue ? '<div class="notice warn">Пора обновить пробег. ' + button("Обновить", "mileage", "quiet") +
      '<p class="small">Напоминание повторяется дважды в день при открытом приложении.</p></div>' : '') +
    '<section class="hero"><img class="car-art" src="car.svg" alt="Условное изображение автомобиля">' +
    '<div class="hero-info"><div><div class="eyebrow">Мой автомобиль</div><h1>' + esc(v.brand + " " + v.model) +
    '</h1><p class="muted">' + esc(v.year) + '</p></div><div><div class="muted small">Текущий пробег</div><div class="mileage">' +
    km(v.mileage) + ' км</div></div></div></section>' +
    '<div class="actions">' + button("Обновить пробег", "mileage", "primary") + button("Данные авто", "details") +
    button("История", "edit-history") + button("Интервалы", "intervals") +
    ("Notification" in window && Notification.permission === "default" ? button("Включить уведомления", "notifications", "quiet") : "") +
    button("Сменить авто", "new-vehicle", "quiet") + '</div>' +
    '<div><div class="section-head"><h2>Ближайшее обслуживание</h2><span class="muted small">Пробег с последнего обслуживания</span></div>' +
    '<div class="cards">' + SERVICE_ITEMS.map(card).join("") + '</div></div>' +
    (!saved.demo ? '<div class="notice warn">Автоподбор официальных регламентов и интернет поиск пока не подключены. Можно добавить интервалы вручную.</div>' : '') +
    '</div>';
  if (promptDue) {
    showToast();
    if ("Notification" in window && Notification.permission === "granted") {
      try { new Notification("Обслуживание авто", { body: "Пора обновить пробег автомобиля." }); } catch (_) {}
    }
  }
}
function showToast() {
  document.querySelector(".toast")?.remove();
  const toast = document.createElement("aside");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.innerHTML = '<strong>Обнови пробег</strong><p class="muted small">Проверь ближайшие работы по свежим данным.</p>' +
    '<div class="actions">' + button("Ввести пробег", "toast-mileage", "primary") + button("Закрыть", "toast-close", "quiet") + '</div>';
  document.body.appendChild(toast);
}
function showDialog(html) {
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.innerHTML = html;
  document.body.appendChild(dialog);
  dialog.addEventListener("close", () => { dialog.remove(); dialog = null; });
  dialog.showModal();
}
function closeDialog() { if (dialog) dialog.close(); }
function dialogActions(text) {
  return '<div class="actions"><button class="primary" type="submit">' + text + '</button>' + button("Отмена", "close") + '</div>';
}
function openMileage() {
  showDialog('<form id="mileage-form" class="stack"><h2>Обновить пробег</h2>' +
    field("Текущий пробег, км", "mileage", saved.vehicle.mileage, "number", "", 'min="' + saved.vehicle.mileage + '" step="1"') +
    dialogActions("Сохранить") + '</form>');
}
function openIntervals() {
  showDialog('<form id="interval-form" class="stack"><h2>Интервалы обслуживания</h2>' +
    '<p class="muted small">Укажите интервал и источник. Автоматическая проверка источника пока отсутствует.</p>' +
    SERVICE_ITEMS.map(item => {
      const row = saved.intervals?.[item.id] || {};
      return '<div class="stack"><strong>' + item.name + '</strong><div class="form-grid"><label>Интервал, км<input type="number" min="1" step="1" name="interval-' + item.id +
        '" value="' + esc(row.interval ?? "") + '"></label><label>Источник<input name="source-' + item.id + '" value="' + esc(row.source ?? "") + '" placeholder="Мануал или ссылка"></label></div></div>';
    }).join("") + dialogActions("Сохранить") + '</form>');
}
function openDetails() {
  const v = saved.vehicle;
  showDialog('<div class="stack"><h2>Данные автомобиля</h2><p>' + esc(v.brand + " " + v.model + " · " + v.year) +
    '</p><p class="muted">Двигатель: ' + esc(v.engine) + '<br>Коробка: ' + esc(v.gearbox) + '<br>Рынок: ' + esc(v.market) +
    '</p>' + button("Закрыть", "close") + '</div>');
}
root.addEventListener("click", handleAction);
document.addEventListener("click", e => {
  if ((dialog && dialog.contains(e.target)) || e.target.closest(".toast")) handleAction(e);
});
home.addEventListener("click", () => { screen = "dashboard"; render(); });
function handleAction(e) {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  const action = b.dataset.action;
  if (action === "prev") { slide--; render(); }
  if (action === "next") {
    if (slide < 2) slide++;
    else { draft = { vehicle: {}, history: {} }; editing = false; screen = "vehicle"; }
    render();
  }
  if (action === "demo") {
    if (saved && !confirm("Заменить текущие данные демонстрационными?")) return;
    makeDemo();
  }
  if (action === "back-vehicle") { screen = saved ? "dashboard" : "intro"; render(); }
  if (action === "history-back") { screen = "vehicle"; render(); }
  if (action === "mileage") openMileage();
  if (action === "toast-mileage") { document.querySelector(".toast")?.remove(); openMileage(); }
  if (action === "toast-close") document.querySelector(".toast")?.remove();
  if (action === "intervals") openIntervals();
  if (action === "notifications" && "Notification" in window) {
    Notification.requestPermission().then(() => { if (screen === "dashboard") renderDashboard(); }).catch(() => {});
  }
  if (action === "details") openDetails();
  if (action === "close") closeDialog();
  if (action === "edit-history") {
    draft = JSON.parse(JSON.stringify(saved)); editing = true; screen = "history"; render();
  }
  if (action === "new-vehicle") {
    if (!confirm("Заменить данные текущего автомобиля?")) return;
    draft = { vehicle: {}, history: {} }; editing = false; screen = "vehicle"; render();
  }
}
document.addEventListener("change", e => {
  if (!e.target.dataset.history) return;
  const input = e.target.form.elements["km-" + e.target.dataset.history];
  input.disabled = e.target.value !== "exact"; input.required = !input.disabled;
});
document.addEventListener("submit", e => {
  const form = e.target;
  if (!["vehicle-form", "history-form", "mileage-form", "interval-form"].includes(form.id)) return;
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (form.id === "vehicle-form") {
    draft.vehicle = { ...data, mileage: Number(data.mileage), year: Number(data.year) };
    draft.history = draft.history || {}; screen = "history"; render();
  }
  if (form.id === "history-form") {
    draft.history = {};
    SERVICE_ITEMS.forEach(item => {
      const type = data["type-" + item.id];
      draft.history[item.id] = type === "exact" ? { type, km: Number(data["km-" + item.id]) } : { type };
    });
    saved = {
      vehicle: draft.vehicle, history: draft.history, demo: editing ? !!saved.demo : false,
      intervals: editing ? (saved.intervals || {}) : {}, updatedAt: editing ? saved.updatedAt : Date.now(), lastPrompt: 0
    };
    persist(); screen = "dashboard"; render();
  }
  if (form.id === "mileage-form") {
    saved.vehicle.mileage = Number(data.mileage); saved.updatedAt = Date.now(); saved.lastPrompt = 0;
    persist(); closeDialog(); render();
  }
  if (form.id === "interval-form") {
    saved.intervals = {};
    SERVICE_ITEMS.forEach(item => {
      const value = Number(data["interval-" + item.id]);
      if (value > 0) saved.intervals[item.id] = { interval: value, source: data["source-" + item.id] || "Введено вручную" };
    });
    persist(); closeDialog(); render();
  }
});
setInterval(() => { if (screen === "dashboard" && saved) renderDashboard(); }, 60000);
render();
