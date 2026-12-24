// Материалы 3D-дома. Все цвета сняты пипеткой с рендеров snp.arch (Golosova 18.11.2026.pdf).
export const material = {
  wall: "#dcc7b8", // стр. 2, штукатурка на свету
  graphite: "#333039", // стр. 4, портал и рамы
  soot: "#1b1010", // стр. 4, тёмная стена в глубине
  led: "#fceee3", // стр. 1, логотип и контур
  bronze: "#b07c47", // стр. 2, отлив
  uplight: "#f19d5f", // стр. 10, тёплый свет
  glass: "#556a95", // стр. 4, отражение неба в стекле
  slat: "#3c2007", // стр. 10, рейка
} as const;

// Небо: от заката на рендерах двора до ночного фона сайта (--color-night). glow: полоса солнца у горизонта.
export const sky = [
  { t: 0, zenith: "#43597f", horizon: "#a9909a", glow: "#eeb087", power: 0.85, sun: 3.5, ambient: 3.1, wet: 0.16 },
  { t: 0.22, zenith: "#36456a", horizon: "#8d7280", glow: "#dd8c63", power: 0.8, sun: 1.9, ambient: 2.0, wet: 0.3 },
  { t: 0.5, zenith: "#20253a", horizon: "#57434a", glow: "#a05c40", power: 0.55, sun: 0.55, ambient: 1.05, wet: 0.6 },
  { t: 1, zenith: "#0f0e12", horizon: "#33262a", glow: "#5c3a26", power: 0.35, sun: 0.1, ambient: 0.6, wet: 0.8 },
] as const;
