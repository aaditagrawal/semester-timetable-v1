# Bounded timetable checks

These TLA-ts models import the application functions. They check safety properties over finite inputs, not the entire Next.js application. No code or data needs to go to a playground.

## Reproduce the failures and fixes

Use a clean checkout of the PR branch with Node (tested on 26.15.1), npm and Bun. The first commit, `3f126f3`, exposes the original import and calendar decisions to the checker and adds the models and tests. The next commit fixes the decisions without changing the models. Run the following in each checkout. The pre-fix backup check can take several minutes.

```sh
bun install --frozen-lockfile
for file in verification/*.tla.ts; do
  status=0
  TZ=UTC npx --yes tla@0.0.22 "$file" -frame -noTE -continue || status=$?
  printf '%s: exit %s\n' "$file" "$status"
done
TZ=Asia/Kolkata bun test lib/hooks/import-validation.test.ts lib/calendar-export.test.ts
```

Run files separately: `-continue` explores past violations within one file, but a multi-file command stops at the first failed file. For a fail-fast check on the fixed branch, use `TZ=UTC npx --yes tla@0.0.22 'verification/*.tla.ts' -noTE`.

Each cell below is **generated / distinct / depth**. All searches emptied the queue. Counts describe checker states, including internal library state, not distinct user inputs. The two failing files exit 12 before the fix. All other runs exit 0.

| Model | Before | After | Inputs and observations |
| --- | ---: | ---: | --- |
| [Backup](backup.tla.ts) | 205 / 46 / 4 | 175 / 16 / 3 | 80 JSON combinations: v1/2, five OE choices, four PE choices (retired PE-1 or current PE-3), one optional custom OE. Check saved IDs and whether to skip setup. Reset clears the observations between independent imports. |
| [Calendar](calendar.tla.ts) | 253 / 36 / 4 | 239 / 34 / 4 | Two UTC instants and five text cases: plain, CR, LF, CRLF and punctuation. Calls to the two formatters retain their last outputs independently. |
| [Electives](electives.tla.ts) | 69 / 12 / 3 | 69 / 12 / 3 | Add/remove one custom OE or PE-3 and change the raw OE ID among unset, catalogue, custom and project. Compare the grid and calendar resolvers to the expected ID, including after deletion. |
| [Period](period.tla.ts) | 4,537 / 3 / 2 | 4,537 / 3 / 2 | 7 clock days × 6 timetable days × 9 slots × 4 minutes (before start, start, last minute, end). Compare both predicates with a single weekly timeline. Sunday precedes Monday. |

## Shortest counterexamples

The line numbers below refer to `3f126f3`. `-continue` reported 59 traces across four invariants. Different actions can lead to the same failure, and one state can break multiple rules. The counts are reports, not a count of affected backups.

1. `setupMatchesUsableSelection` (16): start empty → `importBackup(1,"missing","",false)` → `complete=true`, even though neither basket has a usable choice. `lib/hooks/use-timetable.ts:69-70,82,287-292` accepted any nonempty string and counted keys.
2. `onlyCurrentChoices` (14): start empty → `importBackup(2,"student-project","custom",false)` → OE and an absent PE-3 course were both saved. `lib/hooks/use-timetable.ts:69-70,273-274` wrote the stale ID. `components/setup-modal.tsx:256` treats it as already chosen. Match each ID against the picker for its basket, including imported courses and the OE-only project.
3. `singleLineSummary` (15): start empty → `writeSummary("CRLF")` or `writeSummary("CR")` → a raw carriage return remained in the value. `lib/calendar-export.ts:52-58` escaped only LF. Each line break must become one literal `\n` in calendar text.
4. `utcStamp` (14): start empty → `writeStamp("2026-10-05T18:31:07.123Z")` → `20261005T000000` instead of `20261005T183107Z`. `lib/calendar-export.ts:47-49,241` used local midnight. The export timestamp must use UTC; class times stay in Asia/Kolkata.

The regression tests go from four failures to zero. They also exercise full ICS output, including faculty and room text. The checker supplies dates instead of reading the host clock, uses the published catalogue and synthetic custom data, and assumes synchronous successful storage. It does not check React scheduling, file or network races, storage errors, arbitrary JSON, registration data, all calendar rules or external calendar clients. No liveness or fairness claim is made.
