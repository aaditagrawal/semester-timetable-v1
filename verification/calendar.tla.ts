import { escapeICS, formatICSStamp } from "../lib/calendar-export";

let summary = "";
let expected = "";
let stamp = "";
let utc = "";

export function writeSummary(separator: "plain" | "CR" | "LF" | "CRLF" | "punctuation") {
  const text = { plain: "", CR: "\r", LF: "\n", CRLF: "\r\n", punctuation: ",;\\" };
  summary = escapeICS("A" + text[separator] + "B");
  expected = separator === "plain" ? "AB" : separator === "punctuation" ? "A\\,\\;\\\\B" : "A\\nB";
}

export function writeStamp(instant: "2026-10-05T18:31:07.123Z" | "2027-01-01T00:00:00.000Z") {
  stamp = formatICSStamp(new Date(instant));
  utc = instant === "2026-10-05T18:31:07.123Z" ? "20261005T183107Z" : "20270101T000000Z";
}

export function singleLineSummary() {
  return summary === expected;
}

export function utcStamp() {
  return stamp === utc;
}
