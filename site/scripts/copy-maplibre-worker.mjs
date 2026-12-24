// MapLibre 6 запускает воркер отдельным ES-модулем, поэтому кладём его в public.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/vendor", { recursive: true });
for (const f of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"])
  copyFileSync(`node_modules/maplibre-gl/dist/${f}`, `public/vendor/${f}`);
