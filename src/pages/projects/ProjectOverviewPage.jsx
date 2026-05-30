// feat(pages/projects/ProjectOverviewPage): one overview request per visit. The last copy renders at once and a delta refresh runs behind it.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AnnouncementBottomBar from "../../components/projects/AnnouncementBottomBar.jsx";
import AnnouncementItem from "../../components/projects/AnnouncementItem.jsx";
import AnnouncementPanel from "../../components/projects/AnnouncementPanel.jsx";
import ActivityRow from "../../components/activity/ActivityRow.jsx";
import Avatar from "../../components/ui/Avatar.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { Icon } from "../../components/ui/Icon.jsx";
import SprintFormModal from "../../components/sprints/SprintFormModal.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useProject } from "../../context/ProjectContext.jsx";
import { useShell } from "../../context/ShellContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { listBoards } from "../../libs/api/boards.js";
import { getOverview, listActivity } from "../../libs/api/projects.js";
import { paths } from "../../routes/paths.js";
import { can } from "../../utils/permissions.js";
import { bindLift, cardRise, fadeUp, gsap, useViewEntry } from "../../utils/motion.js";
import { groupActivity } from "../../utils/activityRows.js";
import { cn } from "../../utils/cn.js";
import { themePath } from "../../utils/media.js";

// The last overview per project. Kept for the session, so a return visit renders before the network answers.
export const overviewCache = new Map();

export function clearOverviewCache(pid) {
  overviewCache.delete(pid);
}

const uniqueById = (rows) => {
  const seen = new Set();
  return rows.filter((r) => {
    if (seen.has(r._id)) return false;
    seen.add(r._id);
    return true;
  });
};

// Applies one overview response to the copy we hold. Returns null when that copy cannot take it, so the caller refetches in full.
function mergeOverview(base, next) {
  if (next.unchanged) return base ? { ...base, syncedAt: next.syncedAt } : null;
  if (next.mode === "delta") {
    if (!base) return null;
    const items = uniqueById([...next.activity.items, ...base.activity.items]);
    // A delta sends no cursor, so the older rows keep the cursor they already had.
    return { ...next, activity: { items, nextCursor: base.activity.nextCursor } };
  }
  return next;
}

const STAT_TONES = ["ember", "spruce", "iris", "saffron"];

