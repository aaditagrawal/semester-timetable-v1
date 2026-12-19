import { isPeriodActive, isPeriodPassed, timeSlots } from "../lib/timetable-data";

let active = false;
let passed = false;
let expected = "upcoming";

export function tick(
  dayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6,
  index: 0 | 1 | 2 | 3 | 4 | 5,
  slot: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8,
  edge: "before" | "start" | "last" | "end",
) {
  const { startMin, endMin } = timeSlots[slot];
  const minutes = { before: startMin - 1, start: startMin, last: endMin - 1, end: endMin }[edge];
  const now = { dayOfWeek, minutes };
  active = isPeriodActive(startMin, endMin, now, index);
  passed = isPeriodPassed(endMin, now, index);

  // Place both times on a single timeline starting on Sunday, before Monday's classes.
  const relative = (dayOfWeek - index - 1) * 1440 + minutes;
  expected = relative < startMin ? "upcoming" : relative < endMin ? "active" : "passed";
}

export function correctStatus() {
  return active === (expected === "active") && passed === (expected === "passed");
}
