// zustand store for toasts: queue, auto-dismiss timers and live-region text. Replaces ToastContext.
// Rendered by components/ui/ToastViewport.jsx, mounted once in main.jsx.
import { create } from "zustand";
import { setErrorToaster } from "../libs/axios.js";

const MAX_VISIBLE = 3;

// Real-time timers (setTimeout), never gsap timelines, so reduced motion does
// not stretch the hold.
function durationFor(type, hasAction) {
  if (type === "error") return 7000;
  if (type === "warning" || hasAction) return 5000;
  return 2600;
}

// Timers and pause state live outside zustand state: they change often and no component renders them.
const timers = new Map();
const sources = { hover: false, focus: false, hidden: false };
let paused = false;
let counter = 0;

const startTimer = (id) => {
  const t = timers.get(id);
  if (!t || !Number.isFinite(t.remaining)) return;
  clearTimeout(t.handle);
  t.startedAt = Date.now();
  t.handle = setTimeout(() => dismissOne(id), t.remaining);
};

const stopTimer = (id) => {
  const t = timers.get(id);
  if (!t || t.handle === null) return;
  clearTimeout(t.handle);
  t.handle = null;
  t.remaining = Math.max(0, t.remaining - (Date.now() - t.startedAt));
};

const syncPause = () => {
  const shouldPause = sources.hover || sources.focus || sources.hidden;
  if (shouldPause === paused) return;
  paused = shouldPause;
  timers.forEach((_, id) => (shouldPause ? stopTimer(id) : startTimer(id)));
};

const dismissOne = (id) => {
  const t = timers.get(id);
  if (t) {
    clearTimeout(t.handle);
    t.handle = null;
  }
  useToastStore.setState((s) => {
    const hit = s.items.find((x) => x.id === id);
    if (!hit || hit.leaving) return s;
    return { items: s.items.map((x) => (x.id === id ? { ...x, leaving: true } : x)) };
  });
};

const add = (type, message, opts = {}) => {
  const id = opts.id ?? `toast-${++counter}`;
  const action = opts.undo ? { label: "Undo", onClick: opts.undo } : opts.action ?? null;
  const duration = opts.duration ?? durationFor(type, Boolean(action));
  const item = { id, type, message: String(message), action, icon: opts.icon ?? null, leaving: false };

  useToastStore.setState((s) => {
    const exists = s.items.some((x) => x.id === id);
    let next = exists
      ? s.items.map((x) => (x.id === id ? { ...x, ...item, leaving: false } : x))
      : [...s.items, item];
    const live = next.filter((x) => !x.leaving);
    if (live.length > MAX_VISIBLE) {
      const oldest = live[0];
      next = next.map((x) => (x.id === oldest.id ? { ...x, leaving: true } : x));
    }
    const text = String(message);
    return type === "error"
      ? { items: next, alertText: text }
      : { items: next, politeText: text };
  });

  const prevTimer = timers.get(id);
  if (prevTimer) clearTimeout(prevTimer.handle);
  timers.set(id, { remaining: duration, startedAt: 0, handle: null });
  if (!paused) startTimer(id);
  return id;
};

const toast = {
  success: (message, opts) => add("success", message, opts),
  error: (message, opts) => add("error", message, opts),
  info: (message, opts) => add("info", message, opts),
  warning: (message, opts) => add("warning", message, opts),
  dismiss: (id) => {
    if (id !== undefined) dismissOne(id);
    else timers.forEach((_, key) => dismissOne(key));
  },
};

export const useToastStore = create(() => ({ items: [], politeText: "", alertText: "", toast }));

// Called from ToastViewport once the leave animation ends.
export const removeToast = (id) => {
  timers.delete(id);
  useToastStore.setState((s) => ({ items: s.items.filter((x) => x.id !== id) }));
};

export const setToastSource = (name, on) => {
  sources[name] = on;
  syncPause();
};

// Visibility pauses the timers too.
document.addEventListener("visibilitychange", () => setToastSource("hidden", document.hidden));

// libs/axios decides which failures toast and calls this with
// { type: "error" | "warning" | "info", kind, message }. kind is an icon key.
setErrorToaster(({ type, kind, message }) => {
  const opts = kind ? { icon: kind } : undefined;
  if (type === "warning") toast.warning(message, opts);
  else if (type === "info") toast.info(message, opts);
  else toast.error(message, opts);
});

// Returns the stable `toast` api by default, so components that only call toast.x do not re-render on queue changes.
export const useToast = (selector) => useToastStore(selector ?? ((s) => s.toast));
