// zustand store for UI preferences: theme, sidebar mini mode and density.
// Same localStorage keys and DOM effects as the hooks in hooks/store.js, so both can be read safely during migration.
import { create } from "zustand";

const KEYS = { theme: "hearth:theme", mini: "hearth:mini", density: "hearth:density" };

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : raw;
  } catch {
    return fallback;
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage blocked (private mode): keep the value in memory only.
  }
};

const resolve = (pref) => {
  if (pref !== "system") return pref;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const applyTheme = (theme) => {
  document.documentElement.dataset.theme = resolve(theme);
};

const readTheme = () => {
  try {
    return JSON.parse(read(KEYS.theme, '"light"'));
  } catch {
    return "light";
  }
};

export const useUiStore = create((set, get) => ({
  theme: readTheme(),
  mini: read(KEYS.mini, "0") === "1",
  density: read(KEYS.density, "comfortable") === "compact" ? "compact" : "comfortable",

  setTheme: (theme) => set({ theme }),
  toggleTheme: () => get().setTheme(resolve(get().theme) === "dark" ? "light" : "dark"),
  toggleMini: () => set((s) => ({ mini: !s.mini })),
  setDensity: (density) => set({ density }),
}));

// DOM and storage effects live here, not in components, so every store change lands in the page once.
const syncDom = (state, prev = {}) => {
  if (state.theme !== prev.theme) {
    applyTheme(state.theme);
    write(KEYS.theme, JSON.stringify(state.theme));
  }
  if (state.mini !== prev.mini) {
    document.documentElement.classList.toggle("side-mini", state.mini);
    write(KEYS.mini, state.mini ? "1" : "0");
  }
  if (state.density !== prev.density) {
    document.documentElement.dataset.density = state.density;
    write(KEYS.density, state.density);
  }
};

syncDom(useUiStore.getState());
useUiStore.subscribe((state, prev) => syncDom(state, prev));

// Follow the OS theme while the preference is "system".
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  const { theme } = useUiStore.getState();
  if (theme === "system") applyTheme(theme);
});
