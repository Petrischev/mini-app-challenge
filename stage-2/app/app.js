const STORAGE_KEY = "vehicle-maintenance-prototype-v1";
const WEEK = 7 * 24 * 60 * 60 * 1000;
const HALF_DAY = 12 * 60 * 60 * 1000;
const root = document.getElementById("app");
const home = document.getElementById("home-button");
const slides = [
  ["Не пропускай обслуживание авто", "Следи за пробегом и заранее узнавай, какие работы приближаются."],
  ["Укажите автомобиль и пробег", "Добавьте сведения о прошлых заменах. Если не помните, выберите «Не знаю»."],
  ["Добавь автомобиль", "Укажи машину и пробег, чтобы увидеть ближайшие работы."]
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
  root.innerHTML = '<section class="panel intro narrow stack"><div class="eyebrow">Знакомство, ' + (slide + 1) + ' из 3</div>' +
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
    '<label>Код кузова<input name="chassis" value="' + esc(v.chassis || "") + '" placeholder="Например, FK7"></label>' +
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
    '<p class="muted">Укажите пробег и дату последнего обслуживания. Если дата неизвестна, отметьте «Не знаю». Если не знаете ничего, нажмите «Не известно».</p>' +
    '<form id="history-form" class="stack">' + SERVICE_ITEMS.map(item => {
      const h = history[item.id] || {};
      const mode = h.type || "exact";
      const disabled = mode !== "exact";
      const dateUnknown = h.dateUnknown ?? (Boolean(h.type) && !h.date);
      return '<fieldset class="history-row ' + (mode === "unknown" ? "completed" : "") + '" data-row="' + item.id + '"><legend>' + item.name + '</legend>' +
        '<input type="hidden" name="type-' + item.id + '" value="' + mode + '">' +
        '<label>Пробег, км<input name="km-' + item.id + '" type="number" min="0" max="' + draft.vehicle.mileage +
        '" step="1" value="' + esc(h.km ?? "") + '" ' + (disabled ? "disabled" : "required") + '></label>' +
        '<div class="date-entry"><label>Дата обслуживания<input name="date-' + item.id + '" type="date" max="' + today() +
        '" value="' + esc(h.date || "") + '" ' + (disabled || dateUnknown ? "disabled" : "required") + '></label>' +
        '<div class="radio-options"><label><input type="radio" name="date-mode-' + item.id + '" value="known" ' +
        (!dateUnknown ? "checked" : "") + (disabled ? " disabled" : "") + '> Указать дату</label>' +
        '<label><input type="radio" name="date-mode-' + item.id + '" value="unknown" ' +
        (dateUnknown ? "checked" : "") + (disabled ? " disabled" : "") + '> Не знаю</label></div></div>' +
        '<button type="button" class="secondary" data-unknown="' + item.id + '" aria-pressed="' + (mode === "unknown") + '">' +
        'Не известно</button>' +
        '<details class="history-alternatives"><summary>Другие варианты</summary><label>Статус обслуживания<select data-mode="' + item.id + '">' +
        [["exact", "Указать пробег"], ["recent", "Менялось менее 10 тыс. км назад"], ["never", "Не менялось"]]
          .map(([value, name]) => '<option value="' + value + '" ' + (mode === value ? "selected" : "") + '>' + name + '</option>').join("") +
        '</select></label></details></fieldset>';
    }).join("") + '<div class="history-actions"><span class="history-error small" id="history-errors" role="alert" hidden></span><div class="actions"><button class="primary" type="submit">Показать сводку</button>' +
    button("Назад", "history-back") + '</div></div></form></section>';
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
  const manual = saved.intervals?.[item.id];
  if (manual) return manual;
  return { interval: 10000, source: "Условный интервал" };
}
function today() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function addMonths(date, months) {
  const [year, month, day] = date.split("-").map(Number);
  const end = new Date(year, month - 1 + months, 1);
  const lastDay = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();
  end.setDate(Math.min(day, lastDay));
  return end;
}
const servicePaths = {
  engine: '<path d="M4 13h3l3-5h7l3 5h4v8h-4l-3 3h-7l-3-3H4zM12 5h6M15 5v3"/>',
  air: '<path d="M4 8h13a3 3 0 1 0-3-3M4 14h17a3 3 0 1 1-3 3M4 20h8"/>',
  cabin: '<path d="M5 5h18v18H5zM9 8v12M14 8v12M19 8v12"/>',
  gearbox: '<path d="M7 5v17M20 5v9H7M14 5v17"/><circle cx="7" cy="5" r="2"/><circle cx="14" cy="5" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="7" cy="23" r="2"/><circle cx="14" cy="23" r="2"/>',
  coolant: '<path d="M14 3c-3 5-8 10-8 15a8 8 0 0 0 16 0c0-5-5-10-8-15zM9 18c0 3 2 5 5 5"/>',
  brakefluid: '<path d="M14 4c-3 5-7 9-7 13a7 7 0 0 0 14 0c0-4-4-8-7-13zM14 12v5M14 20h.01"/>',
  pads: '<circle cx="14" cy="14" r="9"/><circle cx="14" cy="14" r="3"/><path d="M20 6l4 4v8l-4 4"/>',
  tires: '<circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="5"/><path d="M9 5l2 3M17 20l2 3M5 12l4 1M20 15l3 1"/>'
};
function serviceIcon(id) {
  return '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (servicePaths[id] || '') + '</svg>';
}
function card(item) {
  const interval = intervalFor(item);
  const h = saved.history?.[item.id] || { type: "unknown" };
  let last = h.type === "exact" ? h.km : h.type === "never" ? 0 : null;
  const elapsed = last === null ? null : Math.max(0, saved.vehicle.mileage - last);
  let status = "unknown", label = "Требует проверки", content = "";
  if (interval && elapsed !== null) {
    const distanceRatio = elapsed / interval.interval;
    const deadline = interval.months && h.date ? addMonths(h.date, interval.months) : null;
    const start = h.date ? new Date(h.date + "T00:00:00") : null;
    const timeRatio = deadline && start ? (Date.now() - start.getTime()) / (deadline.getTime() - start.getTime()) : 0;
    const ratio = Math.max(distanceRatio, timeRatio);
    const timeUnknown = interval.months && !deadline;
    status = ratio >= 1 ? "late" : timeUnknown || ratio >= .85 ? "due" : "good";
    label = ratio > 1 ? "Просрочено" : ratio >= 1 ? "Срок наступил" : timeUnknown ? "Уточнить дату" : ratio >= .85 ? "Скоро срок" : "До срока";
    const distancePercent = Math.round(distanceRatio * 100);
    const percent = Math.min(100, distancePercent);
    const left = interval.interval - elapsed;
    content = '<div class="numbers"><strong>' + km(elapsed) + ' <span class="muted small">/ ' + km(interval.interval) + ' км</span></strong><span class="muted small">' +
      distancePercent + '%</span></div><div class="track" role="progressbar" aria-label="Пройдено с обслуживания" aria-valuenow="' +
      percent + '" aria-valuemin="0" aria-valuemax="100"><div class="fill" style="width:' + percent + '%"></div></div>' +
      '<p class="muted small">' + (left < 0 ? 'Сверх интервала ' + km(-left) + ' км' : left === 0 ? 'Интервал достигнут' : 'Осталось ' + km(left) + ' км') + '</p>';
  } else {
    status = "due";
    label = "Уточнить пробег";
    if (interval?.months && !h.date) {
      status = "due";
    }
    content = '<p class="notice warn small">Требуется уточнить пробег, либо провести замену.</p>';
  }
  if (interval?.months) {
    const deadline = h.date ? addMonths(h.date, interval.months) : null;
    content += '<p class="muted small">' + (deadline
      ? 'Срок по времени до ' + deadline.toLocaleDateString("ru-RU") + ' или до достижения пробега, что раньше.'
      : 'Интервал по времени — ' + interval.months + ' мес. Уточните дату обслуживания. Если это невозможно, проверьте необходимость обслуживания или замены.') + '</p>';
  }
  const source = interval ? esc(interval.source || "Введено вручную") : "Источник не найден";
  const sourceLink = interval?.sourceUrl ? '<a href="' + esc(interval.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + source + '</a>' : source;
  return '<article class="card ' + status + '"><div class="card-top"><span class="service-icon" aria-hidden="true">' + serviceIcon(item.id) +
    '</span><h3>' + item.name + '</h3>' +
    (label === "Уточнить пробег"
      ? '<button type="button" class="badge badge-action" data-action="service-mileage" data-service="' + item.id +
        '" aria-label="Уточнить пробег: ' + esc(item.name) + '">Уточнить пробег</button>'
      : '<span class="badge">' + label + '</span>') + '</div>' + content +
    '<p class="source">' + sourceLink + '</p>' +
    (interval?.note ? '<p class="muted small">' + esc(interval.note) + '</p>' : '') + '</article>';
}
function renderDashboard() {
  const v = saved.vehicle;
  const now = Date.now();
  const overdue = now - saved.updatedAt >= WEEK;
  const promptDue = overdue && (!saved.lastPrompt || now - saved.lastPrompt >= HALF_DAY);
  const missingDates = SERVICE_ITEMS.filter(item => intervalFor(item)?.months && !saved.history?.[item.id]?.date);
  const missingMileage = SERVICE_ITEMS.filter(item => {
    const type = saved.history?.[item.id]?.type;
    return !type || type === "unknown" || type === "recent";
  });
  if (promptDue) {
    saved.lastPrompt = now; persist();
  }
  root.innerHTML = '<div class="dashboard">' +
    (saved.demo ? '<div class="notice warn">Демо-режим. Интервалы и изображение условные и не подходят для обслуживания реального автомобиля.</div>' : '') +
    (missingMileage.length ? '<div class="notice warn">Требуется уточнить пробег, либо провести замену. ' +
      button("Уточнить историю", "edit-history", "quiet") + '<p class="small">' +
      missingMileage.map(item => esc(item.name)).join(", ") + '</p></div>' : '') +
    '<div class="notice small">Интервалы условные. Укажите свои значения в разделе «Интервалы» или сверьтесь с сервисной книжкой.</div>' +
    (overdue ? '<div class="notice warn">Пора обновить пробег. ' + button("Обновить", "mileage", "quiet") +
      '<p class="small">Напоминание повторяется дважды в день при открытом приложении.</p></div>' : '') +
    (missingDates.length ? '<div class="notice warn">Уточните даты обслуживания для работ по времени. ' +
      button("Уточнить историю", "edit-history", "quiet") +
      '<p class="small">Если историю восстановить нельзя, проверьте необходимость обслуживания или замены.</p></div>' : '') +
    '<section class="hero"><div class="hero-info"><div><p class="vehicle-label">Мой автомобиль</p><h1>' + esc(v.brand + " " + v.model) +
    '</h1><p class="vehicle-year">' + esc(v.year) + ' год</p></div>' +
    '<div class="odometer"><div class="muted small">Текущий пробег</div><div class="mileage">' +
    km(v.mileage) + ' <span>км</span></div></div>' + button("Обновить пробег", "mileage", "primary") + '</div>' +
    (/^data:image\/(webp|png);base64,/.test(saved.photo || "")
      ? '<div class="hero-image has-photo"><img class="car-art" src="' + esc(saved.photo) + '" alt="Фото автомобиля">' +
        button("Изменить фото", "photo", "photo-button") + '</div>'
      : '<div class="hero-image empty-photo"><button type="button" class="add-photo" data-action="photo">' +
        '<span class="add-photo-icon" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M16 7v18M7 16h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>' +
        '<span>Добавить фото автомобиля</span></button></div>') + '</section>' +
    '<nav class="tool-nav" aria-label="Управление автомобилем">' + button("Данные авто", "details", "nav-button") +
    button("История", "edit-history", "nav-button") + button("Интервалы", "intervals", "nav-button") +
    ("Notification" in window && Notification.permission === "default" ? button("Включить уведомления", "notifications", "nav-button") : "") +
    button("Сменить авто", "new-vehicle", "nav-button") + '</nav>' +
    '<section class="maintenance"><div class="section-head"><div><h2>Ближайшее обслуживание</h2>' +
    '<p class="muted">Пробег с последнего обслуживания</p></div></div>' +
    '<div class="cards">' + SERVICE_ITEMS.map(card).join("") + '</div></section>' +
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
function openServiceMileage(id) {
  const item = SERVICE_ITEMS.find(entry => entry.id === id);
  if (!item) return;
  const history = saved.history?.[id] || {};
  showDialog('<form id="service-mileage-form" class="stack"><h2>' + esc(item.name) + '</h2>' +
    '<p class="muted small">Укажите показания одометра на момент последнего обслуживания.</p>' +
    '<input type="hidden" name="service" value="' + esc(id) + '">' +
    field("Пробег при обслуживании, км", "serviceMileage", history.type === "exact" ? history.km : "",
      "number", "Например, 45 000", 'min="0" max="' + saved.vehicle.mileage + '" step="1"') +
    '<label>Дата обслуживания, если известна<input type="date" name="serviceDate" max="' + today() +
      '" value="' + esc(history.date || "") + '"></label>' + dialogActions("Сохранить") + '</form>');
}
function openIntervals() {
  showDialog('<form id="interval-form" class="stack"><h2>Интервалы обслуживания</h2>' +
    '<p class="muted small">Укажите интервал и источник. Автоматическая проверка источника пока отсутствует.</p>' +
    SERVICE_ITEMS.map(item => {
      const row = intervalFor(item);
      return '<div class="stack"><strong>' + item.name + '</strong><div class="form-grid"><label>Интервал, км<input type="number" min="1" step="1" name="interval-' + item.id +
        '" value="' + esc(row.interval ?? "") + '"></label><label>Источник<input name="source-' + item.id + '" value="' + esc(row.source ?? "") + '" placeholder="Мануал или ссылка"></label></div></div>';
    }).join("") + dialogActions("Сохранить") + '</form>');
}
function openDetails() {
  const v = saved.vehicle;
  showDialog('<div class="stack"><h2>Данные автомобиля</h2><p>' + esc(v.brand + " " + v.model + " · " + v.year) +
    '</p><p class="muted">Двигатель: ' + esc(v.engine) + '<br>Коробка: ' + esc(v.gearbox) + '<br>Рынок: ' + esc(v.market) + (v.chassis ? '<br>Код кузова: ' + esc(v.chassis) : '') +
    '</p>' + button("Закрыть", "close") + '</div>');
}
function storePhoto(photo) {
  const previous = saved.photo;
  if (photo) saved.photo = photo;
  else delete saved.photo;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch (_) {
    if (previous) saved.photo = previous;
    else delete saved.photo;
    return false;
  }
  closeDialog(); render(); return true;
}
function openPhoto() {
  showDialog('<div class="stack"><h2>Фото автомобиля</h2>' +
    '<p class="muted small">Фон удаляется на устройстве. При первом запуске загрузятся файлы обработки. Фото остаётся в этом браузере.</p>' +
    '<label>Выбрать фото<input id="photo-file" type="file" accept="image/*"></label>' +
    '<img id="photo-preview" class="photo-preview" alt="Предпросмотр фото" hidden>' +
    '<p id="photo-status" role="status" class="muted small"></p>' +
    '<div class="actions"><button type="button" class="primary" id="photo-process" disabled>Убрать фон</button>' +
    '<button type="button" class="secondary" id="photo-original" disabled>Оставить фон</button>' +
    '<button type="button" class="primary" id="photo-save" disabled>Сохранить фото</button>' +
    (saved.photo ? '<button type="button" class="quiet" id="photo-remove">Убрать фото</button>' : '') +
    button("Отмена", "close") + '</div></div>');
  const current = dialog;
  const file = current.querySelector("#photo-file");
  const preview = current.querySelector("#photo-preview");
  const status = current.querySelector("#photo-status");
  const process = current.querySelector("#photo-process");
  const original = current.querySelector("#photo-original");
  const save = current.querySelector("#photo-save");
  let result = null;
  file.addEventListener("change", () => {
    result = null; preview.hidden = true; save.disabled = true;
    process.disabled = original.disabled = !file.files.length;
    status.textContent = "";
    if (file.files.length) prepare(true);
  });
  async function prepare(remove) {
    if (!file.files[0]) return;
    file.disabled = process.disabled = original.disabled = save.disabled = true;
    status.textContent = remove ? "Удаляем фон. Это может занять некоторое время…" : "Подготавливаем фото…";
    try {
      const { preparePhoto } = await import("./photo-engine.js?v=8");
      result = await preparePhoto(file.files[0], remove);
      if (!current.isConnected) return;
      preview.src = result; preview.hidden = false; save.disabled = false;
      status.textContent = "Проверьте результат перед сохранением.";
    } catch (error) {
      if (current.isConnected) status.textContent = error.message || "Не удалось обработать фото.";
    } finally {
      file.disabled = process.disabled = original.disabled = false;
    }
  }
  process.addEventListener("click", () => prepare(true));
  original.addEventListener("click", () => prepare(false));
  save.addEventListener("click", () => {
    if (result && !storePhoto(result)) status.textContent = "Не хватило места в браузере. Попробуйте другое фото.";
  });
  current.querySelector("#photo-remove")?.addEventListener("click", () => storePhoto(null));
}
root.addEventListener("click", handleAction);
document.addEventListener("click", e => {
  if ((dialog && dialog.contains(e.target)) || e.target.closest(".toast")) handleAction(e);
});
home.addEventListener("click", () => { screen = "dashboard"; render(); });
function handleAction(e) {
  const unknown = e.target.closest("[data-unknown]");
  if (unknown) {
    const row = unknown.closest("[data-row]");
    setHistoryMode(row, unknown.getAttribute("aria-pressed") === "true" ? "exact" : "unknown");
    return;
  }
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
  if (action === "service-mileage") openServiceMileage(b.dataset.service);
  if (action === "toast-mileage") { document.querySelector(".toast")?.remove(); openMileage(); }
  if (action === "toast-close") document.querySelector(".toast")?.remove();
  if (action === "intervals") openIntervals();
  if (action === "notifications" && "Notification" in window) {
    Notification.requestPermission().then(() => { if (screen === "dashboard") renderDashboard(); }).catch(() => {});
  }
  if (action === "details") openDetails();
  if (action === "photo") openPhoto();
  if (action === "close") closeDialog();
  if (action === "edit-history") {
    draft = JSON.parse(JSON.stringify(saved)); editing = true; screen = "history"; render();
  }
  if (action === "new-vehicle") {
    if (!confirm("Заменить данные текущего автомобиля?")) return;
    draft = { vehicle: {}, history: {} }; editing = false; screen = "vehicle"; render();
  }
}
function setHistoryMode(row, mode) {
  const id = row.dataset.row;
  const form = row.closest("form");
  const fields = form.elements;
  fields["type-" + id].value = mode;
  const exact = mode === "exact";
  fields["km-" + id].disabled = !exact;
  fields["km-" + id].required = exact;
  const radios = row.querySelectorAll('input[type="radio"]');
  radios.forEach(radio => { radio.disabled = !exact; });
  const date = fields["date-" + id];
  const known = row.querySelector('input[value="known"]').checked;
  date.disabled = !exact || !known;
  date.required = exact && known;
  const button = row.querySelector("[data-unknown]");
  row.querySelector("[data-mode]").value = mode === "unknown" ? "exact" : mode;
  button.setAttribute("aria-pressed", String(mode === "unknown"));
  button.textContent = "Не известно";
  row.classList.toggle("completed", mode === "unknown");
  updateHistoryErrors();
}
function updateHistoryErrors() {
  const form = document.getElementById("history-form");
  const message = document.getElementById("history-errors");
  if (!form || !message || !form.dataset.attempted) return;
  const names = [];
  form.querySelectorAll("[data-row]").forEach(row => {
    const invalid = [...row.querySelectorAll("input[required]")].filter(input => !input.validity.valid);
    row.classList.toggle("has-error", invalid.length > 0);
    row.querySelectorAll("input").forEach(input => {
      if (invalid.includes(input)) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    });
    if (invalid.length) names.push(row.querySelector("legend").textContent);
  });
  message.hidden = names.length === 0;
  message.textContent = names.length ? "Проверьте поля: " + names.join(", ") + "." : "";
}
document.addEventListener("invalid", e => {
  if (e.target.form?.id !== "history-form") return;
  e.target.form.dataset.attempted = "true";
  updateHistoryErrors();
}, true);
document.addEventListener("input", updateHistoryErrors);
document.addEventListener("change", e => {
  const row = e.target.closest("[data-row]");
  if (!row) return;
  if (e.target.dataset.mode) setHistoryMode(row, e.target.value);
  else if (e.target.type === "radio") setHistoryMode(row, row.querySelector('input[type="hidden"]').value);
});
document.addEventListener("submit", e => {
  const form = e.target;
  if (!["vehicle-form", "history-form", "mileage-form", "service-mileage-form", "interval-form"].includes(form.id)) return;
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
      draft.history[item.id] = type === "exact" ? {
        type, km: Number(data["km-" + item.id]), dateUnknown: data["date-mode-" + item.id] === "unknown"
      } : { type };
      if (type === "exact" && data["date-" + item.id]) draft.history[item.id].date = data["date-" + item.id];
    });
    const previousPhoto = editing ? saved.photo : null;
    saved = {
      vehicle: draft.vehicle, history: draft.history, demo: editing ? !!saved.demo : false,
      intervals: editing ? (saved.intervals || {}) : {}, updatedAt: editing ? saved.updatedAt : Date.now(), lastPrompt: 0
    };
    if (previousPhoto) saved.photo = previousPhoto;
    persist(); screen = "dashboard"; render();
  }
  if (form.id === "mileage-form") {
    saved.vehicle.mileage = Number(data.mileage); saved.updatedAt = Date.now(); saved.lastPrompt = 0;
    persist(); closeDialog(); render();
  }
  if (form.id === "service-mileage-form") {
    if (!SERVICE_ITEMS.some(item => item.id === data.service)) return;
    saved.history = saved.history || {};
    saved.history[data.service] = {
      type: "exact", km: Number(data.serviceMileage), dateUnknown: !data.serviceDate
    };
    if (data.serviceDate) saved.history[data.service].date = data.serviceDate;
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
