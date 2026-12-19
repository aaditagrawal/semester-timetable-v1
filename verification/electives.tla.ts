import { getSelectedElective } from "../lib/calendar-export";
import { buildOptionIndex, buildOptionsByType, resolveSelections } from "../lib/elective-index";
import { electiveGroups, type ElectiveType } from "../lib/timetable-data";

const catalogue = electiveGroups.find((group) => group.type === "OE")!.options[0];
let customBasket: ElectiveType | null = null;
let choice = "";

export function addCustom(basket: "OE" | "PE-3") {
  if (customBasket !== null) return;
  customBasket = basket;
}

export function removeCustom() {
  customBasket = null;
}

// Raw IDs can outlive their course (e.g. deleting a selected custom option).
export function select(id: "" | "custom" | "catalogue" | "student-project") {
  choice = id;
}

export function gridAndCalendarShowOnlyTheChosenCourse() {
  const custom =
    customBasket === null
      ? []
      : [
          {
            id: "custom",
            groupType: customBasket,
            name: "Local",
            abbreviation: "L",
            code: "L",
            faculty: [],
          },
        ];
  const selections = { OE: choice === "catalogue" ? catalogue.id : choice };
  const index = buildOptionIndex(buildOptionsByType(custom));
  const grid = resolveSelections(selections, index).OE;
  const calendar = getSelectedElective("OE", selections, custom);
  const expected =
    choice === "catalogue"
      ? catalogue.id
      : choice === "custom" && customBasket === "OE"
        ? "custom"
        : undefined;
  return grid?.id === expected && calendar?.id === expected;
}
