// One zustand store per ProjectStoreProvider, so a project nested in another project's page keeps its own state.
import { createContext, createElement, useContext, useEffect, useMemo } from "react";
import { createStore, useStore } from "zustand";
import { listConfig, listLabels, listWorkflows } from "../libs/api/config.js";
import { getProject, listProjectMembers } from "../libs/api/projects.js";
import { can as canFor, ORG_ROLE_ORDER, PROJECT_ROLE_ORDER } from "../utils/permissions.js";
import { useAuth } from "./authStore.js";
import { useOrg } from "./orgStore.js";

const MEMBER_PAGE_LIMIT = 100;
const MEMBER_MAX_PAGES = 10;
const EMPTY = [];
const EMPTY_DETAIL = { membersDenied: false, statuses: EMPTY, types: EMPTY, priorities: EMPTY, resolutions: EMPTY, labels: EMPTY, members: EMPTY };

// Loads every member page (capped), so the caller can be found for their role.
const fetchMembers = async (projectId) => {
  const members = [];
  let cursor = null;
  for (let page = 0; page < MEMBER_MAX_PAGES; page += 1) {
    const res = await listProjectMembers(projectId, {
      limit: MEMBER_PAGE_LIMIT,
      ...(cursor ? { cursor } : {}),
    });
    members.push(...res.data);
    cursor = res.meta?.nextCursor ?? null;
    if (!cursor) break;
  }
  return members;
};

const rowsOf = (result) => (result.status === "fulfilled" ? (result.value?.data ?? EMPTY) : EMPTY);

// Config reads can be denied to some roles. Each failed read becomes an empty list, not a broken page.
const loadDetail = async (projectId) => {
  const [workflows, types, priorities, resolutions, labels, members] = await Promise.allSettled([
    listWorkflows(projectId, { status: "live", limit: 1 }),
    listConfig(projectId, "issue-types", { limit: MEMBER_PAGE_LIMIT }),
    listConfig(projectId, "priorities", { limit: MEMBER_PAGE_LIMIT }),
    listConfig(projectId, "resolutions", { limit: MEMBER_PAGE_LIMIT }),
    listLabels(projectId, { limit: MEMBER_PAGE_LIMIT }),
    fetchMembers(projectId),
  ]);
  const live = rowsOf(workflows)[0];
  const statuses = [...(live?.statuses ?? EMPTY)].sort((a, b) => a.sortOrder - b.sortOrder);
  return {
    statuses,
    types: rowsOf(types),
    priorities: rowsOf(priorities),
    resolutions: rowsOf(resolutions),
    labels: rowsOf(labels),
    members: members.status === "fulfilled" ? members.value : EMPTY,
    // A guest cannot read the member list (403). That is how the caller is told apart from "unknown".
    membersDenied: members.status === "rejected" && members.reason?.status === 403,
  };
};

// Personal projects have no members: the owner is admin. Org owners and admins are admin.
// Open projects give org members viewer. A custom role id cannot be mapped client side, so it reads as guest.
const resolveRole = ({ project, members, userId, orgRole, membersDenied = false }) => {
  if (!project || !userId) return null;
  // The server's own answer wins when it sends one (covers custom roles).
  const served = project.myAccess?.role;
  if (served && PROJECT_ROLE_ORDER.includes(served)) return served;
  const membership = members.find((m) => m.userId === userId);
  if (membership) return PROJECT_ROLE_ORDER.includes(membership.role) ? membership.role : "guest";
  if (!project.orgId) return project.ownerId === userId ? "admin" : null;
  if (orgRole === "owner" || orgRole === "admin") return "admin";
  if (membersDenied) return "guest";
  if (project.visibility === "open" && ORG_ROLE_ORDER.indexOf(orgRole) >= ORG_ROLE_ORDER.indexOf("member")) {
    return "viewer";
  }
  return null;
};

const createProjectStore = (projectId, userId, orgs) => {
  // Request ids: a newer load, or a cleanup, makes older responses stale (the old `alive` flag).
  let projectReq = 0;
  let detailReq = 0;

  return createStore((set, get) => {
    // Re-derives role and can whenever an input changes. can only changes identity when role does.
    const patch = (p) =>
      set((s) => {
        const n = { ...s, ...p };
        const orgRole = n.project?.orgId ? (n.orgs.find((o) => o.id === n.project.orgId)?.role ?? null) : null;
        const role = resolveRole({ project: n.project, members: n.members, userId: n.userId, orgRole, membersDenied: n.membersDenied });
        return role === s.role ? { ...p, role } : { ...p, role, can: (action) => canFor(role, action, "project") };
      });

    const load = (id, enabled) => {
      const pr = ++projectReq;
      const dr = ++detailReq;
      set((s) => (s.status === "loading" && !s.error ? s : { status: "loading", error: null }));
      Promise.resolve()
        .then(() => (enabled ? getProject(id) : { data: null }))
        .then((res) => pr === projectReq && patch({ status: "success", project: res?.data ?? null, error: null }))
        .catch((error) => pr === projectReq && patch({ status: "error", project: null, error }));
      Promise.resolve()
        .then(() => (enabled ? loadDetail(id) : EMPTY_DETAIL))
        .then((d) => dr === detailReq && patch(d))
        .catch(() => dr === detailReq && patch(EMPTY_DETAIL));
    };

    return {
      projectId,
      project: null,
      role: null,
      can: (action) => canFor(null, action, "project"),
      ...EMPTY_DETAIL,
      status: "loading",
      error: null,
      userId,
      orgs,
      reload: () => {
        const { projectId: id, enabled } = get()._src;
        load(id, enabled);
      },
      _src: { projectId, enabled: false },
      _setInputs: patch,
      _load: (id, enabled) => {
        set({ projectId: id, _src: { projectId: id, enabled } });
        load(id, enabled);
      },
      _cancel: () => {
        projectReq += 1;
        detailReq += 1;
      },
    };
  });
};

const ProjectStoreContext = createContext(null);

export function ProjectStoreProvider({ projectId, children }) {
  const { status: authStatus, user } = useAuth();
  const { orgs } = useOrg();
  const enabled = authStatus === "authenticated" && Boolean(projectId);
  // A new store per projectId, built during render, so projectId is never one render behind and no stale project shows.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const store = useMemo(() => createProjectStore(projectId, user?.id ?? null, orgs), [projectId]);

  useEffect(() => {
    store.getState()._setInputs({ userId: user?.id ?? null, orgs });
  }, [store, user, orgs]);

  useEffect(() => {
    store.getState()._load(projectId, enabled);
    return () => store.getState()._cancel();
  }, [store, enabled, projectId]);

  useEffect(() => {
    if (!projectId) return;
    try {
      window.localStorage.setItem("c8r.project", projectId);
    } catch {
      // Storage is blocked. The last project is simply not remembered.
    }
  }, [projectId]);

  return createElement(ProjectStoreContext.Provider, { value: store }, children);
}

export function useProject(selector = (s) => s) {
  const store = useContext(ProjectStoreContext);
  if (!store) throw new Error("useProject must be used inside ProjectStoreProvider");
  return useStore(store, selector);
}
