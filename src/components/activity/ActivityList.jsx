import ActivityRow from "./ActivityRow.jsx";
import { dayLabel, groupActivity } from "../../utils/activityRows.js";

const dated = (a) => dayLabel(a.at) !== "Earlier";

// Project activity feed, grouped by day with repeated status moves folded. Read only.
export default function ActivityList({ items, pid }) {
  const now = Date.now();
  // Undated rows go last so grouping never splits a dated run around them.
  const groups = groupActivity([...items.filter(dated), ...items.filter((a) => !dated(a))]);

  const sections = [];
  for (const g of groups) {
    const label = dayLabel(g.at, now);
    const last = sections.at(-1);
    if (last?.label === label) last.rows.push(g);
    else sections.push({ label, rows: [g] });
  }

  return (
    <div role="region" aria-label="Recent activity" className="grid gap-[12px]">
      {sections.map((s) => (
        <section key={s.label}>
          <h3 className="px-[12px] pb-[4px] text-[12px] font-semibold text-faint">{s.label}</h3>
          <ol className="grid gap-[4px]">
            {s.rows.map((g, i) => (
              <ActivityRow key={g.id ?? g._id ?? `${g.at}-${g.kind}-${i}`} item={g} pid={pid} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
