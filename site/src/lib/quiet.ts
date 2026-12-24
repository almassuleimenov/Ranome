import { stage } from "./stage";

/** Тяжёлую подготовку делаем, когда страница открыта и человек перестал листать: паузу в этот момент не видно.
 * Если ok() говорит «рано», ждём следующей остановки. */
export function whenQuiet(run: () => void, ok: () => boolean = () => true, wait = 500) {
  let timer: ReturnType<typeof setTimeout> | undefined, done = false;
  const arm = (ms: number) => { clearTimeout(timer); timer = setTimeout(() => { if (!ok()) return; stop(); run(); }, ms); };
  const move = () => { if (stage.opened) arm(wait); };
  const begin = () => { if (stage.opened && !timer) arm(2800); }; // сначала доигрывает открытие первого экрана
  const off = stage.on(begin);
  function stop() { if (done) return; done = true; off(); clearTimeout(timer); removeEventListener("scroll", move); }
  addEventListener("scroll", move, { passive: true });
  begin();
  return stop;
}
