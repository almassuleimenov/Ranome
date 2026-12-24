/**
 * Все факты сайта в одном месте. Отметка check: надо подтвердить у заказчика до публикации.
 */
export const site = {
  name: "Реномэ",
  city: "Тольятти",
  street: "улица Голосова",
  developer: "ООО СЗ «Единение»",
  developerSite: "https://edinenie-tlt.ru",
  // check: телефон взят с сайта ЖК «Классика» того же застройщика
  phone: { label: "+7 (8482) 78-92-92", href: "tel:+78482789292" },
  // check: офис, часы, почта, соцсети и политика тоже взяты с сайта «Классики»
  office: {
    address: "Тольятти, ул. 40 лет Победы, 94В",
    hours: ["Пн–Пт 8:00–17:00", "Сб 10:00–16:00"],
    mail: "sales@edinenie-tlt.ru",
    social: [{ label: "Telegram", href: "https://t.me/edinenie_tlt" }, { label: "ВКонтакте", href: "https://vk.com/public151852419" }],
  },
  privacy: "https://xn--h1aaaldggcvpcas2jtbe.xn--p1ai/privacy",
  // check: точный адрес неизвестен. Точка стоит условно, рядом с серединой улицы Голосова.
  // Впишите настоящие координаты и поворот: дом, расстояния и облёт пересчитаются сами.
  location: { lng: 49.43115, lat: 53.50688, bearing: 0, exact: false },
} as const;

export type Place = { id: string; name: string; address: string; lng: number; lat: number };

/** Координаты и адреса из OpenStreetMap. Расстояние считается от site.location. */
export const places: Place[] = [
  { id: "kinder", name: "Детский сад №54 «Алёнка»", address: "улица Голосова, 101", lng: 49.4284362, lat: 53.5061068 },
  { id: "post", name: "Почтовое отделение 445021", address: "улица Голосова, 99", lng: 49.4303732, lat: 53.5060691 },
  { id: "school", name: "Школа №20", address: "улица Голосова, 83", lng: 49.4263083, lat: 53.5109817 },
  { id: "park", name: "Центральный парк", address: "Центральный район", lng: 49.4189227, lat: 53.5096198 },
  { id: "square", name: "Площадь Свободы", address: "Центральный район", lng: 49.4096907, lat: 53.5134553 },
];
