import { expect, setSystemTime, test } from "bun:test";
import { electiveGroups } from "./timetable-data";
import { generateICS } from "./calendar-export";

const week = {
  semesterStartDate: new Date(2026, 9, 5),
  semesterEndDate: new Date(2026, 9, 11),
  includeRecurrence: true,
};

test("every event uses the actual UTC export time, independent of class time", () => {
  setSystemTime(new Date("2026-10-05T18:31:07.123Z"));
  try {
    const file = generateICS({ "PE-3": electiveGroups[0].options[0].id }, [], week);
    const events = file.split("BEGIN:VEVENT\r\n").slice(1);
    expect(events.length).toBeGreaterThan(0);
    for (const event of events) {
      expect(event).toContain("\r\nDTSTAMP:20261005T183107Z\r\n");
      expect(event).toContain("\r\nDTSTART;TZID=Asia/Kolkata:");
    }
  } finally {
    setSystemTime();
  }
});

test("custom fields encode CR, LF and CRLF as single iCalendar text breaks", () => {
  const file = generateICS(
    { OE: "custom" },
    [
      {
        id: "custom",
        groupType: "OE",
        name: "A\rB\nC\r\nD",
        abbreviation: "A",
        code: "CUSTOM",
        faculty: [{ name: "One\r\nTwo" }],
        room: "East\rWest, 1;2",
      },
    ],
    week,
  );
  const lines = file.split("\r\n");
  expect(lines).toContain("SUMMARY:A\\nB\\nC\\nD");
  expect(lines).toContain("DESCRIPTION:A - CUSTOM\\nFaculty: One\\nTwo");
  expect(lines).toContain("LOCATION:East\\nWest\\, 1\\;2");
  expect(lines.every((line) => !/[\r\n]/.test(line))).toBe(true);
});

test("a one-day export contains no classes after its end date", () => {
  for (const includeRecurrence of [false, true]) {
    const result = generateICS(
      Object.fromEntries(electiveGroups.map((group) => [group.type, group.options[0].id])),
      [],
      {
        semesterStartDate: new Date(2026, 9, 5),
        semesterEndDate: new Date(2026, 9, 5),
        includeRecurrence,
      },
    );
    const starts = [...result.matchAll(/DTSTART;TZID=Asia\/Kolkata:(\d{8})/g)].map(
      (match) => match[1],
    );
    expect(starts.length).toBeGreaterThan(0);
    expect(starts.every((date) => date === "20261005")).toBe(true);
  }
});
test("reversed and invalid calendar ranges are rejected", () => {
  for (const semesterStartDate of [new Date(2026, 9, 6), new Date(NaN)]) {
    expect(() =>
      generateICS({}, [], {
        semesterStartDate,
        semesterEndDate: new Date(2026, 9, 5),
        includeRecurrence: true,
      }),
    ).toThrow(RangeError);
  }
});
