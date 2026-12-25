import { useSyncExternalStore } from "react";

/** Что человек выбрал на странице: этаж на фасаде и квартиру в планировках. Видно в заявке и на карте. */
export type Choice = { floor: number | null; plan: string | null };
const none: Choice = { floor: null, plan: null };
let now = none;
const listeners = new Set<() => void>();

export const choice = {
  get: () => now,
  set(next: Partial<Choice>) { now = { ...now, ...next }; listeners.forEach((l) => l()); },
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};
export const useChoice = () => useSyncExternalStore(choice.subscribe, choice.get, () => none);
