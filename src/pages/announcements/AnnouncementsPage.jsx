import { useState } from "react";
import PageHead from "../../components/layout/PageHead.jsx";
import AnnouncementItem, { TAG_META } from "../../components/projects/AnnouncementItem.jsx";
import Button from "../../components/ui/Button.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import Input from "../../components/ui/Input.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useProject } from "../../context/ProjectContext.jsx";
import { createAnnouncement, deleteAnnouncement, listAnnouncements } from "../../libs/api/announcements.js";
import { PROJECT_ROLE_ORDER } from "../../utils/permissions.js";
import { useMutation } from "../../utils/useMutation.js";
import { usePaged } from "../../utils/usePaged.js";
import { clearOverviewCache } from "../projects/ProjectOverviewPage.jsx";

const BODY_MAX = 2000;
const REASON_MAX = 200;
const idOf = (item) => String(item?._id ?? item?.id);
const rankOf = (role) => PROJECT_ROLE_ORDER.indexOf(role);

// Project announcements: lead and above post, the author or a lead deletes.
export default function AnnouncementsPage() {
  const { projectId, role, project } = useProject();
  const { user } = useAuth();
  const me = user ? idOf(user) : null;
  const archived = project?.status === "archived";
  const leadPlus = rankOf(role) >= rankOf("lead");
  const canPost = leadPlus && !archived;

  const feed = usePaged(({ limit, cursor }) => listAnnouncements(projectId, { limit, cursor }), { projectId });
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
            <AnnouncementItem
              key={idOf(item)}
              item={item}
              canDelete={mine || leadPlus}
              onDelete={confirmDelete}
            />
          );
        })}
      </div>
    );
  }

  return (
    <>
      <PageHead
        title="Announcements"
        sub="Updates, decisions and deadlines for everyone on this project."
      />

      {canPost ? (
        <section className="card p-[18px] grid gap-[12px] mb-[16px]" aria-labelledby="ann-compose-t">
          <header className="card__head min-h-[32px]">
            <h2 className="card__title" id="ann-compose-t">New announcement</h2>
          </header>
          <form noValidate onSubmit={submit} className="grid gap-[10px]">
            <div className="flex flex-wrap gap-[8px]" role="group" aria-label="Announcement type">
              {Object.entries(TAG_META).map(([value, meta]) => (
                <Button
                  key={value}
                  variant={tag === value ? "soft" : "ghost"}
                  size="sm"
                  icon={meta.icon}
                  aria-pressed={tag === value}
                  onClick={() => setTag(value)}
                >
                  {meta.label}
                </Button>
              ))}
            </div>
            <Input
              as="textarea"
              id="ann-body"
              label="Announcement"
              hideLabel
              placeholder="Write the announcement."
              hint={`${body.length.toLocaleString()} of ${BODY_MAX.toLocaleString()} characters`}
              value={body}
              maxLength={BODY_MAX}
              onChange={(event) => setBody(event.target.value)}
            />
            <Input
              id="ann-reason"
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

      <section className="card p-[18px] grid gap-[12px]" aria-labelledby="ann-list-t">
        <header className="card__head min-h-[32px]">
          <h2 className="card__title" id="ann-list-t">All announcements</h2>
        </header>
        {list}
        {feed.hasMore ? (
          <div>
            <Button variant="soft" size="sm" loading={feed.loadingMore} onClick={feed.loadMore}>
              Show more
            </Button>
          </div>
        ) : null}
      </section>
    </>
  );
}
