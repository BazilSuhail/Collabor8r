import { useState } from "react";
import Avatar from "../ui/Avatar.jsx";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import { relativeTime } from "../../utils/format.js";

export const TAG_META = {
  update: { label: "Update", icon: "info", tone: "iris" },
  decision: { label: "Decision", icon: "check", tone: "spruce" },
  deadline: { label: "Deadline", icon: "hourglass", tone: "ember" },
  reminder: { label: "Reminder", icon: "bell", tone: "saffron" },
};

// One project announcement. The delete button asks for confirmation, then calls onDelete(item).
export default function AnnouncementItem({ item, canDelete = false, onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const meta = TAG_META[item.tag] ?? TAG_META.update;

  return (
    <>
      <div className="flex gap-[12px] py-[14px] border-b border-line last:border-b-0">
        <Avatar name={item.authorName ?? "User"} src={item.authorAvatar ?? undefined} size="sm" />
        <div className="min-w-0 flex-1 grid gap-[6px]">
          <div className="flex flex-wrap items-center gap-[8px]">
            <span className="min-w-0 truncate text-[14px] font-semibold text-text">{item.authorName ?? "Unknown"}</span>
            <span className="text-[12.5px] text-muted">{relativeTime(item.createdAt)}</span>
            <Badge variant="status" tone={meta.tone} icon={meta.icon}>
              {meta.label}
            </Badge>
            {canDelete ? (
              <span className="ml-auto">
                <Button variant="ghost" size="sm" icon="trash" aria-label="Delete announcement" onClick={() => setConfirming(true)}>
                  Delete
                </Button>
              </span>
            ) : null}
          </div>
          <p className="whitespace-pre-wrap break-words text-[14.5px] text-text">{item.body}</p>
          {item.reason ? <p className="text-[13px] text-muted">Why: {item.reason}</p> : null}
        </div>
      </div>
      {canDelete ? (
        <ConfirmDialog
          open={confirming}
          onClose={() => setConfirming(false)}
          title="Delete this announcement?"
          text="The announcement is removed for everyone on this project."
          confirmLabel="Delete"
          tone="danger"
          onConfirm={() => onDelete?.(item)}
        />
      ) : null}
    </>
  );
}
