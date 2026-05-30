import { Link } from "react-router-dom";
import { Icon } from "../ui/Icon.jsx";
import { cn } from "../../utils/cn.js";
import { formatDateTime, relativeTime } from "../../utils/format.js";
import { activityParts, activityText } from "../../utils/activityRows.js";
import { paths } from "../../routes/paths.js";

const KIND_ICON = {
  issueCreated: "plus",
  issueUpdated: "edit",
  statusChanged: "refresh",
  commentAdded: "chat",
  sprintStarted: "sprint",
  sprintClosed: "sprint",
  memberAdded: "user",
  memberRemoved: "user",
  releaseShipped: "release",
  pageUpdated: "wiki",
};

// One feed row. `item` is a single activity or a group from groupActivity (has count and items).
// oneLine truncates for the overview; otherwise the sentence wraps and the item title shows.
export default function ActivityRow({ item, pid, oneLine = false, className }) {
  const { actor, before, key, after } = activityParts(item);
  const time = item.count > 1
    ? item.items.map((i) => `${formatDateTime(i.at)} ${activityText(i)}`).join("\n")
    : formatDateTime(item.at);

  return (
    <li className={cn("flex items-start gap-[12px] rounded-[14px] p-[12px] hover:bg-surface-2", className)}>
      <span className="grid place-items-center flex-none w-[24px] h-[24px] rounded-full bg-well text-muted" aria-hidden="true">
        <Icon name={KIND_ICON[item.kind] ?? "info"} cls="w-[14px] h-[14px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("text-[14px] text-text", oneLine && "truncate")}>
          {item.actorName ? <b className="font-semibold">{actor}</b> : actor}
          {before && ` ${before}`}
          {key && " "}
          {key && (pid ? <Link to={paths.issue(pid, key)} className="font-medium hover:underline">{key}</Link> : key)}
          {after && ` ${after}`}
        </p>
        {!oneLine && item.itemTitle && <p className="text-[13px] text-muted">{item.itemTitle}</p>}
        <p className="text-[12px] text-faint mt-[2px]">
          <time dateTime={item.at} title={time}>{relativeTime(item.at)}</time>
        </p>
      </div>
    </li>
  );
}
