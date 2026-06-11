import { useRef, useState } from "react";
import AnnouncementItem, { TAG_META } from "./AnnouncementItem.jsx";
import Avatar from "../ui/Avatar.jsx";
import Button from "../ui/Button.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import Input from "../ui/Input.jsx";
import SideModal from "../ui/SideModal.jsx";
import Skeleton from "../ui/Skeleton.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { clearOverviewCache } from "../../pages/projects/ProjectOverviewPage.jsx";
import { createAnnouncement, deleteAnnouncement, listAnnouncements } from "../../libs/api/announcements.js";
import { listActivity } from "../../libs/api/projects.js";
import { relativeTime } from "../../utils/format.js";
import { PROJECT_ROLE_ORDER } from "../../utils/permissions.js";
import { useMutation } from "../../hooks/useMutation.js";
import { usePaged } from "../../hooks/usePaged.js";

const BODY_MAX = 2000;
const REASON_MAX = 200;
// Sprint and task events only. The project activity feed also carries member, wiki and comment events.
const TASK_KINDS = {
  sprintStarted: "started a sprint",
  sprintClosed: "closed a sprint",
  issueCreated: "created an issue",
  issueUpdated: "updated an issue",
  statusChanged: "changed a status",
};
const idOf = (item) => String(item?._id ?? item?.id);
const rankOf = (role) => PROJECT_ROLE_ORDER.indexOf(role);

// Project announcements in a side panel (a bottom sheet on mobile). Lead and above post, the author or a lead deletes.
export default function AnnouncementPanel({ open, onClose, projectId, role, project, autoFocusComposer = false }) {
  const { user } = useAuth();
  const archived = project?.status === "archived";
  const leadPlus = rankOf(role) >= rankOf("lead");
  const canPost = leadPlus && !archived;
  const composerRef = useRef(null);
  // Focus the composer only when opened with "New"; otherwise focus Close so the mobile keyboard stays down.
  const initialFocus = canPost && autoFocusComposer ? composerRef : '[aria-label="Close"]';

  return (
    <SideModal open={open} onClose={onClose} title="Announcements" size="md" initialFocus={initialFocus}>
      <PanelBody
        projectId={projectId}
        canPost={canPost}
        leadPlus={leadPlus}
        me={user ? idOf(user) : null}
        composerRef={composerRef}
      />
    </SideModal>
  );
}

