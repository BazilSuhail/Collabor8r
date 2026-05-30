import { formatDate } from "./format.js";

const KIND_TEXT = {
  issueCreated: "created",
  issueUpdated: "updated",
  statusChanged: "moved",
  commentAdded: "commented on",
  sprintStarted: "started a sprint",
  sprintClosed: "closed a sprint",
  memberAdded: "added a member",
  memberRemoved: "removed a member",
  releaseShipped: "shipped a release",
  pageUpdated: "updated a wiki page",
};

const DAY = 24 * 60 * 60 * 1000;

// Target status: stored toStatus, else parsed from an old "moved KEY to X" summary.
const targetOf = (a) => a.toStatus || a.summary?.match(/.*\bto\s+(.+)$/i)?.[1]?.trim() || "";

const hourOf = (at) => {
  const d = at ? new Date(at) : null;
  return d && !Number.isNaN(d.getTime()) ? `${d.toDateString()} ${d.getHours()}` : null;
};

// Pieces of one row so the UI can bold the actor and link the key: actor, text, key, text.
export function activityParts(a) {
  const actor = a.actorName || "Someone";
  const key = a.itemKey || "";
  if (a.count > 1) {
    const to = targetOf(a);
    return { actor, before: "moved", key, after: to ? `${a.count} times, now ${to}` : `${a.count} times` };
  }
  if (a.kind === "statusChanged" && a.fromStatus && a.toStatus) {
    return { actor, before: "moved", key, after: `from ${a.fromStatus} to ${a.toStatus}` };
  }
  if (!a.summary) return { actor, before: KIND_TEXT[a.kind] ?? "changed", key, after: "" };
  let text = a.summary.trim();
  // Summaries often start with the actor name already; do not say it twice.
  if (a.actorName && text.toLowerCase().startsWith(`${a.actorName.toLowerCase()} `)) {
    text = text.slice(a.actorName.length + 1);
  }
  const at = key ? text.indexOf(key) : -1;
  if (at === -1) return { actor, before: text, key, after: "" };
  return { actor, before: text.slice(0, at).trim(), key, after: text.slice(at + key.length).trim() };
}

// Plain one-line text of a row, for titles and aria labels.
export function activityText(a) {
  const { actor, before, key, after } = activityParts(a);
  return [actor, before, key, after].filter(Boolean).join(" ");
}

const canGroup = (a, b) => {
  const hour = hourOf(a.at);
  const item = a.itemId ?? a.itemKey;
  return (
    hour !== null &&
    a.kind === "statusChanged" &&
    b.kind === "statusChanged" &&
    item != null &&
    item === (b.itemId ?? b.itemKey) &&
    (a.actorId ?? a.actorName ?? "") === (b.actorId ?? b.actorName ?? "") &&
    hour === hourOf(b.at)
  );
};

// Rows arrive newest first. Consecutive status moves by the same actor on the same item in the
// same local hour become one entry: newest fields, count, and items oldest first.
export function groupActivity(rows) {
  const groups = [];
  for (const row of rows) {
    const members = groups.at(-1);
    if (members && canGroup(members.at(-1), row)) members.push(row);
    else groups.push([row]);
  }
  return groups.map((members) => ({ ...members[0], count: members.length, items: members.slice().reverse() }));
}

// "Today", "Yesterday", a formatted date, or "Earlier" when the row has no valid time.
export function dayLabel(at, now = Date.now()) {
  const d = at ? new Date(at) : null;
  if (!d || Number.isNaN(d.getTime())) return "Earlier";
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const day = new Date(d);
  day.setHours(0, 0, 0, 0);
  const days = Math.round((today - day) / DAY);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return formatDate(d);
}
