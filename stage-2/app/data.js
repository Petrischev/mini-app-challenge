// Категории для интерфейса. Числа ниже вымышлены и служат только для демо.
const SERVICE_ITEMS = [
  { id: "engine", name: "Масло двигателя", icon: "◉", demoInterval: 10000 },
  { id: "air", name: "Воздушный фильтр", icon: "≋", demoInterval: 20000 },
  { id: "cabin", name: "Салонный фильтр", icon: "▦", demoInterval: 15000 },
  { id: "gearbox", name: "Масло коробки", icon: "⚙", demoInterval: 60000 },
  { id: "coolant", name: "Антифриз", icon: "◈", demoInterval: 90000 },
  { id: "brakefluid", name: "Тормозная жидкость", icon: "◌", demoInterval: 40000 },
  { id: "pads", name: "Проверка колодок", icon: "◎", demoInterval: 12000 },
  { id: "tires", name: "Проверка шин", icon: "◍", demoInterval: 10000 }
];

// Общая рекомендация Honda Japan для турбомоторов. Точный регламент FK7 не найден.
const VEHICLE_PROFILES = [{
  matches: v => /^(honda|хонда)$/i.test(v.brand.trim()) &&
    /^(civic|сивик)(\s+fk7)?$/i.test(v.model.trim()) &&
    /\bfk7\b/i.test(v.chassis || v.model) &&
    Number(v.year) === 2019 && /\bL15C\b/i.test(v.engine) &&
    /^(cvt|вариатор)$/i.test(v.gearbox.trim()) &&
    /^(japan|jdm|япония|японский рынок)$/i.test(v.market.trim()),
  intervals: {
    engine: {
      interval: 5000,
      months: 6,
      source: "Honda Japan · общая рекомендация для турбомоторов",
      sourceUrl: "https://www.honda.co.jp/customer/auto/auto-maintenance/faq/qa002/",
      kind: "recommendation",
      note: "Применимость к конкретному автомобилю следует сверить с сервисной книжкой."
    }
  }
}];
