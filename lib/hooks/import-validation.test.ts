import { expect, test } from "bun:test";
import { isValidCustomElective, parseTimetableExport } from "./use-timetable";
import { electiveGroups } from "../timetable-data";

test("custom course records require the fields rendered by setup and details", () => {
  const valid = {
    id: "custom-1",
    abbreviation: "Course",
    code: "ABC 1234",
    name: "Course",
    groupType: "OE" as const,
    faculty: [{ name: "Teacher" }],
  };
  expect(isValidCustomElective(valid)).toBe(true);
  for (const field of ["id", "abbreviation", "code", "name", "faculty"]) {
    // A parsed JSON payload has no TypeScript guarantees.
    const invalid = JSON.parse(JSON.stringify(valid));
    delete invalid[field];
    expect(isValidCustomElective(invalid)).toBe(false);
  }
  expect(isValidCustomElective({ ...valid, faculty: JSON.parse("[null]") })).toBe(false);
});

test("a stale backup must not skip setup or fill a basket with a missing choice", () => {
  for (const version of [1, 2]) {
    const result = parseTimetableExport(
      JSON.stringify({ version, selections: { OE: "missing", "PE-1": "old" } }),
    );
    expect(result?.usable).toBe(false);
    expect(result?.selections).toEqual({});
  }
});

test("mixed backups keep valid selections only in their own baskets", () => {
  const program = electiveGroups.find((group) => group.type === "PE-3")!.options[0].id;
  const custom = {
    id: "custom",
    groupType: "OE",
    name: "A",
    abbreviation: "A",
    code: "A",
    faculty: [],
  };
  const result = parseTimetableExport(
    JSON.stringify({
      version: 2,
      selections: { "PE-3": program, "PE-4": "custom", "PE-5": "student-project", OE: "custom" },
      customElectives: [custom],
    }),
  );
  expect(result?.usable).toBe(true);
  expect(result?.selections).toEqual({ "PE-3": program, OE: "custom" });
  expect(result?.customElectives).toEqual([custom]);
});

test("choosing a student project counts even though it creates no class", () => {
  const result = parseTimetableExport(
    JSON.stringify({ version: 2, selections: { OE: "student-project" } }),
  );
  expect(result?.usable).toBe(true);
  expect(result?.selections).toEqual({ OE: "student-project" });
});
