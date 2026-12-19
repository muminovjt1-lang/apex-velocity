import { create } from "zustand";
import { type Options, read } from "./config";
import { Race } from "./physics";
import { keys } from "./input";
export const saveKey = "apex-velocity-v1";
function load() {
  try {
    return read(localStorage.getItem(saveKey));
  } catch {
    return read(null);
  }
}
export const useGame = create<{
  o: Options;
  page: string;
  r?: Race;
  paused: boolean;
  set: (a: Partial<Options>) => void;
  go: (page: string) => void;
  start: (tutorial?: boolean) => void;
  pause: () => void;
  finish: () => void;
}>((set, get) => ({
  o: load(),
  page: "home",
  paused: false,
  set: (a) => {
    const o = { ...get().o, ...a };
    try {
      localStorage.setItem(saveKey, JSON.stringify(o));
    } catch {}
    set({ o });
  },
  go: (page) => {
    keys.clear();
    set({ page, r: undefined, paused: false });
  },
  start: (tutorial = false) => {
    keys.clear();
    const o = get().o;
    set({
      page: "drive",
      paused: false,
      r: new Race({ ...o, mode: tutorial ? 1 : o.mode }, tutorial),
    });
  },
  pause: () => {
    keys.clear();
    if (get().page === "drive") set({ paused: !get().paused });
  },
  finish: () => {
    const { r, o } = get();
    if (!r || !r.done) return;
    const value =
      r.o.mode >= 3 ? Math.max(r.score, o.records[r.key] || 0) : r.best;
    get().set({ records: { ...o.records, [r.key]: value } });
    set({ page: "end", paused: true });
  },
}));
