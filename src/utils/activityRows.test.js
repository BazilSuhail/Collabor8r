// Self-check, no test runner: node src/utils/activityRows.test.js
import assert from "node:assert/strict";
import { activityText, groupActivity, dayLabel } from "./activityRows.js";
import { formatDate } from "./format.js";

const at = (h, m = 0) => new Date(2026, 10, 29, h, m).toISOString();

assert.equal(
  activityText({ actorName: "Bob", kind: "statusChanged", itemKey: "ABC-1", fromStatus: "Todo", toStatus: "Done" }),
  "Bob moved ABC-1 from Todo to Done",
);
assert.equal(
  activityText({ actorName: "Bob", kind: "statusChanged", itemKey: "ABC-1", summary: "moved ABC-1 to Done" }),
  "Bob moved ABC-1 to Done",
);
assert.equal(
  activityText({ actorName: "Bob", kind: "sprintStarted", summary: "Bob started sprint 4" }),
  "Bob started sprint 4",
);
assert.equal(activityText({ kind: "commentAdded", itemKey: "ABC-2" }), "Someone commented on ABC-2");

const moves = [
  { id: 1, kind: "statusChanged", actorName: "Bob", itemId: "i1", itemKey: "ABC-1", toStatus: "Review", at: at(10, 40) },
  { id: 2, kind: "statusChanged", actorName: "Bob", itemId: "i1", itemKey: "ABC-1", toStatus: "Todo", at: at(10, 5) },
  { id: 3, kind: "commentAdded", actorName: "Bob", itemId: "i1", itemKey: "ABC-1", at: at(10, 4) },
  { id: 4, kind: "statusChanged", actorName: "Ann", itemId: "i1", itemKey: "ABC-1", toStatus: "Todo", at: at(10, 3) },
];
const groups = groupActivity(moves);
assert.equal(groups.length, 3);
assert.equal(groups[0].count, 2);
assert.equal(groups[0].id, 1);
assert.deepEqual(groups[0].items.map((r) => r.id), [2, 1]);
assert.equal(activityText(groups[0]), "Bob moved ABC-1 2 times, now Review");
assert.equal(groups[1].count, 1);

// Old rows without toStatus: the target comes from the summary.
const old = groupActivity([
  { id: 5, kind: "statusChanged", actorName: "Bob", itemId: "i2", itemKey: "ABC-2", summary: "moved ABC-2 to Done", at: at(9, 20) },
  { id: 6, kind: "statusChanged", actorName: "Bob", itemId: "i2", itemKey: "ABC-2", summary: "moved ABC-2 to Doing", at: at(9, 10) },
]);
assert.equal(old.length, 1);
assert.equal(activityText(old[0]), "Bob moved ABC-2 2 times, now Done");

// Different hour does not group.
assert.equal(
  groupActivity([
    { id: 7, kind: "statusChanged", actorName: "Bob", itemId: "i3", at: at(11, 0) },
    { id: 8, kind: "statusChanged", actorName: "Bob", itemId: "i3", at: at(10, 59) },
  ]).length,
  2,
);

const now = new Date(2026, 10, 29, 15).getTime();
assert.equal(dayLabel(at(12), now), "Today");
assert.equal(dayLabel(new Date(2026, 10, 28, 23).toISOString(), now), "Yesterday");
assert.equal(dayLabel(undefined, now), "Earlier");
assert.equal(dayLabel(new Date(2026, 10, 20).toISOString(), now), formatDate(new Date(2026, 10, 20).toISOString()));

console.log("activityRows ok");
