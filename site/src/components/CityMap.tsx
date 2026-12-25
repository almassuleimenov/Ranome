"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import type { CameraOptions, CustomLayerInterface, LayerSpecification, Map as MLMap, PaddingOptions, StyleSpecification } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { places, site, type Place } from "@/content/site";
import { choice, useChoice } from "@/lib/choice";
import { whenQuiet } from "@/lib/quiet";
import { calm } from "@/lib/useProgress";

const home = site.location;
const meters = (p: Place) => {
  const k = Math.PI / 180, dy = (p.lat - home.lat) * 111320, dx = (p.lng - home.lng) * 111320 * Math.cos(home.lat * k);
  return Math.round(Math.hypot(dx, dy) / 50) * 50;
};
const near = [...places].sort((a, b) => meters(a) - meters(b));
const distance = (m: number) => (m < 1000 ? `${m} м` : `${(m / 1000).toLocaleString("ru-RU", { maximumFractionDigits: 1 })} км`);

/** Перекрашиваем бесплатный стиль OpenFreeMap в вечерние цвета сайта. */
function paint(style: StyleSpecification, mix: (a: string, b: string, t: number) => string): StyleSpecification {
  const layers: LayerSpecification[] = [];
  for (const l of style.layers) {
    const src = "source-layer" in l ? l["source-layer"] : "";
    if (src === "building" || src === "poi" || src === "aeroway" || l.id.includes("shield")) continue;
    if (l.type === "background") l.paint = { "background-color": mix("night", "umber", 0.1) };
    else if (l.type === "fill") {
      l.paint = { "fill-color": src === "water" ? mix("night", "umber", 0) : src === "landcover" || src === "park" ? mix("night", "umber", 0.24) : mix("night", "umber", 0.14), "fill-opacity": 0.9 };
    } else if (l.type === "line") {
      const keep = l.paint?.["line-width"];
      l.paint = { "line-color": src === "transportation" ? mix("night", "stone", 0.3) : mix("night", "stone", 0.14), ...(keep ? { "line-width": keep } : {}) };
    } else if (l.type === "symbol") {
      if (src !== "transportation_name" && src !== "place" && src !== "water_name") continue;
      l.layout = { ...l.layout, "text-field": ["coalesce", ["get", "name:ru"], ["get", "name"]] };
      delete l.layout["icon-image"];
      if (src === "transportation_name") l.layout = { ...l.layout, "text-size": ["interpolate", ["linear"], ["zoom"], 14, 12, 18, 17], "symbol-spacing": 520 };
      l.paint = { "text-color": mix("stone", "glow", 0.8), "text-halo-color": mix("night", "umber", 0), "text-halo-width": 2.2, "text-halo-blur": 0.4 };
    }
    layers.push(l);
  }
  const houses: LayerSpecification = {
    id: "houses", type: "fill-extrusion", source: "openmaptiles", "source-layer": "building", minzoom: 13,
    // место под «Реномэ» и двор освобождаем от соседней застройки
    filter: [">", ["distance", { type: "Point", coordinates: [home.lng, home.lat] }], 30],
    paint: {
      "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 6], 0, mix("night", "umber", 0.42), 30, mix("night", "stone", 0.4), 60, mix("night", "stone", 0.55)],
      "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6],
      "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
      "fill-extrusion-opacity": 1, // меньше единицы означает второй проход по всем домам
      "fill-extrusion-vertical-gradient": true,
    },
  };
  // Ночной город: по главным улицам идёт свет, как контур по фасаду
  const streets = (id: string, color: string, width: number, blur: number, opacity: number): LayerSpecification => ({
    id, type: "line", source: "openmaptiles", "source-layer": "transportation",
    filter: ["match", ["get", "class"], ["motorway", "trunk", "primary", "secondary", "tertiary"], true, false],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": color, "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], 12, width * 0.5, 15, width * 1.6, 18, width * 7], "line-blur": ["interpolate", ["exponential", 1.6], ["zoom"], 12, blur * 0.5, 15, blur * 1.6, 18, blur * 7], "line-opacity": opacity },
  });
  const pool = (id: string, radius: number, opacity: number): LayerSpecification => ({
    id, type: "circle", source: "home",
    paint: { "circle-color": mix("gold", "glow", 0.2), "circle-blur": 1, "circle-opacity": opacity, "circle-pitch-alignment": "map", "circle-radius": ["interpolate", ["exponential", 2], ["zoom"], 13, radius / 8, 18, radius * 4] },
  });
  const label = layers.findIndex((l) => l.type === "symbol");
  layers.splice(label < 0 ? layers.length : label, 0,
    streets("street-halo", mix("gold", "stone", 0.35), 15, 15, 0.42), streets("street-line", mix("gold", "glow", 0.35), 1.5, 0.5, 1), pool("home-pool", 95, 0.6), houses);
  return {
    ...style, layers,
    light: { anchor: "map", position: [1.3, 205, 42], color: mix("gold", "glow", 0.4), intensity: 0.42 },
    sources: { ...style.sources, home: { type: "geojson", data: { type: "Point", coordinates: [home.lng, home.lat] } } },
  };
}

