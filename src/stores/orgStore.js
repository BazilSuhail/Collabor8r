// zustand store for the active org. Replaces OrgContext: useOrg() returns the same fields and actions.
// Call initOrg() once at app start, after initAuth(). It reloads the org list when the session becomes authenticated.
import { create } from "zustand";
import { listOrgs } from "../libs/api/orgs.js";
import { can as canFor } from "../utils/permissions.js";
import { useAuthStore } from "./authStore.js";

const ORG_KEY = "c8r.org";
const EMPTY = [];

const readOrgId = () => {
  try {
    return window.localStorage.getItem(ORG_KEY);
  } catch {
    return null;
  }
};

const writeOrgId = (id) => {
  try {
    window.localStorage.setItem(ORG_KEY, id);
  } catch {
    // Storage is blocked. The selection then resets on reload.
  }
};

// Derived fields are stored, so useOrg() can return them as one object without a selector building new objects.
const derive = (orgs, storedId) => {
  const org = orgs.find((o) => o.id === storedId) ?? orgs[0] ?? null;
  const role = org?.role ?? null;
  return { org, orgId: org?.id ?? null, role, can: (action) => canFor(role, action, "org") };
};

const storedId = readOrgId();

const useOrgStore = create((set, get) => ({
  orgs: EMPTY,
  storedId,
  ...derive(EMPTY, storedId),
  status: "loading",
  error: null,

  setOrgId: (id) => {
    writeOrgId(id);
    set({ storedId: id, ...derive(get().orgs, id) });
  },

  reload: () => load(),
}));

// Latest request wins, so a slow earlier fetch cannot overwrite a newer result.
let seq = 0;

const load = async () => {
  const id = ++seq;
  const setList = (orgs, status, error) =>
    useOrgStore.setState({ orgs, status, error, ...derive(orgs, useOrgStore.getState().storedId) });

  if (useAuthStore.getState().status !== "authenticated") {
    if (id === seq) setList(EMPTY, "success", null);
    return;
  }
  useOrgStore.setState({ status: "loading", error: null });
  try {
    const res = await listOrgs({ limit: 100 });
    if (id === seq) setList(res?.data ?? EMPTY, "success", null);
  } catch (error) {
    if (id === seq) setList(EMPTY, "error", error);
  }
};

let started = false;

// Call once at app start, after initAuth(). Repeat calls are no-ops.
export const initOrg = () => {
  if (started) return;
  started = true;
  useAuthStore.subscribe((s, prev) => {
    if ((s.status === "authenticated") !== (prev.status === "authenticated")) load();
  });
  load();
};

export const useOrg = (selector) => useOrgStore(selector ?? ((s) => s));
