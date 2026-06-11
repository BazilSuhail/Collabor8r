// zustand store for shell state: side drawer, Finder, the global create-issue request and the unread count.
// Replaces ShellContext. Unread polling is started by setSignedIn(), which the auth side must call on sign-in changes.
import { create } from "zustand";
import { unreadCount } from "../libs/api/notifications.js";

const UNREAD_POLL_MS = 60 * 1000;

let timer = null;
const onFocus = () => useShellStore.getState().refreshUnread();

export const useShellStore = create((set, get) => {
  const setDrawer = (next) => set((s) => ({ drawer: { ...s.drawer, ...next } }));

  return {
    drawer: {
      open: false,
      name: null,
      props: null,
      show: (name, props = {}) => setDrawer({ open: true, name, props }),
      setOpen: (next) => setDrawer({ open: Boolean(next) }),
    },
    finderOpen: false,
    openFinder: () => set({ finderOpen: true }),
    closeFinder: () => set({ finderOpen: false }),
    // A new object on every call, so the host modal re-opens even with the same options.
    createIssue: null,
    openCreateIssue: (opts = {}) => set({ createIssue: { ...opts } }),
    closeCreateIssue: () => set({ createIssue: null }),
    unread: 0,
    refreshUnread: async () => {
      try {
        const res = await unreadCount();
        set({ unread: res.data?.count ?? 0 });
      } catch {
        // A failed poll keeps the last count. Network toasts still come from the axios layer.
      }
    },
    // Polls every 60 seconds and on window focus. Only while signed in.
    setSignedIn: (signedIn) => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      timer = null;
      if (!signedIn) {
        set({ unread: 0 });
        return;
      }
      get().refreshUnread();
      timer = setInterval(onFocus, UNREAD_POLL_MS);
      window.addEventListener("focus", onFocus);
    },
  };
});

export const useShell = (selector) => useShellStore(selector ?? ((s) => s));
