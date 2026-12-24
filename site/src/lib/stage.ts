/** Связь заставки и 3D-сцены: сцена сообщает, сколько собрано, заставка говорит, когда открылась. */
let value = 0, opened = false;
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
export const stage = {
  get value() { return value; },
  get opened() { return opened; },
  step(x: number) { if (x > value) { value = x; tell(); } },
  open() { if (!opened) { opened = true; tell(); } },
  on(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