// Mounted only while the panel is open, so the lists fetch on open and not before.
function PanelBody({ projectId, canPost, leadPlus, me, composerRef }) {
  const feed = usePaged(({ limit, cursor }) => listAnnouncements(projectId, { limit, cursor }), { projectId });
  const activity = usePaged(({ limit, cursor }) => listActivity(projectId, { limit, cursor }), { projectId });
  const [tag, setTag] = useState("update");
  const [body, setBody] = useState("");
  const [reason, setReason] = useState("");

  const post = useMutation((payload) => createAnnouncement(projectId, payload));
  const removeAnnouncement = useMutation(
    async (id) => {
      await deleteAnnouncement(projectId, id);
      return true;
    },
    { success: "Announcement deleted", error: (err) => err.message || "Could not delete the announcement" },
  );

  const submit = async (event) => {
    event.preventDefault();
    const text = body.trim();
    if (!text) return;
    const res = await post.run({ tag, body: text, ...(reason.trim() ? { reason: reason.trim() } : {}) });
    if (!res) return;
    feed.setItems((prev) => [res.data, ...prev]);
    setBody("");
    setReason("");
    clearOverviewCache(projectId);
  };

  const confirmDelete = async (item) => {
    const id = idOf(item);
    const done = await removeAnnouncement.run(id);
    if (!done) return;
    feed.setItems((prev) => prev.filter((x) => idOf(x) !== id));
    clearOverviewCache(projectId);
  };

  // A failed post shows its message inline and keeps the text, so nothing is lost.
  const postError = post.error ? post.error.message || "Could not post the announcement" : null;

  let list;
  if (feed.status === "loading") {
    list = <Skeleton variant="feed" count={3} />;
  } else if (feed.status === "error") {
    list = <EmptyState tone="error" title="Announcements did not load" text={feed.error?.message} onRetry={feed.reload} />;
  } else if (!feed.items.length) {
    list = (
      <EmptyState
        icon="bell"
        title="No announcements yet"
        text={canPost ? "Post the first update, decision or deadline for the team." : undefined}
      />
    );
  } else {
    list = (
      <div>
        {feed.items.map((item) => {
          const mine = me !== null && String(item.authorId) === me;
          return (
            <AnnouncementItem key={idOf(item)} item={item} canDelete={mine || leadPlus} onDelete={confirmDelete} />
          );
        })}
      </div>
    );
  }

  const taskRows = activity.items.filter((a) => Object.hasOwn(TASK_KINDS, a.kind));
  let activityList;
  if (activity.status === "loading") {
    activityList = <Skeleton variant="feed" count={3} />;
  } else if (activity.status === "error") {
    activityList = (
      <EmptyState tone="error" title="Activity did not load" text={activity.error?.message} onRetry={activity.reload} />
    );
  } else if (!taskRows.length) {
    activityList = <EmptyState icon="history" title="No sprint or task activity yet" />;
  } else {
    activityList = (
      <ul className="grid gap-[14px]">
        {taskRows.map((a) => (
          <li key={idOf(a)} className="flex items-start gap-[10px]">
            <Avatar name={a.actorName ?? "User"} src={a.actorAvatar ?? undefined} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="break-words text-[13px] text-text">
                {a.summary || `${a.actorName || "Someone"} ${TASK_KINDS[a.kind]}${a.itemKey ? ` ${a.itemKey}` : ""}`}
              </p>
              <p className="text-[12px] text-muted">{a.at ? relativeTime(a.at) : ""}</p>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <>
      {canPost ? (
        <section className="grid gap-[12px]" aria-labelledby="ann-panel-compose-t">
          <h3 className="card__title" id="ann-panel-compose-t">New announcement</h3>
          <form noValidate onSubmit={submit} className="grid gap-[10px]">
            <div className="flex flex-wrap gap-[8px]" role="group" aria-label="Announcement type">
              {Object.entries(TAG_META).map(([value, meta]) => (
                <Button
                  key={value}
                  variant={tag === value ? "soft" : "ghost"}
                  size="sm"
                  icon={meta.icon}
                  pressed={tag === value}
                  onClick={() => setTag(value)}
                >
                  {meta.label}
                </Button>
              ))}
            </div>
            <Input
              as="textarea"
              ref={composerRef}
              label="Announcement"
              hideLabel
              placeholder="Write the announcement."
              hint={`${body.length.toLocaleString()} of ${BODY_MAX.toLocaleString()} characters`}
              value={body}
              maxLength={BODY_MAX}
              onChange={(event) => setBody(event.target.value)}
            />
            <Input
              label="Why (optional)"
              placeholder="Why this matters, if it is not obvious."
              value={reason}
              maxLength={REASON_MAX}
              onChange={(event) => setReason(event.target.value)}
            />
            {postError ? (
              <p role="alert" className="text-[13.5px] text-bad">
                {postError}
              </p>
            ) : null}
            <div className="flex justify-end">
              <Button type="submit" variant="ink" size="sm" loading={post.pending} disabled={!body.trim() || post.pending}>
                Post
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="grid gap-[12px]" aria-labelledby="ann-panel-list-t">
        <h3 className="card__title" id="ann-panel-list-t">All announcements</h3>
        {list}
        {feed.hasMore ? (
          <div>
            <Button variant="soft" size="sm" loading={feed.loadingMore} onClick={feed.loadMore}>
              Show more
            </Button>
          </div>
        ) : null}
      </section>

      <section className="grid gap-[12px]" aria-labelledby="ann-panel-activity-t">
        <h3 className="card__title" id="ann-panel-activity-t">Activity</h3>
        {activityList}
        {activity.hasMore ? (
          <div>
            <Button variant="soft" size="sm" loading={activity.loadingMore} onClick={activity.loadMore}>
              Show more
            </Button>
          </div>
        ) : null}
      </section>
    </>
  );
}