// Same event recorded twice (for example two identical "joined the project" rows) shows once. Time is in the key, so two real changes on one item both show.
function dedupeActivity(rows) {
  const seen = new Set();
  return rows.filter((r) => {
    const key = `${r.kind}|${r.actorId ?? r.actorName}|${r.itemId ?? r.itemKey ?? ""}|${r.at ?? ""}|${r.summary ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Newest first. Rows without a time sort last.
const stamp = (row) => Date.parse(row.time) || 0;

// One list feeds the floating bar on the banner (md and up) and the compact row below md.
const navItems = (pid) => [
  { label: "Board", icon: "kanban", to: paths.board(pid) },
  { label: "Backlog", icon: "backlog", to: paths.backlog(pid) },
  { label: "Issues", icon: "task", to: paths.issues(pid) },
  { label: "Releases", icon: "release", to: paths.releases(pid) },
  { label: "Wiki", icon: "wiki", to: paths.wiki(pid) },
  { label: "Reports", icon: "analytics", to: paths.reports(pid) },
  { label: "Timesheet", icon: "timesheet", to: paths.timesheet(pid) },
];

export default function ProjectOverviewPage() {
  const { projectId, project, status: projectStatus, role, members } = useProject();
  const { openCreateIssue } = useShell();
  const toast = useToast();
  const navigate = useNavigate();
  const ready = projectStatus === "success" && Boolean(project);

  const cached = overviewCache.get(projectId) ?? null;
  const [view, setView] = useState({
    pid: projectId,
    status: cached ? "success" : "loading",
    data: cached,
    error: null,
  });
  const [tick, setTick] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(null);
  const [failedThemeSrc, setFailedThemeSrc] = useState(null);
  const [sprintOpen, setSprintOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [composerFocus, setComposerFocus] = useState(false);
  const [sprintBoardId, setSprintBoardId] = useState(null);
  const [boardBusy, setBoardBusy] = useState(false);

  // Until the effect runs for a new project, show loading rather than the previous project's data.
  const stale = view.pid !== projectId;
  const status = stale ? "loading" : view.status;
  const data = stale ? null : view.data;

  useEffect(() => {
    let alive = true;
    const hit = overviewCache.get(projectId) ?? null;
    setView({ pid: projectId, status: hit ? "success" : "loading", data: hit, error: null });
    getOverview(projectId, hit ? { since: hit.syncedAt } : undefined)
      .then((res) => {
        const merged = mergeOverview(overviewCache.get(projectId) ?? null, res.data);
        if (!merged) {
          if (alive) setTick((t) => t + 1);
          return;
        }
        overviewCache.set(projectId, merged);
        if (alive) setView({ pid: projectId, status: "success", data: merged, error: null });
      })
      .catch((error) => {
        // A failed background refresh keeps the copy on screen.
        if (alive && !hit) setView({ pid: projectId, status: "error", data: null, error });
      });
    return () => {
      alive = false;
    };
  }, [projectId, tick]);

  const loadMore = () => {
    const base = overviewCache.get(projectId);
    if (!base?.activity.nextCursor || loadingMore) return;
    setLoadingMore(true);
    setMoreError(null);
    listActivity(projectId, { cursor: base.activity.nextCursor })
      .then((res) => {
        const latest = overviewCache.get(projectId);
        if (!latest) return;
        const next = {
          ...latest,
          activity: {
            items: uniqueById([...latest.activity.items, ...res.data]),
            nextCursor: res.meta?.nextCursor ?? null,
          },
        };
        overviewCache.set(projectId, next);
        setView((v) => (v.pid === projectId ? { ...v, data: next } : v));
      })
      .catch((err) => setMoreError(err?.message || "Could not load more activity."))
      .finally(() => setLoadingMore(false));
  };

  // The server needs a board id to create a sprint and the overview does not send one, so take the first board here.
  // shortcut: first board only, no picker; the server could send boardId in the overview to skip this request.
  const openNewSprint = async () => {
    if (boardBusy) return;
    setBoardBusy(true);
    try {
      const res = await listBoards(projectId);
      const board = (res.data ?? [])[0];
      if (!board) {
        toast.error("Create a board first", {
          action: { label: "Board", onClick: () => navigate(paths.board(projectId)) },
        });
        return;
      }
      setSprintBoardId(String(board.id ?? board._id));
      setSprintOpen(true);
    } catch (err) {
      toast.error(err?.message || "Could not load boards.");
    } finally {
      setBoardBusy(false);
    }
  };

  useViewEntry(
    "project-overview",
    ({ q, root }) => {
      if (!ready) return undefined;
      const tl = gsap.timeline();
      tl.add(fadeUp(q(".head__sub"), { y: 8 }), 0.12);
      tl.add(cardRise(q(".card"), { y: 26, stagger: 0.07 }), 0.14);
      return bindLift(root);
    },
    [ready],
  );

  const headline = project?.headline || project?.description || "";
  const themeSrc = themePath(project?.themeKey);
  const imageSrc = themeSrc && failedThemeSrc !== themeSrc ? themeSrc : null;
  const archived = project?.status === "archived";
  const isLead = can(role, "sprint.manage");
  const canPost = isLead && !archived;
  const canAdmin = can(role, "project.admin");
  const canSprint = isLead && !archived;
  const canTask = can(role, "issue.create") && !archived;
  const canInvite = can(role, "member.manage") || can(role, "invite.manage");
  const announcements = data?.announcements ?? [];
  const activity = data?.activity ?? { items: [], nextCursor: null };
  // Posts and logs share one stream, newest first.
  const stream = [
    ...announcements.map((item) => ({ key: `post-${item._id}`, type: "post", time: item.createdAt, item })),
    ...groupActivity(dedupeActivity(activity.items)).map((item) => ({ key: `log-${item._id}`, type: "log", time: item.at, item })),
  ].sort((x, y) => stamp(y) - stamp(x));
  const statTiles = [
    { key: "open", icon: "flag", label: "Open", value: data ? data.stats.open : "-" },
    { key: "done", icon: "check", label: "Done", value: data ? data.stats.done : "-" },
    { key: "created", icon: "chartLine", label: "Created (all time)", value: data ? data.stats.created : "-" },
    {
      key: "sprint",
      icon: "clock",
      label: "Active sprint",
      value: data ? (data.activeSprint?.name ?? "None") : "-",
      to: data?.activeSprint ? paths.backlog(projectId) : null,
    },
  ];

  return (
    <div className="grid gap-[var(--gap)]">
      <section
        aria-busy={ready ? undefined : "true"}
        className={cn(
          "relative overflow-hidden rounded-card aspect-[16/9] md:aspect-auto md:h-[320px] min-h-[200px] bg-well",
          !ready && "animate-pulse motion-reduce:animate-none",
        )}
      >
        {ready && imageSrc ? (
          <>
            <img
              src={imageSrc}
              alt=""
              onError={() => setFailedThemeSrc(themeSrc)}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[color:var(--surface)] via-[color:var(--surface)]/55 to-transparent" />
          </>
        ) : null}
        {ready ? (
          <>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-[12px] p-[20px] md:p-[28px]">
              <div className="min-w-0">
                {project?.key ? <Badge tone="iris">{project.key}</Badge> : null}
                <h1 className="mt-[10px] truncate [font:800_clamp(32px,6vw,56px)_var(--display)] leading-[1.12] pb-[0.04em] tracking-tight text-text">
                  {project?.name ?? "Overview"}
                </h1>
                {headline ? <p className="mt-[6px] line-clamp-2 text-[14px] text-muted">{headline}</p> : null}
              </div>
            </div>
            <nav
              aria-label="Project sections"
              className="hidden md:flex absolute right-[16px] top-[16px] z-10 items-center gap-[4px] max-w-[calc(100%-32px)] overflow-x-auto rounded-full border border-[color:var(--line)] bg-[color:var(--surface)]/70 backdrop-blur-md backdrop-saturate-150 p-[6px] shadow-[var(--shadow-pop)] [scrollbar-width:none]"
            >
              {navItems(projectId).map((item) => (
                <Button key={item.label} as={Link} to={item.to} variant="ghost" size="sm" icon={item.icon} className="shrink-0">
                  {item.label}
                </Button>
              ))}
              {canAdmin ? (
                <Button as={Link} to={paths.projectSettings(projectId)} variant="soft" size="sm" icon="edit" className="shrink-0">
                  Edit project
                </Button>
              ) : null}
            </nav>
          </>
        ) : (
          <span className="sr">Loading</span>
        )}
      </section>

      <nav
        aria-label="Project sections (compact)"
        className="card md:hidden flex items-center gap-[8px] p-[8px] overflow-x-auto [scrollbar-width:none]"
      >
        {navItems(projectId).map((item) => (
          <Button key={item.label} as={Link} to={item.to} variant="ghost" size="sm" icon={item.icon} className="shrink-0">
            {item.label}
          </Button>
        ))}
        <span className="flex-1" aria-hidden="true" />
        {canAdmin ? (
          <Button as={Link} to={paths.projectSettings(projectId)} variant="soft" size="sm" icon="edit" className="shrink-0">
            Edit project
          </Button>
        ) : null}
      </nav>

      {!ready || status === "loading" ? (
        <div className="grid gap-[var(--gap)] lg:grid-cols-3 lg:items-start">
          <section className="card p-[20px]">
            <Skeleton variant="kpi" count={4} />
          </section>
          <section className="card p-[24px] lg:col-span-2">
            <Skeleton variant="feed" count={3} />
          </section>
        </div>
      ) : status === "error" ? (
        <section className="card p-[24px]">
          <EmptyState
            tone="error"
            icon="alert"
            title="Could not load this project's overview"
            text={view.error?.message}
            onRetry={() => setTick((t) => t + 1)}
          />
        </section>
      ) : (
        // DOM order is tiles and actions, then the stream (the mobile order); lg puts the stream beside them.
        <div className="grid gap-[var(--gap)] lg:grid-cols-3 lg:items-start">
          <div className="grid gap-[var(--gap)] min-w-0 lg:col-start-1 lg:row-start-1">
            <div className="grid grid-cols-2 gap-[10px] min-w-0">
              {statTiles.map((t, i) => {
                const tone = STAT_TONES[i % STAT_TONES.length];
                const Tag = t.to ? Link : "div";
                return (
                  <Tag key={t.key} to={t.to ?? undefined} data-stat={t.key} className="card p-[16px] min-w-0">
                    <span className="grid place-items-center w-[38px] h-[38px] rounded-[12px] bg-well" style={{ color: `var(--${tone})` }}>
                      <Icon name={t.icon} />
                    </span>
                    <div
                      title={String(t.value)}
                      className="mt-[12px] min-w-0 truncate tabular-nums [font:700_24px_var(--display)] text-text"
                    >
                      {t.value}
                    </div>
                    <div className="mt-[2px] truncate text-[12.5px] font-semibold text-muted">{t.label}</div>
                  </Tag>
                );
              })}
            </div>

            {members.length > 0 ? (
              <section className="card p-[20px] min-w-0">
                <div className="flex items-center justify-between gap-[10px]">
                  <div className="min-w-0">
                    <h2 className="[font:600_16px_var(--display)] text-text">
                      <Link to={paths.projectPeople(projectId)} className="hover:underline">
                        Team
                      </Link>
                    </h2>
                    <p className="text-[12.5px] text-muted">{`${members.length} ${members.length === 1 ? "member" : "members"}`}</p>
                  </div>
                  {canInvite ? (
                    <Button as={Link} to={paths.projectPeople(projectId)} variant="soft" size="sm" icon="plus" className="shrink-0">
                      Invite
                    </Button>
                  ) : null}
                </div>
                <div className="mt-[12px] flex items-center pl-[8px]">
                  {members.slice(0, 6).map((m) => (
                    <Avatar
                      key={m.userId}
                      name={m.userName || "Member"}
                      src={m.userAvatar || undefined}
                      size="md"
                      ring="surface"
                      className="-ml-[8px]"
                    />
                  ))}
                  {members.length > 6 ? (
                    <span className="av av--md -ml-[8px] shadow-[0_0_0_2px_var(--surface)] text-text">
                      {`+${members.length - 6}`}
                    </span>
                  ) : null}
                </div>
              </section>
            ) : null}

            {canSprint || canTask ? (
              <section className="card p-[20px] min-w-0">
                <h2 className="[font:600_16px_var(--display)] text-text">Quick actions</h2>
                <div className="mt-[12px] flex flex-wrap gap-[8px]">
                  {canSprint ? (
                    <Button variant="soft" size="sm" icon="sprint" loading={boardBusy} onClick={openNewSprint}>
                      New sprint
                    </Button>
                  ) : null}
                  {canTask ? (
                    <Button variant="soft" size="sm" icon="task" onClick={() => openCreateIssue({ projectId })}>
                      New task
                    </Button>
                  ) : null}
                </div>
              </section>
            ) : null}
          </div>

          <section className="card p-[24px] min-w-0 lg:col-start-2 lg:col-span-2 lg:row-start-1">
            <div className="flex items-center justify-between gap-[10px]">
              <h2 className="[font:600_18px_var(--display)] text-text">Announcements</h2>
              <div className="flex items-center gap-[6px]">
                {canPost ? (
                  <Button
                    variant="soft"
                    size="sm"
                    icon="plus"
                    onClick={() => {
                      setComposerFocus(true);
                      setPanelOpen(true);
                    }}
                  >
                    Post
                  </Button>
                ) : null}
                <Button as={Link} to={paths.announcements(projectId)} variant="ghost" size="sm">
                  View all
                </Button>
              </div>
            </div>
            <div className="mt-[6px]">
              {stream.length === 0 ? (
                <EmptyState
                  icon="bell"
                  title="No announcements yet"
                  text={canPost ? "Post an update, decision, deadline or reminder for the team." : "Posts from the project lead appear here."}
                />
              ) : (
                // shortcut: the overview sends only the 3 newest posts, so older posts appear only in View all; upgrade by paging posts with the activity.
                <ul aria-label="Announcements and activity">
                  {stream.map((row) =>
                    row.type === "post" ? (
                      <li key={row.key}>
                        <AnnouncementItem item={row.item} canDelete={false} />
                      </li>
                    ) : (
                      <ActivityRow key={row.key} item={row.item} pid={projectId} oneLine className="border-b border-line last:border-b-0" />
                    ),
                  )}
                </ul>
              )}
              {activity.nextCursor ? (
                <div className="mt-[16px] flex flex-col items-center gap-[8px]">
                  <Button variant="soft" size="sm" loading={loadingMore} onClick={loadMore}>
                    Show more
                  </Button>
                  {moreError ? <p className="text-[12.5px] text-bad">{moreError}</p> : null}
                </div>
              ) : null}
            </div>
          </section>
        </div>
      )}

      {sprintOpen ? (
        <SprintFormModal
          open
          onClose={() => setSprintOpen(false)}
          projectId={projectId}
          boardId={sprintBoardId}
          onSaved={() => {
            setSprintOpen(false);
            setTick((t) => t + 1);
          }}
        />
      ) : null}

      <AnnouncementPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        projectId={projectId}
        role={role}
        project={project}
        autoFocusComposer={composerFocus}
      />
      {/* Unmounted while the panel is open, so it cannot sit under the sheet or take focus. */}
      {!panelOpen ? (
        <AnnouncementBottomBar
          canPost={canPost}
          onOpen={() => {
            setComposerFocus(false);
            setPanelOpen(true);
          }}
          onNew={() => {
            setComposerFocus(true);
            setPanelOpen(true);
          }}
        />
      ) : null}
    </div>
  );
}