export function CityMap() {
  const box = useRef<HTMLDivElement>(null), root = useRef<HTMLElement>(null), map = useRef<MLMap | null>(null), panel = useRef<HTMLDivElement>(null);
  const pins = useRef(new Map<string, HTMLElement>()), goal = useRef<CameraOptions & { padding?: PaddingOptions } | null>(null);
  const [state, setState] = useState<"wait" | "live" | "failed">("wait");
  const [active, setActive] = useState<string>("home");
  const { floor } = useChoice();

  useEffect(() => {
    let gone = false, clean = () => {};
    const fetchAll = () => Promise.all([
        import("maplibre-gl"), import("three"), import("@/scene/house"), import("@/scene/built"),
        fetch("https://tiles.openfreemap.org/styles/positron", { signal: AbortSignal.timeout(12000) })
        .then((res) => { if (!res.ok) throw new Error("style"); return res.json() as Promise<StyleSpecification>; }),
    ]);
    let files: ReturnType<typeof fetchAll> | undefined;
    const load = () => { if (!files) { files = fetchAll(); files.catch(() => {}); } return files; };
    const start = async () => {
      const [ml, THREE, { createHouse }, { built }, style] = await load();
      if (gone || !box.current) return;
      const css = getComputedStyle(document.documentElement);
      const mix = (a: string, b: string, t: number) =>
        `#${new THREE.Color(css.getPropertyValue(`--color-${a}`).trim()).lerp(new THREE.Color(css.getPropertyValue(`--color-${b}`).trim()), t).getHexString()}`;

      ml.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");
      const m = new ml.Map({
        container: box.current, style: paint(style, mix), center: [home.lng, home.lat], zoom: 13.4, pitch: 30, bearing: -40, maxPitch: 72, minZoom: 11.5,
        pixelRatio: Math.min(devicePixelRatio, innerWidth > 820 ? 1.25 : 1.5), fadeDuration: 120, canvasContextAttributes: { antialias: true },
        cooperativeGestures: true, attributionControl: { compact: true },
        locale: {
          "CooperativeGesturesHandler.WindowsHelpText": "Чтобы приблизить карту, прокручивайте с клавишей Ctrl",
          "CooperativeGesturesHandler.MacHelpText": "Чтобы приблизить карту, прокручивайте с клавишей ⌘",
          "CooperativeGesturesHandler.MobileHelpText": "Двигайте карту двумя пальцами",
          "NavigationControl.ZoomIn": "Приблизить", "NavigationControl.ZoomOut": "Отдалить", "NavigationControl.ResetBearing": "Повернуть на север",
        },
      });
      map.current = m;
      m.addControl(new ml.NavigationControl({ visualizePitch: true }), "top-right");

      const house = createHouse(), camera = new THREE.Camera(), eye4 = new THREE.Vector4();
      let warm = false, last = 0;
      let renderer: InstanceType<typeof THREE.WebGLRenderer> | null = null;
      const c = ml.MercatorCoordinate.fromLngLat([home.lng, home.lat], 0), s = c.meterInMercatorCoordinateUnits();
      const local = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).scale(new THREE.Vector3(s, -s, s))
        .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY((home.bearing * Math.PI) / 180));
      const layer: CustomLayerInterface = {
        id: "renome", type: "custom", renderingMode: "3d",
        onAdd(_, gl) {
          renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl as WebGL2RenderingContext, antialias: true });
          renderer.autoClear = false;
          // дом и солнце не двигаются: тени считаем один раз
          renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
          // шейдеры дома собираются в фоне, до этого карта рисуется без него
          renderer.compile(house.scene, camera);
          void built(renderer, () => gone).then(() => { warm = true; if (!gone) m.triggerRepaint(); });
        },
        render(_, args) {
          if (!renderer || !warm) return;
          // Глаз камеры в метрах дома: без него не работают отражения в стёклах
          const view = camera.projectionMatrix.fromArray(Array.from(args.defaultProjectionData.mainMatrix)).multiply(local);
          eye4.set(0, 0, 1, 0).applyMatrix4(view.clone().invert());
          camera.position.set(eye4.x / eye4.w, eye4.y / eye4.w, eye4.z / eye4.w);
          view.multiply(new THREE.Matrix4().makeTranslation(camera.position));
          camera.updateMatrixWorld();
          const { width, height } = m.getCanvas(), now = performance.now(), moving = house.tick(Math.min(60, now - last));
          last = now;
          renderer.setViewport(0, 0, width / renderer.getPixelRatio(), height / renderer.getPixelRatio());
          renderer.resetState(); renderer.render(house.scene, camera);
          if (moving) m.triggerRepaint();
        },
      };
      const light = () => { house.floor(choice.get().floor); m.triggerRepaint(); };
      light();
      const unlight = choice.subscribe(light);

      const pin = (id: string, text: string, lng: number, lat: number, offset: number) => {
        const el = document.createElement("div");
        el.className = "pin"; el.dataset.id = id;
        el.append(Object.assign(document.createElement("i"), { className: "lamp" }), text);
        pins.current.set(id, el);
        new ml.Marker({ element: el, anchor: "bottom", offset: [0, offset] }).setLngLat([lng, lat]).addTo(m);
      };
      // Метку, на которую заехала панель, прячем целиком, а не обрезаем
      const tidy = () => {
        const a = panel.current?.getBoundingClientRect();
        if (a) pins.current.forEach((el) => { const b = el.getBoundingClientRect(); el.style.visibility = b.left < a.right + 8 && b.right > a.left && b.top < a.bottom && b.bottom > a.top ? "hidden" : "visible"; });
      };
      m.on("moveend", tidy); m.on("idle", tidy);
      const timer = setTimeout(() => { if (!m.loaded() && !m.isStyleLoaded()) setState("failed"); }, 15000);
      // Показываем город, как только он нарисован, не дожидаясь последней дальней плитки
      let shown = false;
      const show = () => {
        if (shown || gone) return;
        shown = true;
        clearTimeout(timer);
        m.addLayer(layer);
        near.forEach((p) => pin(p.id, p.name, p.lng, p.lat, -4));
        setState("live");
        arrive();
      };
      m.on("load", show);
      m.once("style.load", () => { m.once("sourcedata", () => setTimeout(show, 1800)); });
      // Облёт к дому начинаем, когда карту видно
      let seen = false, flown = false;
      const arrive = () => { if (seen && shown && !flown) { flown = true; flyHome(m); } };
      const eye = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen = true; eye.disconnect(); arrive(); } }, { threshold: 0.3 });
      eye.observe(root.current!);
      // Ушла с экрана во время облёта: сразу ставим в конечную точку, чтобы не тратить на неё кадры
      const away = new IntersectionObserver(([e]) => { if (!e.isIntersecting && m.isMoving()) { const v = goal.current; m.stop(); if (v) m.jumpTo(v); } });
      away.observe(root.current!);
      clean = () => { unlight(); eye.disconnect(); away.disconnect(); clearTimeout(timer); m.remove(); house.dispose(); map.current = null; pins.current.clear(); };
    };
    // Файлы карты скачиваем заранее. Рисовать начинаем, когда дом на первом экране уже пролистан и человек остановился:
    // две 3D-сцены сразу встроенная видеокарта не тянет. Если до карты долистали без остановок, то сразу
    let begun = false;
    const begin = () => { if (begun || gone) return; begun = true; io.disconnect(); stop(); start().catch(() => { if (!gone) setState("failed"); }); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) begin(); }, { rootMargin: "120% 0px" });
    const hero = document.querySelector(".arrival");
    const stopLoad = whenQuiet(load), stopDraw = whenQuiet(begin, () => !hero || hero.getBoundingClientRect().bottom < 0);
    const stop = () => { stopLoad(); stopDraw(); };
    if (root.current) io.observe(root.current);
    return () => { gone = true; io.disconnect(); stop(); clean(); };
  }, []);

  useEffect(() => { pins.current.forEach((el, id) => { el.dataset.active = String(id === active); }); }, [active, state]);

  const pad = () => (innerWidth > 820 ? { left: Math.min(520, innerWidth * 0.34), top: 0, right: 0, bottom: 0 } : { left: 0, top: 0, right: 0, bottom: 0 });
  function flyHome(m: MLMap) {
    const view = { center: [home.lng, home.lat] as [number, number], zoom: innerWidth > 820 ? 18.3 : 17.45, pitch: 62, bearing: -32, padding: pad() };
    goal.current = view;
    if (calm()) m.jumpTo(view); else m.flyTo({ ...view, duration: 3800, curve: 1.3 });
  }
  function go(p: Place | null) {
    setActive(p?.id ?? "home");
    const m = map.current;
    if (!m) return;
    if (!p) return flyHome(m);
    const view = { center: [p.lng, p.lat] as [number, number], zoom: 16.4, pitch: 58, bearing: 24, padding: pad() };
    goal.current = view;
    if (calm()) m.jumpTo(view); else m.flyTo({ ...view, duration: 2400, curve: 1.3 });
  }

  return (
    // Композиция A, блок 7. 3D-город с домом: https://classica-beta.vercel.app/, список с облётом: https://urbo-snowy.vercel.app/
    <section ref={root} id="karta" className="map" data-state={state} data-theme="night">
      <div ref={box} className="map-canvas" role="region" aria-label="Карта района вокруг дома" />
      {state !== "live" && (
        <p className="map-note" role="status">
          {state === "wait" ? <><svg width="56" height="78" viewBox="-2 -2 60 82" aria-hidden="true"><rect width="56" height="78" rx="14" pathLength={1} /></svg>Рисуем карту района</> : <>Карта не загрузилась. <a href={`https://yandex.ru/maps/?ll=${home.lng}%2C${home.lat}&z=16`} target="_blank" rel="noreferrer">Открыть место в Яндекс Картах</a></>}
        </p>
      )}
      <div ref={panel} className="map-panel">
        <h2>Центральный район, улица Голосова</h2>
        <ul>
          <li><button aria-pressed={active === "home"} onClick={() => go(null)}><i className="lamp" aria-hidden="true" /><span>ЖК «Реномэ»{floor && <small>На модели горит ваш {floor} этаж</small>}</span></button></li>
          {near.map((p) => (
            <li key={p.id}><button aria-pressed={active === p.id} onClick={() => go(p)}><i className="lamp" aria-hidden="true" /><span>{p.name}<small>{p.address}</small></span><span>{distance(meters(p))}</span></button></li>
          ))}
        </ul>
        <p className="map-hint">Расстояние по прямой. Нажмите на место, и карта подлетит к нему.</p>
      </div>
    </section>
  );
}
