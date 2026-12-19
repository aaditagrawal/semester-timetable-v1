import { parseTimetableExport } from "../lib/hooks/use-timetable";
import { electiveGroups } from "../lib/timetable-data";

let checked = false;
let complete = false;
let expectedOE = "";
let expectedPE = "";
let savedOE = "";
let savedPE = "";

export function importBackup(
  version: 1 | 2,
  oe: "" | "missing" | "catalogue" | "custom" | "student-project",
  pe: "" | "catalogue" | "custom" | "student-project",
  custom: boolean,
) {
  if (checked) return;
  const open = electiveGroups.find((g) => g.type === "OE")!.options[0].id;
  const program = electiveGroups.find((g) => g.type === "PE-3")!.options[0].id;
  const selections = {
    OE: oe === "catalogue" ? open : oe,
    [version === 1 ? "PE-1" : "PE-3"]: pe === "catalogue" ? program : pe,
  };
  const course = {
    id: "custom",
    groupType: "OE",
    name: "A",
    abbreviation: "A",
    code: "A",
    faculty: [],
  };
  const result = parseTimetableExport(
    JSON.stringify({ version, selections, customElectives: custom ? [course] : [] }),
  );
  if (!result) throw new Error("Valid backup rejected");
  checked = true;
  complete = result.usable;
  savedOE = result.selections.OE ?? "";
  savedPE = result.selections["PE-3"] ?? "";
  expectedOE =
    oe === "catalogue" ? open : oe === "student-project" || (oe === "custom" && custom) ? oe : "";
  expectedPE = version === 2 && pe === "catalogue" ? program : "";
}

export function reset() {
  if (!checked) return;
  checked = false;
  complete = false;
  expectedOE = "";
  expectedPE = "";
  savedOE = "";
  savedPE = "";
}

export function setupMatchesUsableSelection() {
  return complete === (expectedOE !== "" || expectedPE !== "");
}

export function onlyCurrentChoices() {
  return savedOE === expectedOE && savedPE === expectedPE;
}
