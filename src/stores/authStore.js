// zustand store for the session. Replaces AuthContext: useAuth() returns the same fields and actions.
// Mount-time work (session boot, auth-failure listener) runs once from initAuth(), called by the app root.
import { create } from "zustand";
import {
  changePassword as changePasswordApi,
  login as loginApi,
  logout as logoutApi,
  logoutAll as logoutAllApi,
  me as meApi,
  register as registerApi,
} from "../libs/api/auth.js";
import { onAuthFailure } from "../libs/axios.js";
import { bootOnce, endSession, saveTokens } from "../libs/refresh.js";
import { useToastStore } from "./toastStore.js";

const signIn = (data) => {
  saveTokens(data.tokens);
  useAuthStore.setState({ user: data.user, status: "authenticated" });
  return data.user;
};

// status: loading | authenticated | anonymous
export const useAuthStore = create((set) => ({
  status: "loading",
  user: null,

  login: async (email, password) => {
    const res = await loginApi({ email, password });
    const signedIn = signIn(res.data);
    useToastStore.getState().toast.success("Welcome back");
    return signedIn;
  },

  register: async (body) => {
    const res = await registerApi(body);
    const signedIn = signIn(res.data);
    useToastStore.getState().toast.success("Welcome to Collabor8r");
    return signedIn;
  },

  logout: async () => {
    try {
      await logoutApi();
    } catch {
      // The server session may already be gone. The local sign-out still runs.
    }
    endSession("signed-out");
  },

  logoutAll: async () => {
    try {
      await logoutAllApi();
    } catch {
      // Sessions can expire on their own. The local sign-out still runs.
    }
    endSession("signed-out");
  },

  // Forced re-login: the server revokes the other sessions, so this tab signs out too.
  changePassword: async (body) => {
    await changePasswordApi(body);
    endSession("password-changed");
    useToastStore.getState().toast.success("Password changed. Sign in again.");
  },

  refreshUser: async () => {
    const res = await meApi();
    set({ user: res.data });
    return res.data;
  },
}));

let started = false;

// Call once at app start (replaces the AuthProvider mount effects). Repeat calls are no-ops.
export const initAuth = () => {
  if (started) return;
  started = true;
  onAuthFailure(() => useAuthStore.setState({ user: null, status: "anonymous" }));
  // bootOnce() is memoised, so a StrictMode double call still rotates the token once.
  bootOnce()
    .then(async (hasSession) => {
      if (!hasSession) {
        useAuthStore.setState({ status: "anonymous" });
        return;
      }
      const res = await meApi();
      useAuthStore.setState({ user: res.data, status: "authenticated" });
    })
    .catch(() => useAuthStore.setState({ status: "anonymous" }));
};

export const useAuth = (selector) => useAuthStore(selector ?? ((s) => s));
